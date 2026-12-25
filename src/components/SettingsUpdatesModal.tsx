import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  MapPin,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { EQUIPMENT_TYPES } from '../data/exercises';
import { localizePlace } from '../data/places';
import { useI18n } from '../i18n/I18nContext';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { APP_VERSION, normalizeRepoSlug, type GitHubReleaseUpdate } from '../lib/updater';
import type {
  AthleteSex,
  EquipmentType,
  GymPlace,
  NutritionPhase,
  RecoveryQuality,
  ThemeMode,
  TrainingExperience,
  UserProfile,
  WeightUnit,
} from '../types/gym';
import { computePersonalizedLandmarks } from '../utils/analytics';

interface SettingsUpdatesModalProps {
  open: boolean;
  profile: UserProfile;
  githubRepo: string;
  autoCheckUpdates: boolean;
  places: GymPlace[];
  updateInfo: GitHubReleaseUpdate | null;
  checkingUpdate: boolean;
  updateError: string | null;
  pwaUpdateReady: boolean;
  onApplyPwaUpdate: () => void;
  onClose: () => void;
  onSaveSettings: (updates: {
    displayName: string;
    bodyweightKg: number;
    defaultRestSeconds: number;
    unit: WeightUnit;
    theme: ThemeMode;
    autoRestTimer: boolean;
    sex: AthleteSex;
    age: number;
    experienceLevel: TrainingExperience;
    nutritionPhase: NutritionPhase;
    recoveryQuality: RecoveryQuality;
    githubRepo: string;
    autoCheckUpdates: boolean;
  }) => void;
  onQuickThemeChange: (theme: ThemeMode) => void;
  onQuickUnitChange: (unit: WeightUnit) => void;
  onSelectActivePlace: (placeId: string) => void;
  onSavePlace: (name: string, equipment: EquipmentType[]) => void;
  onDeletePlace: (placeId: string) => void;
  onCheckUpdates: (repoOverride?: string) => Promise<void>;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onExportCsv: () => void;
  onImportCsv: (
    csvText: string
  ) => { sessions: number; sets: number; source: string } | null;
}

