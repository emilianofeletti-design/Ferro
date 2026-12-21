import React, { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  Bar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, CheckCircle2, Edit3, Lock, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import headerPlatesImg from '../assets/images/periodization_plates_1797771162014.jpg';
import { DEFAULT_MUSCLE_LANDMARKS, MUSCLE_GROUPS } from '../data/exercises';
import { useI18n } from '../i18n/I18nContext';
import type { Language } from '../i18n/translations';
import type {
  Exercise,
  Mesocycle,
  MesocycleStatus,
  MesocycleWeekPlan,
  MuscleVolumeTarget,
  PeriodizationModel,
  WorkoutSession,
} from '../types/gym';
import { computeMuscleRecovery, resolveSessionCycleWeeks } from '../utils/analytics';
import { NumericInput } from './NumericInput';

interface PeriodizationViewProps {
  mesocycles: Mesocycle[];
  workouts: WorkoutSession[];
  exercises: Exercise[];
  onSaveMesocycle: (
    data: Omit<Mesocycle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteMesocycle: (mesocycleId: string) => Promise<void>;
}

const PERIODIZATION_MODELS: PeriodizationModel[] = [
  'rampa_volume',
  'lineare',
  'ondulata',
  'blocchi',
];

const STATUS_COLOR: Record<MesocycleStatus, string> = {
  active: 'text-emerald-400',
  planned: 'text-sky-400',
  completed: 'text-ink-muted',
};

const PHASE_COPY: Record<
  Language,
  {
    deloadPhase: string;
    deloadFocus: string;
    introMev: string;
    accumMav: string;
    overloadMrv: string;
    rampEarlyFocus: string;
    rampLateFocus: string;
    linHyp: string;
    linStr: string;
    linFocus: string;
    waveInt: string;
    waveVol: string;
    waveIntFocus: string;
    waveVolFocus: string;
    blkAccum: string;
    blkTrans: string;
    blkPeak: string;
    blkAccumFocus: string;
    blkPeakFocus: string;
    defaultGoal: string;
    namePlaceholder: string;
    notesPlaceholder: string;
  }
> = {
  it: {
    deloadPhase: 'Deload / Scarico',
    deloadFocus: 'Dissipazione fatica sistemica e supercompensazione',
    introMev: 'Introduzione (MEV)',
    accumMav: 'Accumulo (MAV)',
    overloadMrv: 'Sovraccarico (MRV)',
    rampEarlyFocus: 'Progressione tecnica e aggiunta +1 serie sui distretti prioritari',
    rampLateFocus: 'Prossimità al cedimento e picco di volume tollerabile',
    linHyp: 'Ipertrofia Base',
    linStr: 'Intensificazione Forza',
    linFocus: 'Riduzione graduale ripetizioni con incremento progressivo %1RM',
    waveInt: 'Onda Intensità',
    waveVol: 'Onda Volume',
    waveIntFocus: 'Carichi pesanti (4-6 rip) per adattamenti neurali',
    waveVolFocus: 'Volume metabolico (8-12 rip) per stimolo ipertrofico',
    blkAccum: 'Blocco Accumulo',
    blkTrans: 'Blocco Trasformazione',
    blkPeak: 'Blocco Picco',
    blkAccumFocus: 'Alto volume strutturale e capacità di lavoro',
    blkPeakFocus: 'Conversione del volume in forza specifica',
    defaultGoal: 'Ipertrofia & Sovraccarico Progressivo',
    namePlaceholder: 'Es. Blocco Accumulo Primavera — 6 Settimane',
    notesPlaceholder: 'Strategia di progressione, priorità muscolari, criteri di autoregolazione...',
  },
  en: {
    deloadPhase: 'Deload Week',
    deloadFocus: 'Systemic fatigue dissipation and supercompensation',
    introMev: 'Intro (MEV)',
    accumMav: 'Accumulation (MAV)',
    overloadMrv: 'Overreaching (MRV)',
    rampEarlyFocus: 'Technical progression and +1 set on priority muscle groups',
    rampLateFocus: 'High proximity to failure and peak recoverable volume',
    linHyp: 'Base Hypertrophy',
    linStr: 'Strength Intensification',
    linFocus: 'Gradual rep reduction with progressive %1RM load increase',
    waveInt: 'Intensity Wave',
    waveVol: 'Volume Wave',
    waveIntFocus: 'Heavy loads (4-6 reps) for neural strength adaptations',
    waveVolFocus: 'Metabolic volume (8-12 reps) for hypertrophic stimulus',
    blkAccum: 'Accumulation Block',
    blkTrans: 'Transmutation Block',
    blkPeak: 'Realization / Peak',
    blkAccumFocus: 'High structural volume and work capacity',
    blkPeakFocus: 'Converting accumulated volume into peak strength',
    defaultGoal: 'Hypertrophy & Progressive Overload',
    namePlaceholder: 'e.g. Spring Accumulation Block — 6 Weeks',
    notesPlaceholder: 'Progression strategy, priority muscles, autoregulation criteria...',
  },
  es: {
    deloadPhase: 'Descarga (Deload)',
    deloadFocus: 'Disipación de fatiga sistémica y supercompensación',
    introMev: 'Introducción (MEV)',
    accumMav: 'Acumulación (MAV)',
    overloadMrv: 'Sobrecarga (MRV)',
    rampEarlyFocus: 'Progresión técnica y +1 serie en grupos prioritarios',
    rampLateFocus: 'Cercanía al fallo y pico de volumen recuperable',
    linHyp: 'Hipertrofia Base',
    linStr: 'Intensificación Fuerza',
    linFocus: 'Reducción gradual de repeticiones con aumento progresivo %1RM',
    waveInt: 'Ola de Intensidad',
    waveVol: 'Ola de Volumen',
    waveIntFocus: 'Cargas pesadas (4-6 reps) para adaptaciones neurales',
    waveVolFocus: 'Volumen metabólico (8-12 reps) para estímulo hipertrófico',
    blkAccum: 'Bloque Acumulación',
    blkTrans: 'Bloque Transformación',
    blkPeak: 'Bloque Pico',
    blkAccumFocus: 'Alto volumen estructural y capacidad de trabajo',
    blkPeakFocus: 'Conversión del volumen en fuerza específica',
    defaultGoal: 'Hipertrofia y Sobrecarga Progresiva',
    namePlaceholder: 'Ej. Bloque Acumulación Primavera — 6 Semanas',
    notesPlaceholder: 'Estrategia de progresión, prioridades musculares, autorregulación...',
  },
  fr: {
    deloadPhase: 'Semaine de Décharge',
    deloadFocus: 'Dissipation de la fatigue systémique et surcompensation',
    introMev: 'Introduction (MEV)',
    accumMav: 'Accumulation (MAV)',
    overloadMrv: 'Surcharge (MRV)',
    rampEarlyFocus: 'Progression technique et +1 série sur les muscles prioritaires',
    rampLateFocus: "Proximité de l'échec et pic de volume récupérable",
    linHyp: 'Hypertrophie de Base',
    linStr: 'Intensification Force',
    linFocus: 'Baisse progressive des répétitions avec hausse du %1RM',
    waveInt: 'Vague Intensité',
    waveVol: 'Vague Volume',
    waveIntFocus: 'Charges lourdes (4-6 reps) pour les adaptations neurales',
    waveVolFocus: 'Volume métabolique (8-12 reps) pour le stimulus hypertrophique',
    blkAccum: 'Bloc Accumulation',
    blkTrans: 'Bloc Transformation',
    blkPeak: 'Bloc Pic de Forme',
    blkAccumFocus: 'Haut volume structurel et capacité de travail',
    blkPeakFocus: 'Conversion du volume en force spécifique',
    defaultGoal: 'Hypertrophie & Surcharge Progressive',
    namePlaceholder: 'Ex. Bloc Accumulation Printemps — 6 Semaines',
    notesPlaceholder: "Stratégie de progression, priorités musculaires, critères d'autorégulation...",
  },
};

function generateWeeklyPlan(
  model: PeriodizationModel,
  weeksCount: number,
  deloadWeek: number,
  lang: Language
): MesocycleWeekPlan[] {
  const c = PHASE_COPY[lang];
  const weeks: MesocycleWeekPlan[] = [];
  const loadWeeks = deloadWeek > 0 && deloadWeek <= weeksCount ? weeksCount - 1 : weeksCount;

  let loadIndex = 0;
  for (let w = 1; w <= weeksCount; w++) {
    const isDeload = w === deloadWeek;
    if (isDeload) {
      weeks.push({
        weekNumber: w,
        phaseName: c.deloadPhase,
        targetSetsMultiplier: 0.55,
        targetRir: 4,
        intensityPct: 65,
        isDeload: true,
        focus: c.deloadFocus,
      });
      continue;
    }

    const ratio = loadWeeks > 1 ? loadIndex / (loadWeeks - 1) : 0.5;
    loadIndex += 1;

    if (model === 'rampa_volume') {
      weeks.push({
        weekNumber: w,
        phaseName:
          ratio < 0.35
            ? c.introMev
            : ratio < 0.75
              ? c.accumMav
              : c.overloadMrv,
        targetSetsMultiplier: Math.round((0.85 + ratio * 0.4) * 100) / 100,
        targetRir: Math.round((3 - ratio * 2.5) * 2) / 2,
        intensityPct: Math.round(72 + ratio * 10),
        isDeload: false,
        focus: ratio < 0.5 ? c.rampEarlyFocus : c.rampLateFocus,
      });
    } else if (model === 'lineare') {
      weeks.push({
        weekNumber: w,
        phaseName: ratio < 0.5 ? c.linHyp : c.linStr,
        targetSetsMultiplier: Math.round((1.15 - ratio * 0.3) * 100) / 100,
        targetRir: Math.round((2.5 - ratio * 1.5) * 2) / 2,
        intensityPct: Math.round(70 + ratio * 20),
        isDeload: false,
        focus: c.linFocus,
      });
    } else if (model === 'ondulata') {
      const isHeavy = w % 2 === 0;
      weeks.push({
        weekNumber: w,
        phaseName: isHeavy ? c.waveInt : c.waveVol,
        targetSetsMultiplier: isHeavy ? 0.9 : 1.15,
        targetRir: isHeavy ? 1.5 : 2,
        intensityPct: isHeavy ? 83 : 73,
        isDeload: false,
        focus: isHeavy ? c.waveIntFocus : c.waveVolFocus,
      });
    } else {
      const phase =
        ratio < 0.45 ? c.blkAccum : ratio < 0.8 ? c.blkTrans : c.blkPeak;
      weeks.push({
        weekNumber: w,
        phaseName: phase,
        targetSetsMultiplier: ratio < 0.45 ? 1.2 : ratio < 0.8 ? 0.95 : 0.75,
        targetRir: ratio < 0.45 ? 2 : ratio < 0.8 ? 1.5 : 1,
        intensityPct: ratio < 0.45 ? 74 : ratio < 0.8 ? 82 : 89,
        isDeload: false,
        focus: ratio < 0.45 ? c.blkAccumFocus : c.blkPeakFocus,
      });
    }
  }
  return weeks;
}

export const PeriodizationView: React.FC<PeriodizationViewProps> = ({
  mesocycles,
  workouts,
  exercises,
  onSaveMesocycle,
  onDeleteMesocycle,
}) => {
  const { lang, t, tm, tModel, tStatus } = useI18n();
  const [selectedId, setSelectedId] = useState<string>('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [editingStartDateIso, setEditingStartDateIso] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(() => PHASE_COPY[lang].defaultGoal);
  const [model, setModel] = useState<PeriodizationModel>('rampa_volume');
  const [weeksCount, setWeeksCount] = useState(6);
  const [deloadWeek, setDeloadWeek] = useState(6);
  const [status, setStatus] = useState<MesocycleStatus>('active');
  const [notes, setNotes] = useState('');
  const [weeklyPlan, setWeeklyPlan] = useState<MesocycleWeekPlan[]>(() =>
    generateWeeklyPlan('rampa_volume', 6, 6, lang)
  );
  const [muscleTargets, setMuscleTargets] = useState<MuscleVolumeTarget[]>(() =>
    MUSCLE_GROUPS.map((m) => ({
      muscle: m,
      mev: DEFAULT_MUSCLE_LANDMARKS[m].mev,
      mav: DEFAULT_MUSCLE_LANDMARKS[m].mav,
      mrv: DEFAULT_MUSCLE_LANDMARKS[m].mrv,
      targetWeeklySets: DEFAULT_MUSCLE_LANDMARKS[m].mav,
    }))
  );

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const activeMeso = useMemo(() => {
    if (selectedId) {
      const f = mesocycles.find((m) => m.id === selectedId);
      if (f) return f;
    }
    return mesocycles.find((m) => m.status === 'active') || mesocycles[0] || null;
  }, [mesocycles, selectedId]);

  useEffect(() => {
    setConfirmDeleteId(null);
  }, [activeMeso?.id]);

  useEffect(() => {
    if (!editorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditorOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorOpen]);

  const recoveryList = useMemo(
    () => computeMuscleRecovery(workouts, exerciseMap),
    [workouts, exerciseMap]
  );

  // Combine planned weekly curve with actual logged working sets per cycle week
  const mesocycleChartData = useMemo(() => {
    if (!activeMeso) return [];
    const baseWeeklyTarget = activeMeso.muscleTargets.reduce(
      (sum, m) => sum + m.targetWeeklySets,
      0
    );
    const baseline = baseWeeklyTarget > 0 ? Math.round(baseWeeklyTarget * 0.45) : 65;

    const startMs = new Date(activeMeso.startDateIso).getTime();
    const hasValidStart = Number.isFinite(startMs);
    const endMs = hasValidStart
      ? startMs + (activeMeso.weeksCount + 1) * 7 * 86400 * 1000
      : Infinity;

    const mesoWorkouts = workouts.filter((w) => {
      if (w.mesocycleId === activeMeso.id) return true;
      if (!w.mesocycleId && hasValidStart) {
        const ts = new Date(w.performedAtIso).getTime();
        return Number.isFinite(ts) && ts >= startMs - 86400 * 1000 && ts <= endMs;
      }
      return false;
    });

    const effectiveWeekMap = resolveSessionCycleWeeks(
      mesoWorkouts,
      activeMeso.weeksCount,
      activeMeso.startDateIso
    );

    return activeMeso.weeklyPlan.map((wk) => {
      const matchingWorkouts = mesoWorkouts.filter(
        (w) => (effectiveWeekMap.get(w.id) ?? Math.max(1, w.cycleWeek || 1)) === wk.weekNumber
      );
      const completedSets = matchingWorkouts.reduce(
        (sum, w) => sum + (w.totalWorkingSets || 0),
        0
      );
      return {
        label: `${t('week_short')} ${wk.weekNumber}${wk.isDeload ? ' (D)' : ''}`,
        phaseName: wk.phaseName,
        volumeTarget: Math.round(baseline * wk.targetSetsMultiplier),
        serieCompletate: completedSets,
        intensitaPct: wk.intensityPct,
        rir: wk.targetRir,
        isDeload: wk.isDeload,
      };
    });
  }, [activeMeso, workouts, t]);

  const openCreate = () => {
    setEditingId(undefined);
    setEditingStartDateIso(null);
    setName('');
    setGoal(PHASE_COPY[lang].defaultGoal);
    setModel('rampa_volume');
    setWeeksCount(6);
    setDeloadWeek(6);
    setStatus('active');
    setNotes('');
    setWeeklyPlan(generateWeeklyPlan('rampa_volume', 6, 6, lang));
    setMuscleTargets(
      MUSCLE_GROUPS.map((m) => ({
        muscle: m,
        mev: DEFAULT_MUSCLE_LANDMARKS[m].mev,
        mav: DEFAULT_MUSCLE_LANDMARKS[m].mav,
        mrv: DEFAULT_MUSCLE_LANDMARKS[m].mrv,
        targetWeeklySets: DEFAULT_MUSCLE_LANDMARKS[m].mav,
      }))
    );
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (m: Mesocycle) => {
    if (m.status === 'completed') return;
    setEditingId(m.id);
    setEditingStartDateIso(m.startDateIso || null);
    setName(m.name);
    setGoal(m.goal);
    setModel(m.model);
    setWeeksCount(m.weeksCount);
    setDeloadWeek(m.deloadWeek);
    setStatus(m.status);
    setNotes(m.notes);
    setWeeklyPlan(m.weeklyPlan.map((w) => ({ ...w })));
    setMuscleTargets(m.muscleTargets.map((mt) => ({ ...mt })));
    setFormError(null);
    setEditorOpen(true);
  };

  const regenerateCurve = (
    nextModel: PeriodizationModel,
    nextWeeks: number,
    nextDeload: number
  ) => {
    setModel(nextModel);
    setWeeksCount(nextWeeks);
    setDeloadWeek(nextDeload);
    setWeeklyPlan(generateWeeklyPlan(nextModel, nextWeeks, nextDeload, lang));
  };

  const handleCompleteMeso = async (m: Mesocycle) => {
    if (m.status === 'completed') return;
    await onSaveMesocycle(
      {
        name: m.name,
        goal: m.goal,
        model: m.model,
        startDateIso: m.startDateIso,
        weeksCount: m.weeksCount,
        deloadWeek: m.deloadWeek,
        status: 'completed',
        notes: m.notes,
        weeklyPlan: m.weeklyPlan,
        muscleTargets: m.muscleTargets,
      },
      m.id
    );
  };

  const handleReactivateMeso = async (m: Mesocycle) => {
    if (m.status !== 'completed') return;
    await onSaveMesocycle(
      {
        name: m.name,
        goal: m.goal,
        model: m.model,
        startDateIso: m.startDateIso,
        weeksCount: m.weeksCount,
        deloadWeek: m.deloadWeek,
        status: 'active',
        notes: m.notes,
        weeklyPlan: m.weeklyPlan,
        muscleTargets: m.muscleTargets,
      },
      m.id
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError(t('per_err_name'));
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const safeWeeks = Math.max(2, Math.min(16, Math.round(weeksCount || 6)));
      const safeDeload = Math.max(0, Math.min(safeWeeks, Math.round(deloadWeek || 0)));
      const sanitizedPlan = weeklyPlan.slice(0, safeWeeks).map((wk, idx) => ({
        ...wk,
        weekNumber: idx + 1,
        phaseName: wk.phaseName.trim() || `${t('week_short')} ${idx + 1}`,
        targetSetsMultiplier:
          Math.round(
            Math.max(0.3, Math.min(2, Number.isFinite(wk.targetSetsMultiplier) ? wk.targetSetsMultiplier : 1)) *
              100
          ) / 100,
        intensityPct: Math.round(
          Math.max(40, Math.min(100, Number.isFinite(wk.intensityPct) ? wk.intensityPct : 75))
        ),
        targetRir:
          Math.round(
            Math.max(0, Math.min(5, Number.isFinite(wk.targetRir) ? wk.targetRir : 2)) * 2
          ) / 2,
        focus: wk.focus.trim(),
      }));

      await onSaveMesocycle(
        {
          name: name.trim(),
          goal: goal.trim() || PHASE_COPY[lang].defaultGoal,
          model,
          startDateIso: editingId && editingStartDateIso ? editingStartDateIso : new Date().toISOString(),
          weeksCount: safeWeeks,
          deloadWeek: safeDeload,
          status,
          notes: notes.trim(),
          weeklyPlan: sanitizedPlan,
          muscleTargets,
        },
        editingId
      );
      setEditorOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Editorial Split Header */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch bg-surface border border-line rounded-xl overflow-hidden">
        <div className="lg:col-span-8 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {t('per_title')}
            </h1>
            <p className="text-sm text-ink-muted max-w-2xl leading-relaxed">
              {t('per_sub')}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
            <div className="flex items-center gap-2 overflow-x-auto">
              {mesocycles.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeMeso?.id === m.id
                      ? 'bg-elevated text-ink border border-amber-500/45'
                      : 'bg-canvas text-ink-muted hover:text-ink border border-line'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              {t('per_new_btn')}
            </button>
          </div>
        </div>
        <div className="lg:col-span-4 relative min-h-[160px] hidden lg:block">
          {!imgFailed ? (
            <img
              src={headerPlatesImg}
              alt="Calibrated Olympic plates"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-elevated to-canvas" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-surface via-transparent to-transparent" />
        </div>
      </div>

      {!activeMeso ? (
        <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-4">
          <h2 className="font-display text-2xl font-bold text-ink">
            {t('per_empty_title')}
          </h2>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            {t('per_empty_desc')}
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t('per_first_btn')}
          </button>
        </div>
      ) : (
        <>
          {/* Active Mesocycle Overview + Interactive Workload Chart */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-line pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`font-semibold ${STATUS_COLOR[activeMeso.status]}`}>
                    {tStatus(activeMeso.status)}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-ink-2">{tModel(activeMeso.model)}</span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono-tabular text-ink-muted">
                    {activeMeso.weeksCount} {t('weeks_unit')} (Deload: {t('week_short')}{' '}
                    {activeMeso.deloadWeek || '—'})
                  </span>
                </div>
                <h2 className="font-display text-3xl font-bold text-ink">
                  {activeMeso.name}
                </h2>
                <p className="text-xs text-ink-muted">
                  {t('per_goal_prefix')} {activeMeso.goal}
                  {activeMeso.notes ? ` — ${activeMeso.notes}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeMeso.status !== 'completed' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => openEdit(activeMeso)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-elevated hover:bg-elevated-hover text-xs font-medium text-ink transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {t('edit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompleteMeso(activeMeso)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t('per_archive_btn')}
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs text-ink-muted">
                      <Lock className="w-3.5 h-3.5" />
                      {t('per_archived_tag')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleReactivateMeso(activeMeso)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-elevated hover:bg-elevated-hover border border-line text-xs font-semibold text-amber-700 dark:text-amber-300 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {t('per_reactivate_btn')}
                    </button>
                  </div>
                )}
                {confirmDeleteId === activeMeso.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const idToDelete = activeMeso.id;
                        setConfirmDeleteId(null);
                        setSelectedId('');
                        await onDeleteMesocycle(idToDelete);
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
                    onClick={() => setConfirmDeleteId(activeMeso.id)}
                    aria-label={t('delete')}
                    className="p-2 rounded-lg text-ink-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Dual-Axis Interactive Periodization Chart */}
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={mesocycleChartData}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--ferro-chart-grid)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--ferro-chart-grid)' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="vol"
                    tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="int"
                    orientation="right"
                    domain={[55, 100]}
                    tick={{ fill: '#F59E0B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--ferro-chart-tooltip-bg)',
                      border: '1px solid var(--ferro-chart-tooltip-border)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: 'var(--ferro-ink)',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    yAxisId="vol"
                    dataKey="volumeTarget"
                    name={t('per_leg_target')}
                    fill="#334155"
                    radius={[4, 4, 0, 0]}
                    barSize={26}
                  />
                  <Bar
                    yAxisId="vol"
                    dataKey="serieCompletate"
                    name={t('per_leg_completed')}
                    fill="#10B981"
                    radius={[4, 4, 0, 0]}
                    barSize={26}
                  />
                  <Line
                    yAxisId="int"
                    type="monotone"
                    dataKey="intensitaPct"
                    name={t('per_leg_intensity')}
                    stroke="#F59E0B"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#F59E0B' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Weekly Progression Table */}
            <div className="overflow-x-auto border-t border-line pt-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line text-ink-muted">
                    <th className="py-2.5 pr-3">{t('per_tbl_wk')}</th>
                    <th className="py-2.5 px-3">{t('per_tbl_phase')}</th>
                    <th className="py-2.5 px-3 text-right">{t('per_tbl_factor')}</th>
                    <th className="py-2.5 px-3 text-right">{t('per_tbl_int')}</th>
                    <th className="py-2.5 px-3 text-right">{t('per_tbl_rir')}</th>
                    <th className="py-2.5 pl-3">{t('per_tbl_focus')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {activeMeso.weeklyPlan.map((wk) => (
                    <tr
                      key={wk.weekNumber}
                      className={wk.isDeload ? 'bg-sky-500/[0.05]' : 'hover:bg-elevated/60'}
                    >
                      <td className="py-2.5 pr-3 font-mono-tabular font-semibold text-ink">
                        W{wk.weekNumber}
                      </td>
                      <td
                        className={`py-2.5 px-3 font-medium ${
                          wk.isDeload ? 'text-sky-400' : 'text-ink'
                        }`}
                      >
                        {wk.phaseName}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-ink">
                        {Math.round(wk.targetSetsMultiplier * 100)}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-amber-400">
                        {wk.intensityPct}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-ink">
                        RIR {wk.targetRir}
                      </td>
                      <td className="py-2.5 pl-3 text-ink-muted">{wk.focus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* SRA Muscle Recovery Optimization Grid */}
          <div className="bg-surface border border-line rounded-2xl ferro-panel p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  {t('per_sra_title')}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {t('per_sra_sub')}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-ink-muted">
                <span className="text-emerald-400">{t('per_sra_ready')}</span>
                <span className="text-amber-400">{t('per_sra_rec')}</span>
                <span className="text-rose-400">{t('per_sra_fat')}</span>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {recoveryList.map((rec) => {
                const barColor =
                  rec.status === 'pronto'
                    ? 'bg-emerald-500'
                    : rec.status === 'recupero'
                      ? 'bg-amber-500'
                      : 'bg-rose-500';
                const textColor =
                  rec.status === 'pronto'
                    ? 'text-emerald-400'
                    : rec.status === 'recupero'
                      ? 'text-amber-400'
                      : 'text-rose-400';

                return (
                  <div
                    key={rec.muscle}
                    className="bg-canvas border border-line rounded-lg p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-ink truncate">{tm(rec.muscle)}</span>
                      <span className={`font-mono-tabular font-semibold ${textColor}`}>
                        {rec.readinessPct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-elevated rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${rec.readinessPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono-tabular">
                      <span>
                        {rec.hoursSinceLastTrained === null
                          ? t('per_sra_none')
                          : t('per_sra_ago', { h: rec.hoursSinceLastTrained, s: rec.lastSets })}
                      </span>
                      <span>SRA ~{rec.recoveryHoursRequired}h</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Create/Edit Mesocycle Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            noValidate
            onSubmit={handleSubmit}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-surface border border-line-strong rounded-xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-2xl font-bold text-ink">
                {editingId ? t('per_modal_edit') : t('per_modal_new')}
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

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-medium text-ink-2">{t('per_f_name')}</label>
                <input
                  type="text"
                  maxLength={100}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError && e.target.value.trim()) setFormError(null);
                  }}
                  placeholder={PHASE_COPY[lang].namePlaceholder}
                  className="w-full px-3.5 py-2 bg-canvas border border-line rounded-lg text-sm text-ink focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-2">{t('per_f_goal')}</label>
                <input
                  type="text"
                  maxLength={80}
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="w-full px-3.5 py-2 bg-canvas border border-line rounded-lg text-sm text-ink focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-2">
                  {t('per_f_model')}
                </label>
                <select
                  value={model}
                  onChange={(e) =>
                    regenerateCurve(
                      e.target.value as PeriodizationModel,
                      weeksCount,
                      deloadWeek
                    )
                  }
                  className="w-full px-3 py-2 bg-canvas border border-line rounded-lg text-sm text-ink focus:outline-none focus:border-amber-500"
                >
                  {PERIODIZATION_MODELS.map((k) => (
                    <option key={k} value={k}>
                      {tModel(k)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-2">
                  {t('per_f_weeks')}
                </label>
                <NumericInput
                  min={2}
                  max={16}
                  fallback={6}
                  value={weeksCount}
                  onChange={(nextW) => {
                    const safeW = Math.max(2, Math.min(16, nextW));
                    const nextD = deloadWeek > safeW ? safeW : deloadWeek;
                    regenerateCurve(model, safeW, nextD);
                  }}
                  className="w-full px-3.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-sm text-ink focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-2">
                  {t('per_f_deload')}
                </label>
                <NumericInput
                  min={0}
                  max={weeksCount}
                  fallback={0}
                  value={deloadWeek}
                  onChange={(nextD) => {
                    const safeD = Math.max(0, Math.min(weeksCount, nextD));
                    regenerateCurve(model, weeksCount, safeD);
                  }}
                  className="w-full px-3.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-sm text-ink focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-medium text-ink-2">{t('per_f_notes')}</label>
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={PHASE_COPY[lang].notesPlaceholder}
                  className="w-full px-3.5 py-2 bg-canvas border border-line rounded-lg text-sm text-ink"
                />
              </div>
            </div>

            {/* Editable Weekly Plan Preview */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-ink">
                {t('per_f_curve')}
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {weeklyPlan.map((wk, idx) => (
                  <div
                    key={wk.weekNumber}
                    className="bg-canvas border border-line rounded-lg p-2.5 text-xs space-y-2"
                  >
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <span className="col-span-1 font-mono-tabular text-ink-muted">
                        W{wk.weekNumber}
                      </span>
                      <input
                        type="text"
                        value={wk.phaseName}
                        onChange={(e) =>
                          setWeeklyPlan((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, phaseName: e.target.value } : item
                            )
                          )
                        }
                        className="col-span-4 px-2 py-1 bg-surface border border-line rounded text-ink"
                      />
                      <div className="col-span-2 flex items-center gap-1">
                        <span className="text-slate-500">Vol</span>
                        <NumericInput
                          decimal
                          min={0.3}
                          max={2}
                          fallback={1}
                          value={wk.targetSetsMultiplier}
                          onChange={(val) =>
                            setWeeklyPlan((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, targetSetsMultiplier: val } : item
                              )
                            )
                          }
                          className="w-full px-1.5 py-1 bg-surface border border-line rounded font-mono-tabular text-ink focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div className="col-span-2 flex items-center gap-1">
                        <span className="text-slate-500">%</span>
                        <NumericInput
                          min={40}
                          max={100}
                          fallback={75}
                          value={wk.intensityPct}
                          onChange={(val) =>
                            setWeeklyPlan((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, intensityPct: val } : item
                              )
                            )
                          }
                          className="w-full px-1.5 py-1 bg-surface border border-line rounded font-mono-tabular text-amber-400 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div className="col-span-3 flex items-center gap-1">
                        <span className="text-slate-500">RIR</span>
                        <NumericInput
                          decimal
                          min={0}
                          max={5}
                          fallback={2}
                          value={wk.targetRir}
                          onChange={(val) =>
                            setWeeklyPlan((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, targetRir: val } : item
                              )
                            )
                          }
                          className="w-full px-1.5 py-1 bg-surface border border-line rounded font-mono-tabular text-ink focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted shrink-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={wk.isDeload}
                          onChange={(e) =>
                            setWeeklyPlan((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, isDeload: e.target.checked } : item
                              )
                            )
                          }
                          className="accent-sky-400"
                        />
                        {t('per_f_deload_col')}
                      </label>
                      <input
                        type="text"
                        maxLength={160}
                        value={wk.focus}
                        onChange={(e) =>
                          setWeeklyPlan((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, focus: e.target.value } : item
                            )
                          )
                        }
                        placeholder={t('per_f_focus_col')}
                        className="flex-1 px-2 py-1 bg-surface border border-line rounded text-[11px] text-ink-2 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {formError && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-line">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MesocycleStatus)}
                className="px-3 py-2 bg-canvas border border-line rounded-lg text-xs text-ink"
              >
                <option value="active">{tStatus('active')}</option>
                <option value="planned">{tStatus('planned')}</option>
              </select>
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
                  {saving ? t('saving') : t('per_save_btn')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
