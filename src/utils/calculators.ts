import type {
  Exercise,
  MuscleGroup,
  WeightUnit,
  WorkoutExerciseLog,
  WorkoutSession,
  WorkoutSetLog,
} from '../types/gym';
import { estimateE1RM, getWeekKey } from './analytics';
import { kgToDisplay } from './units';

// ============================================================================
// 1. BARBELL PLATE CALCULATOR
// ============================================================================

export interface PlateSpec {
  weight: number;
  count: number;
  color: string;
  heightRatio: number; // 0.45..1.0 for visual plate sleeve
}

export interface PlateCalculationResult {
  barWeight: number;
  targetWeight: number;
  achievableWeight: number;
  perSideWeight: number;
  remainderPerSide: number;
  platesPerSide: PlateSpec[];
}

const KG_PLATES: { weight: number; color: string; heightRatio: number }[] = [
  { weight: 25, color: '#DC2626', heightRatio: 1.0 },
  { weight: 20, color: '#2563EB', heightRatio: 0.96 },
  { weight: 15, color: '#EAB308', heightRatio: 0.88 },
  { weight: 10, color: '#16A34A', heightRatio: 0.78 },
  { weight: 5, color: '#E2E8F0', heightRatio: 0.66 },
  { weight: 2.5, color: '#1E293B', heightRatio: 0.56 },
  { weight: 1.25, color: '#64748B', heightRatio: 0.48 },
];

const LB_PLATES: { weight: number; color: string; heightRatio: number }[] = [
  { weight: 45, color: '#2563EB', heightRatio: 1.0 },
  { weight: 35, color: '#EAB308', heightRatio: 0.9 },
  { weight: 25, color: '#16A34A', heightRatio: 0.8 },
  { weight: 10, color: '#E2E8F0', heightRatio: 0.68 },
  { weight: 5, color: '#475569', heightRatio: 0.58 },
  { weight: 2.5, color: '#64748B', heightRatio: 0.48 },
];

export function calculateBarbellPlates(
  targetDisplayWeight: number,
  barDisplayWeight: number,
  unit: WeightUnit
): PlateCalculationResult {
  const safeBar = Math.max(0, Number.isFinite(barDisplayWeight) ? barDisplayWeight : unit === 'lb' ? 45 : 20);
  const safeTarget = Math.max(safeBar, Number.isFinite(targetDisplayWeight) ? targetDisplayWeight : safeBar);
  const catalog = unit === 'lb' ? LB_PLATES : KG_PLATES;

  let remainingPerSide = (safeTarget - safeBar) / 2;
  const platesPerSide: PlateSpec[] = [];

  for (const plate of catalog) {
    if (remainingPerSide + 1e-6 >= plate.weight) {
      const count = Math.floor((remainingPerSide + 1e-6) / plate.weight);
      if (count > 0) {
        platesPerSide.push({ ...plate, count });
        remainingPerSide = Math.max(0, remainingPerSide - count * plate.weight);
      }
    }
  }

  const loadedPerSide = platesPerSide.reduce((sum, p) => sum + p.weight * p.count, 0);
  const achievableWeight = Math.round((safeBar + loadedPerSide * 2) * 100) / 100;

  return {
    barWeight: safeBar,
    targetWeight: safeTarget,
    achievableWeight,
    perSideWeight: Math.round(loadedPerSide * 100) / 100,
    remainderPerSide: Math.round(remainingPerSide * 100) / 100,
    platesPerSide,
  };
}

// ============================================================================
// 2. AUTOMATIC WARM-UP SET GENERATOR
// ============================================================================

export function generateWarmupSets(
  workingWeightKg: number,
  unit: WeightUnit = 'kg',
  restSeconds = 60
): WorkoutSetLog[] {
  const stepKg = unit === 'lb' ? 2.268 : 2.5; // ~5 lb or 2.5 kg increments
  const roundToStep = (kg: number) =>
    Math.max(0, Math.round(kg / stepKg) * stepKg);

  if (!Number.isFinite(workingWeightKg) || workingWeightKg <= 0) {
    return [
      {
        setNumber: 1,
        weightKg: 0,
        reps: 10,
        rir: 5,
        setType: 'riscaldamento',
        completed: false,
        restSeconds,
      },
      {
        setNumber: 2,
        weightKg: 0,
        reps: 6,
        rir: 4,
        setType: 'riscaldamento',
        completed: false,
        restSeconds,
      },
    ];
  }

  const minBar = workingWeightKg >= 40 ? 20 : 0;
  const ramp =
    workingWeightKg >= 60
      ? [
          { pct: 0.4, reps: 10, rir: 5 },
          { pct: 0.6, reps: 6, rir: 4 },
          { pct: 0.78, reps: 3, rir: 3 },
          { pct: 0.9, reps: 1, rir: 3 },
        ]
      : [
          { pct: 0.5, reps: 10, rir: 5 },
          { pct: 0.75, reps: 5, rir: 4 },
        ];

  return ramp.map((step, idx) => {
    const raw = Math.max(minBar, workingWeightKg * step.pct);
    const weightKg = Math.min(workingWeightKg, roundToStep(raw));
    return {
      setNumber: idx + 1,
      weightKg: Math.round(weightKg * 10) / 10,
      reps: step.reps,
      rir: step.rir,
      setType: 'riscaldamento',
      completed: false,
      restSeconds,
    };
  });
}

