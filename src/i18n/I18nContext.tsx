import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  EquipmentType,
  Exercise,
  MesocycleStatus,
  MovementPattern,
  MuscleGroup,
  PeriodizationModel,
  ResistanceProfile,
  SetType,
} from '../types/gym';
import { localizeBuiltInExercise } from './exerciseTranslations';
import {
  DAYS_I18N,
  detectInitialLanguage,
  EQUIPMENT_LABELS,
  LANG_STORAGE_KEY,
  LANGUAGE_OPTIONS,
  MODEL_I18N,
  MUSCLE_LABELS,
  MUSCLE_SHORT_LABELS,
  PATTERN_LABELS,
  RESISTANCE_LABELS,
  SET_TYPE_I18N,
  STATUS_I18N,
  UI_TRANSLATIONS,
  ZONE_I18N,
  type Language,
  type TranslationKey,
} from './translations';

interface I18nContextValue {
  lang: Language;
  locale: string;
  setLang: (next: Language) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  tm: (muscle: MuscleGroup) => string;
  tmShort: (muscle: MuscleGroup) => string;
  tp: (pattern: MovementPattern) => string;
  te: (equipment: EquipmentType) => string;
  tr: (profile: ResistanceProfile) => string;
  trShort: (profile: ResistanceProfile) => string;
  tSet: (setType: SetType) => string;
  tModel: (model: PeriodizationModel) => string;
  tStatus: (status: MesocycleStatus) => string;
  tDay: (dayIndex: number) => string;
  tZone: (zone: 'sotto_mev' | 'ottimale' | 'alto_mav' | 'oltre_mrv') => string;
  localizeExercise: (ex: Exercise) => Exercise;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => detectInitialLanguage());

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  const value = useMemo<I18nContextValue>(() => {
    const opt = LANGUAGE_OPTIONS.find((o) => o.code === lang) || LANGUAGE_OPTIONS[0];
    const dict = UI_TRANSLATIONS[lang];

    return {
      lang,
      locale: opt.locale,
      setLang: (next: Language) => setLangState(next),
      t: (key: TranslationKey, vars?: Record<string, string | number>) => {
        let str = dict[key] ?? UI_TRANSLATIONS.it[key] ?? key;
        if (vars) {
          for (const [k, v] of Object.entries(vars)) {
            str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
          }
        }
        return str;
      },
      tm: (muscle) => MUSCLE_LABELS[lang][muscle] ?? muscle,
      tmShort: (muscle) => MUSCLE_SHORT_LABELS[lang][muscle] ?? muscle,
      tp: (pattern) => PATTERN_LABELS[lang][pattern] ?? pattern,
      te: (equipment) => EQUIPMENT_LABELS[lang][equipment] ?? equipment,
      tr: (profile) => RESISTANCE_LABELS[lang][profile]?.full ?? profile,
      trShort: (profile) => RESISTANCE_LABELS[lang][profile]?.short ?? profile,
      tSet: (setType) => SET_TYPE_I18N[lang][setType] ?? setType,
      tModel: (model) => MODEL_I18N[lang][model] ?? model,
      tStatus: (status) => STATUS_I18N[lang][status] ?? status,
      tDay: (dayIndex) => DAYS_I18N[lang][dayIndex] ?? DAYS_I18N.it[dayIndex] ?? '',
      tZone: (zone) => ZONE_I18N[lang][zone] ?? zone,
      localizeExercise: (ex) => localizeBuiltInExercise(ex, lang),
    };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
