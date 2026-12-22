import { DEFAULT_MUSCLE_LANDMARKS, MUSCLE_GROUPS } from '../data/exercises';
import type {
  Exercise,
  MuscleGroup,
  ResistanceProfile,
  UserProfile,
  WorkoutSession,
} from '../types/gym';

export interface MuscleLandmarkSet {
  mev: number;
  mav: number;
  mrv: number;
  recoveryHours: number;
}

const HEAVY_AXIAL_MUSCLES = new Set<MuscleGroup>([
  'Quadricipiti',
  'Femorali',
  'Glutei',
  'Dorsali',
  'Petto',
]);

/**
 * Evidence-based Personalized Volume Landmarks (MEV / MAV / MRV & SRA recovery hours).
 * Synthesizes Israetel/RP coaching landmarks with Schoenfeld (2017), Pelland et al. (2024/2025)
 * fractional dose-response meta-regressions, sex fatigue-resistance findings, and age-related
 * anabolic resistance / connective-tissue recovery kinetics.
 */
export function computePersonalizedLandmarks(
  profile?: Partial<UserProfile>
): Record<MuscleGroup, MuscleLandmarkSet> {
  const sex = profile?.sex ?? 'male';
  const age = Math.max(14, Math.min(90, Number(profile?.age) || 28));
  const exp = profile?.experienceLevel ?? 'intermediate';
  const phase = profile?.nutritionPhase ?? 'maintenance';
  const recovery = profile?.recoveryQuality ?? 'normal';
  const bw = Math.max(35, Math.min(220, Number(profile?.bodyweightKg) || 78));

  // 1. Training experience (strongest modulator of MEV & MAV)
  const expMev = exp === 'beginner' ? 0.55 : exp === 'advanced' ? 1.18 : 1.0;
  const expMav = exp === 'beginner' ? 0.72 : exp === 'advanced' ? 1.06 : 1.0;
  const expRec = exp === 'beginner' ? 1.1 : 1.0;

  // 2. Biological sex (females typically exhibit greater intra-set/local fatigue resistance)
  const sexMav = sex === 'female' ? 1.08 : 1.0;
  const sexMrv = sex === 'female' ? 1.15 : 1.0;
  const sexRec = sex === 'female' ? 0.88 : 1.0;

  // 3. Age (anabolic resistance preserves MEV floor, while joint/connective tissue recovery lowers MRV)
  const ageMav = age >= 60 ? 0.88 : age >= 50 ? 0.92 : age >= 40 ? 0.96 : 1.0;
  const ageMrv =
    age >= 60 ? 0.8 : age >= 50 ? 0.86 : age >= 40 ? 0.93 : age < 25 ? 1.05 : 1.0;
  const ageRec =
    age >= 60 ? 1.24 : age >= 50 ? 1.16 : age >= 40 ? 1.08 : age < 25 ? 0.94 : 1.0;

  // 4. Nutrition phase (energy availability directly shifts systemic recovery ceiling)
  const nutMev = phase === 'surplus' ? 0.95 : 1.0;
  const nutMav = phase === 'surplus' ? 1.06 : phase === 'deficit' ? 0.86 : 1.0;
  const nutMrv = phase === 'surplus' ? 1.1 : phase === 'deficit' ? 0.8 : 1.0;
  const nutRec = phase === 'surplus' ? 0.92 : phase === 'deficit' ? 1.15 : 1.0;

  // 5. Sleep & life-stress recovery quality
  const recMav = recovery === 'high' ? 1.05 : recovery === 'low' ? 0.86 : 1.0;
  const recMrv = recovery === 'high' ? 1.1 : recovery === 'low' ? 0.78 : 1.0;
  const recHoursMult = recovery === 'high' ? 0.9 : recovery === 'low' ? 1.2 : 1.0;

  const result = {} as Record<MuscleGroup, MuscleLandmarkSet>;

  for (const muscle of MUSCLE_GROUPS) {
    const base = DEFAULT_MUSCLE_LANDMARKS[muscle];
    const isHeavyAxial = HEAVY_AXIAL_MUSCLES.has(muscle);

    // Advanced lifters carry higher absolute systemic/CNS load on big axial groups
    const expMrv =
      exp === 'beginner'
        ? 0.78
        : exp === 'advanced'
          ? isHeavyAxial
            ? 0.96
            : 1.06
          : 1.0;

    // Bodyweight systemic fatigue modifier on heavy compound-dominant muscles
    const bwMrv = isHeavyAxial
      ? bw >= 110
        ? 0.9
        : bw >= 95
          ? 0.95
          : bw <= 62
            ? 1.05
            : 1.0
      : 1.0;

    const rawMev = Math.round(base.mev * expMev * nutMev);
    const rawMav = Math.round(base.mav * expMav * sexMav * ageMav * nutMav * recMav);
    const rawMrv = Math.round(
      base.mrv * expMrv * sexMrv * ageMrv * bwMrv * nutMrv * recMrv
    );

    const mev = Math.max(2, Math.min(20, rawMev));
    const mav = Math.max(mev + 2, Math.min(30, rawMav));
    const mrv = Math.max(mav + 2, Math.min(36, rawMrv));
    const recoveryHours = Math.max(
      18,
      Math.min(
        96,
        Math.round(base.recoveryHours * expRec * sexRec * ageRec * nutRec * recHoursMult)
      )
    );

    result[muscle] = { mev, mav, mrv, recoveryHours };
  }

  return result;
}

