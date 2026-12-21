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
  normalizeSearchText,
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
    () => computeWeeklyMuscleVolumes(workouts, exerciseMap),
    [workouts, exerciseMap]
  );
  const rolling7dMuscleVolumes = useMemo(
    () => computeMuscleVolumesForWindow(workouts, exerciseMap, 'last_7_days'),
    [workouts, exerciseMap]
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
    const q = normalizeSearchText(historySearch);
    if (!q) return workouts;
    return workouts.filter((w) => {
      const exNames = w.entries
        .map((e) => exerciseMap.get(e.exerciseId)?.name ?? e.exerciseName)
        .join(' ');
      const haystack = normalizeSearchText(`${w.title} ${w.notes} ${exNames}`);
      return haystack.includes(q);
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
    <div className="space-y-6">
      {/* Editorial Hero Card with Barbell Studio Backdrop & Weekly Goal Ring */}
      <div className="relative rounded-2xl overflow-hidden border border-line-strong ferro-panel bg-surface dark:bg-[#0A0C10]">
        <img
          src={heroBarbellImg}
          alt="Minimalist barbell power rack in dramatic lighting"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-22 dark:opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#FFFFFF]/96 via-[#F8F9FB]/88 to-[#F4F5F7]/70 dark:from-[#090B0E]/95 dark:via-[#090B0E]/82 dark:to-[#090B0E]/55" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-2 dark:text-slate-300">
              <span>{t('dash_welcome')}</span>
              <span className="text-ink dark:text-white font-semibold">{profile.displayName}</span>
              {activeMesocycle && (
                <>
                  <span aria-hidden="true" className="text-ink-muted dark:text-slate-500">·</span>
                  <span className="text-amber-600 dark:text-amber-400 font-medium">{activeMesocycle.name}</span>
                </>
              )}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-bold text-ink dark:text-white leading-[0.98] tracking-tight text-balance">
              {todayTemplate
                ? `${t('dash_today_prefix')} ${todayTemplate.name}`
                : todayDay?.isRestDay
                  ? `${t('today')} · ${t('dash_rest_day_title')}`
                  : t('dash_ready_title')}
            </h1>

            <p className="text-sm text-ink-2 dark:text-slate-300 max-w-xl leading-relaxed">
              {todayTemplate && activeProgram
                ? `${todayTemplate.items.length} ${t('exercises_unit')} · ${t('prg_week_of', {
                    cur: activeProgram.currentWeek,
                    tot: activeProgram.cycleWeeks,
                  })} · ${activeProgram.name}`
                : t('dash_ready_sub')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {todayTemplate ? (
                <button
                  type="button"
                  onClick={() => onStartTemplate(todayTemplate, activeProgram)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-transform active:scale-[0.98] whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {t('dash_start_today')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartEmpty}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-transform active:scale-[0.98] whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {t('dash_new_session')}
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('program')}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-ink/8 hover:bg-ink/12 border border-line-strong text-ink dark:bg-white/10 dark:hover:bg-white/15 dark:border-white/15 dark:text-white text-sm font-medium backdrop-blur-sm transition-colors whitespace-nowrap"
              >
                {t('dash_weekly_program_btn')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekly Target SVG Progress Ring */}
          <div className="flex items-center gap-4 lg:flex-col lg:items-center lg:gap-2 shrink-0 bg-surface/85 dark:bg-black/35 backdrop-blur-md border border-line dark:border-white/10 rounded-2xl px-5 py-4">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r={goalRingRadius}
                  fill="none"
                  stroke="currentColor"
                  className="text-line-strong dark:text-white/15"
                  strokeWidth="6"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={goalRingRadius}
                  fill="none"
                  stroke={goalPct >= 1 ? '#10B981' : '#F59E0B'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={goalRingCirc}
                  strokeDashoffset={goalRingOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className="font-mono-tabular text-lg font-bold text-ink dark:text-white">
                  {weeklySessionsDone}/{weeklyGoalTarget}
                </span>
              </div>
            </div>
            <div className="text-left lg:text-center">
              <div className="text-xs font-semibold text-ink dark:text-white">
                {t('dash_goal_ring_label')}
              </div>
              <div className="text-[11px] text-ink-muted dark:text-slate-300 font-mono-tabular mt-0.5">
                {currentWeek?.totalEffectiveSets ?? 0} {t('sets_unit')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 7-Day Week Strip (inspired by openGym & GymMane) */}
      <div className="bg-surface border border-line rounded-2xl p-4 sm:px-5 ferro-panel space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-ink">
            {t('dash_week_strip_title')}
          </span>
          {activeProgram && (
            <span className="text-[11px] font-mono-tabular text-ink-muted">
              {t('prg_week_of', {
                cur: activeProgram.currentWeek,
                tot: activeProgram.cycleWeeks,
              })}
            </span>
          )}
        </div>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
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
                className={`rounded-xl px-1.5 py-2.5 flex flex-col items-center justify-between gap-1.5 border text-center transition-colors ${
                  d.isToday
                    ? 'bg-amber-500/12 border-amber-500/50 text-ink'
                    : d.completed
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-ink'
                      : 'bg-canvas border-line text-ink-muted'
                } ${clickable ? 'hover:border-amber-500/60 cursor-pointer' : ''}`}
              >
                <span className="text-[10px] font-mono-tabular uppercase tracking-wider">
                  {tDay(d.idx).slice(0, 3)}
                </span>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-mono-tabular text-xs font-bold ${
                    d.completed
                      ? 'bg-emerald-500 text-slate-950'
                      : d.isToday
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-elevated text-ink'
                  }`}
                >
                  {d.completed ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : d.dateNum}
                </div>
                <span className="hidden sm:block text-[10px] truncate max-w-full px-1">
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
      </div>

      {/* Optional one-time starter pack loader for fresh accounts */}
      {!profile.demoSeeded && workouts.length === 0 && (
        <div className="bg-surface-alt border border-amber-500/30 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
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
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            {seeding ? t('dash_starter_loading') : t('dash_starter_btn')}
          </button>
        </div>
      )}

      {/* Editorial Open KPI Band (single surface with clean hairline dividers) */}
      <div className="bg-surface border border-line rounded-2xl ferro-panel grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-line">
        <div className="p-5 space-y-1">
          <div className="text-xs text-ink-muted">{t('dash_kpi_sets')}</div>
          <div className="font-display text-4xl font-bold text-ink tabular-nums leading-none">
            {currentWeek?.totalEffectiveSets ?? 0}
          </div>
          <div className="text-xs font-mono-tabular text-ink-muted">
            {t('dash_kpi_prev')} {prevWeek?.totalEffectiveSets ?? 0} {t('sets_unit')}
          </div>
        </div>
        <div className="p-5 space-y-1 border-l lg:border-l-0 border-line">
          <div className="text-xs text-ink-muted">{t('dash_kpi_tonnage')}</div>
          <div className="font-display text-4xl font-bold text-amber-500 tabular-nums leading-none">
            {formatTonnageNumber(currentWeek?.tonnageKg ?? 0, unit, locale)}
            <span className="font-mono-tabular text-xs font-medium text-ink-muted ml-1">
              {unit}
            </span>
          </div>
          <div className="text-xs text-ink-muted">
            {currentWeek?.sessionsCount ?? 0} {t('dash_kpi_sessions_week')}
          </div>
        </div>
        <div className="p-5 space-y-1">
          <div className="text-xs text-ink-muted">{t('dash_kpi_templates')}</div>
          <div className="font-display text-4xl font-bold text-ink tabular-nums leading-none">
            {templates.length}
          </div>
          <div className="text-xs text-ink-muted">
            {exercises.length} {t('dash_kpi_in_library')}
          </div>
        </div>
        <div className="p-5 space-y-1 border-l lg:border-l-0 border-line">
          <div className="text-xs text-ink-muted">{t('dash_kpi_saved')}</div>
          <div className="font-display text-4xl font-bold text-emerald-500 tabular-nums leading-none">
            {workouts.length}
          </div>
          <div className="text-xs text-ink-muted">
            {t('dash_kpi_avg_rpe')} {allTimeAvgRpe !== null ? allTimeAvgRpe.toFixed(1) : '—'}
          </div>
        </div>
      </div>

      {/* Activity Heatmap + Monthly Recap */}
      <div className="grid xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <ActivityHeatmap workouts={workouts} unit={unit} />
        </div>

        <div className="xl:col-span-5 bg-surface border border-line rounded-2xl ferro-panel p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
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
                    ? 'text-emerald-500'
                    : 'text-rose-500'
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
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <div className="text-[11px] text-ink-muted">{t('sessions_unit')}</div>
                  <div className="font-display text-3xl font-bold text-ink tabular-nums leading-tight">
                    {monthlyRecap.sessionsCount}
                    <span className="font-mono-tabular text-xs font-normal text-ink-muted ml-1.5">
                      {monthlyRecap.workingSets} {t('sets_unit')}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-ink-muted">{t('dash_kpi_tonnage')}</div>
                  <div className="font-display text-3xl font-bold text-amber-500 tabular-nums leading-tight">
                    {formatTonnage(monthlyRecap.tonnageKg, unit, locale)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-ink-muted">{t('dash_recap_duration')}</div>
                  <div className="font-display text-3xl font-bold text-sky-500 tabular-nums leading-tight">
                    {monthlyRecap.totalDurationSeconds > 0
                      ? formatDuration(monthlyRecap.totalDurationSeconds)
                      : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-ink-muted">{t('dash_recap_prs')}</div>
                  <div className="font-display text-3xl font-bold text-emerald-500 tabular-nums leading-tight inline-flex items-center gap-1.5">
                    <Award className="w-5 h-5" />
                    {monthlyRecap.prCount}
                  </div>
                </div>
              </div>

              {monthlyRecap.topMuscles.length > 0 && (
                <div className="space-y-2.5 pt-3 border-t border-line">
                  <div className="text-[11px] font-medium text-ink-muted">
                    {t('dash_recap_top_muscles')}
                  </div>
                  <div className="space-y-2">
                    {monthlyRecap.topMuscles.map((m) => (
                      <div key={m.muscle} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-ink-2 truncate">{tm(m.muscle)}</span>
                          <span className="font-mono-tabular font-semibold text-ink shrink-0">
                            {m.sets}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-elevated overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-500"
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

      {/* Main Split: Recent Sessions Logbook + Weekly Volume Mini Chart */}
      <div className="grid xl:grid-cols-12 gap-6">
        {/* Recent Sessions + Inline Session Notes Editor */}
        <div className="xl:col-span-7 bg-surface border border-line rounded-2xl ferro-panel overflow-hidden">
          <div className="px-5 py-4 border-b border-line space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  {t('dash_history_title')}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">{t('dash_history_sub')}</p>
              </div>
              <span className="font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                {visibleWorkouts.length}/{filteredWorkouts.length}
              </span>
            </div>
            {workouts.length > 0 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder={t('dash_search_history')}
                  className="w-full pl-8 pr-8 py-1.5 bg-canvas border border-line rounded-lg text-xs text-ink placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
                {historySearch && (
                  <button
                    type="button"
                    onClick={() => setHistorySearch('')}
                    aria-label={t('close')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-500 hover:text-ink"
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
                        className="w-full text-left px-5 py-4 hover:bg-elevated/60 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-ink truncate">
                              {w.title}
                            </span>
                            {w.notes && (
                              <StickyNote className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted font-mono-tabular">
                            <span>{dateStr}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {w.totalWorkingSets} {t('sets_unit')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatTonnage(w.totalVolumeKg, unit, locale)}</span>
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
                        <div className="px-5 pb-5 pt-2 bg-surface-alt border-t border-line space-y-4">
                          {/* Exercise sets summary */}
                          <div className="space-y-2">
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
                          <div className="space-y-2.5 pt-2 border-t border-line">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                              <label className="flex-1 flex items-center gap-2 min-w-0">
                                <span className="text-ink-muted shrink-0">
                                  {t('dash_session_title_label')}:
                                </span>
                                <input
                                  type="text"
                                  maxLength={120}
                                  value={titleDraft}
                                  onChange={(e) => setTitleDraft(e.target.value)}
                                  className="flex-1 min-w-0 px-2.5 py-1 bg-canvas border border-line rounded text-xs text-ink focus:outline-none focus:border-amber-500"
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
                                  className="w-16 px-2 py-1 bg-canvas border border-line rounded font-mono-tabular text-ink focus:outline-none focus:border-amber-500"
                                />
                              </label>
                            </div>
                            <div className="text-xs font-medium text-amber-400">
                              {t('dash_session_notes')}
                            </div>
                            <textarea
                              rows={2}
                              maxLength={2000}
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              placeholder={t('dash_notes_placeholder')}
                              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg text-xs text-ink focus:outline-none focus:border-amber-500"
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
                                    className="px-2.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                                  >
                                    {t('confirm_delete')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1.5 text-xs text-ink-muted hover:text-ink"
                                  >
                                    {t('no')}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(w.id)}
                                  className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-400 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  {t('dash_delete_session')}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={savingNote}
                                onClick={() => handleSaveNote(w)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-elevated hover:bg-amber-500 hover:text-slate-950 text-xs font-semibold text-ink transition-colors"
                              >
                                <Save className="w-3.5 h-3.5" />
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
                <div className="px-5 py-3 border-t border-line text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllHistory((prev) => !prev)}
                    className="text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors"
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
        <div className="xl:col-span-5 bg-surface border border-line rounded-2xl ferro-panel p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                {t('dash_top_volume_title')}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                {showingRolling7d ? t('dash_top_volume_7d') : t('dash_top_volume_sub')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-amber-400 hover:text-amber-300 whitespace-nowrap"
            >
              {t('dash_details_link')}
            </button>
          </div>

          {topTrainedMuscles.length === 0 ? (
            <div className="flex-1 min-h-[220px] flex items-center justify-center text-center text-xs text-slate-500 border border-dashed border-line rounded-lg p-6">
              {t('dash_top_volume_empty')}
            </div>
          ) : (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topTrainedMuscles}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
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
                    width={104}
                    tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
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
                  <Bar
                    dataKey="directSets"
                    name={t('an_leg_direct')}
                    stackId="a"
                    fill="#F59E0B"
                  />
                  <Bar
                    dataKey="indirectSets"
                    name={t('an_leg_indirect')}
                    stackId="a"
                    fill="#38BDF8"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="pt-3 border-t border-line flex items-center justify-between text-xs text-ink-muted">
            <span>{t('dash_fractional_ref')}</span>
            <button
              type="button"
              onClick={() => onNavigate('periodization')}
              className="text-ink hover:text-amber-400 transition-colors whitespace-nowrap"
            >
              {t('dash_sra_link')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
