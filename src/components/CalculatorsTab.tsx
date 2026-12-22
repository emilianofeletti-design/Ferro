import React, { useMemo, useState } from 'react';
import { Calculator, Disc3, Gauge } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { WeightUnit } from '../types/gym';
import { computeOneRmBreakdown } from '../utils/calculators';
import { NumericInput } from './NumericInput';
import { PlateCalculatorWidget } from './PlateCalculatorModal';

interface CalculatorsTabProps {
  unit: WeightUnit;
}

const RIR_RPE_ROWS = [
  { rir: '0', rpe: '10.0', pct1rm: '~100%', note: { it: 'Cedimento muscolare', en: 'Muscular failure', es: 'Fallo muscular', fr: 'Échec musculaire' } },
  { rir: '0.5', rpe: '9.5', pct1rm: '~97%', note: { it: 'Forse +1 rip. parziale', en: 'Maybe +1 grindy rep', es: 'Quizá +1 rep al límite', fr: 'Peut-être +1 rep limite' } },
  { rir: '1', rpe: '9.0', pct1rm: '~94%', note: { it: '1 rip. pulita in riserva', en: '1 clean rep in reserve', es: '1 rep limpia en reserva', fr: '1 rep propre en réserve' } },
  { rir: '2', rpe: '8.0', pct1rm: '~89%', note: { it: 'Zona ipertrofia ottimale', en: 'Optimal hypertrophy zone', es: 'Zona óptima hipertrofia', fr: 'Zone hypertrophie optimale' } },
  { rir: '3', rpe: '7.0', pct1rm: '~85%', note: { it: 'Accumulo tecnico / forza', en: 'Technique / volume build', es: 'Acumulación técnica', fr: 'Accumulation technique' } },
  { rir: '4', rpe: '6.0', pct1rm: '~80%', note: { it: 'Scarico (Deload) / speed', en: 'Deload / speed work', es: 'Descarga / velocidad', fr: 'Décharge / vitesse' } },
];

export const CalculatorsTab: React.FC<CalculatorsTabProps> = ({ unit }) => {
  const { lang, t } = useI18n();
  const [weight, setWeight] = useState<number>(unit === 'lb' ? 185 : 80);
  const [reps, setReps] = useState<number>(6);

  const breakdown = useMemo(() => computeOneRmBreakdown(weight, reps), [weight, reps]);

  return (
    <div className="space-y-6">
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* 1RM & Percentage Load Calculator */}
        <div className="xl:col-span-6 bg-surface border border-line rounded-2xl ferro-panel p-5 space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-accent-text" />
              <h2 className="font-display text-2xl font-bold text-ink">
                {t('calc_1rm_title')}
              </h2>
            </div>
            <p className="text-xs text-ink-muted">{t('calc_1rm_desc')}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-ink-2">
                {t('calc_weight_label')} ({unit})
              </label>
              <NumericInput
                decimal
                min={0}
                max={unit === 'lb' ? 1320 : 600}
                fallback={0}
                value={weight}
                onChange={setWeight}
                className="ferro-input w-full px-3 py-2 rounded-xl font-mono-tabular text-base font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-ink-2">
                {t('calc_reps_label')} (1–20)
              </label>
              <NumericInput
                min={1}
                max={20}
                fallback={1}
                value={reps}
                onChange={setReps}
                className="ferro-input w-full px-3 py-2 rounded-xl font-mono-tabular text-base font-semibold"
              />
            </div>
          </div>

          {/* 3 Formula Cards + Average */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-surface-alt border border-accent/40 rounded-xl p-3">
              <div className="text-[10px] uppercase font-mono font-semibold text-accent-text">
                {t('calc_avg_1rm')}
              </div>
              <div className="font-mono-tabular text-xl font-bold text-ink mt-0.5">
                {breakdown.average} <span className="text-xs text-ink-muted">{unit}</span>
              </div>
            </div>
            <div className="bg-surface-alt border border-line rounded-xl p-3">
              <div className="text-[10px] uppercase font-mono text-ink-muted">Epley</div>
              <div className="font-mono-tabular text-lg font-semibold text-ink mt-0.5">
                {breakdown.epley}
              </div>
            </div>
            <div className="bg-surface-alt border border-line rounded-xl p-3">
              <div className="text-[10px] uppercase font-mono text-ink-muted">Brzycki</div>
              <div className="font-mono-tabular text-lg font-semibold text-ink mt-0.5">
                {breakdown.brzycki}
              </div>
            </div>
            <div className="bg-surface-alt border border-line rounded-xl p-3">
              <div className="text-[10px] uppercase font-mono text-ink-muted">Lombardi</div>
              <div className="font-mono-tabular text-lg font-semibold text-ink mt-0.5">
                {breakdown.lombardi}
              </div>
            </div>
          </div>

          {/* % Load Table */}
          {breakdown.percentages.length > 0 && (
            <div className="overflow-x-auto border border-line rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface-alt text-ink-muted">
                    <th className="py-2.5 px-3 font-semibold">{t('calc_pct_col')}</th>
                    <th className="py-2.5 px-3 font-semibold">{t('calc_load_col')}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{t('calc_reps_col')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono-tabular">
                  {breakdown.percentages.map((row) => (
                    <tr key={row.pct} className="hover:bg-elevated/50 transition-colors">
                      <td className="py-2 px-3 text-accent-text font-semibold">{row.pct}%</td>
                      <td className="py-2 px-3 text-ink font-semibold">
                        {row.load} {unit}
                      </td>
                      <td className="py-2 px-3 text-right text-ink-2">{row.estReps}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Visual Barbell Plate Calculator */}
        <div className="xl:col-span-6 bg-surface border border-line rounded-2xl ferro-panel p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Disc3 className="w-4 h-4 text-accent-text" />
            <h2 className="font-display text-2xl font-bold text-ink">
              {t('plate_title')}
            </h2>
          </div>
          <PlateCalculatorWidget initialWeightKg={100} unit={unit} />
        </div>
      </div>

      {/* RIR ↔ RPE Reference Matrix */}
      <div className="bg-surface border border-line rounded-2xl ferro-panel p-5 space-y-3.5">
        <div>
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-positive" />
            <h3 className="font-display text-2xl font-bold text-ink">
              {t('calc_rir_title')}
            </h3>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">{t('calc_rir_desc')}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {RIR_RPE_ROWS.map((row) => (
            <div
              key={row.rir}
              className="bg-surface-alt border border-line rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="font-mono-tabular text-xs font-bold text-ink">
                  RIR {row.rir} <span className="text-ink-muted">↔</span>{' '}
                  <span className="text-accent-text">RPE {row.rpe}</span>
                </div>
                <div className="text-[11px] text-ink-muted">
                  {row.note[lang] ?? row.note.it}
                </div>
              </div>
              <span className="font-mono-tabular text-[11px] font-semibold text-positive shrink-0">
                {row.pct1rm}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
