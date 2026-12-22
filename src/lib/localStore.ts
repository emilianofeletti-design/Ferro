import { DEFAULT_MUSCLE_LANDMARKS, MUSCLE_GROUPS } from '../data/exercises';
import type { Language } from '../i18n/translations';
import type {
  ActiveWorkoutDraft,
  BodyMeasurement,
  EquipmentType,
  Exercise,
  GymPlace,
  Mesocycle,
  MovementPattern,
  MuscleGroup,
  PeriodizationModel,
  ResistanceProfile,
  SetType,
  UserProfile,
  WeeklyProgram,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/gym';

export const LOCAL_STORAGE_KEY = 'ferro_logbook_offline_v1';
export const ACTIVE_DRAFT_STORAGE_KEY = 'ferro_active_draft_v1';

export interface LocalGymDatabase {
  schemaVersion: number;
  githubRepo: string; // e.g. "username/ferro-logbook" for automatic APK updates
  autoCheckUpdates: boolean;
  profile: UserProfile;
  customExercises: Exercise[];
  templates: WorkoutTemplate[];
  programs: WeeklyProgram[];
  workouts: WorkoutSession[];
  mesocycles: Mesocycle[];
  measurements: BodyMeasurement[];
  customPlaces: GymPlace[];
}

export interface SaveResult {
  ok: boolean;
  error?: string;
}

const VALID_MUSCLES = new Set<string>(MUSCLE_GROUPS);
const VALID_PATTERNS = new Set<MovementPattern>([
  'Spinta Orizzontale',
  'Spinta Verticale',
  'Tirata Orizzontale',
  'Tirata Verticale',
  'Accosciata (Knee-Dominant)',
  "Cerniera d'Anca (Hip Hinge)",
  'Isolamento Monoarticolare',
  'Flessione / Estensione Gomito',
  'Abduzione / Rotazione Spalla',
  'Stabilizzazione Core',
]);
const VALID_EQUIPMENT = new Set<EquipmentType>([
  'Bilanciere',
  'Manubri',
  'Cavi',
  'Macchina Isotonica',
  'Corpo Libero',
  'Multipower (Smith)',
  'Kettlebell',
]);
const VALID_RESISTANCE = new Set<ResistanceProfile>([
  'allungamento',
  'accorciamento',
  'intermedio',
]);
const VALID_SET_TYPES = new Set<SetType>([
  'riscaldamento',
  'allenante',
  'drop',
  'myo',
  'cedimento',
  'rest_pause',
  'cluster',
]);
const VALID_MODELS = new Set<PeriodizationModel>([
  'rampa_volume',
  'lineare',
  'ondulata',
  'blocchi',
]);
const VALID_MESO_STATUS = new Set<Mesocycle['status']>([
  'active',
  'planned',
  'completed',
]);
const DEFAULT_DAY_NAMES = [
  'Lunedì',
  'Martedì',
  'Mercoledì',
  'Giovedì',
  'Venerdì',
  'Sabato',
  'Domenica',
];

const INVALID_BACKUP_MSG: Record<Language, string> = {
  it: 'File di backup JSON non valido o danneggiato.',
  en: 'Invalid or corrupted JSON backup file.',
  es: 'Archivo de respaldo JSON no válido o dañado.',
  fr: 'Fichier de sauvegarde JSON invalide ou corrompu.',
};

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function clampString(val: unknown, maxLen: number): string {
  return (typeof val === 'string' ? val : '').trim().slice(0, maxLen);
}

function clampNum(val: unknown, min: number, max: number, fallback = min): number {
  const raw = typeof val === 'number' ? val : Number(val);
  const n = Number.isFinite(raw) ? raw : fallback;
  return Math.max(min, Math.min(max, n));
}

function safeIsoDate(val: unknown, fallback: string): string {
  if (typeof val !== 'string' || !val.trim()) return fallback;
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.toISOString();
}

function safeMuscle(val: unknown): MuscleGroup {
  return typeof val === 'string' && VALID_MUSCLES.has(val)
    ? (val as MuscleGroup)
    : 'Petto';
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (!item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

export function createDefaultDatabase(): LocalGymDatabase {
  const nowIso = new Date().toISOString();
  const envRepo =
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GITHUB_REPO || '';

  return {
    schemaVersion: 2,
    githubRepo: envRepo,
    autoCheckUpdates: true,
    profile: {
      ownerId: 'local_athlete',
      displayName: 'Atleta',
      unit: 'kg',
      theme: 'dark',
      autoRestTimer: true,
      activePlaceId: 'place_full_gym',
      bodyweightKg: 78,
      defaultRestSeconds: 120,
      sex: 'male',
      age: 28,
      experienceLevel: 'intermediate',
      nutritionPhase: 'maintenance',
      recoveryQuality: 'normal',
      activeProgramId: '',
      activeMesocycleId: '',
      demoSeeded: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    customExercises: [],
    templates: [],
    programs: [],
    workouts: [],
    mesocycles: [],
    measurements: [],
    customPlaces: [],
  };
}

function sanitizeDatabase(parsed: Partial<LocalGymDatabase>): LocalGymDatabase {
  const defaults = createDefaultDatabase();
  const nowIso = new Date().toISOString();

  const rawProfile = (parsed.profile && typeof parsed.profile === 'object' ? parsed.profile : {}) as Partial<UserProfile>;
  const profile: UserProfile = {
    ownerId: 'local_athlete',
    displayName: clampString(rawProfile.displayName, 60) || defaults.profile.displayName,
    unit: rawProfile.unit === 'lb' ? 'lb' : 'kg',
    theme: rawProfile.theme === 'light' ? 'light' : 'dark',
    autoRestTimer:
      typeof rawProfile.autoRestTimer === 'boolean' ? rawProfile.autoRestTimer : true,
    activePlaceId: clampString(rawProfile.activePlaceId, 64) || 'place_full_gym',
    bodyweightKg: clampNum(rawProfile.bodyweightKg, 25, 250, defaults.profile.bodyweightKg),
    defaultRestSeconds: clampNum(
      rawProfile.defaultRestSeconds,
      15,
      600,
      defaults.profile.defaultRestSeconds
    ),
    sex:
      rawProfile.sex === 'female' || rawProfile.sex === 'unspecified'
        ? rawProfile.sex
        : 'male',
    age: Math.round(clampNum(rawProfile.age, 14, 90, 28)),
    experienceLevel:
      rawProfile.experienceLevel === 'beginner' || rawProfile.experienceLevel === 'advanced'
        ? rawProfile.experienceLevel
        : 'intermediate',
    nutritionPhase:
      rawProfile.nutritionPhase === 'surplus' || rawProfile.nutritionPhase === 'deficit'
        ? rawProfile.nutritionPhase
        : 'maintenance',
    recoveryQuality:
      rawProfile.recoveryQuality === 'low' || rawProfile.recoveryQuality === 'high'
        ? rawProfile.recoveryQuality
        : 'normal',
    activeProgramId: clampString(rawProfile.activeProgramId, 128),
    activeMesocycleId: clampString(rawProfile.activeMesocycleId, 128),
    demoSeeded: Boolean(rawProfile.demoSeeded),
    createdAt: safeIsoDate(
      rawProfile.createdAt,
      typeof defaults.profile.createdAt === 'string' ? defaults.profile.createdAt : nowIso
    ),
    updatedAt: safeIsoDate(rawProfile.updatedAt, nowIso),
  };

  const customExercises: Exercise[] = dedupeById(
    (Array.isArray(parsed.customExercises) ? parsed.customExercises : [])
      .filter((e): e is Exercise => Boolean(e && typeof e === 'object'))
      .map((e) => {
        const primary = safeMuscle(e.primaryMuscle);
        const sec = Array.isArray(e.secondaryMuscles)
          ? Array.from(
              new Set(
                e.secondaryMuscles
                  .filter((m): m is MuscleGroup => typeof m === 'string' && VALID_MUSCLES.has(m))
                  .filter((m) => m !== primary)
              )
            ).slice(0, 6)
          : [];
        return {
          id: clampString(e.id, 128) || makeSafeId('ex'),
          name: clampString(e.name, 100) || 'Custom Exercise',
          primaryMuscle: primary,
          secondaryMuscles: sec,
          movementPattern: VALID_PATTERNS.has(e.movementPattern)
            ? e.movementPattern
            : 'Isolamento Monoarticolare',
          equipment: VALID_EQUIPMENT.has(e.equipment) ? e.equipment : 'Manubri',
          resistanceProfile: VALID_RESISTANCE.has(e.resistanceProfile)
            ? e.resistanceProfile
            : 'intermedio',
          videoUrl: clampString(e.videoUrl, 300),
          techniqueSetup: clampString(e.techniqueSetup, 600),
          techniqueExecution: clampString(e.techniqueExecution, 1000),
          techniqueCues: clampString(e.techniqueCues, 600),
          commonMistakes: Array.isArray(e.commonMistakes)
            ? e.commonMistakes
                .filter(
                  (m): m is { mistake: string; fix: string } =>
                    Boolean(m && typeof m === 'object')
                )
                .map((m) => ({
                  mistake: clampString(m.mistake, 240),
                  fix: clampString(m.fix, 240),
                }))
                .filter((m) => m.mistake.length > 0 && m.fix.length > 0)
                .slice(0, 6)
            : [],
          isCustom: true,
          ownerId: 'local_athlete',
        };
      })
  );

  const templates: WorkoutTemplate[] = dedupeById(
    (Array.isArray(parsed.templates) ? parsed.templates : [])
      .filter((t): t is WorkoutTemplate => Boolean(t && typeof t === 'object'))
      .map((t) => ({
        id: clampString(t.id, 128) || makeSafeId('tpl'),
        ownerId: 'local_athlete',
        name: clampString(t.name, 100) || 'Template',
        splitTag: clampString(t.splitTag, 40) || 'Custom',
        description: clampString(t.description, 500),
        estimatedMinutes: clampNum(t.estimatedMinutes, 5, 300, 60),
        items: (Array.isArray(t.items) ? t.items : [])
          .filter((it) => Boolean(it && typeof it === 'object'))
          .slice(0, 20)
          .map((it, idx) => {
            const minR = clampNum(it.repRangeMin, 1, 50, 8);
            const maxR = Math.max(minR, clampNum(it.repRangeMax, 1, 60, 12));
            return {
              id: clampString(it.id, 64) || `item_${idx + 1}`,
              exerciseId: clampString(it.exerciseId, 128),
              exerciseName: clampString(it.exerciseName, 120) || 'Exercise',
              targetSets: clampNum(it.targetSets, 1, 12, 3),
              repRangeMin: minR,
              repRangeMax: maxR,
              targetRir: clampNum(it.targetRir, 0, 5, 2),
              restSeconds: clampNum(it.restSeconds, 15, 600, 120),
              notes: clampString(it.notes, 300),
              supersetGroup: clampString(it.supersetGroup, 4).toUpperCase() || undefined,
            };
          }),
        createdAt: safeIsoDate(t.createdAt, nowIso),
        updatedAt: safeIsoDate(t.updatedAt, nowIso),
      }))
  );

  const templateIdSet = new Set(templates.map((t) => t.id));
  let sawActiveProgram = false;
  const programs: WeeklyProgram[] = dedupeById(
    (Array.isArray(parsed.programs) ? parsed.programs : [])
      .filter((p): p is WeeklyProgram => Boolean(p && typeof p === 'object'))
      .map((p) => {
        const cycleWeeks = clampNum(p.cycleWeeks, 1, 52, 4);
        const currentWeek = clampNum(p.currentWeek, 1, cycleWeeks, 1);
        const rawActive = Boolean(p.isActive);
        const isActive = rawActive && !sawActiveProgram;
        if (isActive) sawActiveProgram = true;

        const rawDays = Array.isArray(p.days) ? p.days : [];
        const days = Array.from({ length: 7 }, (_, i) => {
          const found = rawDays.find((d) => d && d.dayIndex === i) || rawDays[i];
          const tplId = clampString(found?.templateId, 128);
          const hasValidTpl = Boolean(tplId && templateIdSet.has(tplId));
          const isRestDay = found?.isRestDay ? true : !hasValidTpl;
          return {
            dayIndex: i,
            dayName: clampString(found?.dayName, 30) || DEFAULT_DAY_NAMES[i],
            templateId: isRestDay ? '' : tplId,
            templateName: isRestDay ? '' : clampString(found?.templateName, 120),
            isRestDay,
            focusNote: clampString(found?.focusNote, 200),
          };
        });

        return {
          id: clampString(p.id, 128) || makeSafeId('prog'),
          ownerId: 'local_athlete',
          name: clampString(p.name, 100) || 'Program',
          description: clampString(p.description, 500),
          cycleWeeks,
          currentWeek,
          isActive,
          days,
          createdAt: safeIsoDate(p.createdAt, nowIso),
          updatedAt: safeIsoDate(p.updatedAt, nowIso),
        };
      })
  );

  const workouts: WorkoutSession[] = dedupeById(
    (Array.isArray(parsed.workouts) ? parsed.workouts : [])
      .filter((w): w is WorkoutSession => Boolean(w && typeof w === 'object'))
      .map((w) => {
        const entries = (Array.isArray(w.entries) ? w.entries : [])
          .filter((e) => Boolean(e && typeof e === 'object'))
          .slice(0, 25)
          .map((e) => {
            const primary = safeMuscle(e.primaryMuscle);
            const sec = Array.isArray(e.secondaryMuscles)
              ? Array.from(
                  new Set(
                    e.secondaryMuscles
                      .filter((m): m is MuscleGroup => typeof m === 'string' && VALID_MUSCLES.has(m))
                      .filter((m) => m !== primary)
                  )
                ).slice(0, 6)
              : [];
            const sets = (Array.isArray(e.sets) ? e.sets : [])
              .filter((s) => Boolean(s && typeof s === 'object'))
              .slice(0, 30)
              .map((s, idx) => ({
                setNumber: idx + 1,
                weightKg: clampNum(s.weightKg, 0, 1000, 0),
                reps: clampNum(s.reps, 0, 300, 0),
                rir: clampNum(s.rir, 0, 6, 2),
                setType: VALID_SET_TYPES.has(s.setType) ? s.setType : 'allenante',
                completed: Boolean(s.completed),
                restSeconds: clampNum(s.restSeconds, 15, 600, 120),
              }));
            return {
              exerciseId: clampString(e.exerciseId, 128),
              exerciseName: clampString(e.exerciseName, 120) || 'Exercise',
              primaryMuscle: primary,
              secondaryMuscles: sec,
              resistanceProfile: VALID_RESISTANCE.has(e.resistanceProfile)
                ? e.resistanceProfile
                : 'intermedio',
              restSeconds: clampNum(e.restSeconds, 15, 600, 120),
              notes: clampString(e.notes, 500),
              supersetGroup: clampString(e.supersetGroup, 4).toUpperCase() || undefined,
              sets,
            };
          });

        let totalVolumeKg = 0;
        let totalWorkingSets = 0;
        for (const e of entries) {
          for (const s of e.sets) {
            if (s.completed && s.setType !== 'riscaldamento' && s.reps > 0) {
              totalWorkingSets += 1;
              totalVolumeKg += s.weightKg * s.reps;
            }
          }
        }

        return {
          id: clampString(w.id, 128) || makeSafeId('wrk'),
          ownerId: 'local_athlete',
          title: clampString(w.title, 120) || 'Workout',
          templateId: clampString(w.templateId, 128),
          programId: clampString(w.programId, 128),
          mesocycleId: clampString(w.mesocycleId, 128),
          cycleWeek: clampNum(w.cycleWeek, 1, 52, 1),
          performedAtIso: safeIsoDate(w.performedAtIso, nowIso),
          durationSeconds: clampNum(w.durationSeconds, 0, 43200, 0),
          sessionRpe: clampNum(w.sessionRpe, 1, 10, 8),
          notes: clampString(w.notes, 2000),
          totalVolumeKg: clampNum(Math.round(totalVolumeKg), 0, 500000, 0),
          totalWorkingSets: clampNum(totalWorkingSets, 0, 200, 0),
          entries,
          createdAt: safeIsoDate(w.createdAt, nowIso),
          updatedAt: safeIsoDate(w.updatedAt, nowIso),
        };
      })
  ).sort((a, b) => b.performedAtIso.localeCompare(a.performedAtIso));

  let sawActiveMeso = false;
  const mesocycles: Mesocycle[] = dedupeById(
    (Array.isArray(parsed.mesocycles) ? parsed.mesocycles : [])
      .filter((m): m is Mesocycle => Boolean(m && typeof m === 'object'))
      .map((m) => {
        const weeksCount = clampNum(m.weeksCount, 2, 16, 6);
        const deloadWeek = clampNum(m.deloadWeek, 0, weeksCount, 0);
        const rawStatus = VALID_MESO_STATUS.has(m.status) ? m.status : 'planned';
        const status: Mesocycle['status'] =
          rawStatus === 'active'
            ? sawActiveMeso
              ? 'planned'
              : ((sawActiveMeso = true), 'active')
            : rawStatus;

        const weeklyPlan = (Array.isArray(m.weeklyPlan) ? m.weeklyPlan : [])
          .filter((w) => Boolean(w && typeof w === 'object'))
          .slice(0, weeksCount)
          .map((w, idx) => ({
            weekNumber: idx + 1,
            phaseName: clampString(w.phaseName, 60) || `W${idx + 1}`,
            targetSetsMultiplier: clampNum(w.targetSetsMultiplier, 0.3, 2.0, 1.0),
            targetRir: clampNum(w.targetRir, 0, 5, 2),
            intensityPct: clampNum(w.intensityPct, 40, 100, 75),
            isDeload: Boolean(w.isDeload),
            focus: clampString(w.focus, 200),
          }));

        const rawTargets = Array.isArray(m.muscleTargets) ? m.muscleTargets : [];
        const muscleTargets =
          rawTargets.length > 0
            ? rawTargets
                .filter((mt) => Boolean(mt && typeof mt === 'object'))
                .slice(0, 16)
                .map((mt) => {
                  const muscle = safeMuscle(mt.muscle);
                  const def = DEFAULT_MUSCLE_LANDMARKS[muscle];
                  return {
                    muscle,
                    mev: clampNum(mt.mev, 0, 40, def.mev),
                    mav: clampNum(mt.mav, 1, 50, def.mav),
                    mrv: clampNum(mt.mrv, 2, 60, def.mrv),
                    targetWeeklySets: clampNum(mt.targetWeeklySets, 0, 50, def.mav),
                  };
                })
            : MUSCLE_GROUPS.map((muscle) => ({
                muscle,
                mev: DEFAULT_MUSCLE_LANDMARKS[muscle].mev,
                mav: DEFAULT_MUSCLE_LANDMARKS[muscle].mav,
                mrv: DEFAULT_MUSCLE_LANDMARKS[muscle].mrv,
                targetWeeklySets: DEFAULT_MUSCLE_LANDMARKS[muscle].mav,
              }));

        return {
          id: clampString(m.id, 128) || makeSafeId('meso'),
          ownerId: 'local_athlete',
          name: clampString(m.name, 100) || 'Mesocycle',
          goal: clampString(m.goal, 80) || 'Hypertrophy',
          model: VALID_MODELS.has(m.model) ? m.model : 'rampa_volume',
          startDateIso: safeIsoDate(m.startDateIso, nowIso),
          weeksCount,
          deloadWeek,
          status,
          notes: clampString(m.notes, 1500),
          weeklyPlan,
          muscleTargets,
          createdAt: safeIsoDate(m.createdAt, nowIso),
          updatedAt: safeIsoDate(m.updatedAt, nowIso),
        };
      })
  ).sort((a, b) => b.startDateIso.localeCompare(a.startDateIso));

  const activeProg = programs.find((p) => p.isActive);
  const activeMeso = mesocycles.find((m) => m.status === 'active');
  profile.activeProgramId = activeProg?.id || '';
  profile.activeMesocycleId = activeMeso?.id || '';

  const measurements: BodyMeasurement[] = dedupeById(
    (Array.isArray(parsed.measurements) ? parsed.measurements : [])
      .filter((m): m is BodyMeasurement => Boolean(m && typeof m === 'object'))
      .map((m) => ({
        id: clampString(m.id, 128) || makeSafeId('bm'),
        dateIso: safeIsoDate(m.dateIso, nowIso),
        weightKg:
          typeof m.weightKg === 'number' && Number.isFinite(m.weightKg) && m.weightKg > 0
            ? clampNum(m.weightKg, 25, 250, 75)
            : undefined,
        bodyFatPct:
          typeof m.bodyFatPct === 'number' && Number.isFinite(m.bodyFatPct) && m.bodyFatPct > 0
            ? clampNum(m.bodyFatPct, 3, 60, 15)
            : undefined,
        waistCm:
          typeof m.waistCm === 'number' && Number.isFinite(m.waistCm) && m.waistCm > 0
            ? clampNum(m.waistCm, 40, 200, 80)
            : undefined,
        chestCm:
          typeof m.chestCm === 'number' && Number.isFinite(m.chestCm) && m.chestCm > 0
            ? clampNum(m.chestCm, 50, 200, 100)
            : undefined,
        armCm:
          typeof m.armCm === 'number' && Number.isFinite(m.armCm) && m.armCm > 0
            ? clampNum(m.armCm, 15, 80, 36)
            : undefined,
        thighCm:
          typeof m.thighCm === 'number' && Number.isFinite(m.thighCm) && m.thighCm > 0
            ? clampNum(m.thighCm, 30, 120, 58)
            : undefined,
        notes: clampString(m.notes, 300) || undefined,
      }))
  ).sort((a, b) => b.dateIso.localeCompare(a.dateIso));

  const customPlaces: GymPlace[] = dedupeById(
    (Array.isArray(parsed.customPlaces) ? parsed.customPlaces : [])
      .filter((p): p is GymPlace => Boolean(p && typeof p === 'object'))
      .map((p) => ({
        id: clampString(p.id, 64) || makeSafeId('place'),
        name: clampString(p.name, 60) || 'Custom Place',
        equipment: Array.isArray(p.equipment)
          ? Array.from(
              new Set(
                p.equipment.filter((eq): eq is EquipmentType => VALID_EQUIPMENT.has(eq))
              )
            )
          : [],
        isBuiltIn: false,
      }))
  );

  return {
    schemaVersion: 2,
    githubRepo: clampString(parsed.githubRepo, 160) || defaults.githubRepo,
    autoCheckUpdates:
      typeof parsed.autoCheckUpdates === 'boolean' ? parsed.autoCheckUpdates : true,
    profile,
    customExercises,
    templates,
    programs,
    workouts,
    mesocycles,
    measurements,
    customPlaces,
  };
}

export function loadLocalDatabase(): LocalGymDatabase {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultDatabase();
      saveLocalDatabase(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<LocalGymDatabase>;
    if (!parsed || typeof parsed !== 'object') {
      const fresh = createDefaultDatabase();
      saveLocalDatabase(fresh);
      return fresh;
    }
    return sanitizeDatabase(parsed);
  } catch {
    const fresh = createDefaultDatabase();
    saveLocalDatabase(fresh);
    return fresh;
  }
}

export function saveLocalDatabase(db: LocalGymDatabase): SaveResult {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(db));
    return { ok: true };
  } catch (err) {
    console.error('Unable to persist local database:', err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Storage quota exceeded',
    };
  }
}

export function loadActiveDraft(): ActiveWorkoutDraft | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveWorkoutDraft>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.entries)) {
      return null;
    }
    return {
      title: clampString(parsed.title, 120) || 'Workout',
      templateId: clampString(parsed.templateId, 128),
      programId: clampString(parsed.programId, 128),
      mesocycleId: clampString(parsed.mesocycleId, 128),
      cycleWeek: clampNum(parsed.cycleWeek, 0, 52, 1),
      startedAtMs: clampNum(parsed.startedAtMs, 0, Date.now() + 86400000, Date.now()),
      sessionRpe: clampNum(parsed.sessionRpe, 1, 10, 8),
      notes: clampString(parsed.notes, 2000),
      entries: parsed.entries
        .filter((e) => Boolean(e && typeof e === 'object'))
        .slice(0, 25)
        .map((e) => ({
          exerciseId: clampString(e.exerciseId, 128),
          exerciseName: clampString(e.exerciseName, 120) || 'Exercise',
          primaryMuscle: safeMuscle(e.primaryMuscle),
          secondaryMuscles: Array.isArray(e.secondaryMuscles)
            ? e.secondaryMuscles.filter((m): m is MuscleGroup =>
                typeof m === 'string' && VALID_MUSCLES.has(m)
              )
            : [],
          resistanceProfile: VALID_RESISTANCE.has(e.resistanceProfile)
            ? e.resistanceProfile
            : 'intermedio',
          restSeconds: clampNum(e.restSeconds, 15, 600, 120),
          notes: clampString(e.notes, 500),
          supersetGroup: clampString(e.supersetGroup, 4).toUpperCase() || undefined,
          sets: (Array.isArray(e.sets) ? e.sets : [])
            .filter((s) => Boolean(s && typeof s === 'object'))
            .slice(0, 30)
            .map((s, idx) => ({
              setNumber: idx + 1,
              weightKg: clampNum(s.weightKg, 0, 1000, 0),
              reps: clampNum(s.reps, 0, 300, 0),
              rir: clampNum(s.rir, 0, 6, 2),
              setType: VALID_SET_TYPES.has(s.setType) ? s.setType : 'allenante',
              completed: Boolean(s.completed),
              restSeconds: clampNum(s.restSeconds, 15, 600, 120),
            })),
        })),
    };
  } catch {
    return null;
  }
}

