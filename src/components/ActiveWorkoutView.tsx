import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  Clock,
  Disc3,
  Flame,
  Info,
  Link2,
  Play,
  Plus,
  Save,
  Search,
  Smartphone,
  StickyNote,
  Timer,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import ferroPlatesImg from '../assets/images/ferro_plates_macro_1797803393708.jpg';
import { EQUIPMENT_TYPES } from '../data/exercises';
import { getPlaceEquipmentSet } from '../data/places';
import { useWakeLock } from '../hooks/useWakeLock';
import { useI18n } from '../i18n/I18nContext';
import type {
  ActiveWorkoutDraft,
  Exercise,
  GymPlace,
  Mesocycle,
  SetType,
  WeeklyProgram,
  WeightUnit,
  WorkoutSession,
  WorkoutSetLog,
  WorkoutTemplate,
} from '../types/gym';
import {
  estimateE1RM,
  formatDuration,
  getLastExercisePerformance,
  matchesSearchQuery,
} from '../utils/analytics';
import {
  buildExercisePrBaselines,
  detectSetPrBadges,
  generateWarmupSets,
  getSuggestedWorkingWeightKg,
  type PrBadgeKind,
} from '../utils/calculators';
import { computeProgressionSuggestion } from '../utils/progression';
import { displayToKg, formatTonnage, formatWeight, kgToDisplay } from '../utils/units';
import { Exercise3DViewer } from './Exercise3DViewer';
import { ExerciseMistakesSection, ExerciseTechniqueCards } from './ExerciseLibraryView';
import { NumericInput } from './NumericInput';
import { PlateCalculatorModal } from './PlateCalculatorModal';

export type ActiveSessionDraft = ActiveWorkoutDraft;

interface ActiveWorkoutViewProps {
  draft: ActiveSessionDraft | null;
  elapsedSeconds: number;
  exercises: Exercise[];
  templates: WorkoutTemplate[];
  programs: WeeklyProgram[];
  mesocycles: Mesocycle[];
  pastWorkouts: WorkoutSession[];
  defaultRestSeconds: number;
  unit?: WeightUnit;
  autoRestTimer?: boolean;
  onToggleAutoRestTimer?: (enabled: boolean) => void;
  places?: GymPlace[];
  activePlaceId?: string;
  onStartFromTemplate: (template: WorkoutTemplate) => void;
  onStartEmpty: () => void;
  onUpdateDraft: (updater: (prev: ActiveSessionDraft) => ActiveSessionDraft) => void;
  onTriggerRestTimer: (seconds: number, exerciseName: string) => void;
  onSaveSession: (draftOverride?: ActiveSessionDraft) => Promise<void>;
  onDiscardSession: () => void;
}

const SET_TYPES: SetType[] = [
  'riscaldamento',
  'allenante',
  'drop',
  'myo',
  'cedimento',
  'rest_pause',
  'cluster',
];

const SUPERSET_GROUPS = ['', 'A', 'B', 'C', 'D'] as const;

const SUPERSET_ACCENT: Record<string, string> = {
  A: 'border-amber-500/45',
  B: 'border-sky-500/45',
  C: 'border-emerald-500/45',
  D: 'border-violet-500/45',
};

