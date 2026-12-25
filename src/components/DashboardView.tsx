import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  Play,
  Save,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import heroBarbellImg from '../assets/images/ferro_hero_barbell_1797803392150.jpg';
import { useI18n } from '../i18n/I18nContext';
import type {
  AppSection,
  Exercise,
  Mesocycle,
  UserProfile,
  WeeklyProgram,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/gym';
import {
  computeMuscleVolumesForWindow,
  computeWeeklyMuscleVolumes,
  computeWeeklyTrend,
  formatDuration,
  matchesSearchQuery,
} from '../utils/analytics';
import { computeMonthlyRecap } from '../utils/calculators';
import { formatTonnage, formatTonnageNumber, formatWeight } from '../utils/units';
import { ActivityHeatmap } from './ActivityHeatmap';

interface DashboardViewProps {
  profile: UserProfile;
  workouts: WorkoutSession[];
  templates: WorkoutTemplate[];
  programs: WeeklyProgram[];
  mesocycles: Mesocycle[];
  exercises: Exercise[];
  onNavigate: (section: AppSection) => void;
  onStartTemplate: (template: WorkoutTemplate, program?: WeeklyProgram) => void;
  onStartEmpty: () => void;
  onUpdateSessionNotes: (
    workoutId: string,
    notes: string,
    sessionRpe: number,
    title: string
  ) => Promise<void>;
  onDeleteSession: (workoutId: string) => Promise<void>;
  onLoadStarterPack: () => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  workouts,
  templates,
  programs,
  mesocycles,
  exercises,
  onNavigate,
  onStartTemplate,
  onStartEmpty,
  onUpdateSessionNotes,
  onDeleteSession,
  onLoadStarterPack,
}) => {
  const { locale, t, tm, tmShort, tDay } = useI18n();
  const unit = profile.unit === 'lb' ? 'lb' : 'kg';
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [rpeDraftStr, setRpeDraftStr] = useState('8');
  const [savingNote, setSavingNote] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const activeProgram = programs.find((p) => p.isActive) || programs[0];
  const activeMesocycle = mesocycles.find((m) => m.status === 'active') || mesocycles[0];
  const todayIdx = (new Date().getDay() + 6) % 7;
  const todayDay = activeProgram?.days?.[todayIdx];
  const todayTemplate =
    todayDay && !todayDay.isRestDay && todayDay.templateId
      ? templates.find((tpl) => tpl.id === todayDay.templateId)
      : undefined;

  const muscleVolumes = useMemo(
    () => computeWeeklyMuscleVolumes(workouts, exerciseMap, new Date(), profile),
    [workouts, exerciseMap, profile]
  );
  const rolling7dMuscleVolumes = useMemo(
    () => computeMuscleVolumesForWindow(workouts, exerciseMap, 'last_7_days', new Date(), profile),
    [workouts, exerciseMap, profile]
  );
  const weeklyTrend = useMemo(
    () => computeWeeklyTrend(workouts, exerciseMap, 6),
    [workouts, exerciseMap]
  );
  const monthlyRecap = useMemo(
    () => computeMonthlyRecap(workouts, exerciseMap, locale),
    [workouts, exerciseMap, locale]
  );

  const currentWeek = weeklyTrend[weeklyTrend.length - 1];
  const prevWeek = weeklyTrend[weeklyTrend.length - 2];

  const allTimeAvgRpe = useMemo(() => {
    const valid = workouts.filter((w) => Number.isFinite(w.sessionRpe) && w.sessionRpe > 0);
    if (valid.length === 0) return null;
    const sum = valid.reduce((acc, w) => acc + w.sessionRpe, 0);
    return Math.round((sum / valid.length) * 10) / 10;
  }, [workouts]);

  const filteredWorkouts = useMemo(() => {
    if (!historySearch.trim()) return workouts;
    return workouts.filter((w) => {
      const exNames = w.entries
        .map((e) => exerciseMap.get(e.exerciseId)?.name ?? e.exerciseName)
        .join(' ');
      return matchesSearchQuery(`${w.title} ${w.notes} ${exNames}`, historySearch);
    });
  }, [workouts, historySearch, exerciseMap]);

  const visibleWorkouts = useMemo(() => {
    if (showAllHistory || historySearch.trim().length > 0) return filteredWorkouts;
    return filteredWorkouts.slice(0, 10);
  }, [filteredWorkouts, showAllHistory, historySearch]);

  const { topTrainedMuscles, showingRolling7d } = useMemo(() => {
    const curr = [...muscleVolumes].filter((m) => m.totalEffectiveSets > 0);
    const useRolling = curr.length === 0;
    const source = useRolling
      ? [...rolling7dMuscleVolumes].filter((m) => m.totalEffectiveSets > 0)
      : curr;
    return {
      showingRolling7d: useRolling && source.length > 0,
      topTrainedMuscles: source
        .sort((a, b) => b.totalEffectiveSets - a.totalEffectiveSets)
        .slice(0, 6)
        .map((m) => ({
          ...m,
          muscleLabel: tmShort(m.muscle),
        })),
    };
  }, [muscleVolumes, rolling7dMuscleVolumes, tmShort]);

  const openSessionDetails = (w: WorkoutSession) => {
    setConfirmDeleteId(null);
    if (expandedWorkoutId === w.id) {
      setExpandedWorkoutId(null);
      return;
    }
    setExpandedWorkoutId(w.id);
    setTitleDraft(w.title || '');
    setNoteDraft(w.notes || '');
    setRpeDraftStr(String(w.sessionRpe || 8));
  };

  const handleSaveNote = async (w: WorkoutSession) => {
    setSavingNote(true);
    try {
      const parsedRpe = Number(rpeDraftStr.replace(',', '.'));
      const clampedRpe = Number.isFinite(parsedRpe)
        ? Math.round(Math.max(1, Math.min(10, parsedRpe)) * 2) / 2
        : w.sessionRpe || 8;
      const safeTitle = titleDraft.trim() || w.title;
      setRpeDraftStr(String(clampedRpe));
      await onUpdateSessionNotes(w.id, noteDraft, clampedRpe, safeTitle);
    } finally {
      setSavingNote(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onLoadStarterPack();
    } finally {
      setSeeding(false);
    }
  };

  // 7-day weekly strip (Mon=0..Sun=6) showing logged sessions & scheduled plan
  const weekDaysStrip = useMemo(() => {
    const now = new Date();
    const mondayOffset = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(now.getDate() - mondayOffset);

    const loggedDayKeys = new Set<string>();
    for (const w of workouts) {
      const dt = new Date(w.performedAtIso);
      if (Number.isNaN(dt.getTime())) continue;
      loggedDayKeys.add(`${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`);
    }

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const sched = activeProgram?.days?.find((day) => day.dayIndex === i);
      const tpl =
        sched && !sched.isRestDay && sched.templateId
          ? templates.find((item) => item.id === sched.templateId)
          : undefined;
      return {
        idx: i,
        dateNum: d.getDate(),
        isToday: i === mondayOffset,
        completed: loggedDayKeys.has(key),
        template: tpl,
        isRest: sched ? sched.isRestDay : true,
      };
    });
  }, [activeProgram, templates, workouts]);

  const weeklyGoalTarget = useMemo(() => {
    const scheduledCount = activeProgram?.days?.filter((d) => !d.isRestDay && d.templateId).length ?? 0;
    return scheduledCount > 0 ? scheduledCount : 4;
  }, [activeProgram]);

  const weeklySessionsDone = currentWeek?.sessionsCount ?? 0;
  const goalPct = Math.min(1, weeklySessionsDone / Math.max(1, weeklyGoalTarget));
  const goalRingRadius = 32;
  const goalRingCirc = 2 * Math.PI * goalRingRadius;
  const goalRingOffset = goalRingCirc * (1 - goalPct);

  const topMonthMaxSets = Math.max(
    1,
    ...monthlyRecap.topMuscles.map((m) => m.sets)
  );

  return (
    <div className="space-y-7">
      {/* Architectural Studio Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-line-strong ferro-panel-lg bg-[#0B0B0E] text-[#F5F4F0]">
        <img
          src={heroBarbellImg}
          alt="Minimalist barbell power rack in dramatic tungsten lighting"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-75 scale-[1.01]"
        />
        {/* Calibrated editorial scrim — lets warm rack photography breathe on the right while locking contrast on the left */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/74 to-[#09090B]/28" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/70 via-transparent to-transparent" />

        <div className="relative z-10 p-5 sm:p-8 lg:px-10 lg:py-9 flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-8">
          <div className="space-y-3.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/75">
              <span className="inline-block w-5 h-[2px] rounded-full bg-accent shrink-0" aria-hidden="true" />
              <span>{t('dash_welcome')}</span>
              <span className="text-white font-semibold">{profile.displayName}</span>
              {activeMesocycle && (
                <>
                  <span aria-hidden="true" className="text-white/35">·</span>
                  <span className="text-[#F5AE3D] font-medium">{activeMesocycle.name}</span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[56px] font-bold text-white leading-[0.96] tracking-[-0.015em] text-balance">
              {todayTemplate
                ? `${t('dash_today_prefix')} ${todayTemplate.name}`
                : todayDay?.isRestDay
                  ? `${t('today')} · ${t('dash_rest_day_title')}`
                  : t('dash_ready_title')}
            </h1>

            <p className="text-sm sm:text-[15px] text-white/72 max-w-xl leading-relaxed">
              {todayTemplate && activeProgram
                ? `${todayTemplate.items.length} ${t('exercises_unit')} · ${t('prg_week_of', {
                    cur: activeProgram.currentWeek,
                    tot: activeProgram.cycleWeeks,
                  })} · ${activeProgram.name}`
                : t('dash_ready_sub')}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1.5">
              {todayTemplate ? (
                <button
                  type="button"
                  onClick={() => onStartTemplate(todayTemplate, activeProgram)}
                  className="ferro-btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {t('dash_start_today')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartEmpty}
                  className="ferro-btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {t('dash_new_session')}
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('program')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white text-sm font-medium backdrop-blur-md transition-colors whitespace-nowrap cursor-pointer"
              >
                {t('dash_weekly_program_btn')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Integrated Architectural Weekly Target Ring (no boxed card-within-card) */}
          <div className="flex items-center gap-4 sm:gap-5 border-t border-white/15 pt-5 lg:border-t-0 lg:pt-0 lg:border-l lg:pl-8 shrink-0">
            <div className="relative w-[84px] h-[84px] flex items-center justify-center shrink-0">
              <svg className="w-[84px] h-[84px] -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r={goalRingRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="5"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={goalRingRadius}
                  fill="none"
                  stroke={goalPct >= 1 ? '#34D399' : '#F2A024'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={goalRingCirc}
                  strokeDashoffset={goalRingOffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className="font-mono-tabular text-lg font-bold text-white">
                  {weeklySessionsDone}/{weeklyGoalTarget}
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/60">
                {t('dash_goal_ring_label')}
              </div>
              <div className="font-display text-3xl font-bold text-white tabular-nums leading-none">
                {currentWeek?.totalEffectiveSets ?? 0}
                <span className="font-sans text-xs font-medium text-white/65 ml-1.5">
                  {t('sets_unit')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Unified 7-Day Cadence Strip (single crisp container divided by hairlines) */}
      <section className="bg-surface border border-line rounded-2xl ferro-panel overflow-hidden">
        <div className="px-5 py-3 border-b border-line flex items-center justify-between gap-2">
          <span className="ferro-kicker">{t('dash_week_strip_title')}</span>
          {activeProgram && (
            <span className="text-[11px] font-mono-tabular text-ink-muted">
              {t('prg_week_of', {
                cur: activeProgram.currentWeek,
                tot: activeProgram.cycleWeeks,
              })}
            </span>
          )}
        </div>
        <div className="grid grid-cols-7 divide-x divide-line">
          {weekDaysStrip.map((d) => {
            const clickable = Boolean(d.template);
            const Tag = clickable ? 'button' : 'div';
            return (
              <Tag
                key={d.idx}
                {...(clickable
                  ? {
                      type: 'button' as const,
                      onClick: () => onStartTemplate(d.template!, activeProgram),
                    }
                  : {})}
                className={`relative px-1.5 py-3.5 flex flex-col items-center justify-between gap-2 text-center transition-colors ${
                  d.isToday
                    ? 'bg-accent-soft/75 text-ink'
                    : d.completed
                      ? 'bg-emerald-500/[0.04] text-ink'
                      : 'bg-transparent text-ink-muted'
                } ${clickable ? 'hover:bg-elevated/70 cursor-pointer' : ''}`}
              >
                {d.isToday && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-1.5 sm:inset-x-3 h-[2px] rounded-b-full bg-accent"
                  />
                )}
                <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-ink-muted">
                  {tDay(d.idx).slice(0, 3)}
                </span>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-mono-tabular text-xs font-bold transition-transform ${
                    d.completed
                      ? 'bg-emerald-500 text-slate-950'
                      : d.isToday
                        ? 'bg-accent text-[#0D0D0F]'
                        : 'bg-surface-alt text-ink'
                  }`}
                >
                  {d.completed ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : d.dateNum}
                </div>
                <span className="hidden sm:block text-[11px] font-medium truncate max-w-full px-1.5 text-ink-2">
                  {d.completed
                    ? t('dash_done_short')
                    : d.template
                      ? d.template.name.split('—')[0].trim()
                      : t('dash_rest_short')}
                </span>
              </Tag>
            );
          })}
        </div>
      </section>

      {/* Optional one-time starter pack loader for fresh accounts */}
      {!profile.demoSeeded && workouts.length === 0 && (
        <div className="bg-surface border border-accent/35 rounded-2xl ferro-panel p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-ink">{t('dash_starter_title')}</h2>
            <p className="text-xs text-ink-muted max-w-2xl leading-relaxed">
              {t('dash_starter_desc')}
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-soft hover:bg-accent/20 border border-accent/35 text-accent-text text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            <Database className="w-4 h-4" />
            {seeding ? t('dash_starter_loading') : t('dash_starter_btn')}
          </button>
        </div>
      )}

      {/* Editorial Open KPI Band */}
      <section className="bg-surface border border-line rounded-2xl ferro-panel grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
        <div className="p-4 sm:p-6 space-y-1.5 min-w-0">
          <div className="ferro-kicker truncate">{t('dash_kpi_sets')}</div>
          <div className="font-display text-3xl sm:text-[44px] font-bold text-ink tabular-nums leading-none">
            {currentWeek?.totalEffectiveSets ?? 0}
          </div>
          <div className="text-[11px] sm:text-xs font-mono-tabular text-ink-muted truncate">
            {t('dash_kpi_prev')} {prevWeek?.totalEffectiveSets ?? 0} {t('sets_unit')}
          </div>
        </div>
        <div className="p-4 sm:p-6 space-y-1.5 min-w-0 border-l border-line">
          <div className="ferro-kicker truncate">{t('dash_kpi_tonnage')}</div>
          <div className="font-display text-3xl sm:text-[44px] font-bold text-accent-text tabular-nums leading-none flex flex-wrap items-baseline gap-x-1">
            <span>{formatTonnageNumber(currentWeek?.tonnageKg ?? 0, unit, locale)}</span>
            <span className="font-mono-tabular text-xs font-medium text-ink-muted">
              {unit}
            </span>
          </div>
          <div className="text-[11px] sm:text-xs text-ink-muted truncate">
            {currentWeek?.sessionsCount ?? 0} {t('dash_kpi_sessions_week')}
          </div>
        </div>
        <div className="p-4 sm:p-6 space-y-1.5 min-w-0 border-t lg:border-t-0 lg:border-l border-line">
          <div className="ferro-kicker truncate">{t('dash_kpi_templates')}</div>
          <div className="font-display text-3xl sm:text-[44px] font-bold text-ink tabular-nums leading-none">
            {templates.length}
          </div>
          <div className="text-[11px] sm:text-xs text-ink-muted truncate">
            {exercises.length} {t('dash_kpi_in_library')}
          </div>
        </div>
        <div className="p-4 sm:p-6 space-y-1.5 min-w-0 border-t border-l lg:border-t-0 border-line">
          <div className="ferro-kicker truncate">{t('dash_kpi_saved')}</div>
          <div className="font-display text-3xl sm:text-[44px] font-bold text-positive tabular-nums leading-none">
            {workouts.length}
          </div>
          <div className="text-[11px] sm:text-xs text-ink-muted truncate">
            {t('dash_kpi_avg_rpe')} {allTimeAvgRpe !== null ? allTimeAvgRpe.toFixed(1) : '—'}
          </div>
        </div>
      </section>

      {/* Activity Heatmap + Monthly Recap */}
      <div className="grid xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <ActivityHeatmap workouts={workouts} unit={unit} />
        </div>

        <div className="xl:col-span-5 bg-surface border border-line rounded-2xl ferro-panel p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-2 border-b border-line pb-3.5">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink leading-tight">
                {t('dash_recap_title')}
              </h2>
              <p className="text-xs text-ink-muted capitalize mt-0.5">
                {monthlyRecap.monthLabel}
              </p>
            </div>
            {monthlyRecap.tonnageDeltaPct !== null && (
              <span
                className={`font-mono-tabular text-xs font-semibold ${
                  monthlyRecap.tonnageDeltaPct >= 0
                    ? 'text-positive'
                    : 'text-danger'
                }`}
              >
                {monthlyRecap.tonnageDeltaPct >= 0 ? '+' : ''}
                {monthlyRecap.tonnageDeltaPct}% {t('dash_recap_vs_prev')}
              </span>
            )}
          </div>

          {monthlyRecap.sessionsCount === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center text-xs text-ink-muted p-6">
              {t('dash_recap_empty')}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-x-4 sm:gap-x-6 gap-y-4">
                <div className="min-w-0">
                  <div className="ferro-kicker">{t('sessions_unit')}</div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums leading-tight mt-0.5 flex flex-wrap items-baseline gap-x-1.5">
                    <span>{monthlyRecap.sessionsCount}</span>
                    <span className="font-mono-tabular text-xs font-normal text-ink-muted">
                      {monthlyRecap.workingSets} {t('sets_unit')}
                    </span>
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="ferro-kicker">{t('dash_kpi_tonnage')}</div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-accent-text tabular-nums leading-tight mt-0.5 truncate">
                    {formatTonnage(monthlyRecap.tonnageKg, unit, locale)}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="ferro-kicker">{t('dash_recap_duration')}</div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-info tabular-nums leading-tight mt-0.5">
                    {monthlyRecap.totalDurationSeconds > 0
                      ? formatDuration(monthlyRecap.totalDurationSeconds)
                      : '—'}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="ferro-kicker">{t('dash_recap_prs')}</div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-positive tabular-nums leading-tight inline-flex items-center gap-1.5 mt-0.5">
                    <Award className="w-5 h-5" />
                    {monthlyRecap.prCount}
                  </div>
                </div>
              </div>

              {monthlyRecap.topMuscles.length > 0 && (
                <div className="space-y-2.5 pt-4 border-t border-line">
                  <div className="ferro-kicker">{t('dash_recap_top_muscles')}</div>
                  <div className="space-y-2.5">
                    {monthlyRecap.topMuscles.map((m) => (
                      <div key={m.muscle} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-ink-2 font-medium truncate">{tm(m.muscle)}</span>
                          <span className="font-mono-tabular font-semibold text-ink shrink-0">
                            {m.sets}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-surface-alt overflow-hidden">
                          <div
                            className="h-full rounded-full bg-accent transition-all duration-300"
                            style={{
                              width: `${Math.max(8, Math.round((m.sets / topMonthMaxSets) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Split: Recent Sessions Logbook + Weekly Volume Snapshot */}
      <div className="grid xl:grid-cols-12 gap-6">
        {/* Recent Sessions Ledger + Inline Session Notes Editor */}
        <div className="xl:col-span-7 bg-surface border border-line rounded-2xl ferro-panel overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-line space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink leading-tight">
                  {t('dash_history_title')}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">{t('dash_history_sub')}</p>
              </div>
              <span className="font-mono-tabular text-xs text-ink-muted whitespace-nowrap">
                {visibleWorkouts.length}/{filteredWorkouts.length}
              </span>
            </div>
            {workouts.length > 0 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder={t('dash_search_history')}
                  className="ferro-input w-full pl-9 pr-8 py-2 rounded-xl text-xs placeholder:text-ink-muted"
                />
                {historySearch && (
                  <button
                    type="button"
                    onClick={() => setHistorySearch('')}
                    aria-label={t('close')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {workouts.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">{t('dash_history_empty')}</div>
          ) : filteredWorkouts.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">{t('ex_no_results')}</div>
          ) : (
            <>
              <div className="divide-y divide-line">
                {visibleWorkouts.map((w) => {
                  const isOpen = expandedWorkoutId === w.id;
                  const d = new Date(w.performedAtIso);
                  const dateStr = Number.isNaN(d.getTime())
                    ? '—'
                    : d.toLocaleDateString(locale, {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      });

                  return (
                    <div key={w.id} className="transition-colors">
                      <button
                        type="button"
                        onClick={() => openSessionDetails(w)}
                        className="w-full text-left px-5 sm:px-6 py-4 hover:bg-surface-alt/80 flex items-center justify-between gap-4 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-ink truncate">
                              {w.title}
                            </span>
                            {w.notes && (
                              <StickyNote className="w-3.5 h-3.5 text-accent-text shrink-0" />
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted font-mono-tabular">
                            <span>{dateStr}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {w.totalWorkingSets} {t('sets_unit')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-ink-2">
                              {formatTonnage(w.totalVolumeKg, unit, locale)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>RPE {w.sessionRpe}</span>
                            {w.durationSeconds > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{formatDuration(w.durationSeconds)}</span>
                              </>
                            )}
                          </div>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="px-5 sm:px-6 pb-5 pt-3 bg-surface-alt/70 border-t border-line space-y-4">
                          {/* Exercise sets summary */}
                          <div className="space-y-1.5">
                            {w.entries.map((e, idx) => {
                              const working = e.sets.filter(
                                (s) => s.completed && s.setType !== 'riscaldamento' && s.reps > 0
                              );
                              const displayName =
                                exerciseMap.get(e.exerciseId)?.name ?? e.exerciseName;
                              return (
                                <div
                                  key={`${e.exerciseId}-${idx}`}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs py-1.5 border-b border-line last:border-0"
                                >
                                  <span className="text-ink font-medium">{displayName}</span>
                                  <span className="font-mono-tabular text-ink-muted">
                                    {working
                                      .map((s) => `${formatWeight(s.weightKg, unit)}×${s.reps}`)
                                      .join(' · ') || t('dash_no_working_sets')}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          {/* Session Title, RPE & Notes Editor */}
                          <div className="space-y-2.5 pt-3 border-t border-line">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                              <label className="flex-1 flex items-center gap-2 min-w-0">
                                <span className="text-ink-muted shrink-0">
                                  {t('dash_session_title_label')}:
                                </span>
                                <input
                                  type="text"
                                  maxLength={120}
                                  value={titleDraft}
                                  onChange={(e) => setTitleDraft(e.target.value)}
                                  className="ferro-input flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs"
                                />
                              </label>
                              <label className="inline-flex items-center gap-2 text-ink-muted shrink-0">
                                <span>RPE:</span>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={rpeDraftStr}
                                  onChange={(e) => setRpeDraftStr(e.target.value)}
                                  onBlur={() => {
                                    const n = Number(rpeDraftStr.replace(',', '.'));
                                    const clamped = Number.isFinite(n)
                                      ? Math.round(Math.max(1, Math.min(10, n)) * 2) / 2
                                      : w.sessionRpe || 8;
                                    setRpeDraftStr(String(clamped));
                                  }}
                                  className="ferro-input w-16 px-2.5 py-1.5 rounded-lg font-mono-tabular text-xs"
                                />
                              </label>
                            </div>
                            <div className="text-xs font-semibold text-accent-text">
                              {t('dash_session_notes')}
                            </div>
                            <textarea
                              rows={2}
                              maxLength={2000}
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              placeholder={t('dash_notes_placeholder')}
                              className="ferro-input w-full px-3 py-2 rounded-xl text-xs placeholder:text-ink-muted"
                            />
                            <div className="flex items-center justify-between pt-1 gap-2">
                              {confirmDeleteId === w.id ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      setConfirmDeleteId(null);
                                      setExpandedWorkoutId(null);
                                      await onDeleteSession(w.id);
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    {t('confirm_delete')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1.5 text-xs text-ink-muted hover:text-ink cursor-pointer"
                                  >
                                    {t('no')}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(w.id)}
                                  className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-danger transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  {t('dash_delete_session')}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={savingNote}
                                onClick={() => handleSaveNote(w)}
                                className="ferro-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                              >
                                <Save className="w-3.5 h-3.5 text-accent-text" />
                                {savingNote ? t('saving') : t('dash_save_notes')}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {!historySearch.trim() && filteredWorkouts.length > 10 && (
                <div className="px-5 py-3.5 border-t border-line text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllHistory((prev) => !prev)}
                    className="text-xs font-semibold text-accent-text hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    {showAllHistory
                      ? t('dash_show_less_history')
                      : t('dash_show_all_history', { n: filteredWorkouts.length })}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Weekly Direct/Indirect Volume Snapshot */}
        <div className="xl:col-span-5 bg-surface border border-line rounded-2xl ferro-panel p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink leading-tight">
                {t('dash_top_volume_title')}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                {showingRolling7d ? t('dash_top_volume_7d') : t('dash_top_volume_sub')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-semibold text-accent-text hover:opacity-80 transition-opacity whitespace-nowrap cursor-pointer"
            >
              {t('dash_details_link')}
            </button>
          </div>

          {topTrainedMuscles.length === 0 ? (
            <div className="flex-1 min-h-[220px] flex items-center justify-center text-center text-xs text-ink-muted border border-dashed border-line rounded-xl p-6">
              {t('dash_top_volume_empty')}
            </div>
          ) : (
            <div className="h-[256px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topTrainedMuscles}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--ferro-chart-grid)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="muscleLabel"
                    width={86}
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
                      boxShadow: 'var(--ferro-card-shadow)',
                    }}
                  />
                  <Bar
                    dataKey="directSets"
                    name={t('an_leg_direct')}
                    stackId="a"
                    fill="#F2A024"
                    barSize={16}
                  />
                  <Bar
                    dataKey="indirectSets"
                    name={t('an_leg_indirect')}
                    stackId="a"
                    fill="#38BDF8"
                    radius={[0, 5, 5, 0]}
                    barSize={16}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="pt-3.5 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span>{t('dash_fractional_ref')}</span>
            <button
              type="button"
              onClick={() => onNavigate('periodization')}
              className="text-ink font-medium hover:text-accent-text transition-colors whitespace-nowrap cursor-pointer"
            >
              {t('dash_sra_link')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
