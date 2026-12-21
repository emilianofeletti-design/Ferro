import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Edit3,
  Play,
  Plus,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type {
  Exercise,
  WeeklyProgram,
  WeeklyProgramDay,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/gym';
import { estimateE1RM, resolveSessionCycleWeeks } from '../utils/analytics';
import { NumericInput } from './NumericInput';

interface ProgramViewProps {
  programs: WeeklyProgram[];
  templates: WorkoutTemplate[];
  workouts: WorkoutSession[];
  exercises: Exercise[];
  onSaveProgram: (
    data: Omit<WeeklyProgram, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onAdvanceWeek: (program: WeeklyProgram) => Promise<void>;
  onDeleteProgram: (programId: string) => Promise<void>;
  onStartTemplate: (template: WorkoutTemplate, program?: WeeklyProgram) => void;
  onNavigateToTemplates?: () => void;
}

const DEFAULT_DAYS: WeeklyProgramDay[] = [
  { dayIndex: 0, dayName: 'Lunedì', templateId: '', templateName: '', isRestDay: true, focusNote: '' },
  { dayIndex: 1, dayName: 'Martedì', templateId: '', templateName: '', isRestDay: true, focusNote: '' },
  { dayIndex: 2, dayName: 'Mercoledì', templateId: '', templateName: '', isRestDay: true, focusNote: '' },
  { dayIndex: 3, dayName: 'Giovedì', templateId: '', templateName: '', isRestDay: true, focusNote: '' },
  { dayIndex: 4, dayName: 'Venerdì', templateId: '', templateName: '', isRestDay: true, focusNote: '' },
  { dayIndex: 5, dayName: 'Sabato', templateId: '', templateName: '', isRestDay: true, focusNote: '' },
  { dayIndex: 6, dayName: 'Domenica', templateId: '', templateName: '', isRestDay: true, focusNote: '' },
];

export const ProgramView: React.FC<ProgramViewProps> = ({
  programs,
  templates,
  workouts,
  exercises,
  onSaveProgram,
  onAdvanceWeek,
  onDeleteProgram,
  onStartTemplate,
  onNavigateToTemplates,
}) => {
  const { t, tDay } = useI18n();
  const [selectedId, setSelectedId] = useState<string>('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [cycleWeeks, setCycleWeeks] = useState(6);
  const [currentWeek, setCurrentWeek] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [days, setDays] = useState<WeeklyProgramDay[]>(DEFAULT_DAYS);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const templateMap = useMemo(
    () => new Map(templates.map((tpl) => [tpl.id, tpl])),
    [templates]
  );

  const activeProgram = useMemo(() => {
    if (selectedId) {
      const found = programs.find((p) => p.id === selectedId);
      if (found) return found;
    }
    return programs.find((p) => p.isActive) || programs[0] || null;
  }, [programs, selectedId]);

  useEffect(() => {
    setConfirmDeleteId(null);
  }, [activeProgram?.id]);

  useEffect(() => {
    if (!editorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditorOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorOpen]);

  const todayIdx = (new Date().getDay() + 6) % 7;

  // Cycle load progression table for exercises logged inside the selected program
  const cycleProgression = useMemo(() => {
    if (!activeProgram) return [];
    const assignedTemplateIds = new Set(
      activeProgram.days
        .filter((d) => !d.isRestDay && Boolean(d.templateId))
        .map((d) => d.templateId)
    );

    const programSessions = workouts.filter(
      (w) =>
        w.programId === activeProgram.id ||
        (!w.programId && Boolean(w.templateId) && assignedTemplateIds.has(w.templateId))
    );

    const effectiveWeekBySession = resolveSessionCycleWeeks(
      programSessions,
      Math.max(activeProgram.cycleWeeks, 52)
    );

    const exMap = new Map<
      string,
      {
        exerciseName: string;
        byWeek: Map<number, { weightKg: number; reps: number; e1rm: number; score: number }>;
      }
    >();

    for (const sess of programSessions) {
      const wk = effectiveWeekBySession.get(sess.id) ?? Math.max(1, sess.cycleWeek || 1);
      for (const entry of sess.entries) {
        const workingSets = entry.sets.filter(
          (s) => s.completed && s.setType !== 'riscaldamento' && s.reps > 0
        );
        if (workingSets.length === 0) continue;

        let bestSet = workingSets[0];
        let bestE1rm = estimateE1RM(bestSet.weightKg, bestSet.reps);
        let bestScore = bestE1rm > 0 ? bestE1rm : bestSet.reps * 0.01;

        for (let i = 1; i < workingSets.length; i += 1) {
          const s = workingSets[i];
          const e1rm = estimateE1RM(s.weightKg, s.reps);
          const score = e1rm > 0 ? e1rm : s.reps * 0.01;
          if (score > bestScore) {
            bestSet = s;
            bestE1rm = e1rm;
            bestScore = score;
          }
        }

        const rec = exMap.get(entry.exerciseId) ?? {
          exerciseName: exerciseMap.get(entry.exerciseId)?.name ?? entry.exerciseName,
          byWeek: new Map(),
        };
        const prev = rec.byWeek.get(wk);
        if (!prev || bestScore > prev.score) {
          rec.byWeek.set(wk, {
            weightKg: bestSet.weightKg,
            reps: bestSet.reps,
            e1rm: bestE1rm,
            score: bestScore,
          });
        }
        exMap.set(entry.exerciseId, rec);
      }
    }

    return Array.from(exMap.entries())
      .map(([exerciseId, val]) => {
        const weeks = Array.from(val.byWeek.entries()).sort((a, b) => a[0] - b[0]);
        const first = weeks[0]?.[1];
        const latest = weeks[weeks.length - 1]?.[1];
        const hasComparableE1rm =
          weeks.length >= 2 && first && latest && (first.e1rm > 0 || latest.e1rm > 0);
        const deltaE1rm = hasComparableE1rm
          ? Math.round((latest.e1rm - first.e1rm) * 10) / 10
          : null;
        return {
          exerciseId,
          exerciseName: val.exerciseName,
          weeks,
          latest,
          deltaE1rm,
        };
      })
      .sort((a, b) => b.weeks.length - a.weeks.length)
      .slice(0, 8);
  }, [activeProgram, workouts, exerciseMap]);

  const openCreate = () => {
    setEditingId(undefined);
    setName('');
    setDescription('');
    setCycleWeeks(6);
    setCurrentWeek(1);
    setIsActive(true);
    setDays(DEFAULT_DAYS.map((d) => ({ ...d })));
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (prog: WeeklyProgram) => {
    setEditingId(prog.id);
    setName(prog.name);
    setDescription(prog.description);
    setCycleWeeks(prog.cycleWeeks);
    setCurrentWeek(prog.currentWeek);
    setIsActive(prog.isActive);
    setDays(
      DEFAULT_DAYS.map((def, i) => ({
        ...def,
        ...(prog.days[i] || {}),
        dayIndex: i,
        dayName: def.dayName,
      }))
    );
    setFormError(null);
    setEditorOpen(true);
  };

  const handleDayTemplateChange = (dayIndex: number, templateId: string) => {
    const tpl = templateMap.get(templateId);
    setDays((prev) =>
      prev.map((d) =>
        d.dayIndex === dayIndex
          ? {
              ...d,
              templateId,
              templateName: tpl?.name || '',
              isRestDay: !templateId,
            }
          : d
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError(t('prg_err_name'));
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const safeWeeks = Math.max(1, Math.min(52, Math.round(cycleWeeks || 4)));
      const safeCurrent = Math.max(1, Math.min(safeWeeks, Math.round(currentWeek || 1)));
      await onSaveProgram(
        {
          name: name.trim(),
          description: description.trim(),
          cycleWeeks: safeWeeks,
          currentWeek: safeCurrent,
          isActive,
          days,
        },
        editingId
      );
      setEditorOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const activeSessionDaysCount = activeProgram
    ? activeProgram.days.filter((d) => !d.isRestDay && Boolean(templateMap.get(d.templateId)))
        .length
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl font-bold text-ink tracking-tight">
            {t('prg_title')}
          </h1>
          <p className="text-sm text-ink-muted">{t('prg_sub')}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {t('prg_new_btn')}
        </button>
      </div>

      {/* Program selector bar if multiple */}
      {programs.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {programs.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeProgram?.id === p.id
                  ? 'bg-elevated text-ink border border-amber-500/45'
                  : 'bg-surface text-ink-muted hover:text-ink border border-line'
              }`}
            >
              <span>{p.name}</span>
              {p.isActive && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300">
                  {t('prg_active_badge')}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {!activeProgram ? (
        <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-4">
          <Calendar className="w-10 h-10 text-amber-400 mx-auto" />
          <h2 className="font-display text-2xl font-bold text-ink">{t('prg_empty_title')}</h2>
          <p className="text-sm text-ink-muted max-w-md mx-auto">{t('prg_empty_desc')}</p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t('prg_create_btn')}
          </button>
        </div>
      ) : (
        <>
          {/* Active Program Summary Header */}
          <div className="bg-surface border border-line rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span className="text-amber-400 font-semibold">
                  {t('prg_week_of', {
                    cur: activeProgram.currentWeek,
                    tot: activeProgram.cycleWeeks,
                  })}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {activeSessionDaysCount} {t('prg_sessions_per_week')}
                </span>
                {activeProgram.isActive && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-400 font-medium">{t('prg_active_badge')}</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-3xl font-bold text-ink">
                {activeProgram.name}
              </h2>
              {activeProgram.description && (
                <p className="text-sm text-ink-muted">{activeProgram.description}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onAdvanceWeek(activeProgram)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-elevated hover:bg-elevated-hover border border-line text-xs font-semibold text-ink transition-colors whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5 text-amber-400" />
                {activeProgram.currentWeek >= activeProgram.cycleWeeks
                  ? t('prg_restart_cycle')
                  : `${t('prg_advance_week')} ${activeProgram.currentWeek + 1}`}
              </button>
              <button
                type="button"
                onClick={() => openEdit(activeProgram)}
                className="p-2 rounded-lg bg-elevated hover:bg-elevated-hover text-ink-2 hover:text-ink transition-colors"
                aria-label={t('edit')}
              >
                <Edit3 className="w-4 h-4" />
              </button>
              {confirmDeleteId === activeProgram.id ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const idToDelete = activeProgram.id;
                      setConfirmDeleteId(null);
                      setSelectedId('');
                      await onDeleteProgram(idToDelete);
                    }}
                    className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    {t('confirm_delete')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2 py-2 text-xs text-ink-muted hover:text-ink"
                  >
                    {t('no')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(activeProgram.id)}
                  className="p-2 rounded-lg bg-elevated hover:bg-rose-500/20 text-ink-muted hover:text-rose-400 transition-colors"
                  aria-label={t('delete')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 7-Day Weekly Cyclical Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {activeProgram.days.map((day) => {
              const isToday = day.dayIndex === todayIdx;
              const linkedTpl = day.templateId ? templateMap.get(day.templateId) : undefined;

              return (
                <div
                  key={day.dayIndex}
                  className={`rounded-xl p-4 flex flex-col justify-between gap-4 border transition-colors ${
                    isToday
                      ? 'bg-elevated border-amber-500/50'
                      : 'bg-surface border-line'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`font-semibold ${
                          isToday ? 'text-amber-400' : 'text-ink-muted'
                        }`}
                      >
                        {tDay(day.dayIndex)}
                      </span>
                      {isToday && (
                        <span className="font-mono-tabular text-[11px] text-amber-700 dark:text-amber-300">
                          {t('today')}
                        </span>
                      )}
                    </div>

                    {day.isRestDay || !linkedTpl ? (
                      <div className="space-y-1 pt-1">
                        <p className="text-sm font-medium text-ink-muted">{t('rest_day')}</p>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {day.focusNote || t('prg_rest_default')}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1.5 pt-1">
                        <h3 className="text-sm font-semibold text-ink leading-snug">
                          {linkedTpl.name}
                        </h3>
                        <p className="font-mono-tabular text-[11px] text-ink-muted">
                          {linkedTpl.items.length} {t('exercises_unit')} · ~
                          {linkedTpl.estimatedMinutes}m
                        </p>
                        {day.focusNote && (
                          <p className="text-xs text-ink-muted leading-relaxed">
                            {day.focusNote}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {!day.isRestDay && linkedTpl && (
                    <button
                      type="button"
                      onClick={() => onStartTemplate(linkedTpl, activeProgram)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                        isToday
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-elevated hover:bg-elevated-hover text-ink'
                      }`}
                    >
                      <Play className="w-3 h-3 fill-current" />
                      {t('prg_start_btn')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Cycle Load Progression Table */}
          <div className="bg-surface border border-line rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <div>
                <h3 className="font-display text-2xl font-bold text-ink">
                  {t('prg_prog_title')}
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">{t('prg_prog_sub')}</p>
              </div>
              <span className="font-mono-tabular text-xs text-ink-muted">
                {activeProgram.cycleWeeks} {t('weeks_unit')}
              </span>
            </div>

            {cycleProgression.length === 0 ? (
              <div className="p-8 text-center text-sm text-ink-muted">{t('prg_prog_empty')}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line text-xs font-medium text-ink-muted">
                      <th className="py-3 px-5">{t('prg_col_ex')}</th>
                      <th className="py-3 px-4">{t('prg_col_trend')}</th>
                      <th className="py-3 px-4 text-right">{t('prg_col_top')}</th>
                      <th className="py-3 px-5 text-right">{t('prg_col_delta')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-sm">
                    {cycleProgression.map((row) => (
                      <tr key={row.exerciseId} className="hover:bg-elevated/60">
                        <td className="py-3.5 px-5 font-medium text-ink">
                          {row.exerciseName}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-ink-2">
                            {row.weeks.map(([wk, val], idx) => (
                              <React.Fragment key={wk}>
                                <span>
                                  <span className="text-slate-500">
                                    {t('week_short')} {wk}:
                                  </span>{' '}
                                  {val.weightKg}kg×{val.reps}
                                </span>
                                {idx < row.weeks.length - 1 && (
                                  <ArrowRight className="w-3 h-3 text-slate-600" />
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-tabular text-ink whitespace-nowrap">
                          {row.latest ? `${row.latest.weightKg} kg × ${row.latest.reps}` : '—'}
                        </td>
                        <td
                          className={`py-3.5 px-5 text-right font-mono-tabular font-semibold whitespace-nowrap ${
                            row.deltaE1rm === null
                              ? 'text-slate-500'
                              : row.deltaE1rm > 0
                                ? 'text-emerald-400'
                                : row.deltaE1rm < 0
                                  ? 'text-rose-400'
                                  : 'text-ink-muted'
                          }`}
                        >
                          {row.deltaE1rm === null
                            ? '—'
                            : row.deltaE1rm > 0
                              ? `+${row.deltaE1rm} kg`
                              : `${row.deltaE1rm} kg`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Create/Edit Program Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            noValidate
            onSubmit={handleSubmit}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface border border-line-strong rounded-xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-2xl font-bold text-ink">
                {editingId ? t('prg_modal_edit') : t('prg_modal_new')}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label={t('close')}
                className="p-1.5 text-ink-muted hover:text-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {templates.length === 0 && (
              <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
                <span>{t('prg_no_templates_warn')}</span>
                {onNavigateToTemplates && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditorOpen(false);
                      onNavigateToTemplates();
                    }}
                    className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold whitespace-nowrap shrink-0"
                  >
                    {t('prg_go_templates')}
                  </button>
                )}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-medium text-ink-2">{t('prg_name_label')}</label>
                <input
                  type="text"
                  maxLength={100}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError && e.target.value.trim()) setFormError(null);
                  }}
                  placeholder="Upper / Lower 4x..."
                  className="w-full px-3.5 py-2 bg-canvas border border-line rounded-lg text-sm text-ink focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-2">
                  {t('prg_weeks_label')}
                </label>
                <NumericInput
                  min={1}
                  max={52}
                  fallback={4}
                  value={cycleWeeks}
                  onChange={(next) => {
                    setCycleWeeks(next);
                    if (next > 0 && currentWeek > next) {
                      setCurrentWeek(next);
                    }
                  }}
                  className="w-full px-3.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-sm text-ink focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-2">
                  {t('prg_cur_week_label')}
                </label>
                <NumericInput
                  min={1}
                  max={Math.max(1, cycleWeeks)}
                  fallback={1}
                  value={currentWeek}
                  onChange={setCurrentWeek}
                  className="w-full px-3.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-sm text-ink focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-medium text-ink-2">{t('prg_desc_label')}</label>
                <input
                  type="text"
                  maxLength={500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 bg-canvas border border-line rounded-lg text-sm text-ink"
                />
              </div>
            </div>

            {formError && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-ink">{t('prg_days_label')}</p>
              {days.map((d) => (
                <div
                  key={d.dayIndex}
                  className="grid sm:grid-cols-12 gap-2.5 items-center bg-canvas border border-line rounded-lg p-3"
                >
                  <div className="sm:col-span-3 text-xs font-semibold text-ink">
                    {tDay(d.dayIndex)}
                  </div>
                  <div className="sm:col-span-5">
                    <select
                      value={d.templateId}
                      onChange={(e) => handleDayTemplateChange(d.dayIndex, e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-surface border border-line rounded text-xs text-ink focus:outline-none focus:border-amber-500"
                    >
                      <option value="">{t('prg_rest_option')}</option>
                      {templates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      maxLength={80}
                      value={d.focusNote}
                      onChange={(e) =>
                        setDays((prev) =>
                          prev.map((item) =>
                            item.dayIndex === d.dayIndex
                              ? { ...item, focusNote: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder={t('prg_focus_placeholder')}
                      className="w-full px-2.5 py-1.5 bg-surface border border-line rounded text-xs text-ink-2"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-line">
              <label className="inline-flex items-center gap-2 text-xs text-ink-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-amber-500"
                />
                {t('prg_set_active')}
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 text-sm text-ink-muted hover:text-ink"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors disabled:opacity-60"
                >
                  {saving ? t('saving') : t('prg_save_btn')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
