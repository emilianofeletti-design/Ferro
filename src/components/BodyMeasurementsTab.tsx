import React, { useMemo, useState } from 'react';
import { Award, Plus, Scale, Trash2 } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../i18n/I18nContext';
import type { BodyMeasurement, WeightUnit, WorkoutSession } from '../types/gym';
import { computeRelativeStrength, type RelativeStrengthLift } from '../utils/calculators';
import { displayToKg, formatWeight, kgToDisplay } from '../utils/units';
import { NumericInput } from './NumericInput';

interface BodyMeasurementsTabProps {
  measurements: BodyMeasurement[];
  workouts: WorkoutSession[];
  profileBodyweightKg: number;
  unit: WeightUnit;
  onSaveMeasurement: (data: Omit<BodyMeasurement, 'id'>) => Promise<void>;
  onDeleteMeasurement: (id: string) => Promise<void>;
}

type TrendMetric = 'weight' | 'bodyFatPct' | 'waistCm' | 'chestCm' | 'armCm' | 'thighCm';

const LIFT_LABELS: Record<RelativeStrengthLift['key'], Record<string, string>> = {
  bench: { it: 'Panca Piana', en: 'Bench Press', es: 'Press de Banca', fr: 'Développé Couché' },
  squat: { it: 'Back Squat', en: 'Back Squat', es: 'Sentadilla', fr: 'Squat' },
  deadlift: { it: 'Stacco da Terra', en: 'Deadlift', es: 'Peso Muerto', fr: 'Soulevé de Terre' },
  ohp: { it: 'Military Press', en: 'Overhead Press', es: 'Press Militar', fr: 'Développé Militaire' },
};

const TIER_STYLES: Record<RelativeStrengthLift['tier'], string> = {
  novice: 'bg-slate-500/15 text-ink-2 border-slate-500/30',
  intermediate: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  advanced: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  elite: 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/40',
};