export function saveActiveDraft(draft: ActiveWorkoutDraft | null): void {
  try {
    if (!draft) {
      window.localStorage.removeItem(ACTIVE_DRAFT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
    }
  } catch {
    // ignore storage quota errors on transient draft
  }
}

export function clearActiveDraft(): void {
  saveActiveDraft(null);
}

export function exportDatabaseJson(db: LocalGymDatabase): string {
  return JSON.stringify(db, null, 2);
}

export function parseImportedDatabaseJson(
  jsonText: string,
  lang: Language = 'it'
): LocalGymDatabase {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error(INVALID_BACKUP_MSG[lang] || INVALID_BACKUP_MSG.it);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(INVALID_BACKUP_MSG[lang] || INVALID_BACKUP_MSG.it);
  }
  const candidate = parsed as Partial<LocalGymDatabase>;
  const looksLikeFerroBackup =
    'profile' in candidate ||
    'workouts' in candidate ||
    'templates' in candidate ||
    'programs' in candidate ||
    'mesocycles' in candidate;
  if (!looksLikeFerroBackup) {
    throw new Error(INVALID_BACKUP_MSG[lang] || INVALID_BACKUP_MSG.it);
  }

  const next = sanitizeDatabase({
    ...candidate,
    profile: {
      ...(candidate.profile || ({} as UserProfile)),
      updatedAt: new Date().toISOString(),
    },
  });
  const saveRes = saveLocalDatabase(next);
  if (!saveRes.ok) {
    throw new Error(saveRes.error || INVALID_BACKUP_MSG[lang]);
  }
  return next;
}