// ============================================================================
// 3. 1RM & PERCENTAGE LOAD / RIR-RPE TABLES
// ============================================================================

export interface OneRmBreakdown {
  epley: number;
  brzycki: number;
  lombardi: number;
  average: number;
  percentages: { pct: number; load: number; estReps: string }[];
}

export function computeOneRmBreakdown(weight: number, reps: number): OneRmBreakdown {
  const safeW = Math.max(0, Number.isFinite(weight) ? weight : 0);
  const safeR = Math.max(1, Math.min(20, Math.round(Number.isFinite(reps) ? reps : 1)));

  if (safeW === 0) {
    return { epley: 0, brzycki: 0, lombardi: 0, average: 0, percentages: [] };
  }

  const epley = safeR === 1 ? safeW : safeW * (1 + safeR / 30);
  const brzycki = safeR === 1 ? safeW : safeW * (36 / Math.max(1, 37 - safeR));
  const lombardi = safeR === 1 ? safeW : safeW * Math.pow(safeR, 0.1);
  const avg = (epley + brzycki + lombardi) / 3;

  const pctSpecs = [
    { pct: 100, estReps: '1' },
    { pct: 95, estReps: '2' },
    { pct: 90, estReps: '3–4' },
    { pct: 85, estReps: '5–6' },
    { pct: 80, estReps: '7–8' },
    { pct: 75, estReps: '9–10' },
    { pct: 70, estReps: '11–12' },
    { pct: 65, estReps: '14–16' },
    { pct: 60, estReps: '18–20' },
  ];

  return {
    epley: Math.round(epley * 10) / 10,
    brzycki: Math.round(brzycki * 10) / 10,
    lombardi: Math.round(lombardi * 10) / 10,
    average: Math.round(avg * 10) / 10,
    percentages: pctSpecs.map((p) => ({
      pct: p.pct,
      load: Math.round(((avg * p.pct) / 100) * 10) / 10,
      estReps: p.estReps,
    })),
  };
}

// ============================================================================
// 4. LIVE PR DETECTION (1RM, 3RM, 5RM, 8RM, 10RM, 12RM, MAX WEIGHT, MAX REPS)
// ============================================================================

export type PrBadgeKind = 'e1rm' | 'weight' | 'reps' | '3rm' | '5rm' | '8rm' | '10rm' | '12rm';

export interface ExercisePrBaseline {
  bestE1RM: number;
  bestWeightKg: number;
  bestReps: number;
  repMaxes: Record<number, number>; // key: 1, 3, 5, 8, 10, 12 -> max weightKg lifted for >= key reps
  hasHistory: boolean;
}

const TRACKED_REP_BUCKETS = [1, 3, 5, 8, 10, 12] as const;

export function buildExercisePrBaselines(
  sessions: WorkoutSession[]
): Map<string, ExercisePrBaseline> {
  const map = new Map<string, ExercisePrBaseline>();

  for (const session of sessions) {
    for (const entry of session.entries) {
      let base = map.get(entry.exerciseId);
      if (!base) {
        base = {
          bestE1RM: 0,
          bestWeightKg: 0,
          bestReps: 0,
          repMaxes: {},
          hasHistory: false,
        };
        map.set(entry.exerciseId, base);
      }

      for (const s of entry.sets) {
        if (!s.completed || s.setType === 'riscaldamento' || s.reps <= 0) continue;
        base.hasHistory = true;
        const w = Math.max(0, s.weightKg);
        const e1 = estimateE1RM(w, s.reps);
        if (e1 > base.bestE1RM) base.bestE1RM = e1;
        if (w > base.bestWeightKg) base.bestWeightKg = w;
        if (s.reps > base.bestReps) base.bestReps = s.reps;

        if (w > 0) {
          for (const bucket of TRACKED_REP_BUCKETS) {
            if (s.reps >= bucket && w > (base.repMaxes[bucket] ?? 0)) {
              base.repMaxes[bucket] = w;
            }
          }
        }
      }
    }
  }

  return map;
}

