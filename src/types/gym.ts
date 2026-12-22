export type MuscleGroup =
  | 'Petto'
  | 'Dorsali'
  | 'Centro Schiena & Trapezio'
  | 'Deltoidi Anteriori'
  | 'Deltoidi Laterali'
  | 'Deltoidi Posteriori'
  | 'Quadricipiti'
  | 'Femorali'
  | 'Glutei'
  | 'Polpacci'
  | 'Bicipiti'
  | 'Tricipiti'
  | 'Addome & Core';

export type MovementPattern =
  | 'Spinta Orizzontale'
  | 'Spinta Verticale'
  | 'Tirata Orizzontale'
  | 'Tirata Verticale'
  | 'Accosciata (Knee-Dominant)'
  | "Cerniera d'Anca (Hip Hinge)"
  | 'Isolamento Monoarticolare'
  | 'Flessione / Estensione Gomito'
  | 'Abduzione / Rotazione Spalla'
  | 'Stabilizzazione Core';

export type EquipmentType =
  | 'Bilanciere'
  | 'Manubri'
  | 'Cavi'
  | 'Macchina Isotonica'
  | 'Corpo Libero'
  | 'Multipower (Smith)'
  | 'Kettlebell';

export type ResistanceProfile = 'allungamento' | 'accorciamento' | 'intermedio';

export type WeightUnit = 'kg' | 'lb';
export type ThemeMode = 'dark' | 'light';

export interface ExerciseMistake {
  mistake: string;
  fix: string;
}

export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  movementPattern: MovementPattern;
  equipment: EquipmentType;
  resistanceProfile: ResistanceProfile;
  videoUrl: string;
  techniqueSetup: string;
  techniqueExecution: string;
  techniqueCues: string;
  commonMistakes?: ExerciseMistake[];
  isCustom?: boolean;
  ownerId?: string;
}

export interface TemplateExerciseItem {
  id: string;
  exerciseId: string;
  exerciseName: string;
  targetSets: number;
  repRangeMin: number;
  repRangeMax: number;
  targetRir: number;
  restSeconds: number;
  notes: string;
  supersetGroup?: string; // e.g., 'A', 'B', 'C'
}

export interface WorkoutTemplate {
  id: string;
  ownerId: string;
  name: string;
  splitTag: string;
  description: string;
  estimatedMinutes: number;
  items: TemplateExerciseItem[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeeklyProgramDay {
  dayIndex: number; // 0 = Lunedì ... 6 = Domenica
  dayName: string;
  templateId: string;
  templateName: string;
  isRestDay: boolean;
  focusNote: string;
}

export interface WeeklyProgram {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  cycleWeeks: number;
  currentWeek: number;
  isActive: boolean;
  days: WeeklyProgramDay[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SetType =
  | 'riscaldamento'
  | 'allenante'
  | 'drop'
  | 'myo'
  | 'cedimento'
  | 'rest_pause'
  | 'cluster';

export interface WorkoutSetLog {
  setNumber: number;
  weightKg: number;
  reps: number;
  rir: number;
  setType: SetType;
  completed: boolean;
  restSeconds: number;
}

export interface WorkoutExerciseLog {
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  resistanceProfile: ResistanceProfile;
  restSeconds: number;
  notes: string;
  supersetGroup?: string; // e.g. 'A', 'B', 'C'
  sets: WorkoutSetLog[];
}

export interface WorkoutSession {
  id: string;
  ownerId: string;
  title: string;
  templateId: string;
  programId: string;
  mesocycleId: string;
  cycleWeek: number;
  performedAtIso: string;
  durationSeconds: number;
  sessionRpe: number;
  notes: string;
  totalVolumeKg: number;
  totalWorkingSets: number;
  entries: WorkoutExerciseLog[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PeriodizationModel = 'lineare' | 'ondulata' | 'blocchi' | 'rampa_volume';
export type MesocycleStatus = 'planned' | 'active' | 'completed';

export interface MesocycleWeekPlan {
  weekNumber: number;
  phaseName: string;
  targetSetsMultiplier: number; // e.g., 0.85, 1.0, 1.15, 0.55 for deload
  targetRir: number;
  intensityPct: number; // % of 1RM
  isDeload: boolean;
  focus: string;
}

export interface MuscleVolumeTarget {
  muscle: MuscleGroup;
  mev: number; // Minimum Effective Volume (sets/wk)
  mav: number; // Maximum Adaptive Volume
  mrv: number; // Maximum Recoverable Volume
  targetWeeklySets: number;
}

export interface Mesocycle {
  id: string;
  ownerId: string;
  name: string;
  goal: string;
  model: PeriodizationModel;
  startDateIso: string;
  weeksCount: number;
  deloadWeek: number;
  status: MesocycleStatus;
  notes: string;
  weeklyPlan: MesocycleWeekPlan[];
  muscleTargets: MuscleVolumeTarget[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GymPlace {
  id: string;
  name: string;
  equipment: EquipmentType[];
  isBuiltIn?: boolean;
}

export interface BodyMeasurement {
  id: string;
  dateIso: string;
  weightKg?: number;
  bodyFatPct?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  notes?: string;
}

export type AthleteSex = 'male' | 'female' | 'unspecified';
export type TrainingExperience = 'beginner' | 'intermediate' | 'advanced';
export type NutritionPhase = 'surplus' | 'maintenance' | 'deficit';
export type RecoveryQuality = 'low' | 'normal' | 'high';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  unit: WeightUnit;
  theme: ThemeMode;
  autoRestTimer: boolean;
  activePlaceId: string;
  bodyweightKg: number;
  defaultRestSeconds: number;
  sex?: AthleteSex;
  age?: number;
  experienceLevel?: TrainingExperience;
  nutritionPhase?: NutritionPhase;
  recoveryQuality?: RecoveryQuality;
  activeProgramId: string;
  activeMesocycleId: string;
  demoSeeded: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActiveWorkoutDraft {
  title: string;
  templateId: string;
  programId: string;
  mesocycleId: string;
  cycleWeek: number;
  startedAtMs: number;
  sessionRpe: number;
  notes: string;
  entries: WorkoutExerciseLog[];
}

export type AppSection =
  | 'dashboard'
  | 'workout'
  | 'templates'
  | 'program'
  | 'exercises'
  | 'analytics'
  | 'periodization';