export const BodyMeasurementsTab: React.FC<BodyMeasurementsTabProps> = ({
  measurements,
  workouts,
  profileBodyweightKg,
  unit,
  onSaveMeasurement,
  onDeleteMeasurement,
}) => {
  const { lang, locale, t } = useI18n();
  const [formOpen, setFormOpen] = useState(() => measurements.length === 0);
  const [saving, setSaving] = useState(false);
  const [metric, setMetric] = useState<TrendMetric>('weight');

  const todayIso = new Date().toISOString().slice(0, 10);
  const [dateIso, setDateIso] = useState(todayIso);
  const [weightDisplay, setWeightDisplay] = useState<number>(() =>
    kgToDisplay(measurements[0]?.weightKg ?? profileBodyweightKg ?? 75, unit)
  );
  const [bodyFatPct, setBodyFatPct] = useState<number>(0);
  const [waistCm, setWaistCm] = useState<number>(0);
  const [chestCm, setChestCm] = useState<number>(0);
  const [armCm, setArmCm] = useState<number>(0);
  const [thighCm, setThighCm] = useState<number>(0);
  const [notes, setNotes] = useState('');

  const sortedDesc = useMemo(
    () => [...measurements].sort((a, b) => b.dateIso.localeCompare(a.dateIso)),
    [measurements]
  );

  const currentBwKg = sortedDesc[0]?.weightKg ?? profileBodyweightKg ?? 75;

  const relativeStrength = useMemo(
    () => computeRelativeStrength(workouts, currentBwKg),
    [workouts, currentBwKg]
  );

  const chartData = useMemo(() => {
    const asc = [...sortedDesc].reverse();
    return asc
      .map((m) => {
        const dt = new Date(`${m.dateIso}T12:00:00`);
        const label = Number.isNaN(dt.getTime())
          ? m.dateIso
          : dt.toLocaleDateString(locale, { day: '2-digit', month: 'short' });
        const value =
          metric === 'weight'
            ? m.weightKg !== undefined
              ? kgToDisplay(m.weightKg, unit)
              : null
            : m[metric] ?? null;
        return { dateLabel: label, value };
      })
      .filter((pt) => pt.value !== null && pt.value > 0);
  }, [sortedDesc, metric, unit, locale]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveMeasurement({
        dateIso: dateIso || todayIso,
        weightKg: weightDisplay > 0 ? displayToKg(weightDisplay, unit) : undefined,
        bodyFatPct: bodyFatPct > 0 ? bodyFatPct : undefined,
        waistCm: waistCm > 0 ? waistCm : undefined,
        chestCm: chestCm > 0 ? chestCm : undefined,
        armCm: armCm > 0 ? armCm : undefined,
        thighCm: thighCm > 0 ? thighCm : undefined,
        notes: notes.trim(),
      });
      setBodyFatPct(0);
      setWaistCm(0);
      setChestCm(0);
      setArmCm(0);
      setThighCm(0);
      setNotes('');
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const tierLabel = (tier: RelativeStrengthLift['tier']) => {
    if (tier === 'elite') return t('tier_elite');
    if (tier === 'advanced') return t('tier_advanced');
    if (tier === 'intermediate') return t('tier_intermediate');
    return t('tier_novice');
  };

  const metricUnit = metric === 'weight' ? unit : metric === 'bodyFatPct' ? '%' : 'cm';

  return (
    <div className="space-y-6">
      {/* Header + Add Trigger */}
      <div className="bg-surface border border-line rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-2xl font-bold text-ink">{t('body_title')}</h2>
          </div>
          <p className="text-xs text-ink-muted">{t('body_subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {t('body_add_btn')}
        </button>
      </div>

      {/* Add Measurement Form */}
      {formOpen && (
        <form
          noValidate
          onSubmit={handleSubmit}
          className="bg-surface border border-amber-500/30 rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="space-y-1">
              <label className="text-ink-2 font-medium block">{t('body_date')}</label>
              <input
                type="date"
                value={dateIso}
                onChange={(e) => setDateIso(e.target.value)}
                className="w-full px-2.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-ink focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-2 font-medium block">
                {t('body_weight')} ({unit})
              </label>
              <NumericInput
                decimal
                min={0}
                max={unit === 'lb' ? 660 : 300}
                fallback={0}
                value={weightDisplay}
                onChange={setWeightDisplay}
                className="w-full px-2.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-ink focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-2 font-medium block">{t('body_bf')}</label>
              <NumericInput
                decimal
                min={0}
                max={65}
                fallback={0}
                value={bodyFatPct}
                onChange={setBodyFatPct}
                className="w-full px-2.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-ink focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-2 font-medium block">{t('body_waist')}</label>
              <NumericInput
                decimal
                min={0}
                max={200}
                fallback={0}
                value={waistCm}
                onChange={setWaistCm}
                className="w-full px-2.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-ink focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-2 font-medium block">{t('body_chest')}</label>
              <NumericInput
                decimal
                min={0}
                max={200}
                fallback={0}
                value={chestCm}
                onChange={setChestCm}
                className="w-full px-2.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-ink focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-2 font-medium block">{t('body_arm')}</label>
              <NumericInput
                decimal
                min={0}
                max={100}
                fallback={0}
                value={armCm}
                onChange={setArmCm}
                className="w-full px-2.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-ink focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-2 font-medium block">{t('body_thigh')}</label>
              <NumericInput
                decimal
                min={0}
                max={120}
                fallback={0}
                value={thighCm}
                onChange={setThighCm}
                className="w-full px-2.5 py-2 bg-canvas border border-line rounded-lg font-mono-tabular text-ink focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-2 font-medium block">{t('body_notes')}</label>
              <input
                type="text"
                maxLength={140}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-2.5 py-2 bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-3.5 py-1.5 text-xs text-ink-muted hover:text-ink"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors disabled:opacity-60"
            >
              {saving ? t('saving') : t('body_save_btn')}
            </button>
          </div>
        </form>
      )}

      {/* Relative Strength Ratios (e1RM / Bodyweight) */}
      <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-400" />
            <h3 className="font-display text-2xl font-bold text-ink">
              {t('body_rel_strength_title')}
            </h3>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            {t('body_rel_strength_desc', { bw: formatWeight(currentBwKg, unit) })}
          </p>
        </div>

        {relativeStrength.every((l) => l.bestE1RMKg === 0) ? (
          <div className="p-6 text-center text-xs text-ink-muted border border-dashed border-line rounded-lg">
            {t('body_rel_no_data')}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {relativeStrength.map((lift) => {
              const pctBar = Math.min(100, Math.round((lift.ratio / 2.2) * 100));
              return (
                <div
                  key={lift.key}
                  className="bg-canvas border border-line rounded-lg p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      {LIFT_LABELS[lift.key][lang] ?? LIFT_LABELS[lift.key].it}
                    </span>
                    {lift.bestE1RMKg > 0 && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${TIER_STYLES[lift.tier]}`}
                      >
                        {tierLabel(lift.tier)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-mono-tabular text-2xl font-bold text-amber-400">
                      {lift.ratio > 0 ? `${lift.ratio.toFixed(2)}×` : '—'}
                    </span>
                    <span className="font-mono-tabular text-xs text-ink-muted">
                      {lift.bestE1RMKg > 0 ? formatWeight(lift.bestE1RMKg, unit) : '—'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-elevated overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${pctBar}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Trend Chart */}
      <div className="bg-surface border border-line rounded-2xl ferro-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-2xl font-bold text-ink">{t('body_trend_title')}</h3>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                ['weight', `${t('body_weight')} (${unit})`],
                ['bodyFatPct', t('body_bf')],
                ['waistCm', t('body_waist')],
                ['chestCm', t('body_chest')],
                ['armCm', t('body_arm')],
                ['thighCm', t('body_thigh')],
              ] as [TrendMetric, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMetric(k)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  metric === k
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-canvas text-ink-muted hover:text-ink border border-line'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {chartData.length < 2 ? (
          <div className="h-44 flex items-center justify-center text-xs text-ink-muted border border-dashed border-line rounded-lg p-6 text-center">
            {t('body_empty')}
          </div>
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ferro-chart-grid)" />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: 'var(--ferro-chart-tick)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => [`${v ?? ''} ${metricUnit}`, '']}
                  contentStyle={{
                    backgroundColor: 'var(--ferro-chart-tooltip-bg)',
                    border: '1px solid var(--ferro-chart-tooltip-border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--ferro-ink)',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#F59E0B' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Measurements Log Table */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        {sortedDesc.length === 0 ? (
          <div className="p-8 text-center text-xs text-ink-muted">{t('body_empty')}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th className="py-3 px-4">{t('body_date')}</th>
                  <th className="py-3 px-3">{t('body_weight')}</th>
                  <th className="py-3 px-3">BF%</th>
                  <th className="py-3 px-3">{t('body_waist')}</th>
                  <th className="py-3 px-3">{t('body_chest')}</th>
                  <th className="py-3 px-3">{t('body_arm')}</th>
                  <th className="py-3 px-3">{t('body_thigh')}</th>
                  <th className="py-3 px-4 text-right">{t('delete')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono-tabular">
                {sortedDesc.map((m) => (
                  <tr key={m.id} className="hover:bg-elevated/60">
                    <td className="py-2.5 px-4 text-ink">{m.dateIso}</td>
                    <td className="py-2.5 px-3 text-amber-400 font-semibold">
                      {m.weightKg !== undefined ? formatWeight(m.weightKg, unit) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-ink-2">
                      {m.bodyFatPct !== undefined ? `${m.bodyFatPct}%` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-ink-2">
                      {m.waistCm !== undefined ? `${m.waistCm}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-ink-2">
                      {m.chestCm !== undefined ? `${m.chestCm}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-ink-2">
                      {m.armCm !== undefined ? `${m.armCm}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-ink-2">
                      {m.thighCm !== undefined ? `${m.thighCm}` : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteMeasurement(m.id)}
                        aria-label={t('delete')}
                        className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
