import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Calculator,
  Minus,
  Scale,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type {
  BodyMeasurement,
  Exercise,
  MuscleGroup,
  UserProfile,
  WeightUnit,
  WorkoutSession,
} from '../types/gym';
import {
  computeExerciseProgress,
  computeMuscleRecovery,
  computeMuscleVolumesForWindow,
  computeWeeklyTrend,
  type VolumeWindowMode,
} from '../utils/analytics';
import { formatTonnageNumber, formatWeight, kgToDisplay } from '../utils/units';
import { BodyMeasurementsTab } from './BodyMeasurementsTab';
import { CalculatorsTab } from './CalculatorsTab';
import { MuscleBodyMap } from './MuscleBodyMap';

interface AnalyticsViewProps {
  workouts: WorkoutSession[];
  exercises: Exercise[];
  unit?: WeightUnit;
  profile?: UserProfile;
  profileBodyweightKg?: number;
  measurements?: BodyMeasurement[];
  onSaveMeasurement?: (data: Omit<BodyMeasurement, 'id'>) => Promise<void>;
  onDeleteMeasurement?: (id: string) => Promise<void>;
  onOpenProfileSettings?: () => void;
}

const ZONE_COLOR: Record<'sotto_mev' | 'ottimale' | 'alto_mav' | 'oltre_mrv', string> = {
  sotto_mev: 'text-ink-muted',
  ottimale: 'text-positive',
  alto_mav: 'text-accent-text',
  oltre_mrv: 'text-danger',
};

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  workouts,
  exercises,
  unit = 'kg',
  profile,
  profileBodyweightKg = 75,
  measurements = [],
  onSaveMeasurement,
  onDeleteMeasurement,
  onOpenProfileSettings,
}) => {
  const { locale, t, tm, tmShort, trShort, tZone } = useI18n();
  const [subTab, setSubTab] = useState<'volume' | 'body' | 'calc'>('volume');
  const [bodyMapMode, setBodyMapMode] = useState<'volume' | 'recovery'>('volume');
  const [selectedMapMuscle, setSelectedMapMuscle] = useState<MuscleGroup | 'ALL'>('ALL');
  const [volumeWindow, setVolumeWindow] = useState<VolumeWindowMode>('current_week');
  const [volumeMode, setVolumeMode] = useState<'stacked' | 'compare' | 'direct'>('stacked');
  const [strengthMetric, setStrengthMetric] = useState<'e1rm' | 'weight' | 'volume' | 'reps'>('e1rm');

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  // List exercises that actually appear in user's workout history first
  const loggedExercises = useMemo(() => {
    const counts = new Map<string, { id: string; name: string; sessions: number }>();
    for (const w of workouts) {
      for (const e of w.entries) {
        const localizedName = exerciseMap.get(e.exerciseId)?.name ?? e.exerciseName;
        const cur = counts.get(e.exerciseId) ?? {
          id: e.exerciseId,
          name: localizedName,
          sessions: 0,
        };
        cur.sessions += 1;
        counts.set(e.exerciseId, cur);
      }
    }
    return Array.from(counts.values()).sort((a, b) => b.sessions - a.sessions);
  }, [workouts, exerciseMap]);

  const [selectedExId, setSelectedExId] = useState<string>('');
  const activeExId = useMemo(() => {
    if (
      selectedExId &&
      (loggedExercises.some((le) => le.id === selectedExId) ||
        exerciseMap.has(selectedExId))
    ) {
      return selectedExId;
    }
    return loggedExercises[0]?.id || exercises[0]?.id || '';
  }, [selectedExId, loggedExercises, exerciseMap, exercises]);

  const muscleVolumes = useMemo(
    () => computeMuscleVolumesForWindow(workouts, exerciseMap, volumeWindow, new Date(), profile),
    [workouts, exerciseMap, volumeWindow, profile]
  );

  const muscleRecovery = useMemo(
    () => computeMuscleRecovery(workouts, exerciseMap, new Date(), profile),
    [workouts, exerciseMap, profile]
  );

  const weeklyTrend = useMemo(
    () => computeWeeklyTrend(workouts, exerciseMap, 8),
    [workouts, exerciseMap]
  );

  const weeklyTrendDisplay = useMemo(
    () =>
      weeklyTrend.map((w) => ({
        ...w,
        tonnageDisplay: Math.round(kgToDisplay(w.tonnageKg, unit)),
      })),
    [weeklyTrend, unit]
  );

  const exerciseProgress = useMemo(
    () => (activeExId ? computeExerciseProgress(workouts, activeExId) : []),
    [workouts, activeExId]
  );

  const exerciseProgressDisplay = useMemo(
    () =>
      exerciseProgress.map((p) => ({
        ...p,
        bestE1RMDisplay: kgToDisplay(p.bestE1RM, unit),
        bestWeightDisplay: kgToDisplay(p.bestWeightKg, unit),
        volumeDisplay: Math.round(kgToDisplay(p.volumeKg, unit)),
      })),
    [exerciseProgress, unit]
  );

  const isBodyweightOnlyProgress = useMemo(
    () =>
      exerciseProgress.length > 0 &&
      exerciseProgress.every((p) => p.bestWeightKg === 0 && p.bestReps > 0),
    [exerciseProgress]
  );

  const effectiveStrengthMetric: 'e1rm' | 'weight' | 'volume' | 'reps' =
    isBodyweightOnlyProgress && strengthMetric !== 'reps' ? 'reps' : strengthMetric;

  const kpis = useMemo(() => {
    const currentWeek = weeklyTrend[weeklyTrend.length - 1];
    const prevWeek = weeklyTrend[weeklyTrend.length - 2];
    const currentEffective = currentWeek?.totalEffectiveSets ?? 0;
    const prevEffective = prevWeek?.totalEffectiveSets ?? 0;
    const effectiveDelta = Math.round((currentEffective - prevEffective) * 10) / 10;
    const effectivePct =
      prevEffective > 0
        ? Math.round(((currentEffective - prevEffective) / prevEffective) * 100)
        : null;

    const currentTonnage = currentWeek?.tonnageKg ?? 0;
    const prevTonnage = prevWeek?.tonnageKg ?? 0;
    const tonnagePct =
      prevTonnage > 0
        ? Math.round(((currentTonnage - prevTonnage) / prevTonnage) * 100)
        : null;

    const totalAllung = muscleVolumes.reduce((s, m) => s + m.lengthenedSets, 0);
    const totalAccorc = muscleVolumes.reduce((s, m) => s + m.shortenedSets, 0);
    const totalMid = muscleVolumes.reduce((s, m) => s + m.midrangeSets, 0);
    const totalDirect = totalAllung + totalAccorc + totalMid;

    return {
      currentEffective,
      currentDirect: currentWeek?.directSets ?? 0,
      currentIndirect: currentWeek?.indirectSets ?? 0,
      effectiveDelta,
      effectivePct,
      currentTonnage,
      tonnagePct,
      sessionsThisWeek: currentWeek?.sessionsCount ?? 0,
      avgRpe: currentWeek?.avgRpe ?? 0,
      totalAllung,
      totalAccorc,
      totalMid,
      allungPct: totalDirect > 0 ? Math.round((totalAllung / totalDirect) * 100) : 0,
    };
  }, [weeklyTrend, muscleVolumes]);

  const muscleVolumeTotals = useMemo(() => {
    const direct = Math.round(muscleVolumes.reduce((s, r) => s + r.directSets, 0) * 10) / 10;
    const indirect = Math.round(muscleVolumes.reduce((s, r) => s + r.indirectSets, 0) * 10) / 10;
    const effective =
      Math.round(muscleVolumes.reduce((s, r) => s + r.totalEffectiveSets, 0) * 10) / 10;
    const prev =
      Math.round(muscleVolumes.reduce((s, r) => s + r.previousTotalSets, 0) * 10) / 10;
    const delta = Math.round((effective - prev) * 10) / 10;
    return { direct, indirect, effective, prev, delta };
  }, [muscleVolumes]);

  const activeExStats = useMemo(() => {
    if (exerciseProgress.length === 0) return null;
    const bestE1RM = Math.max(...exerciseProgress.map((p) => p.bestE1RM));
    const maxLoad = Math.max(...exerciseProgress.map((p) => p.bestWeightKg));
    const maxReps = Math.max(...exerciseProgress.map((p) => p.bestReps));
    const first = exerciseProgress[0];
    const latest = exerciseProgress[exerciseProgress.length - 1];
    const delta =
      exerciseProgress.length >= 2
        ? Math.round((latest.bestE1RM - first.bestE1RM) * 10) / 10
        : null;
    const deltaReps =
      exerciseProgress.length >= 2 ? latest.bestReps - first.bestReps : null;
    return { bestE1RM, maxLoad, maxReps, latest, delta, deltaReps };
  }, [exerciseProgress]);

  const chartMuscleData = useMemo(
    () =>
      muscleVolumes.map((m) => ({
        muscle: tmShort(m.muscle),
        fullMuscle: tm(m.muscle),
        diretto: m.directSets,
        indiretto: m.indirectSets,
        totale: m.totalEffectiveSets,
        precedente: m.previousTotalSets,
        media4s: m.avg4WeeksSets,
      })),
    [muscleVolumes, tm, tmShort]
  );

  // Human-readable calibration summary from athlete biometrics
  const calibrationSummary = useMemo(() => {
    const exp = profile?.experienceLevel ?? 'intermediate';
    const sex = profile?.sex ?? 'unspecified';
    const age = profile?.age ?? 30;
    const phase = profile?.nutritionPhase ?? 'maintenance';
    const rec = profile?.recoveryQuality ?? 'normal';

    const expLabel =
      exp === 'beginner'
        ? t('set_exp_beginner')
        : exp === 'advanced'
          ? t('set_exp_advanced')
          : t('set_exp_intermediate');
    const sexLabel =
      sex === 'male'
        ? t('set_sex_male')
        : sex === 'female'
          ? t('set_sex_female')
          : t('set_sex_unspecified');
    const phaseLabel =
      phase === 'surplus'
        ? t('set_phase_surplus')
        : phase === 'deficit'
          ? t('set_phase_deficit')
          : t('set_phase_maintenance');
    const recLabel =
      rec === 'low'
        ? t('set_rec_low')
        : rec === 'high'
          ? t('set_rec_high')
          : t('set_rec_normal');

    return `${expLabel} · ${sexLabel} · ${age} ${t('an_cal_years')} · ${phaseLabel} · ${recLabel}`;
  }, [profile, t]);

  return (
    <div className="space-y-7">
      {/* Editorial Header + Sub-Navigation */}
      <div className="border-b border-line pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="ferro-kicker">{t('nav_analytics')}</div>
          <h1 className="font-display text-4xl font-bold text-ink tracking-tight leading-none">
            {t('an_title')}
          </h1>
          <p className="text-sm text-ink-muted max-w-2xl">
            {t('an_sub')}
          </p>
        </div>

        {/* 3-Tab Sub-Navigation */}
        <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto p-1 bg-surface border border-line rounded-xl lg:self-auto ferro-panel">
          <button
            type="button"
            onClick={() => setSubTab('volume')}
            className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap min-w-0 ${
              subTab === 'volume'
                ? 'bg-accent text-[#09090B] shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t('an_tab_volume')}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('body')}
            className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap min-w-0 ${
              subTab === 'body'
                ? 'bg-accent text-[#09090B] shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Scale className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t('an_tab_body')}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('calc')}
            className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap min-w-0 ${
              subTab === 'calc'
                ? 'bg-accent text-[#09090B] shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t('an_tab_calc')}</span>
          </button>
        </div>
      </div>

      {subTab === 'body' ? (
        <BodyMeasurementsTab
          measurements={measurements}
          workouts={workouts}
          profileBodyweightKg={profileBodyweightKg}
          unit={unit}
          onSaveMeasurement={onSaveMeasurement ?? (async () => {})}
          onDeleteMeasurement={onDeleteMeasurement ?? (async () => {})}
        />
      ) : subTab === 'calc' ? (
        <CalculatorsTab unit={unit} />
      ) : (
        <>
          {/* Open Hairline 4-KPI Metric Band */}
          <div className="bg-surface border border-line rounded-2xl ferro-panel grid grid-cols-2 xl:grid-cols-4 overflow-hidden">
            <div className="p-4 sm:p-6 space-y-1.5 min-w-0">
              <div className="ferro-kicker">{t('an_kpi_eff')}</div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 pt-0.5">
                <span className="font-display text-3xl sm:text-4xl font-bold text-ink tabular-nums leading-none">
                  {kpis.currentEffective}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 font-mono-tabular text-[11px] sm:text-xs font-semibold ${
                    kpis.effectiveDelta > 0
                      ? 'text-positive'
                      : kpis.effectiveDelta < 0
                        ? 'text-danger'
                        : 'text-ink-muted'
                  }`}
                >
                  {kpis.effectiveDelta > 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : kpis.effectiveDelta < 0 ? (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  ) : (
                    <Minus className="w-3.5 h-3.5" />
                  )}
                  {kpis.effectiveDelta > 0 ? `+${kpis.effectiveDelta}` : kpis.effectiveDelta}
                  {kpis.effectivePct !== null &&
                    ` (${kpis.effectivePct >= 0 ? `+${kpis.effectivePct}%` : `${kpis.effectivePct}%`})`}
                </span>
              </div>
              <div className="text-[11px] sm:text-xs text-ink-muted font-mono-tabular">
                {t('an_kpi_dir_ind', { d: kpis.currentDirect, i: kpis.currentIndirect })}
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-1.5 min-w-0 border-l border-line">
              <div className="ferro-kicker">{t('an_kpi_tonnage')}</div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 pt-0.5">
                <span className="font-display text-3xl sm:text-4xl font-bold text-accent-text tabular-nums leading-none">
                  {formatTonnageNumber(kpis.currentTonnage, unit, locale)}
                  <span className="font-sans text-xs font-medium text-ink-muted ml-1">{unit}</span>
                </span>
                <span
                  className={`font-mono-tabular text-[11px] sm:text-xs font-semibold ${
                    kpis.tonnagePct === null
                      ? 'text-ink-muted'
                      : kpis.tonnagePct >= 0
                        ? 'text-positive'
                        : 'text-danger'
                  }`}
                >
                  {kpis.tonnagePct === null
                    ? '—'
                    : `${kpis.tonnagePct >= 0 ? `+${kpis.tonnagePct}%` : `${kpis.tonnagePct}%`} ${t('an_kpi_vs_prev')}`}
                </span>
              </div>
              <div className="text-[11px] sm:text-xs text-ink-muted">{t('an_kpi_only_work')}</div>
            </div>

            <div className="p-4 sm:p-6 space-y-1.5 min-w-0 border-t xl:border-t-0 xl:border-l border-line">
              <div className="ferro-kicker">{t('an_kpi_len')}</div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 pt-0.5">
                <span className="font-display text-3xl sm:text-4xl font-bold text-info tabular-nums leading-none">
                  {kpis.allungPct}%
                </span>
                <span className="font-mono-tabular text-[11px] sm:text-xs text-ink-muted">
                  {kpis.totalAllung} / {kpis.totalAllung + kpis.totalAccorc + kpis.totalMid} {t('sets_unit')}
                </span>
              </div>
              <div className="text-[11px] sm:text-xs text-ink-muted font-mono-tabular">
                {trShort('accorciamento')}: {kpis.totalAccorc} · {trShort('intermedio')}: {kpis.totalMid}
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-1.5 min-w-0 border-t border-l xl:border-t-0 border-line">
              <div className="ferro-kicker">{t('an_kpi_freq')}</div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 pt-0.5">
                <span className="font-display text-3xl sm:text-4xl font-bold text-ink tabular-nums leading-none">
                  {kpis.sessionsThisWeek}
                  <span className="font-sans text-xs font-medium text-ink-muted ml-1.5">{t('sessions_unit')}</span>
                </span>
                <span className="font-mono-tabular text-[11px] sm:text-xs font-medium text-ink-2">
                  RPE {kpis.avgRpe > 0 ? kpis.avgRpe.toFixed(1) : '—'}
                </span>
              </div>
              <div className="text-[11px] sm:text-xs text-ink-muted">
                {t('an_kpi_total_hist')} {workouts.length} {t('an_workouts_word')}
              </div>
            </div>
          </div>

          {/* Interactive Front & Back Muscle Body Map (Volume Zones & SRA Recovery) */}
          <div className="bg-surface border border-line rounded-2xl ferro-panel p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <User className="w-4 h-4 text-positive shrink-0" />
                <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
                  {t('bm_title')}
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto p-1 bg-canvas border border-line rounded-xl">
                <button
                  type="button"
                  onClick={() => setBodyMapMode('volume')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all text-center ${
                    bodyMapMode === 'volume'
                      ? 'bg-accent text-[#09090B] shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {t('bm_mode_volume')}
                </button>
                <button
                  type="button"
                  onClick={() => setBodyMapMode('recovery')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all text-center ${
                    bodyMapMode === 'recovery'
                      ? 'bg-emerald-500 text-[#09090B] shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {t('bm_mode_recovery')}
                </button>
              </div>
            </div>
            <MuscleBodyMap
              mode={bodyMapMode}
              selectedMuscle={selectedMapMuscle}
              onSelectMuscle={setSelectedMapMuscle}
              volumeStats={muscleVolumes}
              recoveryStats={muscleRecovery}
            />
          </div>

          {/* Chart 1: Weekly Muscle Volume (Direct + Indirect 0.5x vs Personalized MEV/MAV/MRV) */}
          <div className="bg-surface border border-line rounded-2xl ferro-panel p-4 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
                  {t('an_vol_title')}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {t('an_vol_sub')}
                </p>
              </div>
              <div className="w-full lg:w-auto min-w-0 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto p-1 bg-canvas border border-line rounded-xl">
                  {(
                    [
                      { id: 'current_week', label: t('an_win_curr') },
                      { id: 'last_7_days', label: t('an_win_7d') },
                      { id: 'prev_week', label: t('an_win_prev') },
                      { id: 'avg_4_weeks', label: t('an_win_avg4') },
                    ] as const
                  ).map((win) => (
                    <button
                      key={win.id}
                      type="button"
                      onClick={() => setVolumeWindow(win.id)}
                      className={`px-2 sm:px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap truncate text-center ${
                        volumeWindow === win.id
                          ? 'bg-accent text-[#09090B] shadow-sm'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {win.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto p-1 bg-canvas border border-line rounded-xl">
                  {[
                    { id: 'stacked', label: t('an_tab_stacked') },
                    { id: 'compare', label: t('an_tab_compare') },
                    { id: 'direct', label: t('an_tab_direct') },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setVolumeMode(tab.id as typeof volumeMode)}
                      className={`px-2 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap truncate text-center ${
                        volumeMode === tab.id
                          ? 'bg-elevated text-ink font-semibold'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Athlete Biometric Calibration Strip */}
            <div className="rounded-xl bg-surface-alt border border-line px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-accent-text shrink-0" />
                  <span className="text-xs font-semibold text-ink">
                    {t('an_cal_title')}
                  </span>
                </div>
                <div className="text-xs text-ink-2 font-mono-tabular whitespace-normal leading-relaxed">
                  {calibrationSummary}
                </div>
              </div>
              {onOpenProfileSettings && (
                <button
                  type="button"
                  onClick={onOpenProfileSettings}
                  className="ferro-btn-secondary w-full sm:w-auto inline-flex items-center justify-center px-3 py-2 sm:py-1.5 text-xs whitespace-nowrap shrink-0"
                >
                  {t('an_cal_edit_btn')}
                </button>
              )}
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartMuscleData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--ferro-chart-grid)" vertical={false} />
                  <XAxis
                    dataKey="muscle"
                    tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--ferro-chart-grid)' }}
                    tickLine={false}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis
                    tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--ferro-chart-grid)' }}
                    contentStyle={{
                      backgroundColor: 'var(--ferro-chart-tooltip-bg)',
                      border: '1px solid var(--ferro-chart-tooltip-border)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: 'var(--ferro-ink)',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />

                  {volumeMode === 'stacked' && (
                    <>
                      <Bar
                        dataKey="diretto"
                        name={t('an_leg_direct')}
                        stackId="a"
                        fill="#F2A024"
                        radius={[0, 0, 0, 0]}
                      />
                      <Bar
                        dataKey="indiretto"
                        name={t('an_leg_indirect')}
                        stackId="a"
                        fill="#38BDF8"
                        radius={[4, 4, 0, 0]}
                      />
                    </>
                  )}

                  {volumeMode === 'compare' && (
                    <>
                      <Bar
                        dataKey="totale"
                        name={t('an_leg_curr')}
                        fill="#F2A024"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="precedente"
                        name={t('an_leg_prev')}
                        fill="#52525B"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="media4s"
                        name={t('an_leg_avg4')}
                        fill="#10B981"
                        radius={[4, 4, 0, 0]}
                      />
                    </>
                  )}

                  {volumeMode === 'direct' && (
                    <Bar
                      dataKey="diretto"
                      name={t('an_leg_direct_only')}
                      fill="#F2A024"
                      radius={[4, 4, 0, 0]}
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Scientific Volume Breakdown Table */}
            <div className="overflow-x-auto border-t border-line pt-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line text-ink-muted">
                    <th className="py-2.5 pr-4 font-medium">{t('an_tbl_muscle')}</th>
                    <th className="py-2.5 px-3 text-right font-medium">{t('an_tbl_direct')}</th>
                    <th className="py-2.5 px-3 text-right font-medium">{t('an_tbl_indirect')}</th>
                    <th className="py-2.5 px-3 text-right font-medium">{t('an_tbl_total')}</th>
                    <th className="py-2.5 px-3 text-right font-medium">{t('an_tbl_prev')}</th>
                    <th className="py-2.5 px-3 text-right font-medium">{t('an_tbl_delta')}</th>
                    <th className="py-2.5 px-3 text-right font-medium">MEV / MAV / MRV</th>
                    <th className="py-2.5 pl-3 text-right font-medium">{t('an_tbl_status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {muscleVolumes.map((row) => (
                    <tr key={row.muscle} className="hover:bg-elevated/50 transition-colors">
                      <td className="py-2.5 pr-4 font-medium text-ink">{tm(row.muscle)}</td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-accent-text font-medium">
                        {row.directSets}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-info">
                        {row.indirectSets}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-ink">
                        {row.totalEffectiveSets}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-ink-muted">
                        {row.previousTotalSets}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-tabular font-medium ${
                          row.deltaVsPrevious > 0
                            ? 'text-positive'
                            : row.deltaVsPrevious < 0
                              ? 'text-danger'
                              : 'text-ink-muted'
                        }`}
                      >
                        {row.deltaVsPrevious > 0
                          ? `+${row.deltaVsPrevious}`
                          : row.deltaVsPrevious}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-ink-muted">
                        {row.mev} / {row.mav} / {row.mrv}
                      </td>
                      <td className={`py-2.5 pl-3 text-right font-semibold ${ZONE_COLOR[row.zone]}`}>
                        {tZone(row.zone)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-line-strong bg-surface-alt font-semibold">
                    <td className="py-2.5 pr-4 text-ink">{t('an_tbl_total_row')}</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-accent-text">
                      {muscleVolumeTotals.direct}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-info">
                      {muscleVolumeTotals.indirect}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-ink">
                      {muscleVolumeTotals.effective}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-ink-muted">
                      {muscleVolumeTotals.prev}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-tabular ${
                        muscleVolumeTotals.delta > 0
                          ? 'text-positive'
                          : muscleVolumeTotals.delta < 0
                            ? 'text-danger'
                            : 'text-ink-muted'
                      }`}
                    >
                      {muscleVolumeTotals.delta > 0
                        ? `+${muscleVolumeTotals.delta}`
                        : muscleVolumeTotals.delta}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-ink-muted">—</td>
                    <td className="py-2.5 pl-3 text-right text-ink-muted">—</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <p className="text-[11px] text-ink-muted leading-relaxed">
              {t('an_cal_note')}
            </p>
          </div>

          {/* Chart 2 & Chart 3 Split */}
          <div className="grid xl:grid-cols-12 gap-6">
            {/* Estimated 1RM & Strength Progression */}
            <div className="xl:col-span-7 bg-surface border border-line rounded-2xl ferro-panel p-4 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
                    {t('an_e1rm_title')}
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {t('an_e1rm_sub')}
                  </p>
                </div>
                <select
                  aria-label={t('an_e1rm_title')}
                  value={activeExId}
                  onChange={(e) => setSelectedExId(e.target.value)}
                  className="ferro-input px-3 py-2 text-xs w-full sm:w-auto sm:max-w-[260px]"
                >
                  {loggedExercises.length > 0 && (
                    <optgroup label={t('an_opt_logged')}>
                      {loggedExercises.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.name} ({ex.sessions})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label={t('an_opt_all')}>
                    {exercises
                      .filter((e) => !loggedExercises.some((le) => le.id === e.id))
                      .map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.name}
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
                <div className="grid grid-cols-4 sm:inline-flex w-full sm:w-auto p-1 bg-canvas border border-line rounded-xl">
                  {[
                    { id: 'e1rm', label: t('an_m_e1rm') },
                    { id: 'weight', label: t('an_m_weight') },
                    { id: 'volume', label: t('an_m_volume') },
                    { id: 'reps', label: t('an_m_reps') },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setStrengthMetric(m.id as typeof strengthMetric)}
                      className={`px-2 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-colors text-center truncate ${
                        effectiveStrengthMetric === m.id
                          ? 'bg-elevated text-ink font-semibold'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {activeExStats && (
                  <div className="flex flex-wrap items-center gap-5 text-xs font-mono-tabular">
                    {isBodyweightOnlyProgress ? (
                      <>
                        <div>
                          <span className="text-ink-muted">{t('an_pr_reps')}: </span>
                          <span className="text-accent-text font-semibold">
                            {activeExStats.maxReps} reps
                          </span>
                        </div>
                        <div>
                          <span className="text-ink-muted">Trend: </span>
                          <span
                            className={
                              activeExStats.deltaReps === null
                                ? 'text-ink-muted'
                                : activeExStats.deltaReps >= 0
                                  ? 'text-positive font-semibold'
                                  : 'text-danger font-semibold'
                            }
                          >
                            {activeExStats.deltaReps === null
                              ? '—'
                              : activeExStats.deltaReps >= 0
                                ? `+${activeExStats.deltaReps} reps`
                                : `${activeExStats.deltaReps} reps`}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <span className="text-ink-muted">PR e1RM: </span>
                          <span className="text-accent-text font-semibold">
                            {formatWeight(activeExStats.bestE1RM, unit)}
                          </span>
                        </div>
                        <div>
                          <span className="text-ink-muted">{t('an_m_weight')}: </span>
                          <span className="text-ink font-semibold">
                            {formatWeight(activeExStats.maxLoad, unit)}
                          </span>
                        </div>
                        <div>
                          <span className="text-ink-muted">Trend: </span>
                          <span
                            className={
                              activeExStats.delta === null
                                ? 'text-ink-muted'
                                : activeExStats.delta >= 0
                                  ? 'text-positive font-semibold'
                                  : 'text-danger font-semibold'
                            }
                          >
                            {activeExStats.delta === null
                              ? '—'
                              : activeExStats.delta >= 0
                                ? `+${formatWeight(activeExStats.delta, unit)}`
                                : formatWeight(activeExStats.delta, unit)}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {exerciseProgress.length === 0 ? (
                <div className="h-[250px] flex items-center justify-center text-sm text-ink-muted border border-dashed border-line rounded-xl">
                  {t('an_no_ex_data')}
                </div>
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={exerciseProgressDisplay}
                      margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="amberFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#F2A024" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#F2A024" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--ferro-chart-grid)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="dateLabel"
                        tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                        axisLine={{ stroke: 'var(--ferro-chart-grid)' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        domain={['auto', 'auto']}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--ferro-chart-tooltip-bg)',
                          border: '1px solid var(--ferro-chart-tooltip-border)',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: 'var(--ferro-ink)',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey={
                          effectiveStrengthMetric === 'e1rm'
                            ? 'bestE1RMDisplay'
                            : effectiveStrengthMetric === 'weight'
                              ? 'bestWeightDisplay'
                              : effectiveStrengthMetric === 'reps'
                                ? 'bestReps'
                                : 'volumeDisplay'
                        }
                        name={
                          effectiveStrengthMetric === 'e1rm'
                            ? t('an_m_e1rm')
                            : effectiveStrengthMetric === 'weight'
                              ? t('an_m_weight')
                              : effectiveStrengthMetric === 'reps'
                                ? t('an_m_reps')
                                : t('an_m_volume')
                        }
                        stroke="#F2A024"
                        strokeWidth={2.5}
                        fill="url(#amberFill)"
                        dot={{ r: 4, fill: '#F2A024', strokeWidth: 0 }}
                        activeDot={{ r: 6, fill: '#F59E0B' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* 8-Week Volume & Tonnage Macro Trend */}
            <div className="xl:col-span-5 bg-surface border border-line rounded-2xl ferro-panel p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
                  {t('an_trend_title')}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {t('an_trend_sub')}
                </p>
              </div>

              <div className="h-[295px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={weeklyTrendDisplay}
                    margin={{ top: 10, right: 4, left: -16, bottom: 0 }}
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
                      yAxisId="sets"
                      tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="kg"
                      orientation="right"
                      width={44}
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)
                      }
                      tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--ferro-chart-tooltip-bg)',
                        border: '1px solid var(--ferro-chart-tooltip-border)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: 'var(--ferro-ink)',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      yAxisId="sets"
                      dataKey="totalEffectiveSets"
                      name={t('an_leg_eff_sets')}
                      fill="#38BDF8"
                      radius={[4, 4, 0, 0]}
                      barSize={22}
                    />
                    <Line
                      yAxisId="kg"
                      type="monotone"
                      dataKey="tonnageDisplay"
                      name={`${t('an_leg_tonnage')} (${unit})`}
                      stroke="#F2A024"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#F2A024' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