/**
 * Accent/diacritic and punctuation-insensitive search normalizer for IT / EN / ES / FR strings.
 * Strips parentheses, slashes, hyphens, degree symbols, and extra spaces so queries like
 * "panca scott ez", "stacco rdl", or "leg press 45" match names containing "(RDL)" or "45°".
 */
export function normalizeSearchText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Token-based search matcher: returns true when every word in `query` appears anywhere in
 * `haystack` regardless of parentheses, punctuation, accents, or intermediate words.
 */
export function matchesSearchQuery(haystack: string, query: string): boolean {
  const normQ = normalizeSearchText(query);
  if (!normQ) return true;
  const normHay = normalizeSearchText(haystack);
  const tokens = normQ.split(' ').filter(Boolean);
  return tokens.every((token) => normHay.includes(token));
}

/**
 * Scientific e1RM estimator (Epley formula for reps > 1, exact weight for 1 rep).
 * Reliable up to ~12 reps in hypertrophy/strength literature.
 */
export function estimateE1RM(weightKg: number, reps: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(reps)) return 0;
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  const clampedReps = Math.min(reps, 20);
  const e1rm = weightKg * (1 + clampedReps / 30);
  return Math.round(e1rm * 10) / 10;
}

/**
 * Returns ISO Monday 00:00:00 of the week containing `date`.
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function getWeekKey(date: Date): string {
  const start = getWeekStart(date);
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, '0');
  const d = String(start.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortWeekLabel(weekKey: string): string {
  const [, m, d] = weekKey.split('-');
  return `${d}/${m}`;
}

function getUniqueSecondaries(
  primary: MuscleGroup,
  secondaries: MuscleGroup[]
): MuscleGroup[] {
  const seen = new Set<MuscleGroup>();
  const out: MuscleGroup[] = [];
  for (const sec of secondaries) {
    if (sec === primary || seen.has(sec)) continue;
    seen.add(sec);
    out.push(sec);
  }
  return out;
}

export interface MuscleVolumeBreakdown {
  muscle: MuscleGroup;
  directSets: number;
  indirectSets: number;
  totalEffectiveSets: number; // direct + 0.5 * indirect (scientific fractional counting)
  previousTotalSets: number;
  avg4WeeksSets: number;
  deltaVsPrevious: number;
  mev: number;
  mav: number;
  mrv: number;
  zone: 'sotto_mev' | 'ottimale' | 'alto_mav' | 'oltre_mrv';
  lengthenedSets: number;
  shortenedSets: number;
  midrangeSets: number;
}

export type VolumeWindowMode = 'current_week' | 'last_7_days' | 'prev_week' | 'avg_4_weeks';

/**
 * Scientific Fractional Set Volume Calculator
 * Per Schoenfeld et al. & Pelland et al. (2024):
 * - Direct primary muscle working set = 1.0 set
 * - Auxiliary/synergist muscle working set = 0.5 set
 * Warmup sets and 0-rep sets are excluded; only completed working sets ('allenante' | 'drop' | 'myo') count.
 */
