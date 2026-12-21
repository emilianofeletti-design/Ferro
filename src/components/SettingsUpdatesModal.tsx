import React, { useEffect, useRef, useState } from 'react';
import {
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
  EquipmentType,
  GymPlace,
  ThemeMode,
  UserProfile,
  WeightUnit,
} from '../types/gym';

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
  const { lang, setLang, t, te } = useI18n();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bodyweightStr, setBodyweightStr] = useState(String(profile.bodyweightKg));
  const [restStr, setRestStr] = useState(String(profile.defaultRestSeconds));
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

  // Hydrate form inputs only when the modal opens (not when quick theme/unit buttons update profile live)
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setDisplayName(profile.displayName);
      setBodyweightStr(String(profile.bodyweightKg));
      setRestStr(String(profile.defaultRestSeconds));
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

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedRepo = normalizeRepoSlug(repoInput);
    const parsedBw = parseFloat(bodyweightStr.replace(',', '.'));
    const parsedRest = parseInt(restStr, 10);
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
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('set_title')}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface border border-line-strong rounded-xl p-6 space-y-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div>
            <h2 className="font-display text-3xl font-bold text-ink">{t('set_title')}</h2>
            <p className="text-xs text-ink-muted font-mono-tabular mt-0.5">
              FERRO v{APP_VERSION} · {t('set_sub_offline')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="p-1.5 text-ink-muted hover:text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Appearance, Units & Rest Timer Preferences */}
        <div className="bg-canvas border border-line rounded-xl p-4 space-y-4">
          <h3 className="text-sm font-semibold text-ink">{t('set_theme_title')}</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {/* Theme Selector */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-ink-muted">
                {t('set_theme_dark')} / {t('set_theme_light')}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTheme('dark');
                    onQuickThemeChange('dark');
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    theme === 'dark'
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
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
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    theme === 'light'
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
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
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-ink-muted">
                {t('set_unit_label')}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      setUnit(u);
                      onQuickUnitChange(u);
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-mono-tabular font-semibold uppercase border transition-colors ${
                      unit === u
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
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
        <div className="bg-canvas border border-line rounded-xl p-4 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Globe className="w-4 h-4 text-amber-500" />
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
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between border whitespace-nowrap ${
                    active
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-surface text-ink-2 border-line hover:text-ink hover:border-line-strong'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`font-mono-tabular text-[10px] ${
                      active ? 'text-slate-900' : 'text-ink-muted'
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
        <div className="bg-canvas border border-line rounded-xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-500" />
                {t('place_manage_title')}
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">{t('place_manage_desc')}</p>
            </div>
            <button
              type="button"
              onClick={() => setAddingPlace((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-elevated-hover text-xs font-semibold text-ink transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-amber-500" />
              {t('place_new_btn')}
            </button>
          </div>

          {addingPlace && (
            <div className="p-3 rounded-lg bg-surface border border-line-strong space-y-3">
              <input
                type="text"
                maxLength={60}
                value={newPlaceName}
                onChange={(e) => setNewPlaceName(e.target.value)}
                placeholder={t('place_name_placeholder')}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg text-xs text-ink focus:outline-none focus:border-amber-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {EQUIPMENT_TYPES.map((eq) => {
                  const selected = newPlaceEquip.includes(eq);
                  return (
                    <button
                      key={eq}
                      type="button"
                      onClick={() => toggleEquip(eq)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                        selected
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-600 dark:text-amber-300'
                          : 'bg-canvas border-line text-ink-muted hover:text-ink'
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
                  className="px-3 py-1.5 text-xs text-ink-muted hover:text-ink"
                >
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  disabled={!newPlaceName.trim() || newPlaceEquip.length === 0}
                  onClick={handleCreatePlace}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs disabled:opacity-40"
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
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border transition-colors ${
                    isActive
                      ? 'bg-amber-500/10 border-amber-500/40'
                      : 'bg-surface border-line'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectActivePlace(p.id)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-ink truncate">
                        {label}
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-mono-tabular uppercase text-amber-600 dark:text-amber-400">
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
                      className="p-1.5 text-ink-muted hover:text-rose-500 shrink-0"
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
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
            <div className="text-xs text-emerald-700 dark:text-emerald-200">
              {t('update_banner_pwa')}
            </div>
            <button
              type="button"
              onClick={onApplyPwaUpdate}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs whitespace-nowrap"
            >
              {t('reload_update_btn')}
            </button>
          </div>
        )}

        {/* Local Profile Form */}
        <form noValidate onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-ink-2">{t('set_athlete_name')}</label>
              <input
                type="text"
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg text-sm text-ink focus:outline-none focus:border-amber-500"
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
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-sm text-ink focus:outline-none focus:border-amber-500"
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
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-sm text-ink focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* CSV Export & External App Import (Hevy / Strong / FitNotes / FERRO) */}
          <div className="bg-canvas border border-line rounded-xl p-4 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                {t('set_csv_title')}
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">{t('set_csv_desc')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-elevated hover:bg-elevated-hover text-xs font-semibold text-ink transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-emerald-500" />
                {t('set_csv_export_btn')}
              </button>
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-elevated hover:bg-elevated-hover text-xs font-semibold text-ink transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-amber-500" />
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
                  csvFeedback.type === 'ok'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {csvFeedback.msg}
              </p>
            )}
          </div>

          {/* Local JSON Backup & Restore */}
          <div className="bg-canvas border border-line rounded-xl p-4 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">{t('set_backup_title')}</h3>
              <p className="text-xs text-ink-muted mt-0.5">{t('set_backup_sub')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-elevated hover:bg-elevated-hover text-xs font-semibold text-ink transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-amber-500" />
                {t('set_export_btn')}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-elevated hover:bg-elevated-hover text-xs font-semibold text-ink transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-sky-500" />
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
            {importError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{importError}</p>
            )}
          </div>

          {/* GitHub APK Auto-Update Section */}
          <div className="bg-canvas border border-line rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-ink">{t('set_apk_title')}</h3>
                <p className="text-xs text-ink-muted mt-0.5">{t('set_apk_sub')}</p>
              </div>
              <button
                type="button"
                disabled={checkingUpdate || !repoInput.trim()}
                onClick={() => onCheckUpdates(repoInput)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-elevated hover:bg-elevated-hover text-xs font-semibold text-ink transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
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
                  className="w-full px-3 py-2 bg-surface border border-line rounded-lg font-mono-tabular text-xs text-ink focus:outline-none focus:border-amber-500"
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
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
                {updateError}
              </div>
            )}

            {updateInfo && (
              <div
                className={`p-3.5 rounded-lg border space-y-2.5 ${
                  updateInfo.hasUpdate
                    ? 'bg-amber-500/10 border-amber-500/40'
                    : 'bg-emerald-500/10 border-emerald-500/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink flex items-center gap-1.5">
                    <CheckCircle2
                      className={`w-4 h-4 ${
                        updateInfo.hasUpdate ? 'text-amber-500' : 'text-emerald-500'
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
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {t('set_download_apk')} ({updateInfo.apkFileName})
                        </a>
                      ) : (
                        <a
                          href={updateInfo.releaseUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors"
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

          {/* Open-Source Licenses & 3D Anatomy Attribution (CC BY-SA 2.1 JP) */}
          <div className="bg-canvas border border-line rounded-xl p-4 space-y-2">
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
                className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 hover:underline transition-colors"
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

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-ink-muted hover:text-ink"
            >
              {t('close')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap"
            >
              {t('set_save_btn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
