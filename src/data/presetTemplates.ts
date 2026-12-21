import type { Language } from '../i18n/translations';
import type { TemplateExerciseItem, WorkoutTemplate } from '../types/gym';

export interface PresetRoutinePack {
  id: string;
  category: 'full_body' | 'upper_lower' | 'ppl' | 'strength' | 'home';
  name: Record<Language, string>;
  splitTag: Record<Language, string>;
  description: Record<Language, string>;
  estimatedMinutes: number;
  items: Omit<TemplateExerciseItem, 'id'>[];
}

export const PRESET_ROUTINES: PresetRoutinePack[] = [
  {
    id: 'preset_full_body_a',
    category: 'full_body',
    name: {
      it: 'Full Body 3× — Giorno A (Forza & Base)',
      en: 'Full Body 3× — Day A (Strength Base)',
      es: 'Full Body 3× — Día A (Base Fuerza)',
      fr: 'Full Body 3× — Jour A (Base Force)',
    },
    splitTag: {
      it: 'Full Body',
      en: 'Full Body',
      es: 'Full Body',
      fr: 'Full Body',
    },
    description: {
      it: 'Sessione completa con multiarticolari fondamentali e isolamento mirato per 3 allenamenti settimanali.',
      en: 'Complete session combining key compound lifts with targeted isolation for a 3×/week split.',
      es: 'Sesión completa con básicos multiarticulares y aislamiento para 3 días por semana.',
      fr: 'Séance complète combinant polyarticulaires clés et isolation pour 3 séances par semaine.',
    },
    estimatedMinutes: 65,
    items: [
      { exerciseId: 'ex_back_squat_bil', exerciseName: 'Back Squat', targetSets: 3, repRangeMin: 6, repRangeMax: 8, targetRir: 2, restSeconds: 180, notes: '' },
      { exerciseId: 'ex_panca_piana_bil', exerciseName: 'Flat Bench Press', targetSets: 3, repRangeMin: 6, repRangeMax: 8, targetRir: 2, restSeconds: 150, notes: '' },
      { exerciseId: 'ex_lat_machine_neutra', exerciseName: 'Neutral Lat Pulldown', targetSets: 3, repRangeMin: 8, repRangeMax: 10, targetRir: 1, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_stacco_rumeno_bil', exerciseName: 'Romanian Deadlift', targetSets: 3, repRangeMin: 8, repRangeMax: 10, targetRir: 2, restSeconds: 150, notes: '' },
      { exerciseId: 'ex_alzate_laterali_cavo', exerciseName: 'Cable Lateral Raise', targetSets: 3, repRangeMin: 12, repRangeMax: 15, targetRir: 1, restSeconds: 75, notes: '', supersetGroup: 'A' },
      { exerciseId: 'ex_curl_inclinata_man', exerciseName: 'Incline DB Curl', targetSets: 3, repRangeMin: 10, repRangeMax: 12, targetRir: 1, restSeconds: 75, notes: '', supersetGroup: 'A' },
    ],
  },
  {
    id: 'preset_upper_hypertrophy',
    category: 'upper_lower',
    name: {
      it: 'Upper Body — Ipertrofia Bilanciata',
      en: 'Upper Body — Balanced Hypertrophy',
      es: 'Tren Superior — Hipertrofia Equilibrada',
      fr: 'Haut du Corps — Hypertrophie Équilibrée',
    },
    splitTag: {
      it: 'Upper / Lower',
      en: 'Upper / Lower',
      es: 'Torso / Pierna',
      fr: 'Upper / Lower',
    },
    description: {
      it: 'Spinta e tirata bilanciate su tutti i piani con superset finale braccia.',
      en: 'Balanced horizontal and vertical push/pull with a closing arms superset.',
      es: 'Empuje y tracción equilibrados en todos los planos con superserie final de brazos.',
      fr: 'Poussée et tirage équilibrés sur tous les plans avec superset bras en fin de séance.',
    },
    estimatedMinutes: 70,
    items: [
      { exerciseId: 'ex_spinte_inclinata_man', exerciseName: 'Incline DB Press', targetSets: 4, repRangeMin: 8, repRangeMax: 10, targetRir: 1, restSeconds: 150, notes: '' },
      { exerciseId: 'ex_rematore_chest_supported', exerciseName: 'Chest-Supported Row', targetSets: 4, repRangeMin: 8, repRangeMax: 12, targetRir: 1, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_chest_press_convergente', exerciseName: 'Converging Chest Press', targetSets: 3, repRangeMin: 10, repRangeMax: 12, targetRir: 1, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_trazioni_prone', exerciseName: 'Pull-Ups', targetSets: 3, repRangeMin: 6, repRangeMax: 10, targetRir: 1, restSeconds: 150, notes: '' },
      { exerciseId: 'ex_alzate_laterali_man', exerciseName: 'Dumbbell Lateral Raise', targetSets: 4, repRangeMin: 12, repRangeMax: 16, targetRir: 1, restSeconds: 60, notes: '' },
      { exerciseId: 'ex_curl_bayesian_cavo', exerciseName: 'Bayesian Cable Curl', targetSets: 3, repRangeMin: 10, repRangeMax: 14, targetRir: 1, restSeconds: 75, notes: '', supersetGroup: 'A' },
      { exerciseId: 'ex_french_press_cavo_overhead', exerciseName: 'Overhead Cable Triceps', targetSets: 3, repRangeMin: 10, repRangeMax: 14, targetRir: 1, restSeconds: 75, notes: '', supersetGroup: 'A' },
    ],
  },
  {
    id: 'preset_lower_hypertrophy',
    category: 'upper_lower',
    name: {
      it: 'Lower Body — Quadricipiti & Catena Posteriore',
      en: 'Lower Body — Quads & Posterior Chain',
      es: 'Tren Inferior — Cuádriceps y Cadena Posterior',
      fr: 'Bas du Corps — Quadriceps & Chaîne Postérieure',
    },
    splitTag: {
      it: 'Upper / Lower',
      en: 'Upper / Lower',
      es: 'Torso / Pierna',
      fr: 'Upper / Lower',
    },
    description: {
      it: 'Focus gambe completo con squat pesante, cerniera d’anca, isolamento femorali, polpacci e core.',
      en: 'Complete lower-body session with heavy squat, hip hinge, hamstring isolation, calves, and core.',
      es: 'Sesión completa de pierna con sentadilla pesada, bisagra de cadera, isquios, gemelos y core.',
      fr: 'Séance jambes complète avec squat lourd, hip hinge, isolation ischios, mollets et gainage.',
    },
    estimatedMinutes: 65,
    items: [
      { exerciseId: 'ex_hack_squat', exerciseName: 'Hack Squat', targetSets: 4, repRangeMin: 6, repRangeMax: 10, targetRir: 1, restSeconds: 180, notes: '' },
      { exerciseId: 'ex_stacco_rumeno_bil', exerciseName: 'Romanian Deadlift', targetSets: 3, repRangeMin: 8, repRangeMax: 10, targetRir: 2, restSeconds: 150, notes: '' },
      { exerciseId: 'ex_bulgarian_split_squat', exerciseName: 'Bulgarian Split Squat', targetSets: 3, repRangeMin: 8, repRangeMax: 12, targetRir: 1, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_seated_leg_curl', exerciseName: 'Seated Leg Curl', targetSets: 3, repRangeMin: 10, repRangeMax: 14, targetRir: 1, restSeconds: 90, notes: '' },
      { exerciseId: 'ex_standing_calf_raise', exerciseName: 'Standing Calf Raise', targetSets: 4, repRangeMin: 10, repRangeMax: 15, targetRir: 1, restSeconds: 75, notes: '', supersetGroup: 'A' },
      { exerciseId: 'ex_cable_crunch', exerciseName: 'Cable Crunch', targetSets: 3, repRangeMin: 12, repRangeMax: 15, targetRir: 1, restSeconds: 75, notes: '', supersetGroup: 'A' },
    ],
  },
  {
    id: 'preset_ppl_push',
    category: 'ppl',
    name: {
      it: 'Push — Petto, Spalle & Tricipiti',
      en: 'Push — Chest, Shoulders & Triceps',
      es: 'Empuje — Pecho, Hombros y Tríceps',
      fr: 'Push — Pectoraux, Épaules & Triceps',
    },
    splitTag: { it: 'Push / Pull / Legs', en: 'Push / Pull / Legs', es: 'Empuje / Tirón / Pierna', fr: 'Push / Pull / Legs' },
    description: {
      it: 'Routine PPL Push focalizzata su tensione in allungamento e chiusura metabolica.',
      en: 'PPL Push session focused on lengthened tension and controlled isolation.',
      es: 'Rutina PPL de empuje centrada en tensión en estiramiento y aislamiento.',
      fr: 'Séance PPL Push axée sur la tension en étirement et l’isolation contrôlée.',
    },
    estimatedMinutes: 65,
    items: [
      { exerciseId: 'ex_panca_piana_bil', exerciseName: 'Flat Bench Press', targetSets: 4, repRangeMin: 6, repRangeMax: 8, targetRir: 2, restSeconds: 180, notes: '' },
      { exerciseId: 'ex_spinte_inclinata_man', exerciseName: 'Incline DB Press', targetSets: 3, repRangeMin: 8, repRangeMax: 12, targetRir: 1, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_lento_manubri_seduto', exerciseName: 'Seated DB Shoulder Press', targetSets: 3, repRangeMin: 8, repRangeMax: 12, targetRir: 1, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_croci_cavi_bassi', exerciseName: 'Cable Chest Fly', targetSets: 3, repRangeMin: 12, repRangeMax: 15, targetRir: 1, restSeconds: 75, notes: '' },
      { exerciseId: 'ex_alzate_laterali_cavo', exerciseName: 'Cable Lateral Raise', targetSets: 4, repRangeMin: 12, repRangeMax: 16, targetRir: 1, restSeconds: 60, notes: '' },
      { exerciseId: 'ex_french_press_cavo_overhead', exerciseName: 'Overhead Cable Triceps', targetSets: 3, repRangeMin: 10, repRangeMax: 14, targetRir: 1, restSeconds: 90, notes: '' },
    ],
  },
  {
    id: 'preset_ppl_pull',
    category: 'ppl',
    name: {
      it: 'Pull — Dorsali, Deltoidi Post. & Bicipiti',
      en: 'Pull — Back, Rear Delts & Biceps',
      es: 'Tirón — Espalda, Deltoides Post. y Bíceps',
      fr: 'Pull — Dos, Deltoïdes Post. & Biceps',
    },
    splitTag: { it: 'Push / Pull / Legs', en: 'Push / Pull / Legs', es: 'Empuje / Tirón / Pierna', fr: 'Push / Pull / Legs' },
    description: {
      it: 'Tirate verticali e orizzontali con lavoro dedicato a deltoidi posteriori e flessori del gomito.',
      en: 'Vertical and horizontal pulls paired with rear delt and biceps hypertrophy work.',
      es: 'Tracciones verticales y horizontales con foco en deltoides posterior y bíceps.',
      fr: 'Tirages verticaux et horizontaux avec travail ciblé deltoïdes postérieurs et biceps.',
    },
    estimatedMinutes: 65,
    items: [
      { exerciseId: 'ex_trazioni_prone', exerciseName: 'Pull-Ups', targetSets: 4, repRangeMin: 6, repRangeMax: 10, targetRir: 1, restSeconds: 150, notes: '' },
      { exerciseId: 'ex_rematore_chest_supported', exerciseName: 'Chest-Supported Row', targetSets: 4, repRangeMin: 8, repRangeMax: 12, targetRir: 1, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_pulley_basso_singolo', exerciseName: 'Single-Arm Cable Row', targetSets: 3, repRangeMin: 10, repRangeMax: 12, targetRir: 1, restSeconds: 90, notes: '' },
      { exerciseId: 'ex_face_pull_cavo', exerciseName: 'Cable Face Pull', targetSets: 3, repRangeMin: 12, repRangeMax: 16, targetRir: 1, restSeconds: 75, notes: '' },
      { exerciseId: 'ex_curl_bayesian_cavo', exerciseName: 'Bayesian Cable Curl', targetSets: 3, repRangeMin: 10, repRangeMax: 14, targetRir: 1, restSeconds: 75, notes: '' },
      { exerciseId: 'ex_hammer_curl_man', exerciseName: 'Hammer Curl', targetSets: 3, repRangeMin: 10, repRangeMax: 14, targetRir: 1, restSeconds: 75, notes: '' },
    ],
  },
  {
    id: 'preset_531_strength',
    category: 'strength',
    name: {
      it: '5/3/1 Forza — Squat & Panca + Assistenza',
      en: '5/3/1 Strength — Squat & Bench + Assistance',
      es: '5/3/1 Fuerza — Sentadilla y Banca + Asistencia',
      fr: '5/3/1 Force — Squat & Développé + Assistance',
    },
    splitTag: { it: 'Forza / 5/3/1', en: 'Strength / 5/3/1', es: 'Fuerza / 5/3/1', fr: 'Force / 5/3/1' },
    description: {
      it: 'Struttura forza progressiva sui grandi bilancieri (5/3/1) seguita da lavoro accessorio ad alto volume.',
      en: 'Progressive barbell strength structure (5/3/1) followed by hypertrophy assistance work.',
      es: 'Estructura de fuerza progresiva con barra (5/3/1) seguida de trabajo accesorio.',
      fr: 'Structure de force progressive à la barre (5/3/1) suivie de travail d’assistance.',
    },
    estimatedMinutes: 75,
    items: [
      { exerciseId: 'ex_back_squat_bil', exerciseName: 'Back Squat', targetSets: 5, repRangeMin: 3, repRangeMax: 5, targetRir: 2, restSeconds: 210, notes: 'Ultima serie AMRAP controllato (RIR 1)' },
      { exerciseId: 'ex_panca_piana_bil', exerciseName: 'Flat Bench Press', targetSets: 5, repRangeMin: 3, repRangeMax: 5, targetRir: 2, restSeconds: 180, notes: 'Fermo pulito al petto' },
      { exerciseId: 'ex_rematore_bilanciere', exerciseName: 'Barbell Row', targetSets: 4, repRangeMin: 8, repRangeMax: 10, targetRir: 2, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_dip_parallele', exerciseName: 'Parallel Bar Dips', targetSets: 3, repRangeMin: 8, repRangeMax: 12, targetRir: 1, restSeconds: 90, notes: '' },
      { exerciseId: 'ex_hanging_leg_raise', exerciseName: 'Hanging Leg Raise', targetSets: 3, repRangeMin: 10, repRangeMax: 15, targetRir: 1, restSeconds: 75, notes: '' },
    ],
  },
  {
    id: 'preset_home_dumbbells',
    category: 'home',
    name: {
      it: 'Home Gym — Full Body Solo Manubri',
      en: 'Home Gym — Dumbbells Only Full Body',
      es: 'Home Gym — Full Body Solo Mancuernas',
      fr: 'Home Gym — Full Body Haltères Uniquement',
    },
    splitTag: { it: 'Home Gym', en: 'Home Gym', es: 'Home Gym', fr: 'Home Gym' },
    description: {
      it: 'Allenamento completo eseguibile a casa con una coppia di manubri regolabili e una panca.',
      en: 'Complete workout at home using only adjustable dumbbells and a bench.',
      es: 'Entrenamiento completo en casa usando solo mancuernas ajustables y banco.',
      fr: 'Séance complète à domicile avec seulement des haltères réglables et un banc.',
    },
    estimatedMinutes: 55,
    items: [
      { exerciseId: 'ex_goblet_squat_man', exerciseName: 'Goblet Squat', targetSets: 4, repRangeMin: 10, repRangeMax: 14, targetRir: 1, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_panca_piana_man', exerciseName: 'Flat DB Bench Press', targetSets: 4, repRangeMin: 8, repRangeMax: 12, targetRir: 1, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_rematore_manubrio_singolo', exerciseName: 'Single-Arm DB Row', targetSets: 4, repRangeMin: 8, repRangeMax: 12, targetRir: 1, restSeconds: 90, notes: '' },
      { exerciseId: 'ex_rdl_manubri', exerciseName: 'Dumbbell RDL', targetSets: 3, repRangeMin: 10, repRangeMax: 12, targetRir: 2, restSeconds: 120, notes: '' },
      { exerciseId: 'ex_lento_manubri_seduto', exerciseName: 'Seated DB Shoulder Press', targetSets: 3, repRangeMin: 10, repRangeMax: 12, targetRir: 1, restSeconds: 90, notes: '' },
      { exerciseId: 'ex_curl_alternato_man', exerciseName: 'Alternating DB Curl', targetSets: 3, repRangeMin: 10, repRangeMax: 14, targetRir: 1, restSeconds: 60, notes: '', supersetGroup: 'A' },
      { exerciseId: 'ex_estensioni_tricipiti_man_overhead', exerciseName: 'Overhead DB Triceps Ext.', targetSets: 3, repRangeMin: 10, repRangeMax: 14, targetRir: 1, restSeconds: 60, notes: '', supersetGroup: 'A' },
    ],
  },
];

export function buildTemplatePayloadFromPreset(
  preset: PresetRoutinePack,
  lang: Language,
  exerciseNameLookup: (exerciseId: string, fallback: string) => string
): Omit<WorkoutTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> {
  return {
    name: preset.name[lang] ?? preset.name.it,
    splitTag: preset.splitTag[lang] ?? preset.splitTag.it,
    description: preset.description[lang] ?? preset.description.it,
    estimatedMinutes: preset.estimatedMinutes,
    items: preset.items.map((it, idx) => ({
      ...it,
      id: `pre_${preset.id}_${idx + 1}_${Date.now().toString(36)}`,
      exerciseName: exerciseNameLookup(it.exerciseId, it.exerciseName),
    })),
  };
}