export function computeMuscleVolumesForWindow(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  windowMode: VolumeWindowMode = 'current_week',
  referenceDate: Date = new Date(),
  profile?: Partial<UserProfile>
): MuscleVolumeBreakdown[] {
  const landmarks = computePersonalizedLandmarks(profile);
  const currentWeekStart = getWeekStart(referenceDate);
  const prevWeekStart = new Date(currentWeekStart);
  prevWeekStart.setDate(prevWeekStart.getDate() - 7);
  const prev2WeekStart = new Date(currentWeekStart);
  prev2WeekStart.setDate(prev2WeekStart.getDate() - 14);

  const currentKey = getWeekKey(currentWeekStart);
  const prevKey = getWeekKey(prevWeekStart);
  const prev2Key = getWeekKey(prev2WeekStart);

  const nowMs = referenceDate.getTime();
  const sevenDaysMs = 7 * 86400 * 1000;
  const fourteenDaysMs = 14 * 86400 * 1000;

  const past4Keys = new Set<string>();
  for (let i = 1; i <= 4; i++) {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() - 7 * i);
    past4Keys.add(getWeekKey(d));
  }

  const recent4Keys = new Set<string>([currentKey]);
  for (let i = 1; i <= 3; i++) {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() - 7 * i);
    recent4Keys.add(getWeekKey(d));
  }

  // Count how many distinct weeks in the 4-week window actually had sessions (min 1, max 4)
  // so 4-week average reflects realistic weekly pace without dividing by empty future/unstarted weeks
  const activeRecent4Weeks = new Set<string>();
  for (const session of sessions) {
    const dt = new Date(session.performedAtIso);
    if (Number.isNaN(dt.getTime())) continue;
    const wk = getWeekKey(dt);
    if (recent4Keys.has(wk)) activeRecent4Weeks.add(wk);
  }
  const avg4Divisor = Math.max(1, Math.min(4, activeRecent4Weeks.size));

  const acc = new Map<
    MuscleGroup,
    {
      direct: number;
      indirect: number;
      prevTotal: number;
      past4Total: number;
      lengthened: number;
      shortened: number;
      midrange: number;
    }
  >();

  for (const m of MUSCLE_GROUPS) {
    acc.set(m, {
      direct: 0,
      indirect: 0,
      prevTotal: 0,
      past4Total: 0,
      lengthened: 0,
      shortened: 0,
      midrange: 0,
    });
  }

  for (const session of sessions) {
    const sessionDate = new Date(session.performedAtIso);
    if (Number.isNaN(sessionDate.getTime())) continue;
    const wk = getWeekKey(sessionDate);
    const ageMs = nowMs - sessionDate.getTime();

    let inPrimaryWindow = false;
    let inComparisonWindow = false;

    if (windowMode === 'current_week') {
      inPrimaryWindow = wk === currentKey;
      inComparisonWindow = wk === prevKey;
    } else if (windowMode === 'last_7_days') {
      inPrimaryWindow = ageMs >= -3600000 && ageMs <= sevenDaysMs;
      inComparisonWindow = ageMs > sevenDaysMs && ageMs <= fourteenDaysMs;
    } else if (windowMode === 'prev_week') {
      inPrimaryWindow = wk === prevKey;
      inComparisonWindow = wk === prev2Key;
    } else {
      // avg_4_weeks: rolling 4 ISO weeks (current + 3 prior)
      inPrimaryWindow = recent4Keys.has(wk);
      inComparisonWindow = wk === prevKey;
    }

    const isPast4 = past4Keys.has(wk);
    if (!inPrimaryWindow && !inComparisonWindow && !isPast4) continue;

    for (const entry of session.entries) {
      const workingSets = entry.sets.filter(
        (s) => s.completed && s.setType !== 'riscaldamento' && s.reps > 0
      ).length;
      if (workingSets === 0) continue;

      const meta = exerciseMap.get(entry.exerciseId);
      const primary = meta?.primaryMuscle ?? entry.primaryMuscle;
      const secondaries = getUniqueSecondaries(
        primary,
        meta?.secondaryMuscles ?? entry.secondaryMuscles ?? []
      );
      const profile: ResistanceProfile =
        meta?.resistanceProfile ?? entry.resistanceProfile ?? 'intermedio';

      const primaryBucket = acc.get(primary);
      if (primaryBucket) {
        if (inPrimaryWindow) {
          primaryBucket.direct += workingSets;
          if (profile === 'allungamento') primaryBucket.lengthened += workingSets;
          else if (profile === 'accorciamento') primaryBucket.shortened += workingSets;
          else primaryBucket.midrange += workingSets;
        }
        if (inComparisonWindow) primaryBucket.prevTotal += workingSets;
        if (isPast4) primaryBucket.past4Total += workingSets;
      }

      // Fractional 0.5x indirect volume for auxiliary muscles
      for (const sec of secondaries) {
        const secBucket = acc.get(sec);
        if (!secBucket) continue;
        const frac = workingSets * 0.5;
        if (inPrimaryWindow) secBucket.indirect += frac;
        if (inComparisonWindow) secBucket.prevTotal += frac;
        if (isPast4) secBucket.past4Total += frac;
      }
    }
  }

  const primaryDivisor = windowMode === 'avg_4_weeks' ? avg4Divisor : 1;

  return MUSCLE_GROUPS.map((muscle) => {
    const b = acc.get(muscle)!;
    const lm = landmarks[muscle];
    const directSets = Math.round((b.direct / primaryDivisor) * 10) / 10;
    const indirectSets = Math.round((b.indirect / primaryDivisor) * 10) / 10;
    const totalEffective = Math.round(((b.direct + b.indirect) / primaryDivisor) * 10) / 10;
    const prevRounded = Math.round(b.prevTotal * 10) / 10;
    const avg4 = Math.round((b.past4Total / 4) * 10) / 10;
    const delta = Math.round((totalEffective - prevRounded) * 10) / 10;

    let zone: MuscleVolumeBreakdown['zone'] = 'ottimale';
    if (totalEffective < lm.mev) zone = 'sotto_mev';
    else if (totalEffective > lm.mrv) zone = 'oltre_mrv';
    else if (totalEffective > lm.mav) zone = 'alto_mav';

    return {
      muscle,
      directSets,
      indirectSets,
      totalEffectiveSets: totalEffective,
      previousTotalSets: prevRounded,
      avg4WeeksSets: avg4,
      deltaVsPrevious: delta,
      mev: lm.mev,
      mav: lm.mav,
      mrv: lm.mrv,
      zone,
      lengthenedSets: Math.round((b.lengthened / primaryDivisor) * 10) / 10,
      shortenedSets: Math.round((b.shortened / primaryDivisor) * 10) / 10,
      midrangeSets: Math.round((b.midrange / primaryDivisor) * 10) / 10,
    };
  });
}