export function detectSetPrBadges(
  set: WorkoutSetLog,
  baseline: ExercisePrBaseline | undefined
): PrBadgeKind[] {
  if (!baseline || !baseline.hasHistory) return [];
  if (!set.completed || set.setType === 'riscaldamento' || set.reps <= 0) return [];

  const badges: PrBadgeKind[] = [];
  const w = Math.max(0, set.weightKg);
  const e1 = estimateE1RM(w, set.reps);

  if (w === 0 && baseline.bestWeightKg === 0) {
    if (set.reps > baseline.bestReps) badges.push('reps');
    return badges;
  }

  if (e1 > baseline.bestE1RM + 0.05) {
    badges.push('e1rm');
  }
  if (w > baseline.bestWeightKg + 0.05) {
    badges.push('weight');
  }

  const exactBucketMap: Record<number, PrBadgeKind> = {
    3: '3rm',
    5: '5rm',
    8: '8rm',
    10: '10rm',
    12: '12rm',
  };
  for (const bucket of [3, 5, 8, 10, 12] as const) {
    if (set.reps >= bucket && set.reps <= bucket + 1) {
      const prev = baseline.repMaxes[bucket] ?? 0;
      if (prev > 0 && w > prev + 0.05) {
        badges.push(exactBucketMap[bucket]);
        break;
      }
    }
  }

  return badges.slice(0, 2);
}

// ============================================================================
// 5. ACTIVITY HEATMAP, WORKOUT STREAK & MONTHLY RECAP
// ============================================================================

