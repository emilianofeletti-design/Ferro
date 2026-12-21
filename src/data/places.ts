import type { Language } from '../i18n/translations';
import type { EquipmentType, GymPlace } from '../types/gym';

export const BUILT_IN_PLACES: GymPlace[] = [
  {
    id: 'place_full_gym',
    name: 'Palestra Completa',
    equipment: [
      'Bilanciere',
      'Manubri',
      'Cavi',
      'Macchina Isotonica',
      'Corpo Libero',
      'Multipower (Smith)',
      'Kettlebell',
    ],
    isBuiltIn: true,
  },
  {
    id: 'place_home_barbell',
    name: 'Home Gym (Bilanciere & Manubri)',
    equipment: ['Bilanciere', 'Manubri', 'Corpo Libero', 'Kettlebell'],
    isBuiltIn: true,
  },
  {
    id: 'place_dumbbells_only',
    name: 'Solo Manubri & Corpo Libero',
    equipment: ['Manubri', 'Corpo Libero', 'Kettlebell'],
    isBuiltIn: true,
  },
  {
    id: 'place_bodyweight',
    name: 'Corpo Libero / Calisthenics',
    equipment: ['Corpo Libero'],
    isBuiltIn: true,
  },
];

const PLACE_NAMES_I18N: Record<Language, Record<string, string>> = {
  it: {
    place_full_gym: 'Palestra Completa',
    place_home_barbell: 'Home Gym (Bilanciere & Manubri)',
    place_dumbbells_only: 'Solo Manubri & Corpo Libero',
    place_bodyweight: 'Corpo Libero / Calisthenics',
  },
  en: {
    place_full_gym: 'Full Commercial Gym',
    place_home_barbell: 'Home Gym (Barbell & Dumbbells)',
    place_dumbbells_only: 'Dumbbells & Bodyweight',
    place_bodyweight: 'Bodyweight / Calisthenics',
  },
  es: {
    place_full_gym: 'Gimnasio Completo',
    place_home_barbell: 'Home Gym (Barra y Mancuernas)',
    place_dumbbells_only: 'Solo Mancuernas y Peso Corporal',
    place_bodyweight: 'Peso Corporal / Calistenia',
  },
  fr: {
    place_full_gym: 'Salle Complète',
    place_home_barbell: 'Home Gym (Barre & Haltères)',
    place_dumbbells_only: 'Haltères & Poids du Corps',
    place_bodyweight: 'Poids du Corps / Callisthénie',
  },
};

export function localizePlace(place: GymPlace, lang: Language): GymPlace {
  if (!place.isBuiltIn) return place;
  return {
    ...place,
    name: PLACE_NAMES_I18N[lang][place.id] ?? place.name,
  };
}

export function getPlaceEquipmentSet(
  placeId: string,
  allPlaces: GymPlace[]
): Set<EquipmentType> | null {
  if (!placeId || placeId === 'place_full_gym') return null; // No restriction
  const found = allPlaces.find((p) => p.id === placeId);
  if (!found || found.equipment.length === 0) return null;
  return new Set(found.equipment);
}