export function computeWeeklyMuscleVolumes(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  referenceDate: Date = new Date(),
  profile?: Partial<UserProfile>
): MuscleVolumeBreakdown[] {
  return computeMuscleVolumesForWindow(
    sessions,
    exerciseMap,
    'current_week',
    referenceDate,
    profile
  );
}

/**
 * Resolves chronological cycle week numbers (1..N) for a list of sessions.
 * If the user manually advanced `cycleWeek` (so sessions span >1 distinct cycleWeek),
 * honors their explicit `cycleWeek`. Otherwise, if sessions span multiple ISO calendar weeks
 * while all tagged with the same week (e.g., user never clicked "Advance Week"), maps each
 * chronological ISO week to 1, 2, 3, ... (or offset from `anchorStartIso` if provided).
 */
export function resolveSessionCycleWeeks(
  sessions: WorkoutSession[],
  maxWeeks = 52,
  anchorStartIso?: string
): Map<string, number> {
  const result = new Map<string, number>();
  if (sessions.length === 0) return result;

  const distinctExplicit = new Set<number>();
  const weekKeys = new Set<string>();

  for (const s of sessions) {
    distinctExplicit.add(Math.max(1, Math.round(s.cycleWeek || 1)));
    const dt = new Date(s.performedAtIso);
    if (!Number.isNaN(dt.getTime())) {
      weekKeys.add(getWeekKey(dt));
    }
  }

  // If explicit cycleWeeks already differentiate weeks, respect them directly
  if (distinctExplicit.size > 1 || weekKeys.size <= 1) {
    for (const s of sessions) {
      result.set(s.id, Math.max(1, Math.min(maxWeeks, Math.round(s.cycleWeek || 1))));
    }
    return result;
  }

  // Otherwise derive chronological week index from calendar weeks
  const anchorDate = anchorStartIso ? new Date(anchorStartIso) : null;
  const anchorWeekStartMs =
    anchorDate && !Number.isNaN(anchorDate.getTime())
      ? getWeekStart(anchorDate).getTime()
      : null;

  const sortedWeekKeys = Array.from(weekKeys).sort();
  const keyToIndex = new Map<string, number>();
  sortedWeekKeys.forEach((k, idx) => keyToIndex.set(k, idx + 1));

  for (const s of sessions) {
    const dt = new Date(s.performedAtIso);
    if (Number.isNaN(dt.getTime())) {
      result.set(s.id, Math.max(1, Math.min(maxWeeks, Math.round(s.cycleWeek || 1))));
      continue;
    }
    if (anchorWeekStartMs !== null) {
      const sessWeekStartMs = getWeekStart(dt).getTime();
      const diffWeeks = Math.round((sessWeekStartMs - anchorWeekStartMs) / (7 * 86400 * 1000));
      if (diffWeeks >= 0 && diffWeeks < maxWeeks) {
        result.set(s.id, diffWeeks + 1);
        continue;
      }
    }
    const wkKey = getWeekKey(dt);
    result.set(s.id, Math.min(maxWeeks, keyToIndex.get(wkKey) ?? 1));
  }

  return result;
}