export function buildCustomExercise(
  exercise: Omit<Exercise, 'id' | 'isCustom' | 'ownerId'>,
  existingId?: string
): Exercise {
  const primary = safeMuscle(exercise.primaryMuscle);
  return {
    ...exercise,
    id: existingId || makeSafeId('ex'),
    name: clampString(exercise.name, 100),
    primaryMuscle: primary,
    secondaryMuscles: Array.from(
      new Set((exercise.secondaryMuscles || []).filter((m) => m !== primary))
    ).slice(0, 6),
    videoUrl: clampString(exercise.videoUrl || '', 300),
    techniqueSetup: clampString(exercise.techniqueSetup || '', 600),
    techniqueExecution: clampString(exercise.techniqueExecution || '', 1000),
    techniqueCues: clampString(exercise.techniqueCues || '', 600),
    commonMistakes: Array.isArray(exercise.commonMistakes)
      ? exercise.commonMistakes
          .map((m) => ({
            mistake: clampString(m?.mistake || '', 240),
            fix: clampString(m?.fix || '', 240),
          }))
          .filter((m) => m.mistake.length > 0 && m.fix.length > 0)
          .slice(0, 6)
      : [],
    ownerId: 'local_athlete',
    isCustom: true,
  };
}

export function buildWorkoutTemplate(
  template: Omit<WorkoutTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
  existingCreatedAt?: string
): WorkoutTemplate {
  const nowIso = new Date().toISOString();
  return {
    id: existingId || makeSafeId('tpl'),
    ownerId: 'local_athlete',
    name: clampString(template.name, 100),
    splitTag: clampString(template.splitTag || 'Custom', 40),
    description: clampString(template.description || '', 500),
    estimatedMinutes: clampNum(template.estimatedMinutes, 5, 300, 60),
    items: (template.items || []).slice(0, 20).map((it) => {
      const minR = clampNum(it.repRangeMin, 1, 50, 8);
      const maxR = Math.max(minR, clampNum(it.repRangeMax, 1, 60, 12));
      return {
        ...it,
        targetSets: clampNum(it.targetSets, 1, 12, 3),
        repRangeMin: minR,
        repRangeMax: maxR,
        targetRir: clampNum(it.targetRir, 0, 5, 2),
        restSeconds: clampNum(it.restSeconds, 15, 600, 120),
        notes: clampString(it.notes || '', 300),
        supersetGroup: clampString(it.supersetGroup || '', 4).toUpperCase() || undefined,
      };
    }),
    createdAt: existingCreatedAt || nowIso,
    updatedAt: nowIso,
  };
}