export interface HeatmapDay {
  dateKey: string; // YYYY-MM-DD
  date: Date;
  sessionsCount: number;
  workingSets: number;
  tonnageKg: number;
  titles: string[];
  level: 0 | 1 | 2 | 3 | 4;
}

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildActivityHeatmap(
  sessions: WorkoutSession[],
  weeksCount = 16,
  referenceDate: Date = new Date()
): HeatmapDay[][] {
  const byDay = new Map<string, { count: number; sets: number; tonnage: number; titles: string[] }>();

  for (const s of sessions) {
    const dt = new Date(s.performedAtIso);
    if (Number.isNaN(dt.getTime())) continue;
    const key = toLocalDateKey(dt);
    const cur = byDay.get(key) ?? { count: 0, sets: 0, tonnage: 0, titles: [] };
    cur.count += 1;
    cur.sets += s.totalWorkingSets || 0;
    cur.tonnage += s.totalVolumeKg || 0;
    cur.titles.push(s.title);
    byDay.set(key, cur);
  }

  // Align grid to Monday..Sunday columns ending on the week containing referenceDate
  const end = new Date(referenceDate);
  end.setHours(0, 0, 0, 0);
  const dow = (end.getDay() + 6) % 7; // Mon=0..Sun=6
  const endSunday = new Date(end);
  endSunday.setDate(end.getDate() + (6 - dow));

  const startMonday = new Date(endSunday);
  startMonday.setDate(endSunday.getDate() - weeksCount * 7 + 1);

  const columns: HeatmapDay[][] = [];
  const cursor = new Date(startMonday);

  for (let w = 0; w < weeksCount; w++) {
    const col: HeatmapDay[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(cursor);
      const key = toLocalDateKey(cellDate);
      const hit = byDay.get(key);
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (hit && hit.count > 0) {
        if (hit.sets >= 22 || hit.count >= 2) level = 4;
        else if (hit.sets >= 16) level = 3;
        else if (hit.sets >= 10) level = 2;
        else level = 1;
      }
      col.push({
        dateKey: key,
        date: cellDate,
        sessionsCount: hit?.count ?? 0,
        workingSets: hit?.sets ?? 0,
        tonnageKg: hit?.tonnage ?? 0,
        titles: hit?.titles ?? [],
        level,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    columns.push(col);
  }

  return columns;
}

export interface StreakStats {
  currentWeekStreak: number;
  bestWeekStreak: number;
  activeDaysLast30: number;
  workoutsThisWeek: number;
}

export function computeWorkoutStreak(
  sessions: WorkoutSession[],
  referenceDate: Date = new Date()
): StreakStats {
  if (sessions.length === 0) {
    return {
      currentWeekStreak: 0,
      bestWeekStreak: 0,
      activeDaysLast30: 0,
      workoutsThisWeek: 0,
    };
  }

  const weekSet = new Set<string>();
  const daySet30 = new Set<string>();
  const nowMs = referenceDate.getTime();
  const currWeekKey = getWeekKey(referenceDate);
  let workoutsThisWeek = 0;

  for (const s of sessions) {
    const dt = new Date(s.performedAtIso);
    if (Number.isNaN(dt.getTime())) continue;
    const wk = getWeekKey(dt);
    weekSet.add(wk);
    if (wk === currWeekKey) workoutsThisWeek += 1;
    const ageDays = (nowMs - dt.getTime()) / 86400000;
    if (ageDays >= -0.5 && ageDays <= 30) {
      daySet30.add(toLocalDateKey(dt));
    }
  }

  // Current consecutive weekly streak (allows current week still in progress if previous week was active)
  const checkWeek = new Date(referenceDate);
  let currentWeekStreak = 0;
  if (!weekSet.has(getWeekKey(checkWeek))) {
    checkWeek.setDate(checkWeek.getDate() - 7);
  }
  while (weekSet.has(getWeekKey(checkWeek))) {
    currentWeekStreak += 1;
    checkWeek.setDate(checkWeek.getDate() - 7);
  }

  // Best weekly streak across history
  const sortedWeeks = Array.from(weekSet).sort();
  let bestWeekStreak = 0;
  let run = 0;
  let prevMs: number | null = null;
  for (const wk of sortedWeeks) {
    const ms = new Date(`${wk}T00:00:00`).getTime();
    if (prevMs !== null && Math.round((ms - prevMs) / (7 * 86400000)) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestWeekStreak) bestWeekStreak = run;
    prevMs = ms;
  }

  return {
    currentWeekStreak,
    bestWeekStreak,
    activeDaysLast30: daySet30.size,
    workoutsThisWeek,
  };
}

export interface MonthlyRecapData {
  monthLabel: string;
  sessionsCount: number;
  prevMonthSessions: number;
  workingSets: number;
  tonnageKg: number;
  tonnageDeltaPct: number | null;
  totalDurationSeconds: number;
  prCount: number;
  topMuscles: { muscle: MuscleGroup; sets: number }[];
}

export function computeMonthlyRecap(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  locale: string,
  referenceDate: Date = new Date()
): MonthlyRecapData {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const prevMonthDate = new Date(year, month - 1, 1);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth();

  const monthLabel = referenceDate.toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });

  const thisMonthSessions: WorkoutSession[] = [];
  const prevMonthSessionsList: WorkoutSession[] = [];
  const beforeThisMonthSessions: WorkoutSession[] = [];

  for (const s of sessions) {
    const dt = new Date(s.performedAtIso);
    if (Number.isNaN(dt.getTime())) continue;
    if (dt.getFullYear() === year && dt.getMonth() === month) {
      thisMonthSessions.push(s);
    } else {
      if (dt.getFullYear() === prevYear && dt.getMonth() === prevMonth) {
        prevMonthSessionsList.push(s);
      }
      if (dt < new Date(year, month, 1)) {
        beforeThisMonthSessions.push(s);
      }
    }
  }

  let workingSets = 0;
  let tonnageKg = 0;
  let totalDurationSeconds = 0;
  const muscleTotals = new Map<MuscleGroup, number>();

  for (const s of thisMonthSessions) {
    workingSets += s.totalWorkingSets || 0;
    tonnageKg += s.totalVolumeKg || 0;
    totalDurationSeconds += s.durationSeconds || 0;

    for (const entry of s.entries) {
      const wSets = entry.sets.filter(
        (st) => st.completed && st.setType !== 'riscaldamento' && st.reps > 0
      ).length;
      if (wSets === 0) continue;
      const meta = exerciseMap.get(entry.exerciseId);
      const primary = meta?.primaryMuscle ?? entry.primaryMuscle;
      muscleTotals.set(primary, (muscleTotals.get(primary) ?? 0) + wSets);
      for (const sec of meta?.secondaryMuscles ?? entry.secondaryMuscles ?? []) {
        if (sec === primary) continue;
        muscleTotals.set(sec, (muscleTotals.get(sec) ?? 0) + wSets * 0.5);
      }
    }
  }

  const prevTonnage = prevMonthSessionsList.reduce((acc, s) => acc + (s.totalVolumeKg || 0), 0);
  const tonnageDeltaPct =
    prevTonnage > 0 ? Math.round(((tonnageKg - prevTonnage) / prevTonnage) * 100) : null;

  // Count exercises that hit a new e1RM PR this month vs prior history
  const priorBaselines = buildExercisePrBaselines(beforeThisMonthSessions);
  const prExercises = new Set<string>();
  const chronological = [...thisMonthSessions].sort((a, b) =>
    a.performedAtIso.localeCompare(b.performedAtIso)
  );
  for (const s of chronological) {
    for (const entry of s.entries) {
      const base = priorBaselines.get(entry.exerciseId);
      if (!base || !base.hasHistory) continue;
      for (const st of entry.sets) {
        if (!st.completed || st.setType === 'riscaldamento' || st.reps <= 0) continue;
        const e1 = estimateE1RM(st.weightKg, st.reps);
        if (e1 > base.bestE1RM + 0.05) {
          prExercises.add(entry.exerciseId);
          base.bestE1RM = e1;
        }
      }
    }
  }

  const topMuscles = Array.from(muscleTotals.entries())
    .map(([muscle, sets]) => ({ muscle, sets: Math.round(sets * 10) / 10 }))
    .sort((a, b) => b.sets - a.sets)
    .slice(0, 4);

  return {
    monthLabel,
    sessionsCount: thisMonthSessions.length,
    prevMonthSessions: prevMonthSessionsList.length,
    workingSets,
    tonnageKg: Math.round(tonnageKg),
    tonnageDeltaPct,
    totalDurationSeconds,
    prCount: prExercises.size,
    topMuscles,
  };
}

// ============================================================================
// 6. RELATIVE STRENGTH RATIOS (BODYWEIGHT MULTIPLIERS)
// ============================================================================

export interface RelativeStrengthLift {
  key: 'bench' | 'squat' | 'deadlift' | 'ohp';
  exerciseIds: string[];
  bestE1RMKg: number;
  ratio: number; // e1RM / bodyweightKg
  tier: 'novice' | 'intermediate' | 'advanced' | 'elite';
}

const LIFT_BENCHMARKS: {
  key: RelativeStrengthLift['key'];
  exerciseIds: string[];
  thresholds: [number, number, number]; // intermediate, advanced, elite
}[] = [
  {
    key: 'bench',
    exerciseIds: ['ex_panca_piana_bil', 'ex_panca_inclinata_bil'],
    thresholds: [1.0, 1.35, 1.75],
  },
  {
    key: 'squat',
    exerciseIds: ['ex_back_squat_bil', 'ex_front_squat_bil'],
    thresholds: [1.25, 1.75, 2.25],
  },
  {
    key: 'deadlift',
    exerciseIds: ['ex_stacco_terra_conv', 'ex_stacco_sumo_bil', 'ex_stacco_rumeno_bil'],
    thresholds: [1.5, 2.0, 2.5],
  },
  {
    key: 'ohp',
    exerciseIds: ['ex_military_press_bil', 'ex_lento_manubri_seduto'],
    thresholds: [0.65, 0.9, 1.15],
  },
];

export function computeRelativeStrength(
  sessions: WorkoutSession[],
  bodyweightKg: number
): RelativeStrengthLift[] {
  const safeBw = Math.max(30, bodyweightKg || 75);
  const baselines = buildExercisePrBaselines(sessions);

  return LIFT_BENCHMARKS.map((spec) => {
    let bestE1RMKg = 0;
    for (const exId of spec.exerciseIds) {
      const b = baselines.get(exId);
      if (b && b.bestE1RM > bestE1RMKg) {
        bestE1RMKg = b.bestE1RM;
      }
    }
    const ratio = bestE1RMKg > 0 ? Math.round((bestE1RMKg / safeBw) * 100) / 100 : 0;
    let tier: RelativeStrengthLift['tier'] = 'novice';
    if (ratio >= spec.thresholds[2]) tier = 'elite';
    else if (ratio >= spec.thresholds[1]) tier = 'advanced';
    else if (ratio >= spec.thresholds[0]) tier = 'intermediate';

    return {
      key: spec.key,
      exerciseIds: spec.exerciseIds,
      bestE1RMKg,
      ratio,
      tier,
    };
  });
}

export function getSuggestedWorkingWeightKg(entry: WorkoutExerciseLog): number {
  const working = entry.sets.filter((s) => s.setType !== 'riscaldamento' && s.weightKg > 0);
  if (working.length > 0) return Math.max(...working.map((s) => s.weightKg));
  const any = entry.sets.filter((s) => s.weightKg > 0);
  return any.length > 0 ? Math.max(...any.map((s) => s.weightKg)) : 60;
}

export function formatWeightForUnit(kg: number, unit: WeightUnit): string {
  return `${Math.round(kgToDisplay(kg, unit) * 10) / 10} ${unit}`;
}
