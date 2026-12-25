import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Edit3,
  Layers,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { EQUIPMENT_TYPES, MUSCLE_GROUPS } from '../data/exercises';
import { getPlaceEquipmentSet } from '../data/places';
import {
  buildTemplatePayloadFromPreset,
  PRESET_ROUTINES,
  type PresetRoutinePack,
} from '../data/presetTemplates';
import { useI18n } from '../i18n/I18nContext';
import type {
  Exercise,
  GymPlace,
  MuscleGroup,
  TemplateExerciseItem,
  WorkoutTemplate,
} from '../types/gym';
import { matchesSearchQuery } from '../utils/analytics';
import { NumericInput } from './NumericInput';

const SUPERSET_GROUPS = ['', 'A', 'B', 'C', 'D'] as const;

interface TemplatesViewProps {
  templates: WorkoutTemplate[];
  exercises: Exercise[];
  places?: GymPlace[];
  activePlaceId?: string;
  onSaveTemplate: (
    data: Omit<WorkoutTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteTemplate: (templateId: string) => Promise<void>;
  onStartTemplate: (template: WorkoutTemplate) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  templates,
  exercises,
  places = [],
  activePlaceId = 'place_full_gym',
  onSaveTemplate,
  onDeleteTemplate,
  onStartTemplate,
}) => {
  const { lang, t, tm, te, trShort } = useI18n();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [splitTag, setSplitTag] = useState('Upper Body');
  const [description, setDescription] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(65);
  const [items, setItems] = useState<TemplateExerciseItem[]>([]);
  const [exSearch, setExSearch] = useState('');
  const [exMuscleFilter, setExMuscleFilter] = useState<MuscleGroup | 'ALL'>('ALL');
  const [filterByPlace, setFilterByPlace] = useState(true);
  const [mobileTab, setMobileTab] = useState<'routine' | 'catalog'>('routine');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [presetsOpen, setPresetsOpen] = useState(() => templates.length === 0);
  const [presetMessage, setPresetMessage] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const addedCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const it of items) {
      counts.set(it.exerciseId, (counts.get(it.exerciseId) ?? 0) + 1);
    }
    return counts;
  }, [items]);

  useEffect(() => {
    if (!editorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditorOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorOpen]);

  const activePlaceEquipment = useMemo(() => {
    if (!filterByPlace || places.length === 0) return null;
    const set = getPlaceEquipmentSet(activePlaceId, places);
    if (!set || set.size >= EQUIPMENT_TYPES.length) return null;
    return set;
  }, [filterByPlace, places, activePlaceId]);

  const filteredExercises = useMemo(() => {
    return exercises.filter((e) => {
      if (activePlaceEquipment && !activePlaceEquipment.has(e.equipment)) return false;
      if (exMuscleFilter !== 'ALL' && e.primaryMuscle !== exMuscleFilter) return false;
      if (!exSearch.trim()) return true;
      const haystack = [
        e.name,
        e.id.replace(/^ex_/, '').replace(/_/g, ' '),
        tm(e.primaryMuscle),
        ...e.secondaryMuscles.map((m) => tm(m)),
        te(e.equipment),
      ].join(' ');
      return matchesSearchQuery(haystack, exSearch);
    });
  }, [exercises, activePlaceEquipment, exSearch, exMuscleFilter, tm, te]);

  const handleImportPreset = async (preset: PresetRoutinePack) => {
    const payload = buildTemplatePayloadFromPreset(
      preset,
      lang,
      (exId, fallback) => exerciseMap.get(exId)?.name ?? fallback
    );
    await onSaveTemplate(payload);
    setPresetMessage(t('preset_imported_msg', { name: payload.name }));
    window.setTimeout(() => setPresetMessage(null), 3500);
  };

  // Live direct + 0.5x indirect muscle volume preview for the template being edited
  const templateVolumePreview = useMemo(() => {
    const map = new Map<MuscleGroup, { direct: number; indirect: number }>();
    for (const item of items) {
      const ex = exerciseMap.get(item.exerciseId);
      if (!ex) continue;
      const sets = Math.max(0, item.targetSets || 0);
      const prevP = map.get(ex.primaryMuscle) ?? { direct: 0, indirect: 0 };
      prevP.direct += sets;
      map.set(ex.primaryMuscle, prevP);
      const uniqueSec = new Set(ex.secondaryMuscles);
      for (const sec of uniqueSec) {
        if (sec === ex.primaryMuscle) continue;
        const prevS = map.get(sec) ?? { direct: 0, indirect: 0 };
        prevS.indirect += sets * 0.5;
        map.set(sec, prevS);
      }
    }
    return Array.from(map.entries())
      .map(([muscle, v]) => ({
        muscle,
        direct: v.direct,
        indirect: Math.round(v.indirect * 10) / 10,
        total: Math.round((v.direct + v.indirect) * 10) / 10,
      }))
      .sort((a, b) => b.total - a.total);
  }, [items, exerciseMap]);

  const openCreate = () => {
    setEditingId(undefined);
    setName('');
    setSplitTag('Upper Body');
    setDescription('');
    setEstimatedMinutes(65);
    setItems([]);
    setExSearch('');
    setExMuscleFilter('ALL');
    setMobileTab('routine');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (tpl: WorkoutTemplate) => {
    setEditingId(tpl.id);
    setName(tpl.name);
    setSplitTag(tpl.splitTag);
    setDescription(tpl.description);
    setEstimatedMinutes(tpl.estimatedMinutes);
    setItems(tpl.items.map((i) => ({ ...i })));
    setExSearch('');
    setExMuscleFilter('ALL');
    setMobileTab('routine');
    setFormError(null);
    setEditorOpen(true);
  };

  const handleDuplicate = async (tpl: WorkoutTemplate) => {
    await onSaveTemplate({
      name: `${tpl.name} (2)`.slice(0, 100),
      splitTag: tpl.splitTag,
      description: tpl.description,
      estimatedMinutes: tpl.estimatedMinutes,
      items: tpl.items.map((i, idx) => ({ ...i, id: `it_${Date.now()}_${idx}` })),
    });
  };

  const addExerciseItem = (ex: Exercise) => {
    if (items.length >= 20) return;
    setFormError(null);
    setItems((prev) => [
      ...prev,
      {
        id: `it_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        exerciseId: ex.id,
        exerciseName: ex.name,
        targetSets: 3,
        repRangeMin: 8,
        repRangeMax: 12,
        targetRir: 2,
        restSeconds: ex.movementPattern.includes('Isolamento') ? 90 : 150,
        notes: '',
      },
    ]);
  };

  const updateItem = <K extends keyof TemplateExerciseItem>(
    idx: number,
    key: K,
    value: TemplateExerciseItem[K]
  ) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const updated = { ...it, [key]: value };
        if (key === 'repRangeMin' && typeof value === 'number' && value > updated.repRangeMax) {
          updated.repRangeMax = value;
        }
        return updated;
      })
    );
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    setItems((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError(t('tpl_err_name'));
      setMobileTab('routine');
      setTimeout(() => nameInputRef.current?.focus(), 0);
      return;
    }
    if (items.length === 0) {
      setFormError(t('tpl_err_empty'));
      setMobileTab('catalog');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const sanitizedItems = items.map((it) => {
        const repMin = Math.max(1, Math.min(50, Math.round(it.repRangeMin || 8)));
        const repMax = Math.max(repMin, Math.min(60, Math.round(it.repRangeMax || repMin)));
        return {
          ...it,
          targetSets: Math.max(1, Math.min(12, Math.round(it.targetSets || 3))),
          repRangeMin: repMin,
          repRangeMax: repMax,
          targetRir: Math.max(0, Math.min(5, Number.isFinite(it.targetRir) ? it.targetRir : 2)),
          restSeconds: Math.max(15, Math.min(600, Math.round(it.restSeconds || 90))),
          notes: it.notes.trim(),
        };
      });

      await onSaveTemplate(
        {
          name: name.trim(),
          splitTag: splitTag.trim() || t('default_split'),
          description: description.trim(),
          estimatedMinutes: Math.max(5, Math.min(300, Math.round(estimatedMinutes || 60))),
          items: sanitizedItems,
        },
        editingId
      );
      setEditorOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1.5">
          <div className="ferro-kicker">{t('nav_templates')}</div>
          <h1 className="font-display text-4xl font-bold text-ink tracking-tight leading-none">
            {t('tpl_title')}
          </h1>
          <p className="text-sm text-ink-muted">{t('tpl_sub')}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="ferro-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {t('tpl_new_btn')}
        </button>
      </div>

      {/* Curated Preset Routine Packs */}
      <div className="bg-surface border border-line rounded-2xl ferro-panel overflow-hidden">
        <button
          type="button"
          onClick={() => setPresetsOpen((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-elevated/50 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Layers className="w-4 h-4 text-accent-text shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink">{t('preset_title')}</div>
              <p className="text-xs text-ink-muted truncate">{t('preset_subtitle')}</p>
            </div>
          </div>
          {presetsOpen ? (
            <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
          )}
        </button>

        {presetMessage && (
          <div className="mx-5 mb-3 px-3.5 py-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/35 text-xs text-positive font-medium flex items-center gap-2">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{presetMessage}</span>
          </div>
        )}

        {presetsOpen && (
          <div className="px-5 pb-5 pt-4 grid sm:grid-cols-2 xl:grid-cols-3 gap-3.5 border-t border-line">
            {PRESET_ROUTINES.map((preset) => {
              const pName = preset.name[lang] ?? preset.name.it;
              const pSplit = preset.splitTag[lang] ?? preset.splitTag.it;
              const pDesc = preset.description[lang] ?? preset.description.it;
              const totalSets = preset.items.reduce((sum, it) => sum + it.targetSets, 0);
              return (
                <div
                  key={preset.id}
                  className="bg-surface-alt border border-line rounded-xl p-4 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono-tabular font-semibold text-accent-text">
                      {pSplit} · {preset.items.length} {t('exercises_unit')} · {totalSets}{' '}
                      {t('sets_unit')} · ~{preset.estimatedMinutes}m
                    </div>
                    <div className="text-sm font-semibold text-ink leading-snug">{pName}</div>
                    <p className="text-xs text-ink-muted line-clamp-2">{pDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleImportPreset(preset)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-elevated hover:bg-accent hover:text-[#09090B] text-xs font-semibold text-accent-text transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t('preset_import_btn')}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {templates.length === 0 ? (
        <div className="bg-surface border border-line rounded-2xl ferro-panel p-10 text-center space-y-4">
          <h2 className="font-display text-2xl font-bold text-ink">{t('tpl_empty_title')}</h2>
          <p className="text-sm text-ink-muted max-w-md mx-auto">{t('tpl_empty_desc')}</p>
          <button
            type="button"
            onClick={openCreate}
            className="ferro-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
          >
            <Plus className="w-4 h-4" />
            {t('tpl_first_btn')}
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {templates.map((tpl) => {
            const totalSets = tpl.items.reduce((sum, i) => sum + i.targetSets, 0);
            const primaryMuscles = Array.from(
              new Set(
                tpl.items
                  .map((i) => exerciseMap.get(i.exerciseId)?.primaryMuscle)
                  .filter((m): m is MuscleGroup => Boolean(m))
              )
            );
            const isConfirmingDelete = confirmDeleteId === tpl.id;
            return (
              <div
                key={tpl.id}
                className="bg-surface border border-line rounded-2xl ferro-panel p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-line-strong transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs text-accent-text font-semibold">
                        {tpl.splitTag} · {tpl.items.length} {t('exercises_unit')} ·{' '}
                        <span className="font-mono-tabular">{totalSets}</span> {t('sets_unit')} · ~
                        {tpl.estimatedMinutes}m
                      </div>
                      <h3 className="font-display text-2xl font-bold text-ink tracking-tight truncate">
                        {tpl.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async () => {
                              setConfirmDeleteId(null);
                              await onDeleteTemplate(tpl.id);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold whitespace-nowrap"
                          >
                            {t('confirm_delete')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-[11px] text-ink-muted hover:text-ink"
                          >
                            {t('no')}
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(tpl)}
                            aria-label={t('edit')}
                            className="p-2 text-ink-muted hover:text-ink rounded-xl hover:bg-elevated transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(tpl)}
                            aria-label={t('duplicate')}
                            className="p-2 text-ink-muted hover:text-ink rounded-xl hover:bg-elevated transition-colors"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(tpl.id)}
                            aria-label={t('delete')}
                            className="p-2 text-ink-muted hover:text-danger rounded-xl hover:bg-rose-500/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {tpl.description && (
                    <p className="text-xs text-ink-muted leading-relaxed">{tpl.description}</p>
                  )}

                  {primaryMuscles.length > 0 && (
                    <div className="text-xs text-ink-muted">
                      {t('tpl_muscles')} {primaryMuscles.map((m) => tm(m)).join(' · ')}
                    </div>
                  )}

                  <div className="border-t border-line pt-3 space-y-1.5">
                    {tpl.items.map((it, idx) => (
                      <div key={it.id || idx} className="space-y-0.5">
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="text-ink truncate inline-flex items-center gap-1.5">
                            {it.supersetGroup && (
                              <span className="px-1.5 py-0.5 rounded bg-accent-soft text-accent-text font-mono text-[10px] font-bold shrink-0">
                                {it.supersetGroup}
                              </span>
                            )}
                            <span className="truncate">
                              {idx + 1}. {exerciseMap.get(it.exerciseId)?.name ?? it.exerciseName}
                            </span>
                          </span>
                          <span className="font-mono-tabular text-ink-muted shrink-0">
                            {it.targetSets}×{it.repRangeMin}-{it.repRangeMax} · RIR {it.targetRir} ·{' '}
                            {it.restSeconds}s
                          </span>
                        </div>
                        {it.notes && (
                          <p className="text-[11px] text-ink-muted pl-3 truncate">{it.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-line flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => onStartTemplate(tpl)}
                    className="ferro-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {t('tpl_start_btn')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Template Builder Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
        >
          <form
            noValidate
            onSubmit={handleSubmit}
            className="w-full max-w-5xl max-h-[94vh] flex flex-col bg-surface border border-line-strong rounded-2xl ferro-panel-lg overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-line flex items-center justify-between gap-3 shrink-0">
              <h2 className="font-display text-2xl font-bold text-ink tracking-tight truncate">
                {editingId ? t('tpl_modal_edit') : t('tpl_modal_new')}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-elevated transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile / Tablet 2-tab switcher (< 1024px) */}
            <div className="lg:hidden px-4 py-2.5 border-b border-line bg-surface-alt grid grid-cols-2 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMobileTab('routine')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                  mobileTab === 'routine'
                    ? 'bg-accent text-[#09090B]'
                    : 'bg-surface text-ink-2 border border-line'
                }`}
              >
                {t('tpl_tab_routine')} ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('catalog')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                  mobileTab === 'catalog'
                    ? 'bg-accent text-[#09090B]'
                    : 'bg-surface text-ink-2 border border-line'
                }`}
              >
                + {t('tpl_tab_catalog')} ({exercises.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid lg:grid-cols-12 gap-6 min-h-0">
              {/* Left: Template info + selected exercises */}
              <div
                className={`lg:col-span-7 space-y-5 ${
                  mobileTab === 'catalog' ? 'hidden lg:block' : 'block'
                }`}
              >
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-medium text-ink-2">
                      {t('tpl_name_label')}
                    </label>
                    <input
                      ref={nameInputRef}
                      type="text"
                      maxLength={100}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (formError && e.target.value.trim()) setFormError(null);
                      }}
                      placeholder="Upper A / Push / Full Body..."
                      className="ferro-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-ink-2">
                      {t('tpl_split_label')}
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={splitTag}
                      onChange={(e) => setSplitTag(e.target.value)}
                      placeholder="Upper, Push, Full Body..."
                      className="ferro-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-ink-2">
                      {t('tpl_est_min')}
                    </label>
                    <NumericInput
                      min={5}
                      max={300}
                      fallback={60}
                      value={estimatedMinutes}
                      onChange={setEstimatedMinutes}
                      className="ferro-input w-full px-3.5 py-2.5 font-mono-tabular text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-medium text-ink-2">
                      {t('tpl_desc_label')}
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="ferro-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                {/* Selected exercises */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink">
                      {t('tpl_selected_ex')} ({items.length}/20)
                    </span>
                    <span className="hidden lg:inline text-ink-muted">{t('tpl_pick_hint')}</span>
                    <button
                      type="button"
                      onClick={() => setMobileTab('catalog')}
                      className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-soft text-accent-text border border-accent/35 font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t('tpl_add_more_btn')}
                    </button>
                  </div>

                  {items.length === 0 ? (
                    <div className="p-6 text-center border border-dashed border-line-strong rounded-xl space-y-3">
                      <p className="text-xs text-ink-muted">{t('tpl_pick_empty')}</p>
                      <button
                        type="button"
                        onClick={() => setMobileTab('catalog')}
                        className="lg:hidden ferro-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {t('tpl_add_more_btn')}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {items.map((it, idx) => (
                        <div
                          key={it.id}
                          className="bg-surface-alt border border-line rounded-xl p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-ink truncate">
                              {idx + 1}. {exerciseMap.get(it.exerciseId)?.name ?? it.exerciseName}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <select
                                aria-label={t('wrk_superset_label')}
                                value={it.supersetGroup || ''}
                                onChange={(e) =>
                                  updateItem(
                                    idx,
                                    'supersetGroup',
                                    e.target.value || undefined
                                  )
                                }
                                className="ferro-input px-1.5 py-0.5 text-[11px] text-accent-text font-semibold"
                              >
                                {SUPERSET_GROUPS.map((g) => (
                                  <option key={g || 'none'} value={g}>
                                    {g ? `SS ${g}` : '—'}
                                  </option>
                                ))}
                              </select>
                              {items.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => moveItem(idx, -1)}
                                    aria-label={t('move_up')}
                                    className="p-1 text-ink-muted hover:text-ink disabled:opacity-30"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === items.length - 1}
                                    onClick={() => moveItem(idx, 1)}
                                    aria-label={t('move_down')}
                                    className="p-1 text-ink-muted hover:text-ink disabled:opacity-30"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => removeItem(idx)}
                                aria-label={t('delete')}
                                className="p-1 text-ink-muted hover:text-danger"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-5 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-ink-muted block mb-0.5">
                                {t('wrk_col_set')}
                              </label>
                              <NumericInput
                                min={1}
                                max={12}
                                fallback={3}
                                value={it.targetSets}
                                onChange={(val) => updateItem(idx, 'targetSets', val)}
                                className="w-full ferro-input px-2 py-1 font-mono-tabular text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-ink-muted block mb-0.5">
                                {t('tpl_rep_min')}
                              </label>
                              <NumericInput
                                min={1}
                                max={50}
                                fallback={8}
                                value={it.repRangeMin}
                                onChange={(val) => updateItem(idx, 'repRangeMin', val)}
                                className="w-full ferro-input px-2 py-1 font-mono-tabular text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-ink-muted block mb-0.5">
                                {t('tpl_rep_max')}
                              </label>
                              <NumericInput
                                min={1}
                                max={60}
                                fallback={12}
                                value={it.repRangeMax}
                                onChange={(val) => updateItem(idx, 'repRangeMax', val)}
                                className="w-full ferro-input px-2 py-1 font-mono-tabular text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-ink-muted block mb-0.5">
                                {t('wrk_col_rir')}
                              </label>
                              <NumericInput
                                decimal
                                min={0}
                                max={5}
                                fallback={2}
                                value={it.targetRir}
                                onChange={(val) => updateItem(idx, 'targetRir', val)}
                                className="w-full ferro-input px-2 py-1 font-mono-tabular text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-ink-muted block mb-0.5">
                                {t('tpl_rest_s')}
                              </label>
                              <NumericInput
                                min={15}
                                max={600}
                                fallback={90}
                                value={it.restSeconds}
                                onChange={(val) => updateItem(idx, 'restSeconds', val)}
                                className="w-full ferro-input px-2 py-1 font-mono-tabular text-xs"
                              />
                            </div>
                          </div>
                          <input
                            type="text"
                            maxLength={200}
                            value={it.notes}
                            onChange={(e) => updateItem(idx, 'notes', e.target.value)}
                            placeholder={t('tpl_item_note_placeholder')}
                            className="w-full ferro-input px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live Volume Preview */}
                {templateVolumePreview.length > 0 && (
                  <div className="bg-surface-alt border border-line rounded-xl p-4 space-y-2">
                    <div className="text-xs font-semibold text-ink">
                      {t('tpl_vol_preview')}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 text-xs">
                      {templateVolumePreview.map((v) => (
                        <div key={v.muscle} className="flex items-center justify-between gap-2">
                          <span className="text-ink-muted truncate">{tm(v.muscle)}</span>
                          <span className="font-mono-tabular text-ink font-medium shrink-0">
                            {v.total}
                            <span className="text-ink-muted text-[10px] ml-1">
                              ({v.direct}+{v.indirect})
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Live Exercise Picker */}
              <div
                className={`lg:col-span-5 flex-col bg-surface-alt border border-line rounded-xl overflow-hidden min-h-[340px] max-h-[560px] ${
                  mobileTab === 'catalog' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div className="p-3 border-b border-line space-y-2 shrink-0">
                  <div className="relative">
                    <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={exSearch}
                      onChange={(e) => setExSearch(e.target.value)}
                      placeholder={t('tpl_search_add')}
                      className="ferro-input w-full pl-9 pr-8 py-2 text-xs bg-surface"
                    />
                    {exSearch && (
                      <button
                        type="button"
                        onClick={() => setExSearch('')}
                        aria-label={t('close')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-ink-muted hover:text-ink"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <select
                    aria-label={t('ex_filter_muscle')}
                    value={exMuscleFilter}
                    onChange={(e) => setExMuscleFilter(e.target.value as MuscleGroup | 'ALL')}
                    className="ferro-input w-full px-2.5 py-1.5 text-xs bg-surface"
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
                  {places.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilterByPlace((v) => !v)}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors text-left flex items-center justify-between ${
                        filterByPlace
                          ? 'bg-emerald-500/12 text-positive border-emerald-500/35'
                          : 'bg-surface text-ink-muted border-line hover:text-ink'
                      }`}
                    >
                      <span>{filterByPlace ? t('place_filter_active') : t('place_show_all')}</span>
                      <span className="font-mono-tabular">{filteredExercises.length}</span>
                    </button>
                  )}
                </div>
                <div className="flex-1 overflow-y-auto divide-y divide-line">
                  {filteredExercises.length === 0 ? (
                    <div className="p-6 text-center text-xs text-ink-muted">
                      {t('ex_no_results')}
                    </div>
                  ) : (
                    filteredExercises.map((ex) => {
                      const count = addedCounts.get(ex.id) ?? 0;
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => addExerciseItem(ex)}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-elevated/60 active:bg-accent-soft flex items-center justify-between gap-2 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-medium text-ink truncate">
                                {ex.name}
                              </span>
                              {count > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-mono-tabular font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-positive shrink-0">
                                  <Check className="w-2.5 h-2.5" />
                                  {count > 1 ? `×${count}` : ''}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-ink-muted truncate">
                              {tm(ex.primaryMuscle)} · {te(ex.equipment)} ·{' '}
                              {trShort(ex.resistanceProfile)}
                            </div>
                          </div>
                          <Plus className="w-4 h-4 text-accent-text shrink-0" />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Inline validation feedback & footer */}
            <div className="px-4 sm:px-6 py-4 border-t border-line space-y-3 shrink-0 bg-surface">
              {formError && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-danger">
                  <AlertCircle className="w-4 h-4 shrink-0 text-danger" />
                  <span>{formError}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-ink-muted font-mono-tabular">
                  {items.length} {t('exercises_unit')}
                </div>
                <div className="flex items-center gap-2.5">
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
                    className="ferro-btn-primary px-5 py-2 text-sm disabled:opacity-50"
                  >
                    {saving ? t('saving') : t('tpl_save_btn')}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