export interface WeeklyTrendPoint {
  weekKey: string;
  label: string;
  directSets: number;
  indirectSets: number;
  totalEffectiveSets: number;
  tonnageKg: number;
  sessionsCount: number;
  avgRpe: number;
}

export function computeWeeklyTrend(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  weeksBack = 8
): WeeklyTrendPoint[] {
  const nowWeekStart = getWeekStart(new Date());
  const weeks: WeeklyTrendPoint[] = [];

  for (let i = weeksBack - 1; i >= 0; i--) {
    const d = new Date(nowWeekStart);
    d.setDate(d.getDate() - i * 7);
    const key = getWeekKey(d);
    weeks.push({
      weekKey: key,
      label: formatShortWeekLabel(key),
      directSets: 0,
      indirectSets: 0,
      totalEffectiveSets: 0,
      tonnageKg: 0,
      sessionsCount: 0,
      avgRpe: 0,
    });
  }

  const byKey = new Map(weeks.map((w) => [w.weekKey, w]));
  const rpeSums = new Map<string, { sum: number; count: number }>();

  for (const session of sessions) {
    const dt = new Date(session.performedAtIso);
    if (Number.isNaN(dt.getTime())) continue;
    const wk = getWeekKey(dt);
    const point = byKey.get(wk);
    if (!point) continue;

    point.sessionsCount += 1;

    if (Number.isFinite(session.sessionRpe) && session.sessionRpe > 0) {
      const r = rpeSums.get(wk) ?? { sum: 0, count: 0 };
      r.sum += Math.max(1, Math.min(10, session.sessionRpe));
      r.count += 1;
      rpeSums.set(wk, r);
    }

    let sessionTonnage = 0;
    for (const entry of session.entries) {
      const working = entry.sets.filter(
        (s) => s.completed && s.setType !== 'riscaldamento' && s.reps > 0
      );
      if (working.length === 0) continue;

      for (const s of working) {
        sessionTonnage += Math.max(0, s.weightKg) * s.reps;
      }

      const meta = exerciseMap.get(entry.exerciseId);
      const primary = meta?.primaryMuscle ?? entry.primaryMuscle;
      const secondaries = getUniqueSecondaries(
        primary,
        meta?.secondaryMuscles ?? entry.secondaryMuscles ?? []
      );
      point.directSets += working.length;
      point.indirectSets += working.length * 0.5 * secondaries.length;
    }

    point.tonnageKg += Math.round(sessionTonnage);
  }

  for (const w of weeks) {
    w.directSets = Math.round(w.directSets * 10) / 10;
    w.indirectSets = Math.round(w.indirectSets * 10) / 10;
    w.totalEffectiveSets = Math.round((w.directSets + w.indirectSets) * 10) / 10;
    const r = rpeSums.get(w.weekKey);
    w.avgRpe = r && r.count > 0 ? Math.round((r.sum / r.count) * 10) / 10 : 0;
  }

  return weeks;
}