export const ActiveWorkoutView: React.FC<ActiveWorkoutViewProps> = ({
  draft,
  elapsedSeconds,
  exercises,
  templates,
  programs,
  mesocycles,
  pastWorkouts,
  defaultRestSeconds,
  unit = 'kg',
  autoRestTimer = true,
  onToggleAutoRestTimer,
  places = [],
  activePlaceId = 'place_full_gym',
  onStartFromTemplate,
  onStartEmpty,
  onUpdateDraft,
  onTriggerRestTimer,
  onSaveSession,
  onDiscardSession,
}) => {
  const { locale, t, tm, te, tp, trShort, tSet, tDay } = useI18n();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerFilterByPlace, setPickerFilterByPlace] = useState(true);
  const [techniqueModalExId, setTechniqueModalExId] = useState<string | null>(null);
  const [plateCalcTarget, setPlateCalcTarget] = useState<{
    entryIdx: number;
    weightKg: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmZeroSave, setConfirmZeroSave] = useState(false);
  const wakeLock = useWakeLock(Boolean(draft));

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const prBaselines = useMemo(
    () => buildExercisePrBaselines(pastWorkouts),
    [pastWorkouts]
  );

  const activePlaceEquipment = useMemo(() => {
    if (!pickerFilterByPlace || places.length === 0) return null;
    const set = getPlaceEquipmentSet(activePlaceId, places);
    if (!set || set.size >= EQUIPMENT_TYPES.length) return null;
    return set;
  }, [pickerFilterByPlace, places, activePlaceId]);

  const techniqueModalEx = useMemo(
    () => (techniqueModalExId ? exerciseMap.get(techniqueModalExId) || null : null),
    [exerciseMap, techniqueModalExId]
  );

  const addedExerciseIds = useMemo(
    () => new Set(draft?.entries.map((en) => en.exerciseId) ?? []),
    [draft?.entries]
  );

  useEffect(() => {
    setConfirmDiscard(false);
    setConfirmZeroSave(false);
  }, [draft?.startedAtMs]);

  useEffect(() => {
    if (!pickerOpen && !techniqueModalExId && !plateCalcTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (plateCalcTarget) setPlateCalcTarget(null);
        else if (techniqueModalExId) setTechniqueModalExId(null);
        else if (pickerOpen) setPickerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pickerOpen, techniqueModalExId, plateCalcTarget]);

  const filteredPicker = useMemo(() => {
    const scoped = activePlaceEquipment
      ? exercises.filter((e) => activePlaceEquipment.has(e.equipment))
      : exercises;
    if (!pickerSearch.trim()) return scoped;
    return scoped.filter((e) => {
      const haystack = [
        e.name,
        e.id.replace(/^ex_/, '').replace(/_/g, ' '),
        tm(e.primaryMuscle),
        ...e.secondaryMuscles.map((m) => tm(m)),
        tp(e.movementPattern),
        te(e.equipment),
      ].join(' ');
      return matchesSearchQuery(haystack, pickerSearch);
    });
  }, [exercises, activePlaceEquipment, pickerSearch, tm, tp, te]);

  const formatPrBadgeLabel = (kind: PrBadgeKind): string => {
    if (kind === 'e1rm') return t('wrk_pr_e1rm');
    if (kind === 'weight') return t('wrk_pr_weight');
    if (kind === 'reps') return t('wrk_pr_reps');
    return t('wrk_pr_rm', { n: kind.replace('rm', '') });
  };

  const liveMetrics = useMemo(() => {
    if (!draft) return { workingSets: 0, completedSets: 0, totalSets: 0, volumeKg: 0 };
    let workingSets = 0;
    let completedSets = 0;
    let totalSets = 0;
    let volumeKg = 0;
    for (const entry of draft.entries) {
      for (const s of entry.sets) {
        totalSets += 1;
        if (s.completed) {
          completedSets += 1;
          if (s.setType !== 'riscaldamento' && s.reps > 0) {
            workingSets += 1;
            volumeKg += (s.weightKg || 0) * s.reps;
          }
        }
      }
    }
    return {
      workingSets,
      completedSets,
      totalSets,
      volumeKg: Math.round(volumeKg),
    };
  }, [draft]);

  useEffect(() => {
    if (liveMetrics.workingSets > 0 && confirmZeroSave) {
      setConfirmZeroSave(false);
    }
  }, [liveMetrics.workingSets, confirmZeroSave]);

  // Empty launcher state when no workout is active
  if (!draft) {
    const activeProgram = programs.find((p) => p.isActive) || programs[0];
    const todayIndex = (new Date().getDay() + 6) % 7; // Mon=0..Sun=6
    const todaySchedule = activeProgram?.days?.[todayIndex];
    const todayTemplate =
      todaySchedule && !todaySchedule.isRestDay && todaySchedule.templateId
        ? templates.find((tpl) => tpl.id === todaySchedule.templateId)
        : undefined;

    return (
      <div className="space-y-7">
        {/* Editorial Dark Studio Barbell Plates Hero Launcher */}
        <div className="relative rounded-2xl overflow-hidden border border-white/10 ferro-panel-lg bg-[#09090B]">
          <img
            src={ferroPlatesImg}
            alt="Calibrated matte black iron plates and knurled dumbbell"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/78 to-[#09090B]/40" />

          <div className="relative z-10 p-5 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5 sm:gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F2A024]">
                {t('nav_workout')}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[0.96]">
                {t('wrk_title')}
              </h1>
              <p className="text-sm text-zinc-300 leading-relaxed">{t('wrk_sub')}</p>
            </div>
            <button
              type="button"
              onClick={onStartEmpty}
              className="ferro-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              {t('wrk_empty_cta')}
            </button>
          </div>
        </div>

        {todayTemplate && activeProgram && (
          <div className="bg-surface border border-accent/40 rounded-2xl ferro-panel p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5">
            <div className="space-y-1.5 min-w-0">
              <div className="text-xs font-semibold text-accent-text">
                {t('wrk_today_schedule')} · {tDay(todayIndex)} ·{' '}
                {t('prg_week_of', {
                  cur: activeProgram.currentWeek,
                  tot: activeProgram.cycleWeeks,
                })}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight tracking-tight">
                {todayTemplate.name}
              </h2>
              <p className="text-sm text-ink-muted">
                {todayTemplate.items.length} {t('exercises_unit')} · ~{todayTemplate.estimatedMinutes}{' '}
                min
                {todaySchedule?.focusNote ? ` · ${todaySchedule.focusNote}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartFromTemplate(todayTemplate)}
              className="ferro-btn-primary w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              {t('dash_start_today')}
            </button>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-ink tracking-tight">{t('wrk_from_saved')}</h2>
            <span className="font-mono-tabular text-xs text-ink-muted">{templates.length}</span>
          </div>
          {templates.length === 0 ? (
            <div className="bg-surface border border-line rounded-2xl ferro-panel p-8 text-center space-y-3">
              <p className="text-sm text-ink-2">{t('wrk_no_templates')}</p>
              <button
                type="button"
                onClick={onStartEmpty}
                className="ferro-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-sm"
              >
                <Plus className="w-4 h-4" />
                {t('wrk_start_empty_alt')}
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {templates.map((tpl) => {
                const totalSets = tpl.items.reduce((acc, i) => acc + i.targetSets, 0);
                return (
                  <div
                    key={tpl.id}
                    className="bg-surface border border-line rounded-2xl ferro-panel p-5 flex flex-col justify-between gap-4 hover:border-line-strong transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="ferro-kicker">
                        {tpl.splitTag} · {tpl.items.length} {t('exercises_unit')} · {totalSets}{' '}
                        {t('sets_unit')}
                      </div>
                      <h3 className="font-display text-2xl font-bold text-ink leading-tight tracking-tight">
                        {tpl.name}
                      </h3>
                      <p className="text-xs text-ink-muted line-clamp-2">
                        {tpl.description || tpl.splitTag}
                      </p>
                      <ul className="pt-2.5 space-y-1.5 border-t border-line text-xs text-ink-2">
                        {tpl.items.slice(0, 4).map((item) => (
                          <li key={item.id} className="flex items-center justify-between gap-2">
                            <span className="truncate">
                              {exerciseMap.get(item.exerciseId)?.name ?? item.exerciseName}
                            </span>
                            <span className="font-mono-tabular text-ink-muted shrink-0">
                              {item.targetSets}×{item.repRangeMin}-{item.repRangeMax}
                            </span>
                          </li>
                        ))}
                        {tpl.items.length > 4 && (
                          <li className="text-ink-muted">
                            +{tpl.items.length - 4} {t('exercises_unit')}
                          </li>
                        )}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartFromTemplate(tpl)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-elevated hover:bg-accent hover:text-[#09090B] text-ink font-semibold text-xs transition-all"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {t('wrk_start_tpl')}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Handlers inside active workout
  const addExerciseToWorkout = (ex: Exercise) => {
    const last = getLastExercisePerformance(pastWorkouts, ex.id);
    const defaultWeight = ex.equipment === 'Corpo Libero' ? 0 : 20;
    const initialSets: WorkoutSetLog[] = Array.from({ length: 3 }, (_, idx) => ({
      setNumber: idx + 1,
      weightKg: last?.weightKg ?? defaultWeight,
      reps: last?.reps ?? 10,
      rir: 2,
      setType: 'allenante',
      completed: false,
      restSeconds: defaultRestSeconds,
    }));

    onUpdateDraft((prev) => ({
      ...prev,
      entries: [
        ...prev.entries,
        {
          exerciseId: ex.id,
          exerciseName: ex.name,
          primaryMuscle: ex.primaryMuscle,
          secondaryMuscles: ex.secondaryMuscles,
          resistanceProfile: ex.resistanceProfile,
          restSeconds: defaultRestSeconds,
          notes: '',
          sets: initialSets,
        },
      ],
    }));
    setPickerOpen(false);
    setPickerSearch('');
  };

  const updateSetField = <K extends keyof WorkoutSetLog>(
    entryIdx: number,
    setIdx: number,
    field: K,
    value: WorkoutSetLog[K]
  ) => {
    const targetEntry = draft.entries[entryIdx];
    const wasCompleted = targetEntry?.sets[setIdx]?.completed;

    onUpdateDraft((prev) => {
      const nextEntries = prev.entries.map((entry, eIdx) => {
        if (eIdx !== entryIdx) return entry;
        const nextSets = entry.sets.map((s, sIdx) =>
          sIdx === setIdx ? { ...s, [field]: value } : s
        );
        return { ...entry, sets: nextSets };
      });
      return { ...prev, entries: nextEntries };
    });

    if (field === 'completed' && value === true && !wasCompleted && targetEntry && autoRestTimer) {
      // Smart superset timer: skip auto-rest if immediately followed by another exercise in the same superset that still has pending sets
      const nextEntry = draft.entries[entryIdx + 1];
      const hasPendingSupersetPartner =
        Boolean(targetEntry.supersetGroup) &&
        nextEntry?.supersetGroup === targetEntry.supersetGroup &&
        nextEntry.sets.some((s) => !s.completed);

      if (!hasPendingSupersetPartner) {
        const localizedName =
          exerciseMap.get(targetEntry.exerciseId)?.name ?? targetEntry.exerciseName;
        onTriggerRestTimer(targetEntry.restSeconds || defaultRestSeconds, localizedName);
      }
    }
  };

  const addWarmupSetsToEntry = (entryIdx: number) => {
    onUpdateDraft((prev) => {
      const nextEntries = prev.entries.map((entry, idx) => {
        if (idx !== entryIdx) return entry;
        const workingWeightKg = getSuggestedWorkingWeightKg(entry);
        const warmups = generateWarmupSets(
          workingWeightKg,
          unit,
          Math.min(75, Math.max(45, entry.restSeconds || 60))
        );
        const merged = [...warmups, ...entry.sets].map((s, sIdx) => ({
          ...s,
          setNumber: sIdx + 1,
        }));
        return { ...entry, sets: merged };
      });
      return { ...prev, entries: nextEntries };
    });
  };

  const applyPlateWeightToEntry = (entryIdx: number, weightKg: number) => {
    onUpdateDraft((prev) => ({
      ...prev,
      entries: prev.entries.map((entry, idx) => {
        if (idx !== entryIdx) return entry;
        const targetIdx = entry.sets.findIndex(
          (s) => !s.completed && s.setType !== 'riscaldamento'
        );
        const fallbackIdx = entry.sets.length - 1;
        const applyIdx = targetIdx >= 0 ? targetIdx : fallbackIdx;
        if (applyIdx < 0) return entry;
        return {
          ...entry,
          sets: entry.sets.map((s, sIdx) =>
            sIdx === applyIdx ? { ...s, weightKg } : s
          ),
        };
      }),
    }));
  };

  const addSetToEntry = (entryIdx: number) => {
    onUpdateDraft((prev) => {
      const nextEntries = prev.entries.map((entry, idx) => {
        if (idx !== entryIdx) return entry;
        const last = entry.sets[entry.sets.length - 1];
        const ex = exerciseMap.get(entry.exerciseId);
        const fallbackWeight = ex?.equipment === 'Corpo Libero' ? 0 : 20;
        const nextSet: WorkoutSetLog = {
          setNumber: entry.sets.length + 1,
          weightKg: last?.weightKg ?? fallbackWeight,
          reps: last?.reps ?? 8,
          rir: last?.rir ?? 2,
          setType: 'allenante',
          completed: false,
          restSeconds: entry.restSeconds,
        };
        return { ...entry, sets: [...entry.sets, nextSet] };
      });
      return { ...prev, entries: nextEntries };
    });
  };

  const removeSetFromEntry = (entryIdx: number, setIdx: number) => {
    onUpdateDraft((prev) => {
      const nextEntries = prev.entries.map((entry, idx) => {
        if (idx !== entryIdx) return entry;
        const filtered = entry.sets
          .filter((_, i) => i !== setIdx)
          .map((s, i) => ({ ...s, setNumber: i + 1 }));
        return { ...entry, sets: filtered };
      });
      return { ...prev, entries: nextEntries };
    });
  };

  const moveEntry = (entryIdx: number, dir: -1 | 1) => {
    onUpdateDraft((prev) => {
      const targetIdx = entryIdx + dir;
      if (targetIdx < 0 || targetIdx >= prev.entries.length) return prev;
      const copy = [...prev.entries];
      const [moved] = copy.splice(entryIdx, 1);
      copy.splice(targetIdx, 0, moved);
      return { ...prev, entries: copy };
    });
  };

  const removeEntry = (entryIdx: number) => {
    onUpdateDraft((prev) => ({
      ...prev,
      entries: prev.entries.filter((_, idx) => idx !== entryIdx),
    }));
  };

  const executeSave = async () => {
    setConfirmZeroSave(false);
    setSaving(true);
    try {
      await onSaveSession();
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteAllAndSave = async () => {
    if (!draft) return;
    setSaving(true);
    setConfirmZeroSave(false);
    try {
      const completedDraft: ActiveSessionDraft = {
        ...draft,
        entries: draft.entries.map((en) => ({
          ...en,
          sets: en.sets.map((s) => (s.reps > 0 ? { ...s, completed: true } : s)),
        })),
      };
      onUpdateDraft(() => completedDraft);
      await onSaveSession(completedDraft);
    } finally {
      setSaving(false);
    }
  };

  const handleFinish = async () => {
    if (liveMetrics.workingSets === 0 && !confirmZeroSave) {
      setConfirmZeroSave(true);
      return;
    }
    await executeSave();
  };

  const completionPct =
    liveMetrics.totalSets > 0
      ? Math.round((liveMetrics.completedSets / liveMetrics.totalSets) * 100)
      : 0;

  return (
    <div className="space-y-6 pb-28">
      {/* Live Session Header & Telemetry Strip */}
      <div className="bg-surface border border-line rounded-2xl ferro-panel overflow-hidden">
        {/* Session Completion Progress Line */}
        <div className="h-1 w-full bg-elevated">
          <div
            className="h-full bg-accent transition-[width] duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex-1 min-w-0 space-y-2.5">
              <input
                type="text"
                maxLength={120}
                value={draft.title}
                onChange={(e) =>
                  onUpdateDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                aria-label={t('wrk_title')}
                className="w-full bg-transparent font-display text-2xl sm:text-4xl font-bold text-ink tracking-tight focus:outline-none focus:border-b focus:border-accent"
              />
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-accent-soft/60 border border-accent/25 font-mono-tabular font-semibold text-accent-text">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDuration(elapsedSeconds)}
                </span>
                <label className="inline-flex items-center gap-1.5">
                  <span className="hidden sm:inline">{t('wrk_mesocycle')}</span>
                  <select
                    value={draft.mesocycleId}
                    onChange={(e) =>
                      onUpdateDraft((prev) => ({ ...prev, mesocycleId: e.target.value }))
                    }
                    aria-label={t('wrk_mesocycle')}
                    className="ferro-input px-2 py-1 text-xs max-w-[155px] sm:max-w-none"
                  >
                    <option value="">{t('none')}</option>
                    {mesocycles.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <span>{t('wrk_cycle_week')}</span>
                  <NumericInput
                    min={1}
                    max={52}
                    fallback={1}
                    value={draft.cycleWeek}
                    onChange={(val) =>
                      onUpdateDraft((prev) => ({
                        ...prev,
                        cycleWeek: val,
                      }))
                    }
                    className="w-12 sm:w-14 ferro-input px-2 py-1 text-xs font-mono-tabular"
                  />
                </label>
                {onToggleAutoRestTimer && (
                  <button
                    type="button"
                    onClick={() => onToggleAutoRestTimer(!autoRestTimer)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                      autoRestTimer
                        ? 'bg-emerald-500/12 border-emerald-500/35 text-positive'
                        : 'bg-canvas border-line text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Timer className="w-3 h-3" />
                    {autoRestTimer ? t('wrk_auto_rest_on') : t('wrk_auto_rest_off')}
                  </button>
                )}
                {wakeLock.supported && (
                  <button
                    type="button"
                    onClick={wakeLock.toggle}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                      wakeLock.enabled && wakeLock.isLocked
                        ? 'bg-accent-soft border-accent/35 text-accent-text'
                        : 'bg-canvas border-line text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    {wakeLock.enabled && wakeLock.isLocked ? t('wake_lock_on') : t('wake_lock_off')}
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full lg:w-auto shrink-0">
              {!confirmDiscard ? (
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(true)}
                  className="ferro-btn-secondary px-3.5 py-2.5 text-xs text-ink-muted hover:text-danger hover:border-rose-500/35 whitespace-nowrap"
                >
                  {t('cancel')}
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onDiscardSession}
                    className="px-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    {t('wrk_confirm_discard')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    className="px-2.5 py-2 text-xs text-ink-muted hover:text-ink"
                  >
                    {t('no')}
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="ferro-btn-primary flex-1 lg:flex-initial inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 text-sm disabled:opacity-60 whitespace-nowrap"
              >
                <Save className="w-4 h-4" />
                {saving ? t('saving') : t('wrk_finish_save')}
              </button>
            </div>
          </div>

          {/* Inline warning when saving with 0 completed working sets */}
          {confirmZeroSave && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-accent-soft border border-accent/35 rounded-xl px-4 py-3 text-xs">
              <div className="flex items-start gap-2.5 text-ink">
                <AlertTriangle className="w-4 h-4 text-accent-text shrink-0 mt-0.5" />
                <span>{t('wrk_zero_sets_warn')}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmZeroSave(false)}
                  className="ferro-btn-secondary px-3 py-1.5 text-xs"
                >
                  {t('no')}
                </button>
                {liveMetrics.totalSets > 0 && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleCompleteAllAndSave}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#09090B] font-semibold transition-colors whitespace-nowrap"
                  >
                    {t('wrk_complete_all_save')}
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={executeSave}
                  className="ferro-btn-primary px-3 py-1.5 text-xs whitespace-nowrap"
                >
                  {t('wrk_save_empty_confirm')}
                </button>
              </div>
            </div>
          )}

          {/* 4-column live KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-line">
            <div>
              <div className="ferro-kicker">{t('wrk_kpi_working')}</div>
              <div className="font-display text-3xl font-bold text-ink tabular-nums mt-1 leading-none">
                {liveMetrics.workingSets}
              </div>
            </div>
            <div>
              <div className="ferro-kicker">{t('wrk_kpi_completion')}</div>
              <div className="font-display text-3xl font-bold text-positive tabular-nums mt-1 leading-none">
                {liveMetrics.completedSets}/{liveMetrics.totalSets}
              </div>
            </div>
            <div>
              <div className="ferro-kicker">{t('wrk_kpi_tonnage')}</div>
              <div className="font-display text-3xl font-bold text-accent-text tabular-nums mt-1 leading-none">
                {formatTonnage(liveMetrics.volumeKg, unit, locale)}
              </div>
            </div>
            <div>
              <div className="ferro-kicker">{t('wrk_kpi_rpe')}</div>
              <div className="flex items-center gap-2.5 mt-1.5">
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={draft.sessionRpe}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({
                      ...prev,
                      sessionRpe: Number(e.target.value),
                    }))
                  }
                  aria-label="RPE"
                  className="w-full accent-amber-500"
                />
                <span className="font-mono-tabular text-sm font-semibold text-ink w-8 text-right">
                  {draft.sessionRpe.toFixed(1)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Logged Exercises List */}
      <div className="space-y-5">
        {draft.entries.map((entry, entryIdx) => {
          const exMeta = exerciseMap.get(entry.exerciseId);
          const displayName = exMeta?.name ?? entry.exerciseName;
          const lastPerf = getLastExercisePerformance(pastWorkouts, entry.exerciseId);
          const baseline = prBaselines.get(entry.exerciseId);
          const supersetBorder = entry.supersetGroup
            ? SUPERSET_ACCENT[entry.supersetGroup] ?? 'border-amber-500/45'
            : 'border-line';
          const progHint = computeProgressionSuggestion(
            pastWorkouts,
            entry.exerciseId,
            exMeta?.equipment,
            locale
          );

          return (
            <div
              key={`${entry.exerciseId}-${entryIdx}`}
              className={`bg-surface border ${supersetBorder} rounded-2xl ferro-panel overflow-hidden`}
            >
              {/* Exercise header */}
              <div className="px-3.5 sm:px-5 py-3.5 sm:py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-ink leading-tight break-words">
                      {entryIdx + 1}. {displayName}
                    </h3>
                    {entry.supersetGroup && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent-soft border border-accent/35 text-[10px] font-mono font-semibold text-accent-text shrink-0">
                        <Link2 className="w-3 h-3" />
                        {t('wrk_superset_badge', { g: entry.supersetGroup })}
                      </span>
                    )}
                    {exMeta && (
                      <button
                        type="button"
                        onClick={() => setTechniqueModalExId(exMeta.id)}
                        aria-label={t('ex_col_action')}
                        className="p-1 text-ink-muted hover:text-accent-text transition-colors shrink-0"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                    <span className="text-ink font-medium">{tm(entry.primaryMuscle)}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        entry.resistanceProfile === 'allungamento'
                          ? 'text-info font-medium'
                          : entry.resistanceProfile === 'accorciamento'
                            ? 'text-accent-text font-medium'
                            : 'text-positive font-medium'
                      }
                    >
                      {trShort(entry.resistanceProfile)}
                    </span>
                    {lastPerf && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-ink-2">
                          {t('wrk_prev_short')} ({lastPerf.dateLabel}):{' '}
                          {formatWeight(lastPerf.weightKg, unit)} × {lastPerf.reps}
                        </span>
                      </>
                    )}
                  </div>
                  {progHint && (
                    <div
                      className={`inline-flex items-center gap-1.5 text-[11px] font-mono-tabular font-medium pt-0.5 ${
                        progHint.action === 'increase_weight'
                          ? 'text-positive'
                          : progHint.action === 'increase_reps'
                            ? 'text-accent-text'
                            : 'text-ink-muted'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {progHint.action === 'increase_weight'
                          ? t('prog_hint_up_weight', {
                              delta: formatWeight(progHint.deltaWeightKg, unit),
                              w: formatWeight(progHint.targetWeightKg, unit),
                              r: progHint.targetReps,
                            })
                          : progHint.action === 'increase_reps'
                            ? t('prog_hint_up_reps', {
                                r: progHint.targetReps,
                                w: formatWeight(progHint.targetWeightKg, unit),
                              })
                            : t('prog_hint_hold', {
                                w: formatWeight(progHint.targetWeightKg, unit),
                                r: progHint.targetReps,
                              })}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 shrink-0">
                  <select
                    aria-label={t('wrk_superset_label')}
                    value={entry.supersetGroup || ''}
                    onChange={(e) => {
                      const val = e.target.value || undefined;
                      onUpdateDraft((prev) => ({
                        ...prev,
                        entries: prev.entries.map((en, i) =>
                          i === entryIdx ? { ...en, supersetGroup: val } : en
                        ),
                      }));
                    }}
                    className="h-9 ferro-input px-2 text-xs text-ink-2"
                  >
                    {SUPERSET_GROUPS.map((g) => (
                      <option key={g || 'none'} value={g}>
                        {g ? t('wrk_superset_badge', { g }) : t('wrk_superset_none')}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setPlateCalcTarget({
                        entryIdx,
                        weightKg: getSuggestedWorkingWeightKg(entry),
                      })
                    }
                    className="h-9 ferro-btn-secondary inline-flex items-center gap-1 px-2.5 text-xs whitespace-nowrap"
                  >
                    <Disc3 className="w-3.5 h-3.5 text-accent-text" />
                    {t('wrk_plate_calc_btn')}
                  </button>
                  {draft.entries.length > 1 && (
                    <div className="h-9 inline-flex items-center rounded-xl border border-line bg-canvas overflow-hidden">
                      <button
                        type="button"
                        disabled={entryIdx === 0}
                        onClick={() => moveEntry(entryIdx, -1)}
                        aria-label={t('move_up')}
                        className="h-full px-2 text-ink-muted hover:text-ink disabled:opacity-30 transition-colors"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={entryIdx === draft.entries.length - 1}
                        onClick={() => moveEntry(entryIdx, 1)}
                        aria-label={t('move_down')}
                        className="h-full px-2 text-ink-muted hover:text-ink disabled:opacity-30 transition-colors border-l border-line"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="h-9 inline-flex items-center gap-1.5 bg-canvas border border-line rounded-xl px-2.5 text-xs">
                    <Timer className="w-3.5 h-3.5 text-accent-text shrink-0" />
                    <NumericInput
                      min={15}
                      max={600}
                      fallback={defaultRestSeconds}
                      value={entry.restSeconds}
                      onChange={(sec) =>
                        onUpdateDraft((prev) => ({
                          ...prev,
                          entries: prev.entries.map((en, i) =>
                            i === entryIdx
                              ? {
                                  ...en,
                                  restSeconds: sec,
                                  sets: en.sets.map((s) =>
                                    s.completed ? s : { ...s, restSeconds: sec }
                                  ),
                                }
                              : en
                          ),
                        }))
                      }
                      ariaLabel={t('tpl_rest_s')}
                      className="w-10 sm:w-12 bg-transparent font-mono-tabular text-ink text-right focus:outline-none"
                    />
                    <span className="text-ink-muted">s</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onTriggerRestTimer(
                        Math.max(15, entry.restSeconds || defaultRestSeconds),
                        displayName
                      )
                    }
                    className="h-9 ferro-btn-secondary px-2.5 text-xs text-accent-text whitespace-nowrap"
                  >
                    {t('wrk_start_timer')}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeEntry(entryIdx)}
                    aria-label={t('delete')}
                    className="h-9 w-9 inline-flex items-center justify-center text-ink-muted hover:text-danger rounded-xl hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Set Logging Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line text-[10px] sm:text-[11px] font-medium text-ink-muted">
                      <th className="py-2.5 pl-2.5 sm:pl-5 pr-1 sm:pr-1.5 w-6 sm:w-8">{t('wrk_col_set')}</th>
                      <th className="py-2.5 px-1 sm:px-2 w-[74px] sm:w-28">{t('wrk_col_type')}</th>
                      <th className="py-2.5 px-1 sm:px-2 w-[62px] sm:w-28 whitespace-nowrap">
                        {t('wrk_col_load')} ({unit})
                      </th>
                      <th className="py-2.5 px-1 sm:px-2 w-[50px] sm:w-24">{t('wrk_col_reps')}</th>
                      <th className="py-2.5 px-1 sm:px-2 w-[46px] sm:w-24">{t('wrk_col_rir')}</th>
                      <th className="hidden sm:table-cell py-2.5 px-2 w-24 text-right">
                        {t('wrk_col_e1rm')}
                      </th>
                      <th className="py-2.5 pl-1 pr-2.5 sm:pr-5 w-[64px] sm:w-24 text-right">
                        {t('wrk_col_done')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {entry.sets.map((set, setIdx) => {
                      const e1rm =
                        set.setType === 'riscaldamento'
                          ? 0
                          : estimateE1RM(set.weightKg, set.reps);
                      const prBadges = detectSetPrBadges(set, baseline);
                      const displayWeight = kgToDisplay(set.weightKg, unit);
                      return (
                        <tr
                          key={setIdx}
                          className={`transition-colors ${
                            set.completed ? 'bg-emerald-500/[0.06]' : ''
                          }`}
                        >
                          <td className="py-2 sm:py-2.5 pl-2.5 sm:pl-5 pr-1 sm:pr-1.5 font-mono-tabular text-xs font-medium text-ink-muted align-middle">
                            <div>{set.setNumber}</div>
                            {prBadges.length > 0 && (
                              <span className="sm:hidden inline-flex items-center text-[8px] font-bold text-accent-text mt-0.5">
                                PR
                              </span>
                            )}
                          </td>
                          <td className="py-2 sm:py-2.5 px-1 sm:px-2 align-middle">
                            <select
                              value={set.setType}
                              onChange={(e) =>
                                updateSetField(
                                  entryIdx,
                                  setIdx,
                                  'setType',
                                  e.target.value as SetType
                                )
                              }
                              aria-label={t('wrk_col_type')}
                              className={`w-[72px] sm:w-auto ferro-input px-1 sm:px-2 py-1.5 text-[11px] sm:text-xs ${
                                set.setType === 'riscaldamento'
                                  ? 'text-ink-muted'
                                  : set.setType === 'allenante'
                                    ? 'text-ink'
                                    : set.setType === 'cedimento'
                                      ? 'text-danger font-medium'
                                      : 'text-accent-text font-medium'
                              }`}
                            >
                              {SET_TYPES.map((st) => (
                                <option key={st} value={st}>
                                  {tSet(st)}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 sm:py-2.5 px-1 sm:px-2 align-middle">
                            <NumericInput
                              decimal
                              min={0}
                              max={unit === 'lb' ? 1320 : 600}
                              fallback={0}
                              value={displayWeight}
                              onChange={(val) =>
                                updateSetField(
                                  entryIdx,
                                  setIdx,
                                  'weightKg',
                                  displayToKg(val, unit)
                                )
                              }
                              ariaLabel={t('wrk_col_load')}
                              className="w-[58px] sm:w-24 ferro-input px-1.5 sm:px-2.5 py-1.5 font-mono-tabular text-xs sm:text-sm"
                            />
                          </td>
                          <td className="py-2 sm:py-2.5 px-1 sm:px-2 align-middle">
                            <NumericInput
                              min={0}
                              max={200}
                              fallback={0}
                              value={set.reps}
                              onChange={(val) => updateSetField(entryIdx, setIdx, 'reps', val)}
                              ariaLabel={t('wrk_col_reps')}
                              className="w-[46px] sm:w-20 ferro-input px-1.5 sm:px-2.5 py-1.5 font-mono-tabular text-xs sm:text-sm"
                            />
                          </td>
                          <td className="py-2 sm:py-2.5 px-1 sm:px-2 align-middle">
                            <NumericInput
                              decimal
                              min={0}
                              max={6}
                              fallback={0}
                              value={set.rir}
                              onChange={(val) => updateSetField(entryIdx, setIdx, 'rir', val)}
                              ariaLabel={t('wrk_col_rir')}
                              className="w-[42px] sm:w-16 ferro-input px-1 sm:px-2 py-1.5 font-mono-tabular text-xs sm:text-sm"
                            />
                          </td>
                          <td className="hidden sm:table-cell py-2.5 px-2 text-right font-mono-tabular text-xs text-ink-muted whitespace-nowrap align-middle">
                            <div>{e1rm > 0 ? formatWeight(e1rm, unit) : '—'}</div>
                            {prBadges.length > 0 && (
                              <div className="mt-0.5 flex items-center justify-end gap-1 flex-wrap">
                                {prBadges.map((b) => (
                                  <span
                                    key={b}
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-accent-soft text-accent-text border border-accent/40 text-[9px] font-bold"
                                  >
                                    <Award className="w-2.5 h-2.5" />
                                    {formatPrBadgeLabel(b)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-2 sm:py-2.5 pl-1 pr-2.5 sm:pr-5 text-right align-middle">
                            <div className="inline-flex items-center justify-end gap-1 sm:gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateSetField(entryIdx, setIdx, 'completed', !set.completed)
                                }
                                aria-label={t('wrk_col_done')}
                                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-all active:scale-95 ${
                                  set.completed
                                    ? 'bg-emerald-500 text-[#09090B]'
                                    : 'bg-elevated text-ink-muted hover:text-ink border border-line'
                                }`}
                              >
                                <Check className="w-4 h-4 stroke-[2.5]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeSetFromEntry(entryIdx, setIdx)}
                                aria-label={t('delete')}
                                className="p-1 sm:p-1.5 text-ink-muted hover:text-danger transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Exercise footer: Add set + Auto Warm-up + technical note */}
              <div className="px-4 sm:px-5 py-3 bg-surface-alt border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => addSetToEntry(entryIdx)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text hover:opacity-80 transition-opacity whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('wrk_add_set')}
                  </button>
                  <button
                    type="button"
                    onClick={() => addWarmupSetsToEntry(entryIdx)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-info hover:opacity-80 transition-opacity whitespace-nowrap"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    {t('wrk_warmup_btn')}
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={200}
                  value={entry.notes}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({
                      ...prev,
                      entries: prev.entries.map((en, i) =>
                        i === entryIdx ? { ...en, notes: e.target.value } : en
                      ),
                    }))
                  }
                  placeholder={t('wrk_ex_note_placeholder')}
                  className="flex-1 max-w-md bg-transparent text-xs text-ink-2 placeholder:text-ink-muted/70 focus:outline-none sm:text-right"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Exercise Trigger */}
      <button
        type="button"
        onClick={() => setPickerOpen(true)}
        className="w-full py-3.5 rounded-2xl border border-dashed border-line-strong hover:border-accent/55 hover:bg-accent-soft text-sm font-semibold text-ink-2 hover:text-accent-text flex items-center justify-center gap-2 transition-colors"
      >
        <Plus className="w-4 h-4" />
        {t('wrk_add_exercise')}
      </button>

      {/* Dedicated Session Notes Section */}
      <div className="bg-surface border border-line rounded-2xl ferro-panel p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-ink font-semibold text-sm">
            <StickyNote className="w-4 h-4 text-accent-text" />
            <span>{t('wrk_notes_title')}</span>
          </div>
          <span className="font-mono-tabular text-xs text-ink-muted">
            {draft.notes.length}/2000
          </span>
        </div>
        <textarea
          rows={4}
          maxLength={2000}
          value={draft.notes}
          onChange={(e) =>
            onUpdateDraft((prev) => ({ ...prev, notes: e.target.value }))
          }
          placeholder={t('wrk_notes_placeholder')}
          className="ferro-input w-full px-3.5 py-2.5 text-sm"
        />
      </div>

      {/* Exercise Picker Modal */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[82vh] flex flex-col bg-surface border border-line-strong rounded-2xl ferro-panel-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-line flex items-center justify-between gap-3">
              <h3 className="font-display text-2xl font-bold text-ink tracking-tight">
                {t('wrk_pick_exercise')}
              </h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-elevated transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b border-line space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder={t('wrk_pick_placeholder')}
                  className="ferro-input w-full pl-10 pr-8 py-2.5 text-sm"
                />
                {pickerSearch && (
                  <button
                    type="button"
                    onClick={() => setPickerSearch('')}
                    aria-label={t('close')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {places.length > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setPickerFilterByPlace((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                      pickerFilterByPlace
                        ? 'bg-emerald-500/12 text-positive border-emerald-500/35'
                        : 'bg-canvas text-ink-muted border-line hover:text-ink'
                    }`}
                  >
                    {pickerFilterByPlace ? t('place_filter_active') : t('place_show_all')}
                  </button>
                  <span className="font-mono-tabular text-[11px] text-ink-muted">
                    {filteredPicker.length}
                  </span>
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-line">
              {filteredPicker.length === 0 ? (
                <div className="p-8 text-center text-xs text-ink-muted">
                  {t('ex_no_results')}
                </div>
              ) : (
                filteredPicker.map((ex) => {
                  const alreadyAdded = addedExerciseIds.has(ex.id);
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => addExerciseToWorkout(ex)}
                      className="w-full text-left px-4 py-3 hover:bg-elevated/60 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-ink truncate">{ex.name}</span>
                          {alreadyAdded && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/12 text-positive shrink-0">
                              {t('wrk_added_badge')}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-ink-muted mt-0.5">
                          {tm(ex.primaryMuscle)} · {te(ex.equipment)} ·{' '}
                          {trShort(ex.resistanceProfile)}
                        </div>
                      </div>
                      <Plus className="w-4 h-4 text-accent-text shrink-0" />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Technique & 3D Mannequin Reference Modal */}
      {techniqueModalEx && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setTechniqueModalExId(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface border border-line-strong rounded-2xl ferro-panel-lg p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3.5">
              <div>
                <h3 className="font-display text-2xl font-bold text-ink tracking-tight">
                  {techniqueModalEx.name}
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  {tm(techniqueModalEx.primaryMuscle)} · {te(techniqueModalEx.equipment)} ·{' '}
                  {trShort(techniqueModalEx.resistanceProfile)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTechniqueModalExId(null)}
                aria-label={t('close')}
                className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-elevated transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <Exercise3DViewer exercise={techniqueModalEx} compact />
            <div className="space-y-4">
              <ExerciseTechniqueCards exercise={techniqueModalEx} compact />
              <ExerciseMistakesSection mistakes={techniqueModalEx.commonMistakes} compact />
            </div>
          </div>
        </div>
      )}
      {/* Plate Calculator Modal */}
      <PlateCalculatorModal
        open={Boolean(plateCalcTarget)}
        initialWeightKg={plateCalcTarget?.weightKg ?? 60}
        unit={unit}
        onClose={() => setPlateCalcTarget(null)}
        onApplyWeightKg={
          plateCalcTarget
            ? (kg) => applyPlateWeightToEntry(plateCalcTarget.entryIdx, kg)
            : undefined
        }
      />
    </div>
  );
};