export const SettingsUpdatesModal: React.FC<SettingsUpdatesModalProps> = ({
  open,
  profile,
  githubRepo,
  autoCheckUpdates,
  places,
  updateInfo,
  checkingUpdate,
  updateError,
  pwaUpdateReady,
  onApplyPwaUpdate,
  onClose,
  onSaveSettings,
  onQuickThemeChange,
  onQuickUnitChange,
  onSelectActivePlace,
  onSavePlace,
  onDeletePlace,
  onCheckUpdates,
  onExportBackup,
  onImportBackup,
  onExportCsv,
  onImportCsv,
}) => {
  const { lang, setLang, t, te, tm } = useI18n();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bodyweightStr, setBodyweightStr] = useState(String(profile.bodyweightKg));
  const [restStr, setRestStr] = useState(String(profile.defaultRestSeconds));
  const [ageStr, setAgeStr] = useState(String(profile.age ?? 28));
  const [sex, setSex] = useState<AthleteSex>(profile.sex ?? 'male');
  const [experienceLevel, setExperienceLevel] = useState<TrainingExperience>(
    profile.experienceLevel ?? 'intermediate'
  );
  const [nutritionPhase, setNutritionPhase] = useState<NutritionPhase>(
    profile.nutritionPhase ?? 'maintenance'
  );
  const [recoveryQuality, setRecoveryQuality] = useState<RecoveryQuality>(
    profile.recoveryQuality ?? 'normal'
  );
  const [unit, setUnit] = useState<WeightUnit>(profile.unit || 'kg');
  const [theme, setTheme] = useState<ThemeMode>(profile.theme || 'dark');
  const [autoRestTimer, setAutoRestTimer] = useState<boolean>(
    profile.autoRestTimer ?? true
  );
  const [repoInput, setRepoInput] = useState(githubRepo);
  const [autoCheck, setAutoCheck] = useState(autoCheckUpdates);
  const [importError, setImportError] = useState<string | null>(null);
  const [csvFeedback, setCsvFeedback] = useState<{
    type: 'ok' | 'err';
    msg: string;
  } | null>(null);

  // New Custom Gym Place state
  const [addingPlace, setAddingPlace] = useState(false);
  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceEquip, setNewPlaceEquip] = useState<EquipmentType[]>([
    'Manubri',
    'Corpo Libero',
  ]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const wasOpenRef = useRef(false);

  // Hydrate form inputs only when the modal opens
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setDisplayName(profile.displayName);
      setBodyweightStr(String(profile.bodyweightKg));
      setRestStr(String(profile.defaultRestSeconds));
      setAgeStr(String(profile.age ?? 28));
      setSex(profile.sex ?? 'male');
      setExperienceLevel(profile.experienceLevel ?? 'intermediate');
      setNutritionPhase(profile.nutritionPhase ?? 'maintenance');
      setRecoveryQuality(profile.recoveryQuality ?? 'normal');
      setUnit(profile.unit || 'kg');
      setTheme(profile.theme || 'dark');
      setAutoRestTimer(profile.autoRestTimer ?? true);
      setRepoInput(githubRepo);
      setAutoCheck(autoCheckUpdates);
      setImportError(null);
      setCsvFeedback(null);
      setAddingPlace(false);
      setNewPlaceName('');
    }
    wasOpenRef.current = open;
  }, [
    open,
    profile.displayName,
    profile.bodyweightKg,
    profile.defaultRestSeconds,
    profile.age,
    profile.sex,
    profile.experienceLevel,
    profile.nutritionPhase,
    profile.recoveryQuality,
    profile.unit,
    profile.theme,
    profile.autoRestTimer,
    githubRepo,
    autoCheckUpdates,
  ]);

  useEffect(() => {
    if (open) setTheme(profile.theme || 'dark');
  }, [open, profile.theme]);

  useEffect(() => {
    if (open) setUnit(profile.unit || 'kg');
  }, [open, profile.unit]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const previewLandmarks = useMemo(() => {
    const bw = parseFloat(bodyweightStr.replace(',', '.'));
    const age = parseInt(ageStr, 10);
    return computePersonalizedLandmarks({
      sex,
      age: Number.isFinite(age) ? age : 28,
      bodyweightKg: Number.isFinite(bw) ? bw : 78,
      experienceLevel,
      nutritionPhase,
      recoveryQuality,
    });
  }, [sex, ageStr, bodyweightStr, experienceLevel, nutritionPhase, recoveryQuality]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedRepo = normalizeRepoSlug(repoInput);
    const parsedBw = parseFloat(bodyweightStr.replace(',', '.'));
    const parsedRest = parseInt(restStr, 10);
    const parsedAge = parseInt(ageStr, 10);
    onSaveSettings({
      displayName: displayName.trim() || t('default_athlete'),
      bodyweightKg: Math.max(25, Math.min(250, Number.isFinite(parsedBw) ? parsedBw : 75)),
      defaultRestSeconds: Math.max(
        15,
        Math.min(600, Number.isFinite(parsedRest) ? parsedRest : 120)
      ),
      unit,
      theme,
      autoRestTimer,
      sex,
      age: Math.max(14, Math.min(90, Number.isFinite(parsedAge) ? parsedAge : 28)),
      experienceLevel,
      nutritionPhase,
      recoveryQuality,
      githubRepo: cleanedRepo,
      autoCheckUpdates: autoCheck,
    });
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportBackup(text);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : t('import_error_generic'));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCsvChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setCsvFeedback(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = onImportCsv(text);
      if (res && res.sessions > 0) {
        setCsvFeedback({
          type: 'ok',
          msg: t('set_csv_import_ok', {
            sessions: res.sessions,
            sets: res.sets,
            source: res.source,
          }),
        });
      } else {
        setCsvFeedback({ type: 'err', msg: t('set_csv_import_err') });
      }
    } catch (err) {
      setCsvFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : t('set_csv_import_err'),
      });
    } finally {
      if (csvInputRef.current) csvInputRef.current.value = '';
    }
  };

  const toggleEquip = (eq: EquipmentType) => {
    setNewPlaceEquip((prev) =>
      prev.includes(eq) ? prev.filter((item) => item !== eq) : [...prev, eq]
    );
  };

  const handleCreatePlace = () => {
    const clean = newPlaceName.trim();
    if (!clean || newPlaceEquip.length === 0) return;
    onSavePlace(clean, newPlaceEquip);
    setNewPlaceName('');
    setNewPlaceEquip(['Manubri', 'Corpo Libero']);
    setAddingPlace(false);
  };

  const activePlaceId = profile.activePlaceId || 'place_full_gym';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('set_title')}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface border border-line-strong rounded-2xl ferro-panel-lg p-5 sm:p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-line pb-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-ink leading-tight">
              {t('set_title')}
            </h2>
            <p className="text-xs text-ink-muted font-mono-tabular mt-0.5">
              FERRO v{APP_VERSION} · {t('set_sub_offline')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Local Profile + Scientific MEV/MAV/MRV Calibration Form */}
        <form noValidate onSubmit={handleSave} className="space-y-6">
          {/* Athlete Identity & Core Basics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2 space-y-1">
              <label className="text-xs font-medium text-ink-2">{t('set_athlete_name')}</label>
              <input
                type="text"
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="ferro-input w-full px-3 py-2 rounded-xl text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-ink-2">{t('set_bodyweight')}</label>
              <input
                type="text"
                inputMode="decimal"
                value={bodyweightStr}
                onChange={(e) => setBodyweightStr(e.target.value)}
                onBlur={() => {
                  const v = parseFloat(bodyweightStr.replace(',', '.'));
                  setBodyweightStr(
                    String(Math.max(25, Math.min(250, Number.isFinite(v) ? v : 75)))
                  );
                }}
                className="ferro-input w-full px-3 py-2 rounded-xl font-mono-tabular text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-ink-2">{t('set_default_rest')}</label>
              <input
                type="text"
                inputMode="numeric"
                value={restStr}
                onChange={(e) => setRestStr(e.target.value)}
                onBlur={() => {
                  const v = parseInt(restStr, 10);
                  setRestStr(
                    String(Math.max(15, Math.min(600, Number.isFinite(v) ? v : 120)))
                  );
                }}
                className="ferro-input w-full px-3 py-2 rounded-xl font-mono-tabular text-sm"
              />
            </div>
          </div>

          {/* Scientific MEV / MAV / MRV Calibration */}
          <div className="bg-surface-alt/75 border border-line rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Activity className="w-4 h-4 text-accent-text shrink-0" />
                {t('set_bio_title')}
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">{t('set_bio_sub')}</p>
            </div>

            <div className="grid sm:grid-cols-12 gap-3">
              {/* Biological Sex */}
              <div className="sm:col-span-8 space-y-1.5">
                <div className="ferro-kicker">{t('set_sex_label')}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'male', label: t('set_sex_male') },
                      { id: 'female', label: t('set_sex_female') },
                      { id: 'unspecified', label: t('set_sex_unspecified') },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSex(opt.id)}
                      title={opt.label}
                      className={`min-w-0 truncate px-1.5 sm:px-2.5 py-2 rounded-xl text-[11px] sm:text-xs font-semibold border transition-all cursor-pointer ${
                        sex === opt.id
                          ? 'bg-accent text-[#0D0D0F] border-accent'
                          : 'bg-surface text-ink-2 border-line hover:border-line-strong'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Age */}
              <div className="sm:col-span-4 space-y-1.5">
                <label className="block ferro-kicker">{t('set_age_label')}</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={ageStr}
                  onChange={(e) => setAgeStr(e.target.value)}
                  onBlur={() => {
                    const v = parseInt(ageStr, 10);
                    setAgeStr(String(Math.max(14, Math.min(90, Number.isFinite(v) ? v : 28))));
                  }}
                  className="ferro-input w-full px-3 py-2 rounded-xl font-mono-tabular text-sm"
                />
              </div>
            </div>

            {/* Training Experience */}
            <div className="space-y-1.5">
              <div className="ferro-kicker">{t('set_exp_label')}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'beginner', label: t('set_exp_beginner') },
                    { id: 'intermediate', label: t('set_exp_intermediate') },
                    { id: 'advanced', label: t('set_exp_advanced') },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setExperienceLevel(opt.id)}
                    title={opt.label}
                    className={`min-w-0 truncate px-1.5 sm:px-2.5 py-2 rounded-xl text-[11px] sm:text-xs font-semibold border transition-all cursor-pointer ${
                      experienceLevel === opt.id
                        ? 'bg-accent text-[#0D0D0F] border-accent'
                        : 'bg-surface text-ink-2 border-line hover:border-line-strong'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Nutrition Phase & Sleep/Stress Recovery */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="ferro-kicker">{t('set_phase_label')}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'surplus', label: t('set_phase_surplus') },
                      { id: 'maintenance', label: t('set_phase_maintenance') },
                      { id: 'deficit', label: t('set_phase_deficit') },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNutritionPhase(opt.id)}
                      className={`min-w-0 px-1.5 sm:px-2 py-2 rounded-xl text-[11px] font-semibold border transition-all truncate cursor-pointer ${
                        nutritionPhase === opt.id
                          ? 'bg-accent text-[#0D0D0F] border-accent'
                          : 'bg-surface text-ink-2 border-line hover:border-line-strong'
                      }`}
                      title={opt.label}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="ferro-kicker">{t('set_rec_label')}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'low', label: t('set_rec_low') },
                      { id: 'normal', label: t('set_rec_normal') },
                      { id: 'high', label: t('set_rec_high') },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRecoveryQuality(opt.id)}
                      className={`min-w-0 px-1.5 sm:px-2 py-2 rounded-xl text-[11px] font-semibold border transition-all truncate cursor-pointer ${
                        recoveryQuality === opt.id
                          ? 'bg-accent text-[#0D0D0F] border-accent'
                          : 'bg-surface text-ink-2 border-line hover:border-line-strong'
                      }`}
                      title={opt.label}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Landmark Preview Strip */}
            <div className="pt-3 border-t border-line grid grid-cols-3 gap-2 text-center">
              {(['Petto', 'Dorsali', 'Quadricipiti'] as const).map((m) => {
                const lm = previewLandmarks[m];
                return (
                  <div key={m} className="bg-surface border border-line rounded-xl px-2.5 py-2">
                    <div className="text-[11px] font-medium text-ink-muted truncate">{tm(m)}</div>
                    <div className="font-mono-tabular text-xs font-semibold text-ink mt-0.5">
                      {lm.mev} / <span className="text-positive">{lm.mav}</span> /{' '}
                      <span className="text-accent-text">{lm.mrv}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Appearance, Units & Rest Timer Preferences */}
          <div className="bg-surface-alt/75 border border-line rounded-2xl p-4 sm:p-5 space-y-4">
            <h3 className="text-sm font-semibold text-ink">{t('set_theme_title')}</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {/* Theme Selector */}
              <div className="space-y-1.5">
                <div className="ferro-kicker">
                  {t('set_theme_dark')} / {t('set_theme_light')}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('dark');
                      onQuickThemeChange('dark');
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-accent text-[#0D0D0F] border-accent'
                        : 'bg-surface text-ink-2 border-line hover:border-line-strong'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    {t('set_theme_dark')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('light');
                      onQuickThemeChange('light');
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      theme === 'light'
                        ? 'bg-accent text-[#0D0D0F] border-accent'
                        : 'bg-surface text-ink-2 border-line hover:border-line-strong'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    {t('set_theme_light')}
                  </button>
                </div>
              </div>

              {/* Weight Unit Selector */}
              <div className="space-y-1.5">
                <div className="ferro-kicker">{t('set_unit_label')}</div>
                <div className="grid grid-cols-2 gap-2">
                  {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        setUnit(u);
                        onQuickUnitChange(u);
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-mono-tabular font-semibold uppercase border transition-colors cursor-pointer ${
                        unit === u
                          ? 'bg-accent text-[#0D0D0F] border-accent'
                          : 'bg-surface text-ink-2 border-line hover:border-line-strong'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-ink-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={autoRestTimer}
                onChange={(e) => setAutoRestTimer(e.target.checked)}
                className="accent-amber-500 mt-0.5"
              />
              <span>{t('set_auto_rest_label')}</span>
            </label>
          </div>

          {/* Language Selector (IT / EN / ES / FR) */}
          <div className="bg-surface-alt/75 border border-line rounded-2xl p-4 sm:p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Globe className="w-4 h-4 text-accent-text" />
                {t('set_lang_title')}
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">{t('set_lang_sub')}</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = lang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center justify-between border whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-accent text-[#0D0D0F] border-accent'
                        : 'bg-surface text-ink-2 border-line hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`font-mono-tabular text-[10px] ${
                        active ? 'text-[#0D0D0F]/80' : 'text-ink-muted'
                      }`}
                    >
                      {opt.short}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gym Places / Equipment Profiles Manager */}
          <div className="bg-surface-alt/75 border border-line rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-accent-text shrink-0" />
                  {t('place_manage_title')}
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">{t('place_manage_desc')}</p>
              </div>
              <button
                type="button"
                onClick={() => setAddingPlace((v) => !v)}
                className="ferro-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-accent-text" />
                {t('place_new_btn')}
              </button>
            </div>

            {addingPlace && (
              <div className="p-3.5 rounded-xl bg-surface border border-line-strong space-y-3">
                <input
                  type="text"
                  maxLength={60}
                  value={newPlaceName}
                  onChange={(e) => setNewPlaceName(e.target.value)}
                  placeholder={t('place_name_placeholder')}
                  className="ferro-input w-full px-3 py-2 rounded-xl text-xs"
                />
                <div className="flex flex-wrap gap-1.5">
                  {EQUIPMENT_TYPES.map((eq) => {
                    const selected = newPlaceEquip.includes(eq);
                    return (
                      <button
                        key={eq}
                        type="button"
                        onClick={() => toggleEquip(eq)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-accent-soft border-accent/45 text-accent-text'
                            : 'bg-surface-alt border-line text-ink-muted hover:text-ink'
                        }`}
                      >
                        {te(eq)}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingPlace(false)}
                    className="px-3 py-1.5 text-xs text-ink-muted hover:text-ink cursor-pointer"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="button"
                    disabled={!newPlaceName.trim() || newPlaceEquip.length === 0}
                    onClick={handleCreatePlace}
                    className="ferro-btn-primary px-3.5 py-1.5 rounded-xl text-xs disabled:opacity-40 cursor-pointer"
                  >
                    {t('save')}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              {places.map((p) => {
                const isActive = p.id === activePlaceId;
                const label = localizePlace(p, lang).name;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-accent-soft border-accent/40'
                        : 'bg-surface border-line'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectActivePlace(p.id)}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-ink truncate">
                          {label}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-mono-tabular uppercase text-accent-text">
                            <Check className="w-3 h-3" />
                            {t('place_active_badge')}
                          </span>
                        )}
                        {p.isBuiltIn && !isActive && (
                          <span className="text-[10px] font-mono-tabular text-ink-muted">
                            {t('place_built_in_badge')}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-ink-muted truncate mt-0.5">
                        {p.equipment.map((eq) => te(eq)).join(' · ')}
                      </div>
                    </button>
                    {!p.isBuiltIn && (
                      <button
                        type="button"
                        onClick={() => onDeletePlace(p.id)}
                        aria-label={t('delete')}
                        className="p-1.5 text-ink-muted hover:text-danger shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* PWA Instant Update Banner if ready */}
          {pwaUpdateReady && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
              <div className="text-xs text-positive font-medium">
                {t('update_banner_pwa')}
              </div>
              <button
                type="button"
                onClick={onApplyPwaUpdate}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs whitespace-nowrap cursor-pointer"
              >
                {t('reload_update_btn')}
              </button>
            </div>
          )}

          {/* CSV Export & External App Import */}
          <div className="bg-surface-alt/75 border border-line rounded-2xl p-4 sm:p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-positive" />
                {t('set_csv_title')}
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">{t('set_csv_desc')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onExportCsv}
                className="ferro-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-positive" />
                {t('set_csv_export_btn')}
              </button>
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="ferro-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-accent-text" />
                {t('set_csv_import_btn')}
              </button>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvChange}
                className="hidden"
              />
            </div>
            {csvFeedback && (
              <p
                className={`text-xs ${
                  csvFeedback.type === 'ok' ? 'text-positive' : 'text-danger'
                }`}
              >
                {csvFeedback.msg}
              </p>
            )}
          </div>

          {/* Local JSON Backup & Restore */}
          <div className="bg-surface-alt/75 border border-line rounded-2xl p-4 sm:p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">{t('set_backup_title')}</h3>
              <p className="text-xs text-ink-muted mt-0.5">{t('set_backup_sub')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onExportBackup}
                className="ferro-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-accent-text" />
                {t('set_export_btn')}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ferro-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-info" />
                {t('set_import_btn')}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            {importError && <p className="text-xs text-danger">{importError}</p>}
          </div>

          {/* GitHub APK Auto-Update Section */}
          <div className="bg-surface-alt/75 border border-line rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-ink">{t('set_apk_title')}</h3>
                <p className="text-xs text-ink-muted mt-0.5">{t('set_apk_sub')}</p>
              </div>
              <button
                type="button"
                disabled={checkingUpdate || !repoInput.trim()}
                onClick={() => onCheckUpdates(repoInput)}
                className="ferro-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`}
                />
                {checkingUpdate ? t('set_checking') : t('set_check_now')}
              </button>
            </div>

            <div className="grid sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-8 space-y-1">
                <label className="text-xs font-medium text-ink-2">
                  {t('set_repo_label')}
                </label>
                <input
                  type="text"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="user/ferro-logbook"
                  className="ferro-input w-full px-3 py-2 rounded-xl font-mono-tabular text-xs"
                />
              </div>
              <div className="sm:col-span-4 pb-2">
                <label className="inline-flex items-center gap-2 text-xs text-ink-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoCheck}
                    onChange={(e) => setAutoCheck(e.target.checked)}
                    className="accent-amber-500"
                  />
                  {t('set_auto_check')}
                </label>
              </div>
            </div>

            {updateError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-danger">
                {updateError}
              </div>
            )}

            {updateInfo && (
              <div
                className={`p-3.5 rounded-xl border space-y-2.5 ${
                  updateInfo.hasUpdate
                    ? 'bg-accent-soft border-accent/40'
                    : 'bg-emerald-500/10 border-emerald-500/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink flex items-center gap-1.5">
                    <CheckCircle2
                      className={`w-4 h-4 ${
                        updateInfo.hasUpdate ? 'text-accent-text' : 'text-positive'
                      }`}
                    />
                    {updateInfo.hasUpdate
                      ? `${t('set_update_avail')}${updateInfo.latestVersion}`
                      : `${t('set_up_to_date')}${updateInfo.currentVersion})`}
                  </span>
                  <span className="font-mono-tabular text-ink-muted">
                    {t('set_local_ver')}
                    {updateInfo.currentVersion}
                  </span>
                </div>

                {updateInfo.hasUpdate && (
                  <>
                    <p className="text-xs text-ink-2 whitespace-pre-line line-clamp-4">
                      {updateInfo.releaseNotes}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {updateInfo.apkDownloadUrl ? (
                        <a
                          href={updateInfo.apkDownloadUrl}
                          download={updateInfo.apkFileName || undefined}
                          className="ferro-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {t('set_download_apk')} ({updateInfo.apkFileName})
                        </a>
                      ) : (
                        <a
                          href={updateInfo.releaseUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ferro-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          {t('set_open_release')}
                        </a>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Open-Source Licenses & 3D Anatomy Attribution */}
          <div className="bg-surface-alt/75 border border-line rounded-2xl p-4 sm:p-5 space-y-2">
            <div>
              <h3 className="text-sm font-semibold text-ink">{t('set_credits_title')}</h3>
              <p className="text-xs text-ink-muted mt-0.5">{t('set_credits_sub')}</p>
            </div>
            <p className="text-xs text-ink-2 leading-relaxed">{t('set_credits_body')}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono-tabular text-ink-muted">
              <a
                href="https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-accent-text hover:underline transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                CC BY-SA 2.1 JP
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://lifesciencedb.jp/bp3d/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-ink-2 hover:text-ink transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                BodyParts3D (DBCLS)
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://github.com/emilianofeletti-design/KineMetria-Biomeccanica-ROM"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-ink-2 hover:text-ink transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                KineMetria
              </a>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-ink-muted hover:text-ink cursor-pointer"
            >
              {t('close')}
            </button>
            <button
              type="submit"
              className="ferro-btn-primary px-5 py-2.5 rounded-xl text-sm whitespace-nowrap cursor-pointer"
            >
              {t('set_save_btn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