export interface ExerciseProgressPoint {
  dateIso: string;
  dateLabel: string;
  bestWeightKg: number;
  bestReps: number;
  bestE1RM: number;
  volumeKg: number;
  workingSets: number;
}

export function computeExerciseProgress(
  sessions: WorkoutSession[],
  exerciseId: string
): ExerciseProgressPoint[] {
  const points: ExerciseProgressPoint[] = [];
  const labelCounts = new Map<string, number>();
  const sorted = [...sessions].sort((a, b) =>
    a.performedAtIso.localeCompare(b.performedAtIso)
  );

  for (const session of sorted) {
    const matchingEntries = session.entries.filter((e) => e.exerciseId === exerciseId);
    if (matchingEntries.length === 0) continue;

    const working = matchingEntries.flatMap((entry) =>
      entry.sets.filter((s) => s.completed && s.setType !== 'riscaldamento' && s.reps > 0)
    );
    if (working.length === 0) continue;

    let bestE1RM = 0;
    let maxWeightKg = 0;
    let bestReps = 0;
    let volumeKg = 0;

    for (const set of working) {
      const w = Math.max(0, set.weightKg);
      const e1rm = estimateE1RM(w, set.reps);
      volumeKg += w * set.reps;
      if (w > maxWeightKg) {
        maxWeightKg = w;
      }
      if (e1rm > bestE1RM) {
        bestE1RM = e1rm;
        bestReps = set.reps;
      } else if (bestE1RM === 0 && set.reps > bestReps) {
        // Bodyweight sets (0 kg) still track best reps accurately
        bestReps = set.reps;
      }
    }

    const d = new Date(session.performedAtIso);
    if (Number.isNaN(d.getTime())) continue;
    const baseLabel = `${String(d.getDate()).padStart(2, '0')}/${String(
      d.getMonth() + 1
    ).padStart(2, '0')}`;
    const seenCount = (labelCounts.get(baseLabel) ?? 0) + 1;
    labelCounts.set(baseLabel, seenCount);
    const dateLabel = seenCount > 1 ? `${baseLabel} #${seenCount}` : baseLabel;

    points.push({
      dateIso: session.performedAtIso,
      dateLabel,
      bestWeightKg: maxWeightKg,
      bestReps,
      bestE1RM,
      volumeKg: Math.round(volumeKg),
      workingSets: working.length,
    });
  }

  return points;
}

export interface MuscleRecoveryStatus {
  muscle: MuscleGroup;
  hoursSinceLastTrained: number | null;
  recoveryHoursRequired: number;
  readinessPct: number; // 0..100
  status: 'pronto' | 'recupero' | 'affaticato';
  lastSets: number;
}

/**
 * Estimates Stimulus-Recovery-Adaptation (SRA) readiness per muscle group
 * accumulating residual fatigue across recent sessions within the past 96h.
 */