export function buildWeeklyProgram(
  program: Omit<WeeklyProgram, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
  existingCreatedAt?: string
): WeeklyProgram {
  const nowIso = new Date().toISOString();
  const cycleWeeks = clampNum(program.cycleWeeks, 1, 52, 4);
  return {
    id: existingId || makeSafeId('prog'),
    ownerId: 'local_athlete',
    name: clampString(program.name, 100),
    description: clampString(program.description || '', 500),
    cycleWeeks,
    currentWeek: clampNum(program.currentWeek, 1, cycleWeeks, 1),
    isActive: Boolean(program.isActive),
    days: program.days.slice(0, 7),
    createdAt: existingCreatedAt || nowIso,
    updatedAt: nowIso,
  };
}

export function buildWorkoutSession(
  session: Omit<WorkoutSession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): WorkoutSession {
  const nowIso = new Date().toISOString();
  let computedVol = 0;
  let computedWorkingSets = 0;
  for (const entry of session.entries || []) {
    for (const s of entry.sets || []) {
      if (s.completed && s.setType !== 'riscaldamento' && s.reps > 0) {
        computedWorkingSets += 1;
        computedVol += Math.max(0, s.weightKg) * s.reps;
      }
    }
  }
  return {
    id: makeSafeId('wrk'),
    ownerId: 'local_athlete',
    title: clampString(session.title, 120),
    templateId: clampString(session.templateId || '', 128),
    programId: clampString(session.programId || '', 128),
    mesocycleId: clampString(session.mesocycleId || '', 128),
    cycleWeek: clampNum(session.cycleWeek, 1, 52, 1),
    performedAtIso: safeIsoDate(session.performedAtIso, nowIso),
    durationSeconds: clampNum(session.durationSeconds, 0, 43200, 0),
    sessionRpe: clampNum(session.sessionRpe, 1, 10, 8),
    notes: clampString(session.notes || '', 2000),
    totalVolumeKg: clampNum(Math.round(computedVol), 0, 500000, 0),
    totalWorkingSets: clampNum(computedWorkingSets, 0, 200, 0),
    entries: (session.entries || []).slice(0, 25),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function buildMesocycle(
  mesocycle: Omit<Mesocycle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
  existingCreatedAt?: string
): Mesocycle {
  const nowIso = new Date().toISOString();
  const weeksCount = clampNum(mesocycle.weeksCount, 2, 16, 6);
  return {
    id: existingId || makeSafeId('meso'),
    ownerId: 'local_athlete',
    name: clampString(mesocycle.name, 100),
    goal: clampString(mesocycle.goal, 80),
    model: mesocycle.model,
    startDateIso: safeIsoDate(mesocycle.startDateIso, nowIso),
    weeksCount,
    deloadWeek: clampNum(mesocycle.deloadWeek, 0, weeksCount, 0),
    status: mesocycle.status,
    notes: clampString(mesocycle.notes || '', 1500),
    weeklyPlan: (mesocycle.weeklyPlan || []).slice(0, weeksCount).map((w, idx) => ({
      ...w,
      weekNumber: idx + 1,
      targetSetsMultiplier: clampNum(w.targetSetsMultiplier, 0.3, 2.0, 1.0),
      targetRir: clampNum(w.targetRir, 0, 5, 2),
      intensityPct: clampNum(w.intensityPct, 40, 100, 75),
      phaseName: clampString(w.phaseName, 60) || `W${idx + 1}`,
      focus: clampString(w.focus, 200),
    })),
    muscleTargets: (mesocycle.muscleTargets || []).slice(0, 16),
    createdAt: existingCreatedAt || nowIso,
    updatedAt: nowIso,
  };
}

export function buildBodyMeasurement(
  data: Omit<BodyMeasurement, 'id'>,
  existingId?: string
): BodyMeasurement {
  const cleanOpt = (v: number | undefined, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) && v > 0
      ? Math.round(clampNum(v, min, max, min) * 10) / 10
      : undefined;
  return {
    id: existingId || makeSafeId('bm'),
    dateIso: safeIsoDate(data.dateIso, new Date().toISOString()),
    weightKg: cleanOpt(data.weightKg, 25, 250),
    bodyFatPct: cleanOpt(data.bodyFatPct, 3, 60),
    waistCm: cleanOpt(data.waistCm, 40, 200),
    chestCm: cleanOpt(data.chestCm, 50, 200),
    armCm: cleanOpt(data.armCm, 15, 80),
    thighCm: cleanOpt(data.thighCm, 30, 120),
    notes: clampString(data.notes || '', 300) || undefined,
  };
}

export function buildGymPlace(
  data: Omit<GymPlace, 'id' | 'isBuiltIn'>,
  existingId?: string
): GymPlace {
  return {
    id: existingId || makeSafeId('place'),
    name: clampString(data.name, 60) || 'Custom Place',
    equipment: Array.from(
      new Set((data.equipment || []).filter((eq) => VALID_EQUIPMENT.has(eq)))
    ),
    isBuiltIn: false,
  };
}

export function seedLocalStarterData(current: LocalGymDatabase): LocalGymDatabase {
  const now = new Date();
  const daysAgoIso = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    d.setHours(18, 0, 0, 0);
    return d.toISOString();
  };

  const upperTplId = 'tpl_upper_a';
  const lowerTplId = 'tpl_lower_a';
  const progId = 'prog_upper_lower_4d';
  const mesoId = 'meso_ipertrofia_q1';

  const starterTemplates: WorkoutTemplate[] = [
    {
      id: upperTplId,
      ownerId: 'local_athlete',
      name: 'Upper A — Spinta & Tirata',
      splitTag: 'Upper Body',
      description: 'Focus sovraccarico progressivo in allungamento per petto, dorso e spalle.',
      estimatedMinutes: 70,
      items: [
        {
          id: 'i1',
          exerciseId: 'ex_panca_piana_bil',
          exerciseName: 'Panca Piana con Bilanciere',
          targetSets: 4,
          repRangeMin: 6,
          repRangeMax: 8,
          targetRir: 2,
          restSeconds: 180,
          notes: 'Fermo controllato al petto di 1s',
        },
        {
          id: 'i2',
          exerciseId: 'ex_lat_machine_neutra',
          exerciseName: 'Lat Machine Presa Neutra Stretta',
          targetSets: 4,
          repRangeMin: 8,
          repRangeMax: 10,
          targetRir: 1,
          restSeconds: 120,
          notes: 'Allungamento completo scapolare in alto',
        },
        {
          id: 'i3',
          exerciseId: 'ex_spinte_inclinata_man',
          exerciseName: 'Spinte su Panca Inclinata 30° con Manubri',
          targetSets: 3,
          repRangeMin: 8,
          repRangeMax: 12,
          targetRir: 1,
          restSeconds: 120,
          notes: 'Eccentrica lenta 3s',
        },
        {
          id: 'i4',
          exerciseId: 'ex_rematore_chest_supported',
          exerciseName: 'Chest-Supported T-Bar / Row su Panca',
          targetSets: 3,
          repRangeMin: 10,
          repRangeMax: 12,
          targetRir: 1,
          restSeconds: 120,
          notes: 'Retrazione scapolare 1s in chiusura',
        },
        {
          id: 'i5',
          exerciseId: 'ex_alzate_laterali_cavo',
          exerciseName: 'Alzate Laterali al Cavo Basso (Altezza Polso)',
          targetSets: 4,
          repRangeMin: 12,
          repRangeMax: 15,
          targetRir: 1,
          restSeconds: 75,
          notes: 'Carrucola altezza polso',
        },
        {
          id: 'i6',
          exerciseId: 'ex_french_press_cavo_overhead',
          exerciseName: 'Estensioni Tricipiti Overhead ai Cavi (Corda)',
          targetSets: 3,
          repRangeMin: 10,
          repRangeMax: 14,
          targetRir: 1,
          restSeconds: 90,
          notes: 'Massimo stiramento capo lungo',
        },
        {
          id: 'i7',
          exerciseId: 'ex_curl_bayesian_cavo',
          exerciseName: 'Bayesian Curl al Cavo Basso',
          targetSets: 3,
          repRangeMin: 10,
          repRangeMax: 14,
          targetRir: 1,
          restSeconds: 90,
          notes: 'Braccio dietro il tronco',
        },
      ],
    },
    {
      id: lowerTplId,
      ownerId: 'local_athlete',
      name: 'Lower A — Quadricipiti & Catena Posteriore',
      splitTag: 'Lower Body',
      description: 'Accosciata pesante + cerniera d\'anca e isolamento femorali/polpacci.',
      estimatedMinutes: 65,
      items: [
        {
          id: 'l1',
          exerciseId: 'ex_back_squat_bil',
          exerciseName: 'Back Squat con Bilanciere (High Bar)',
          targetSets: 4,
          repRangeMin: 5,
          repRangeMax: 7,
          targetRir: 2,
          restSeconds: 210,
          notes: 'Profondità sotto il parallelo',
        },
        {
          id: 'l2',
          exerciseId: 'ex_stacco_rumeno_bil',
          exerciseName: 'Stacco Rumeno (RDL) con Bilanciere',
          targetSets: 3,
          repRangeMin: 8,
          repRangeMax: 10,
          targetRir: 2,
          restSeconds: 150,
          notes: 'Spingi le anche indietro, schiena neutra',
        },
        {
          id: 'l3',
          exerciseId: 'ex_leg_extension',
          exerciseName: 'Leg Extension',
          targetSets: 3,
          repRangeMin: 12,
          repRangeMax: 15,
          targetRir: 1,
          restSeconds: 90,
          notes: '1s fermo in accorciamento',
        },
        {
          id: 'l4',
          exerciseId: 'ex_seated_leg_curl',
          exerciseName: 'Seated Leg Curl (Leg Curl Seduto)',
          targetSets: 3,
          repRangeMin: 10,
          repRangeMax: 12,
          targetRir: 1,
          restSeconds: 90,
          notes: 'Massima estensione del ginocchio',
        },
        {
          id: 'l5',
          exerciseId: 'ex_standing_calf_raise',
          exerciseName: 'Standing Calf Raise (Polpacci in Piedi)',
          targetSets: 4,
          repRangeMin: 10,
          repRangeMax: 15,
          targetRir: 1,
          restSeconds: 75,
          notes: 'Pausa 2s in massimo allungamento',
        },
        {
          id: 'l6',
          exerciseId: 'ex_cable_crunch',
          exerciseName: 'Cable Crunch in Ginocchio',
          targetSets: 3,
          repRangeMin: 12,
          repRangeMax: 15,
          targetRir: 1,
          restSeconds: 75,
          notes: 'Flessione spinale controllata',
        },
      ],
    },
  ];

  const starterProgram: WeeklyProgram = {
    id: progId,
    ownerId: 'local_athlete',
    name: 'Upper / Lower Ipertrofia 4x',
    description: 'Programma settimanale ciclico a multifrequenza 2x per ogni gruppo muscolare.',
    cycleWeeks: 6,
    currentWeek: 3,
    isActive: true,
    days: [
      { dayIndex: 0, dayName: 'Lunedì', templateId: upperTplId, templateName: 'Upper A — Spinta & Tirata', isRestDay: false, focusNote: 'Progressione carichi base' },
      { dayIndex: 1, dayName: 'Martedì', templateId: lowerTplId, templateName: 'Lower A — Quadricipiti & Catena Posteriore', isRestDay: false, focusNote: 'Squat & RDL pesanti' },
      { dayIndex: 2, dayName: 'Mercoledì', templateId: '', templateName: '', isRestDay: true, focusNote: 'Recupero attivo / mobilità 20 min' },
      { dayIndex: 3, dayName: 'Giovedì', templateId: upperTplId, templateName: 'Upper A — Spinta & Tirata', isRestDay: false, focusNote: 'Volume metabolico & isolamento' },
      { dayIndex: 4, dayName: 'Venerdì', templateId: lowerTplId, templateName: 'Lower A — Quadricipiti & Catena Posteriore', isRestDay: false, focusNote: 'Focus catena posteriore' },
      { dayIndex: 5, dayName: 'Sabato', templateId: '', templateName: '', isRestDay: true, focusNote: 'Camminata 10k passi' },
      { dayIndex: 6, dayName: 'Domenica', templateId: '', templateName: '', isRestDay: true, focusNote: 'Riposo completo' },
    ],
  };

  const starterMeso: Mesocycle = {
    id: mesoId,
    ownerId: 'local_athlete',
    name: 'Blocco Ipertrofia — Accumulo & Deload',
    goal: 'Ipertrofia miofibrillare (MEV -> MRV)',
    model: 'rampa_volume',
    startDateIso: daysAgoIso(18),
    weeksCount: 6,
    deloadWeek: 6,
    status: 'active',
    notes: 'Aumento progressivo di +1-2 serie settimanali sui distretti prioritari (Petto, Dorsali, Quadricipiti) fino a RIR 0-1 in settimana 5, seguito da scarico al 55% del volume.',
    weeklyPlan: [
      { weekNumber: 1, phaseName: 'Introduzione (MEV)', targetSetsMultiplier: 0.85, targetRir: 3, intensityPct: 72, isDeload: false, focus: 'Tecnica impeccabile e margine buffer' },
      { weekNumber: 2, phaseName: 'Accumulo I', targetSetsMultiplier: 0.95, targetRir: 2, intensityPct: 75, isDeload: false, focus: 'Progressione +2.5kg sui multiarticolari' },
      { weekNumber: 3, phaseName: 'Accumulo II (MAV)', targetSetsMultiplier: 1.05, targetRir: 2, intensityPct: 77, isDeload: false, focus: 'Volume ottimale ipertrofico' },
      { weekNumber: 4, phaseName: 'Sovraccarico', targetSetsMultiplier: 1.15, targetRir: 1, intensityPct: 80, isDeload: false, focus: 'Alta densità e prossimità al cedimento' },
      { weekNumber: 5, phaseName: 'Picco Funzionale (MRV)', targetSetsMultiplier: 1.25, targetRir: 0.5, intensityPct: 82, isDeload: false, focus: 'Massimo stimolo prima dello scarico' },
      { weekNumber: 6, phaseName: 'Deload / Scarico', targetSetsMultiplier: 0.55, targetRir: 4, intensityPct: 65, isDeload: true, focus: 'Dissipazione fatica nervosa e articolare' },
    ],
    muscleTargets: MUSCLE_GROUPS.map((m) => ({
      muscle: m,
      mev: DEFAULT_MUSCLE_LANDMARKS[m].mev,
      mav: DEFAULT_MUSCLE_LANDMARKS[m].mav,
      mrv: DEFAULT_MUSCLE_LANDMARKS[m].mrv,
      targetWeeklySets: DEFAULT_MUSCLE_LANDMARKS[m].mav,
    })),
  };

  const sampleSpecs = [
    { id: 'wrk_hist_1', daysAgo: 15, cycleWeek: 1, title: 'Upper A — Spinta & Tirata', templateId: upperTplId, rpe: 7.5, notes: 'Ottima sensazione sulla panca piana, fermo pulito. Spalle fresche.', benchW: 80, latW: 65, incW: 28 },
    { id: 'wrk_hist_2', daysAgo: 13, cycleWeek: 1, title: 'Lower A — Quadricipiti & Catena Posteriore', templateId: lowerTplId, rpe: 8, notes: 'Squat profondo controllato, buon allungamento su RDL.', squatW: 110, rdlW: 95 },
    { id: 'wrk_hist_3', daysAgo: 8, cycleWeek: 2, title: 'Upper A — Spinta & Tirata', templateId: upperTplId, rpe: 8, notes: '+2.5kg su panca piana mantenendo 8 ripetizioni pulite. Pompaggio notevole.', benchW: 82.5, latW: 67.5, incW: 30 },
    { id: 'wrk_hist_4', daysAgo: 5, cycleWeek: 2, title: 'Lower A — Quadricipiti & Catena Posteriore', templateId: lowerTplId, rpe: 8.5, notes: 'Squat 115kg solido, femorali molto reattivi sul seated curl.', squatW: 115, rdlW: 100 },
    { id: 'wrk_hist_5', daysAgo: 1, cycleWeek: 3, title: 'Upper A — Spinta & Tirata', templateId: upperTplId, rpe: 8.5, notes: 'Nuovo PR su Panca Piana (85kg x 8)! Recuperi rispettati al secondo.', benchW: 85, latW: 70, incW: 32 },
  ];

  const starterWorkouts: WorkoutSession[] = sampleSpecs.map((w) => {
    const isUpper = w.templateId === upperTplId;
    const entries: WorkoutSession['entries'] = isUpper
      ? [
          {
            exerciseId: 'ex_panca_piana_bil',
            exerciseName: 'Panca Piana con Bilanciere',
            primaryMuscle: 'Petto',
            secondaryMuscles: ['Deltoidi Anteriori', 'Tricipiti'],
            resistanceProfile: 'allungamento',
            restSeconds: 180,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: 60, reps: 8, rir: 4, setType: 'riscaldamento', completed: true, restSeconds: 90 },
              { setNumber: 2, weightKg: w.benchW!, reps: 8, rir: 2, setType: 'allenante', completed: true, restSeconds: 180 },
              { setNumber: 3, weightKg: w.benchW!, reps: 8, rir: 1.5, setType: 'allenante', completed: true, restSeconds: 180 },
              { setNumber: 4, weightKg: w.benchW!, reps: 7, rir: 1, setType: 'allenante', completed: true, restSeconds: 180 },
              { setNumber: 5, weightKg: w.benchW!, reps: 7, rir: 1, setType: 'allenante', completed: true, restSeconds: 180 },
            ],
          },
          {
            exerciseId: 'ex_lat_machine_neutra',
            exerciseName: 'Lat Machine Presa Neutra Stretta',
            primaryMuscle: 'Dorsali',
            secondaryMuscles: ['Bicipiti', 'Centro Schiena & Trapezio'],
            resistanceProfile: 'allungamento',
            restSeconds: 120,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: w.latW!, reps: 10, rir: 2, setType: 'allenante', completed: true, restSeconds: 120 },
              { setNumber: 2, weightKg: w.latW!, reps: 10, rir: 1.5, setType: 'allenante', completed: true, restSeconds: 120 },
              { setNumber: 3, weightKg: w.latW!, reps: 9, rir: 1, setType: 'allenante', completed: true, restSeconds: 120 },
              { setNumber: 4, weightKg: w.latW!, reps: 9, rir: 1, setType: 'allenante', completed: true, restSeconds: 120 },
            ],
          },
          {
            exerciseId: 'ex_spinte_inclinata_man',
            exerciseName: 'Spinte su Panca Inclinata 30° con Manubri',
            primaryMuscle: 'Petto',
            secondaryMuscles: ['Deltoidi Anteriori', 'Tricipiti'],
            resistanceProfile: 'allungamento',
            restSeconds: 120,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: w.incW!, reps: 10, rir: 2, setType: 'allenante', completed: true, restSeconds: 120 },
              { setNumber: 2, weightKg: w.incW!, reps: 10, rir: 1, setType: 'allenante', completed: true, restSeconds: 120 },
              { setNumber: 3, weightKg: w.incW!, reps: 9, rir: 1, setType: 'allenante', completed: true, restSeconds: 120 },
            ],
          },
          {
            exerciseId: 'ex_alzate_laterali_cavo',
            exerciseName: 'Alzate Laterali al Cavo Basso (Altezza Polso)',
            primaryMuscle: 'Deltoidi Laterali',
            secondaryMuscles: ['Centro Schiena & Trapezio'],
            resistanceProfile: 'allungamento',
            restSeconds: 75,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: 10, reps: 14, rir: 1, setType: 'allenante', completed: true, restSeconds: 75 },
              { setNumber: 2, weightKg: 10, reps: 14, rir: 1, setType: 'allenante', completed: true, restSeconds: 75 },
              { setNumber: 3, weightKg: 10, reps: 13, rir: 1, setType: 'allenante', completed: true, restSeconds: 75 },
              { setNumber: 4, weightKg: 10, reps: 12, rir: 0.5, setType: 'allenante', completed: true, restSeconds: 75 },
            ],
          },
          {
            exerciseId: 'ex_french_press_cavo_overhead',
            exerciseName: 'Estensioni Tricipiti Overhead ai Cavi (Corda)',
            primaryMuscle: 'Tricipiti',
            secondaryMuscles: [],
            resistanceProfile: 'allungamento',
            restSeconds: 90,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: 30, reps: 12, rir: 1.5, setType: 'allenante', completed: true, restSeconds: 90 },
              { setNumber: 2, weightKg: 30, reps: 12, rir: 1, setType: 'allenante', completed: true, restSeconds: 90 },
              { setNumber: 3, weightKg: 30, reps: 11, rir: 1, setType: 'allenante', completed: true, restSeconds: 90 },
            ],
          },
          {
            exerciseId: 'ex_curl_bayesian_cavo',
            exerciseName: 'Bayesian Curl al Cavo Basso',
            primaryMuscle: 'Bicipiti',
            secondaryMuscles: [],
            resistanceProfile: 'allungamento',
            restSeconds: 90,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: 15, reps: 12, rir: 1.5, setType: 'allenante', completed: true, restSeconds: 90 },
              { setNumber: 2, weightKg: 15, reps: 12, rir: 1, setType: 'allenante', completed: true, restSeconds: 90 },
              { setNumber: 3, weightKg: 15, reps: 11, rir: 1, setType: 'allenante', completed: true, restSeconds: 90 },
            ],
          },
        ]
      : [
          {
            exerciseId: 'ex_back_squat_bil',
            exerciseName: 'Back Squat con Bilanciere (High Bar)',
            primaryMuscle: 'Quadricipiti',
            secondaryMuscles: ['Glutei', 'Addome & Core'],
            resistanceProfile: 'allungamento',
            restSeconds: 210,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: 80, reps: 6, rir: 4, setType: 'riscaldamento', completed: true, restSeconds: 120 },
              { setNumber: 2, weightKg: w.squatW!, reps: 6, rir: 2, setType: 'allenante', completed: true, restSeconds: 210 },
              { setNumber: 3, weightKg: w.squatW!, reps: 6, rir: 1.5, setType: 'allenante', completed: true, restSeconds: 210 },
              { setNumber: 4, weightKg: w.squatW!, reps: 6, rir: 1, setType: 'allenante', completed: true, restSeconds: 210 },
              { setNumber: 5, weightKg: w.squatW!, reps: 5, rir: 1, setType: 'allenante', completed: true, restSeconds: 210 },
            ],
          },
          {
            exerciseId: 'ex_stacco_rumeno_bil',
            exerciseName: 'Stacco Rumeno (RDL) con Bilanciere',
            primaryMuscle: 'Femorali',
            secondaryMuscles: ['Glutei', 'Centro Schiena & Trapezio'],
            resistanceProfile: 'allungamento',
            restSeconds: 150,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: w.rdlW!, reps: 9, rir: 2, setType: 'allenante', completed: true, restSeconds: 150 },
              { setNumber: 2, weightKg: w.rdlW!, reps: 9, rir: 1.5, setType: 'allenante', completed: true, restSeconds: 150 },
              { setNumber: 3, weightKg: w.rdlW!, reps: 8, rir: 1, setType: 'allenante', completed: true, restSeconds: 150 },
            ],
          },
          {
            exerciseId: 'ex_leg_extension',
            exerciseName: 'Leg Extension',
            primaryMuscle: 'Quadricipiti',
            secondaryMuscles: [],
            resistanceProfile: 'accorciamento',
            restSeconds: 90,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: 65, reps: 14, rir: 1.5, setType: 'allenante', completed: true, restSeconds: 90 },
              { setNumber: 2, weightKg: 65, reps: 13, rir: 1, setType: 'allenante', completed: true, restSeconds: 90 },
              { setNumber: 3, weightKg: 65, reps: 12, rir: 1, setType: 'allenante', completed: true, restSeconds: 90 },
            ],
          },
          {
            exerciseId: 'ex_seated_leg_curl',
            exerciseName: 'Seated Leg Curl (Leg Curl Seduto)',
            primaryMuscle: 'Femorali',
            secondaryMuscles: ['Polpacci'],
            resistanceProfile: 'allungamento',
            restSeconds: 90,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: 55, reps: 12, rir: 1.5, setType: 'allenante', completed: true, restSeconds: 90 },
              { setNumber: 2, weightKg: 55, reps: 11, rir: 1, setType: 'allenante', completed: true, restSeconds: 90 },
              { setNumber: 3, weightKg: 55, reps: 11, rir: 1, setType: 'allenante', completed: true, restSeconds: 90 },
            ],
          },
          {
            exerciseId: 'ex_standing_calf_raise',
            exerciseName: 'Standing Calf Raise (Polpacci in Piedi)',
            primaryMuscle: 'Polpacci',
            secondaryMuscles: [],
            resistanceProfile: 'allungamento',
            restSeconds: 75,
            notes: '',
            sets: [
              { setNumber: 1, weightKg: 80, reps: 12, rir: 1, setType: 'allenante', completed: true, restSeconds: 75 },
              { setNumber: 2, weightKg: 80, reps: 12, rir: 1, setType: 'allenante', completed: true, restSeconds: 75 },
              { setNumber: 3, weightKg: 80, reps: 11, rir: 1, setType: 'allenante', completed: true, restSeconds: 75 },
              { setNumber: 4, weightKg: 80, reps: 11, rir: 0.5, setType: 'allenante', completed: true, restSeconds: 75 },
            ],
          },
        ];

    let totalVolumeKg = 0;
    let totalWorkingSets = 0;
    for (const e of entries) {
      for (const s of e.sets) {
        if (s.completed && s.setType !== 'riscaldamento') {
          totalWorkingSets += 1;
          totalVolumeKg += s.weightKg * s.reps;
        }
      }
    }

    return {
      id: w.id,
      ownerId: 'local_athlete',
      title: w.title,
      templateId: w.templateId,
      programId: progId,
      mesocycleId: mesoId,
      cycleWeek: w.cycleWeek,
      performedAtIso: daysAgoIso(w.daysAgo),
      durationSeconds: isUpper ? 4120 : 3890,
      sessionRpe: w.rpe,
      notes: w.notes,
      totalVolumeKg: Math.round(totalVolumeKg),
      totalWorkingSets,
      entries,
    };
  });

  const starterTplIds = new Set(starterTemplates.map((t) => t.id));
  const starterWrkIds = new Set(starterWorkouts.map((w) => w.id));

  const next: LocalGymDatabase = {
    ...current,
    profile: {
      ...current.profile,
      activeProgramId: progId,
      activeMesocycleId: mesoId,
      demoSeeded: true,
      updatedAt: now.toISOString(),
    },
    templates: [
      ...starterTemplates,
      ...current.templates.filter((t) => !starterTplIds.has(t.id)),
    ],
    programs: [
      starterProgram,
      ...current.programs
        .filter((p) => p.id !== progId)
        .map((p) => ({ ...p, isActive: false })),
    ],
    mesocycles: [
      starterMeso,
      ...current.mesocycles
        .filter((m) => m.id !== mesoId)
        .map((m) => (m.status === 'active' ? { ...m, status: 'planned' as const } : m)),
    ],
    workouts: [
      ...starterWorkouts,
      ...current.workouts.filter((w) => !starterWrkIds.has(w.id)),
    ].sort((a, b) => b.performedAtIso.localeCompare(a.performedAtIso)),
  };

  saveLocalDatabase(next);
  return next;
}
