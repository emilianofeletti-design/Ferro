import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  MapPin,
  Plus,
  Search,
  Trash2,
  User,
  X,
  XCircle,
} from 'lucide-react';
import headerBenchImg from '../assets/images/biomech_dumbbell_bench_1797771158803.jpg';
import {
  EQUIPMENT_TYPES,
  MOVEMENT_PATTERNS,
  MUSCLE_GROUPS,
} from '../data/exercises';
import { getPlaceEquipmentSet, localizePlace } from '../data/places';
import { useI18n } from '../i18n/I18nContext';
import type {
  EquipmentType,
  Exercise,
  ExerciseMistake,
  GymPlace,
  MovementPattern,
  MuscleGroup,
  ResistanceProfile,
} from '../types/gym';
import { matchesSearchQuery } from '../utils/analytics';
import { Exercise3DViewer } from './Exercise3DViewer';
import { MuscleBodyMap } from './MuscleBodyMap';

interface ExerciseLibraryViewProps {
  exercises: Exercise[];
  places?: GymPlace[];
  activePlaceId?: string;
  onChangeActivePlace?: (placeId: string) => void;
  onSaveExercise: (
    data: Omit<Exercise, 'id' | 'isCustom' | 'ownerId'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteExercise: (exerciseId: string) => Promise<void>;
}

/**
 * Interactive SVG resistance curve illustrating where maximal mechanical tension
 * occurs across the range of motion: Lengthened vs Mid-range vs Shortened.
 */
export const ResistanceCurveDiagram: React.FC<{ profile: ResistanceProfile }> = ({
  profile,
}) => {
  const { t, trShort } = useI18n();
  const pathD =
    profile === 'allungamento'
      ? 'M 18 22 C 65 20, 120 55, 222 86'
      : profile === 'accorciamento'
        ? 'M 18 86 C 110 62, 175 24, 222 20'
        : 'M 18 78 C 72 22, 168 22, 222 78';

  const peakX = profile === 'allungamento' ? 32 : profile === 'accorciamento' ? 208 : 120;
  const peakY = profile === 'allungamento' ? 23 : profile === 'accorciamento' ? 22 : 34;
  const accent =
    profile === 'allungamento'
      ? '#38BDF8'
      : profile === 'accorciamento'
        ? '#F59E0B'
        : '#10B981';

  return (
    <div className="bg-canvas border border-line rounded-lg p-3.5">
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="text-ink-2 font-medium">{t('ex_curve_title')}</span>
        <span className="font-mono-tabular" style={{ color: accent }}>
          {t('ex_curve_peak')} {trShort(profile)}
        </span>
      </div>
      <svg viewBox="0 0 240 105" className="w-full h-24" aria-hidden="true">
        <line x1="18" y1="88" x2="224" y2="88" stroke="#334155" strokeWidth="1" />
        <line x1="18" y1="16" x2="18" y2="88" stroke="#334155" strokeWidth="1" />
        <line
          x1="120"
          y1="16"
          x2="120"
          y2="88"
          stroke="#1E293B"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <path
          d={pathD}
          fill="none"
          stroke={accent}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx={peakX} cy={peakY} r="4.5" fill={accent} />
        <text x="18" y="101" fill="#94A3B8" fontSize="8" fontFamily="JetBrains Mono, monospace">
          {trShort('allungamento')}
        </text>
        <text
          x="120"
          y="101"
          textAnchor="middle"
          fill="#64748B"
          fontSize="8"
          fontFamily="JetBrains Mono, monospace"
        >
          {t('ex_curve_mid')}
        </text>
        <text
          x="224"
          y="101"
          textAnchor="end"
          fill="#94A3B8"
          fontSize="8"
          fontFamily="JetBrains Mono, monospace"
        >
          {trShort('accorciamento')}
        </text>
      </svg>
    </div>
  );
};

export const ExerciseTechniqueCards: React.FC<{
  exercise: Exercise;
  compact?: boolean;
}> = ({ exercise, compact = false }) => {
  const { t } = useI18n();
  const steps = [
    { num: '01', title: t('ex_tech_1'), text: exercise.techniqueSetup },
    { num: '02', title: t('ex_tech_2'), text: exercise.techniqueExecution },
    { num: '03', title: t('ex_tech_3'), text: exercise.techniqueCues },
  ];

  return (
    <div className="space-y-2.5">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
        {t('ex_tech_guide_title')}
      </h3>
      <div className={compact ? 'space-y-2.5' : 'grid md:grid-cols-3 gap-3.5'}>
        {steps.map((step) => (
          <div
            key={step.num}
            className="bg-canvas border border-line rounded-lg p-3.5 space-y-1.5"
          >
            <div className="text-xs font-semibold text-amber-400">{step.title}</div>
            <p className="text-sm text-ink-2 leading-relaxed">
              {step.text || '—'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ExerciseMistakesSection: React.FC<{
  mistakes?: ExerciseMistake[];
  compact?: boolean;
}> = ({ mistakes, compact = false }) => {
  const { t } = useI18n();
  if (!mistakes || mistakes.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-2">
          {t('ex_mistakes_title')}
        </h3>
      </div>
      <div className={compact ? 'space-y-2.5' : 'grid md:grid-cols-3 gap-3.5'}>
        {mistakes.map((item, idx) => (
          <div
            key={`${idx}-${item.mistake.slice(0, 16)}`}
            className="bg-canvas border border-line rounded-lg overflow-hidden flex flex-col"
          >
            <div className="p-3.5 space-y-1 border-b border-line bg-rose-500/[0.04]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t('ex_mistake_label')}</span>
              </div>
              <p className="text-sm font-medium text-ink leading-snug">
                {item.mistake}
              </p>
            </div>
            <div className="p-3.5 space-y-1 flex-1 bg-emerald-500/[0.025]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('ex_fix_label')}</span>
              </div>
              <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
                {item.fix}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ExerciseLibraryView: React.FC<ExerciseLibraryViewProps> = ({
  exercises,
  places = [],
  activePlaceId = 'place_full_gym',
  onChangeActivePlace,
  onSaveExercise,
  onDeleteExercise,
}) => {
  const { lang, t, tm, tp, te, tr, trShort } = useI18n();
  const [search, setSearch] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<string>('ALL');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('ALL');
  const [patternFilter, setPatternFilter] = useState<string>('ALL');
  const [profileFilter, setProfileFilter] = useState<string>('ALL');
  const [filterByPlace, setFilterByPlace] = useState(true);
  const [bodyMapOpen, setBodyMapOpen] = useState(true);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  // Editor state
  const [formName, setFormName] = useState('');
  const [formPrimary, setFormPrimary] = useState<MuscleGroup>('Petto');
  const [formSecondaries, setFormSecondaries] = useState<MuscleGroup[]>([]);
  const [formPattern, setFormPattern] = useState<MovementPattern>('Spinta Orizzontale');
  const [formEquipment, setFormEquipment] = useState<EquipmentType>('Bilanciere');
  const [formProfile, setFormProfile] = useState<ResistanceProfile>('allungamento');
  const [formSetup, setFormSetup] = useState('');
  const [formExecution, setFormExecution] = useState('');
  const [formCues, setFormCues] = useState('');
  const [formMistakes, setFormMistakes] = useState<ExerciseMistake[]>([]);

  useEffect(() => {
    if (!selectedExerciseId && !editorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editorOpen) setEditorOpen(false);
        else if (selectedExerciseId) setSelectedExerciseId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedExerciseId, editorOpen]);

  const selectedExercise = useMemo(
    () => (selectedExerciseId ? exercises.find((e) => e.id === selectedExerciseId) || null : null),
    [exercises, selectedExerciseId]
  );

  const activePlaceEquipment = useMemo(() => {
    if (!filterByPlace || places.length === 0) return null;
    const set = getPlaceEquipmentSet(activePlaceId, places);
    if (!set || set.size >= EQUIPMENT_TYPES.length) return null;
    return set;
  }, [filterByPlace, places, activePlaceId]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    muscleFilter !== 'ALL' ||
    equipmentFilter !== 'ALL' ||
    patternFilter !== 'ALL' ||
    profileFilter !== 'ALL' ||
    activePlaceEquipment !== null;

  const resetFilters = () => {
    setSearch('');
    setMuscleFilter('ALL');
    setEquipmentFilter('ALL');
    setPatternFilter('ALL');
    setProfileFilter('ALL');
    setFilterByPlace(false);
  };

  const placeScopedExercises = useMemo(() => {
    if (!activePlaceEquipment) return exercises;
    return exercises.filter((ex) => activePlaceEquipment.has(ex.equipment));
  }, [exercises, activePlaceEquipment]);

  const exerciseCountsByMuscle = useMemo(() => {
    const map: Partial<Record<MuscleGroup, number>> = {};
    for (const ex of placeScopedExercises) {
      map[ex.primaryMuscle] = (map[ex.primaryMuscle] ?? 0) + 1;
    }
    return map;
  }, [placeScopedExercises]);

  const filtered = useMemo(() => {
    return placeScopedExercises.filter((ex) => {
      if (muscleFilter !== 'ALL' && ex.primaryMuscle !== muscleFilter) return false;
      if (equipmentFilter !== 'ALL' && ex.equipment !== equipmentFilter) return false;
      if (patternFilter !== 'ALL' && ex.movementPattern !== patternFilter) return false;
      if (profileFilter !== 'ALL' && ex.resistanceProfile !== profileFilter) return false;
      if (!search.trim()) return true;
      const haystack = [
        ex.name,
        ex.id.replace(/^ex_/, '').replace(/_/g, ' '),
        tm(ex.primaryMuscle),
        ex.primaryMuscle,
        ...ex.secondaryMuscles.map((m) => tm(m)),
        te(ex.equipment),
        tp(ex.movementPattern),
      ].join(' ');
      return matchesSearchQuery(haystack, search);
    });
  }, [placeScopedExercises, search, muscleFilter, equipmentFilter, patternFilter, profileFilter, tm, te, tp]);

  const counts = useMemo(() => {
    const allung = placeScopedExercises.filter((e) => e.resistanceProfile === 'allungamento').length;
    const accorc = placeScopedExercises.filter((e) => e.resistanceProfile === 'accorciamento').length;
    const custom = placeScopedExercises.filter((e) => e.isCustom).length;
    return { total: placeScopedExercises.length, allung, accorc, custom };
  }, [placeScopedExercises]);

  const openCreateModal = () => {
    setEditingId(undefined);
    setNameError(null);
    setFormName('');
    setFormPrimary('Petto');
    setFormSecondaries([]);
    setFormPattern('Spinta Orizzontale');
    setFormEquipment('Bilanciere');
    setFormProfile('allungamento');
    setFormSetup('');
    setFormExecution('');
    setFormCues('');
    setFormMistakes([]);
    setEditorOpen(true);
  };

  const openEditModal = (ex: Exercise) => {
    setEditingId(ex.id);
    setNameError(null);
    setFormName(ex.name);
    setFormPrimary(ex.primaryMuscle);
    setFormSecondaries(ex.secondaryMuscles || []);
    setFormPattern(ex.movementPattern);
    setFormEquipment(ex.equipment);
    setFormProfile(ex.resistanceProfile);
    setFormSetup(ex.techniqueSetup || '');
    setFormExecution(ex.techniqueExecution || '');
    setFormCues(ex.techniqueCues || '');
    setFormMistakes(ex.commonMistakes ? ex.commonMistakes.map((m) => ({ ...m })) : []);
    setEditorOpen(true);
  };

  const toggleSecondary = (m: MuscleGroup) => {
    if (m === formPrimary) return;
    setFormSecondaries((prev) =>
      prev.includes(m)
        ? prev.filter((item) => item !== m)
        : prev.length < 6
          ? [...prev, m]
          : prev
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formName.trim().length < 2) {
      setNameError(t('ex_name_required'));
      return;
    }
    setNameError(null);
    setSaving(true);
    try {
      await onSaveExercise(
        {
          name: formName.trim(),
          primaryMuscle: formPrimary,
          secondaryMuscles: formSecondaries.filter((m) => m !== formPrimary),
          movementPattern: formPattern,
          equipment: formEquipment,
          resistanceProfile: formProfile,
          videoUrl: '',
          techniqueSetup: formSetup.trim(),
          techniqueExecution: formExecution.trim(),
          techniqueCues: formCues.trim(),
          commonMistakes: formMistakes
            .map((m) => ({ mistake: m.mistake.trim(), fix: m.fix.trim() }))
            .filter((m) => m.mistake.length > 0 && m.fix.length > 0)
            .slice(0, 6),
        },
        editingId
      );
      setEditorOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Editorial Header Split */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch bg-surface border border-line rounded-2xl ferro-panel overflow-hidden">
        <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="ferro-kicker">{t('nav_exercises')}</div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight leading-none">
              {t('ex_title')}
            </h1>
            <p className="text-sm text-ink-muted max-w-2xl leading-relaxed">
              {t('ex_sub')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-4 pt-4 border-t border-line">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-6 gap-y-2.5 text-xs w-full sm:w-auto">
              <div>
                <span className="font-display text-2xl font-bold text-ink tabular-nums">
                  {counts.total}
                </span>
                <span className="text-ink-muted ml-1.5">{t('ex_stat_total')}</span>
              </div>
              <div>
                <span className="font-display text-2xl font-bold text-info tabular-nums">
                  {counts.allung}
                </span>
                <span className="text-ink-muted ml-1.5">{t('ex_stat_len')}</span>
              </div>
              <div>
                <span className="font-display text-2xl font-bold text-accent-text tabular-nums">
                  {counts.accorc}
                </span>
                <span className="text-ink-muted ml-1.5">{t('ex_stat_short')}</span>
              </div>
              <div>
                <span className="font-display text-2xl font-bold text-positive tabular-nums">
                  {counts.custom}
                </span>
                <span className="text-ink-muted ml-1.5">{t('ex_stat_custom')}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="ferro-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-sm whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              {t('ex_new_btn')}
            </button>
          </div>
        </div>
        <div className="lg:col-span-4 relative min-h-[168px] hidden lg:block">
          {!imgFailed ? (
            <img
              src={headerBenchImg}
              alt="Strength training dumbbells on incline bench"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-elevated to-canvas" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/25 to-transparent" />
        </div>
      </div>

      {/* Interactive Front & Back Muscle Body Map + Gym Place Bar */}
      <div className="bg-surface border border-line rounded-2xl ferro-panel overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-line">
          <button
            type="button"
            onClick={() => setBodyMapOpen((v) => !v)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-accent-text transition-colors"
          >
            <User className="w-4 h-4 text-positive" />
            <span>{t('bm_title')}</span>
            {muscleFilter !== 'ALL' && (
              <span className="text-xs font-mono text-positive font-semibold">
                · {tm(muscleFilter as MuscleGroup)}
              </span>
            )}
            {bodyMapOpen ? (
              <ChevronUp className="w-4 h-4 text-ink-muted" />
            ) : (
              <ChevronDown className="w-4 h-4 text-ink-muted" />
            )}
          </button>

          {places.length > 0 && (
            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
              <div className="inline-flex items-center gap-1.5 text-xs text-ink-muted min-w-0 flex-1 sm:flex-initial">
                <MapPin className="w-3.5 h-3.5 text-accent-text shrink-0" />
                <select
                  aria-label={t('place_label')}
                  value={activePlaceId}
                  onChange={(e) => {
                    onChangeActivePlace?.(e.target.value);
                    setFilterByPlace(true);
                  }}
                  className="ferro-input px-2.5 py-1.5 text-xs w-full sm:w-auto min-w-0"
                >
                  {places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {localizePlace(p, lang).name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => setFilterByPlace((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  filterByPlace
                    ? 'bg-emerald-500/12 text-positive border-emerald-500/35'
                    : 'bg-canvas text-ink-muted border-line hover:text-ink'
                }`}
              >
                {filterByPlace ? t('place_filter_active') : t('place_show_all')}
              </button>
            </div>
          )}
        </div>

        {bodyMapOpen && (
          <div className="p-4 sm:p-5">
            <MuscleBodyMap
              mode="filter"
              compact
              selectedMuscle={muscleFilter === 'ALL' ? 'ALL' : (muscleFilter as MuscleGroup)}
              onSelectMuscle={(m) => setMuscleFilter(m)}
              exerciseCounts={exerciseCountsByMuscle}
            />
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        <div className="relative xl:col-span-2">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('ex_search')}
            className="ferro-input w-full pl-10 pr-9 py-2.5 text-sm bg-surface"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={t('close')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          aria-label={t('ex_filter_muscle')}
          value={muscleFilter}
          onChange={(e) => setMuscleFilter(e.target.value)}
          className="ferro-input px-3 py-2.5 text-sm bg-surface"
        >
          <option value="ALL">
            {t('ex_filter_muscle')} {t('all')}
          </option>
          {MUSCLE_GROUPS.map((m) => (
            <option key={m} value={m}>
              {tm(m)}
            </option>
          ))}
        </select>

        <select
          aria-label={t('ex_filter_equip')}
          value={equipmentFilter}
          onChange={(e) => setEquipmentFilter(e.target.value)}
          className="ferro-input px-3 py-2.5 text-sm bg-surface"
        >
          <option value="ALL">
            {t('ex_filter_equip')} {t('all_fem')}
          </option>
          {EQUIPMENT_TYPES.map((eq) => (
            <option key={eq} value={eq}>
              {te(eq)}
            </option>
          ))}
        </select>

        <select
          aria-label={t('ex_filter_peak')}
          value={profileFilter}
          onChange={(e) => setProfileFilter(e.target.value)}
          className="ferro-input px-3 py-2.5 text-sm bg-surface"
        >
          <option value="ALL">
            {t('ex_filter_peak')} {t('all')}
          </option>
          <option value="allungamento">{trShort('allungamento')}</option>
          <option value="accorciamento">{trShort('accorciamento')}</option>
          <option value="intermedio">{trShort('intermedio')}</option>
        </select>
      </div>

      {/* Movement Pattern Segmented Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setPatternFilter('ALL')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
            patternFilter === 'ALL'
              ? 'bg-accent text-[#09090B] font-semibold'
              : 'bg-surface text-ink-muted hover:text-ink border border-line'
          }`}
        >
          {t('all')}
        </button>
        {MOVEMENT_PATTERNS.map((pat) => (
          <button
            key={pat}
            type="button"
            onClick={() => setPatternFilter(pat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
              patternFilter === pat
                ? 'bg-accent text-[#09090B] font-semibold'
                : 'bg-surface text-ink-muted hover:text-ink border border-line'
            }`}
          >
            {tp(pat)}
          </button>
        ))}
      </div>

      {/* Mobile Card List (< md) — eliminates awkward horizontal table scrolling on phones */}
      <div className="md:hidden space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-surface border border-line rounded-2xl ferro-panel py-10 px-4 text-center text-ink-muted space-y-3">
            <div className="text-sm">{t('ex_no_results')}</div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ferro-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs text-accent-text"
              >
                {t('reset_filters')}
              </button>
            )}
          </div>
        ) : (
          filtered.map((ex) => {
            const profileColor =
              ex.resistanceProfile === 'allungamento'
                ? 'text-info'
                : ex.resistanceProfile === 'accorciamento'
                  ? 'text-accent-text'
                  : 'text-positive';

            return (
              <div
                key={ex.id}
                onClick={() => setSelectedExerciseId(ex.id)}
                className="bg-surface border border-line rounded-2xl ferro-panel p-4 active:bg-elevated/60 transition-colors space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-ink leading-snug">{ex.name}</div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      <span className="font-medium text-ink-2">{tm(ex.primaryMuscle)}</span>
                      <span> · {te(ex.equipment)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedExerciseId(ex.id);
                    }}
                    className="ferro-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs shrink-0"
                  >
                    <Box className="w-3.5 h-3.5 text-accent-text" />
                    {t('ex_card_btn')}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] pt-2 border-t border-line/60">
                  <span className="text-ink-muted truncate">{tp(ex.movementPattern)}</span>
                  <span className={`font-semibold shrink-0 ${profileColor}`}>
                    {trShort(ex.resistanceProfile)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* High-Density Structured Exercise Table (md+) */}
      <div className="hidden md:block bg-surface border border-line rounded-2xl ferro-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-xs font-medium text-ink-muted">
                <th className="py-3.5 px-4">{t('ex_col_ex')}</th>
                <th className="py-3.5 px-4">{t('ex_col_primary')}</th>
                <th className="py-3.5 px-4">{t('ex_col_aux')}</th>
                <th className="py-3.5 px-4">{t('ex_col_move')}</th>
                <th className="py-3.5 px-4">{t('ex_col_peak')}</th>
                <th className="py-3.5 px-4 text-right">{t('ex_col_action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-ink-muted space-y-3">
                    <div>{t('ex_no_results')}</div>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="ferro-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs text-accent-text"
                      >
                        {t('reset_filters')}
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((ex) => {
                  const profileColor =
                    ex.resistanceProfile === 'allungamento'
                      ? 'text-info'
                      : ex.resistanceProfile === 'accorciamento'
                        ? 'text-accent-text'
                        : 'text-positive';

                  return (
                    <tr
                      key={ex.id}
                      onClick={() => setSelectedExerciseId(ex.id)}
                      className="hover:bg-elevated/50 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-ink">{ex.name}</div>
                        {ex.isCustom && (
                          <div className="text-[11px] text-accent-text font-medium mt-0.5">
                            {t('ex_custom_tag')}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-ink font-medium whitespace-nowrap">
                        {tm(ex.primaryMuscle)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-ink-muted max-w-[220px]">
                        {ex.secondaryMuscles.length > 0
                          ? ex.secondaryMuscles.map((m) => tm(m)).join(' · ')
                          : t('ex_pure_iso')}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-ink-2">
                        <div>{tp(ex.movementPattern)}</div>
                        <div className="text-ink-muted mt-0.5">{te(ex.equipment)}</div>
                      </td>
                      <td className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap ${profileColor}`}>
                        {trShort(ex.resistanceProfile)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div
                          className="inline-flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedExerciseId(ex.id)}
                            className="ferro-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
                          >
                            <Box className="w-3.5 h-3.5 text-accent-text" />
                            {t('ex_card_btn')}
                          </button>
                          {ex.isCustom && (
                            confirmDeleteId === ex.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setConfirmDeleteId(null);
                                    if (selectedExerciseId === ex.id) {
                                      setSelectedExerciseId(null);
                                    }
                                    await onDeleteExercise(ex.id);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold"
                                >
                                  {t('confirm_delete')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-1.5 py-1 text-[11px] text-ink-muted hover:text-ink"
                                >
                                  {t('no')}
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(ex)}
                                  aria-label={t('edit')}
                                  className="p-1.5 text-ink-muted hover:text-ink rounded-lg hover:bg-elevated transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(ex.id)}
                                  aria-label={t('delete')}
                                  className="p-1.5 text-ink-muted hover:text-danger rounded-lg hover:bg-rose-500/10 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Exercise Detail Modal with Interactive 3D Anatomical Mannequin & Technique Breakdown */}
      {selectedExercise && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedExerciseId(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-surface border border-line-strong rounded-2xl ferro-panel-lg p-6 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
              <div className="space-y-1.5">
                <h2 className="font-display text-3xl font-bold text-ink tracking-tight">
                  {selectedExercise.name}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  <span className="text-accent-text font-semibold">
                    {tm(selectedExercise.primaryMuscle)} (1.0×)
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{tp(selectedExercise.movementPattern)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{te(selectedExercise.equipment)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-info font-medium">
                    {tr(selectedExercise.resistanceProfile)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExerciseId(null)}
                aria-label={t('close')}
                className="p-2 text-ink-muted hover:text-ink rounded-xl hover:bg-elevated transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Interactive 3D Biomechanical Mannequin & Mechanical Tension Curve */}
            <div className="grid lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7">
                <Exercise3DViewer exercise={selectedExercise} />
              </div>

              <div className="lg:col-span-5 space-y-4">
                <ResistanceCurveDiagram profile={selectedExercise.resistanceProfile} />
                <div className="bg-surface-alt border border-line rounded-xl p-4 space-y-2 text-xs">
                  <p className="text-ink font-semibold">{t('ex_vol_box_title')}</p>
                  <div className="flex items-center justify-between py-1.5 border-b border-line">
                    <span className="text-ink font-medium">{tm(selectedExercise.primaryMuscle)}</span>
                    <span className="font-mono-tabular text-positive font-semibold">
                      {t('ex_vol_direct')}
                    </span>
                  </div>
                  {selectedExercise.secondaryMuscles.length > 0 ? (
                    selectedExercise.secondaryMuscles.map((sec) => (
                      <div
                        key={sec}
                        className="flex items-center justify-between py-1.5 border-b border-line last:border-0"
                      >
                        <span className="text-ink-muted">{tm(sec)}</span>
                        <span className="font-mono-tabular text-info font-medium">
                          {t('ex_vol_aux')}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-ink-muted pt-1">{t('ex_vol_no_aux')}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Detailed Technique Protocol */}
            <div className="pt-4 border-t border-line space-y-6">
              <ExerciseTechniqueCards exercise={selectedExercise} />
              <ExerciseMistakesSection mistakes={selectedExercise.commonMistakes} />
            </div>
          </div>
        </div>
      )}

      {/* Custom Exercise Create / Edit Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <form
            noValidate
            onSubmit={handleSave}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface border border-line-strong rounded-2xl ferro-panel-lg p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
                {editingId ? t('ex_modal_edit') : t('ex_modal_new')}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-elevated transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-ink-2">
                  {t('ex_f_name')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    if (nameError && e.target.value.trim().length >= 2) {
                      setNameError(null);
                    }
                  }}
                  className="ferro-input w-full px-3.5 py-2.5 text-sm"
                />
                {nameError && (
                  <p className="text-xs text-danger">{nameError}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-2">
                  {t('ex_f_primary')}
                </label>
                <select
                  value={formPrimary}
                  onChange={(e) => {
                    const next = e.target.value as MuscleGroup;
                    setFormPrimary(next);
                    setFormSecondaries((prev) => prev.filter((m) => m !== next));
                  }}
                  className="ferro-input w-full px-3 py-2.5 text-sm"
                >
                  {MUSCLE_GROUPS.map((m) => (
                    <option key={m} value={m}>
                      {tm(m)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-2">
                  {t('ex_f_peak')}
                </label>
                <select
                  value={formProfile}
                  onChange={(e) => setFormProfile(e.target.value as ResistanceProfile)}
                  className="ferro-input w-full px-3 py-2.5 text-sm"
                >
                  <option value="allungamento">{tr('allungamento')}</option>
                  <option value="accorciamento">{tr('accorciamento')}</option>
                  <option value="intermedio">{tr('intermedio')}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-2">
                  {t('ex_f_pattern')}
                </label>
                <select
                  value={formPattern}
                  onChange={(e) => setFormPattern(e.target.value as MovementPattern)}
                  className="ferro-input w-full px-3 py-2.5 text-sm"
                >
                  {MOVEMENT_PATTERNS.map((p) => (
                    <option key={p} value={p}>
                      {tp(p)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-2">
                  {t('ex_f_equip')}
                </label>
                <select
                  value={formEquipment}
                  onChange={(e) => setFormEquipment(e.target.value as EquipmentType)}
                  className="ferro-input w-full px-3 py-2.5 text-sm"
                >
                  {EQUIPMENT_TYPES.map((eq) => (
                    <option key={eq} value={eq}>
                      {te(eq)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-ink-2">
                {t('ex_f_aux')}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {MUSCLE_GROUPS.filter((m) => m !== formPrimary).map((m) => {
                  const active = formSecondaries.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleSecondary(m)}
                      className={`px-2.5 py-1.5 text-xs rounded-lg transition-colors ${
                        active
                          ? 'bg-sky-500/15 text-info border border-sky-500/40 font-medium'
                          : 'bg-canvas text-ink-muted border border-line hover:text-ink'
                      }`}
                    >
                      {tm(m)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-alt border border-accent/25 flex items-start gap-2.5">
              <Box className="w-4 h-4 text-accent-text shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-ink">{t('ex_f_video')}</div>
                <p className="text-xs text-ink-muted leading-relaxed">{t('ex_3d_auto_note')}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-2">
                  {t('ex_f_setup')}
                </label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={formSetup}
                  onChange={(e) => setFormSetup(e.target.value)}
                  className="ferro-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-2">
                  {t('ex_f_exec')}
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={formExecution}
                  onChange={(e) => setFormExecution(e.target.value)}
                  className="ferro-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-2">
                  {t('ex_f_cues')}
                </label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={formCues}
                  onChange={(e) => setFormCues(e.target.value)}
                  className="ferro-input w-full px-3.5 py-2 text-sm"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-line">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-ink-2">
                    {t('ex_f_mistakes')}
                  </label>
                  {formMistakes.length < 6 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormMistakes((prev) => [...prev, { mistake: '', fix: '' }])
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:opacity-80"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t('ex_f_add_mistake')}
                    </button>
                  )}
                </div>
                {formMistakes.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-surface-alt border border-line space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={240}
                        value={item.mistake}
                        onChange={(e) =>
                          setFormMistakes((prev) =>
                            prev.map((row, rIdx) =>
                              rIdx === idx ? { ...row, mistake: e.target.value } : row
                            )
                          )
                        }
                        placeholder={t('ex_f_mistake_ph')}
                        className="flex-1 px-3 py-1.5 bg-canvas border border-rose-500/30 rounded-lg text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-rose-400"
                      />
                      <button
                        type="button"
                        aria-label={t('delete')}
                        onClick={() =>
                          setFormMistakes((prev) => prev.filter((_, rIdx) => rIdx !== idx))
                        }
                        className="p-1.5 text-ink-muted hover:text-danger rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={240}
                      value={item.fix}
                      onChange={(e) =>
                        setFormMistakes((prev) =>
                          prev.map((row, rIdx) =>
                            rIdx === idx ? { ...row, fix: e.target.value } : row
                          )
                        )
                      }
                      placeholder={t('ex_f_fix_ph')}
                      className="w-full px-3 py-1.5 bg-canvas border border-emerald-500/30 rounded-lg text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="ferro-btn-secondary px-4 py-2 text-sm"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="ferro-btn-primary px-5 py-2 text-sm disabled:opacity-60"
              >
                {saving ? t('saving') : t('ex_save_local')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