export function computeMuscleRecovery(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  now: Date = new Date(),
  profile?: Partial<UserProfile>
): MuscleRecoveryStatus[] {
  const landmarks = computePersonalizedLandmarks(profile);
  const stimuliMap = new Map<MuscleGroup, { date: Date; sets: number }[]>();
  const nowMs = now.getTime();

  for (const session of sessions) {
    const dt = new Date(session.performedAtIso);
    if (Number.isNaN(dt.getTime())) continue;
    const hoursAgo = (nowMs - dt.getTime()) / 3600000;
    if (hoursAgo < -1) continue; // Ignore future-dated timestamps

    const sessionSets = new Map<MuscleGroup, number>();
    for (const entry of session.entries) {
      const working = entry.sets.filter(
        (s) => s.completed && s.setType !== 'riscaldamento' && s.reps > 0
      ).length;
      if (working === 0) continue;

      const meta = exerciseMap.get(entry.exerciseId);
      const primary = meta?.primaryMuscle ?? entry.primaryMuscle;
      const secondaries = getUniqueSecondaries(
        primary,
        meta?.secondaryMuscles ?? entry.secondaryMuscles ?? []
      );

      sessionSets.set(primary, (sessionSets.get(primary) ?? 0) + working);
      for (const sec of secondaries) {
        sessionSets.set(sec, (sessionSets.get(sec) ?? 0) + working * 0.5);
      }
    }

    for (const [muscle, sets] of sessionSets.entries()) {
      const list = stimuliMap.get(muscle) ?? [];
      list.push({ date: dt, sets });
      stimuliMap.set(muscle, list);
    }
  }

  return MUSCLE_GROUPS.map((muscle) => {
    const lm = landmarks[muscle];
    const stimuli = stimuliMap.get(muscle);
    if (!stimuli || stimuli.length === 0) {
      return {
        muscle,
        hoursSinceLastTrained: null,
        recoveryHoursRequired: lm.recoveryHours,
        readinessPct: 100,
        status: 'pronto',
        lastSets: 0,
      };
    }

    stimuli.sort((a, b) => b.date.getTime() - a.date.getTime());
    const latest = stimuli[0];
    const latestHours = Math.max(0, (nowMs - latest.date.getTime()) / 3600000);
    const latestVolFactor = Math.min(1.35, Math.max(0.75, latest.sets / 6));
    const reqHours = Math.max(12, Math.round(lm.recoveryHours * latestVolFactor));

    // Accumulate residual fatigue from all sessions within 120h window
    let totalFatigue = 0;
    for (const item of stimuli) {
      const h = Math.max(0, (nowMs - item.date.getTime()) / 3600000);
      if (h > 120) continue;
      const vf = Math.min(1.35, Math.max(0.75, item.sets / 6));
      const itemReq = Math.max(12, lm.recoveryHours * vf);
      const residual = Math.max(0, 1 - h / itemReq);
      totalFatigue += residual;
    }

    const readiness = Math.max(0, Math.min(100, Math.round((1 - Math.min(1, totalFatigue)) * 100)));

    let status: MuscleRecoveryStatus['status'] = 'pronto';
    if (readiness < 60) status = 'affaticato';
    else if (readiness < 90) status = 'recupero';

    return {
      muscle,
      hoursSinceLastTrained: Math.round(latestHours),
      recoveryHoursRequired: reqHours,
      readinessPct: readiness,
      status,
      lastSets: Math.round(latest.sets * 10) / 10,
    };
  });
}

export function getLastExercisePerformance(
  sessions: WorkoutSession[],
  exerciseId: string
): { weightKg: number; reps: number; dateLabel: string } | null {
  const sorted = [...sessions].sort((a, b) =>
    b.performedAtIso.localeCompare(a.performedAtIso)
  );
  for (const s of sorted) {
    const matching = s.entries.filter((e) => e.exerciseId === exerciseId);
    if (matching.length === 0) continue;
    const allWorking = matching.flatMap((entry) =>
      entry.sets.filter((set) => set.completed && set.setType !== 'riscaldamento' && set.reps > 0)
    );
    if (allWorking.length === 0) continue;

    const best = allWorking.sort((a, b) => {
      const scoreB = estimateE1RM(b.weightKg, b.reps) || b.reps * 0.01;
      const scoreA = estimateE1RM(a.weightKg, a.reps) || a.reps * 0.01;
      return scoreB - scoreA;
    })[0];

    if (best) {
      const d = new Date(s.performedAtIso);
      const validDate = !Number.isNaN(d.getTime());
      return {
        weightKg: best.weightKg,
        reps: best.reps,
        dateLabel: validDate
          ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
          : '--/--',
      };
    }
  }
  return null;
}

export function formatDuration(seconds: number): string {
  const clean = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(clean / 60);
  const secs = clean % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${String(remMins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
