import React, { useMemo, useState } from 'react';
import { Check, Disc3, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { WeightUnit } from '../types/gym';
import { calculateBarbellPlates } from '../utils/calculators';
import { displayToKg, kgToDisplay } from '../utils/units';
import { NumericInput } from './NumericInput';

interface PlateCalculatorWidgetProps {
  initialWeightKg?: number;
  unit: WeightUnit;
  onApplyWeightKg?: (weightKg: number) => void;
}

export const PlateCalculatorWidget: React.FC<PlateCalculatorWidgetProps> = ({
  initialWeightKg = 60,
  unit,
  onApplyWeightKg,
}) => {
  const { t } = useI18n();
  const barPresets = unit === 'lb' ? [45, 35, 25, 15] : [20, 15, 10, 7.5];
  const [barWeight, setBarWeight] = useState<number>(unit === 'lb' ? 45 : 20);
  const [targetDisplay, setTargetDisplay] = useState<number>(() =>
    Math.max(unit === 'lb' ? 45 : 20, kgToDisplay(initialWeightKg || 60, unit))
  );

  const result = useMemo(
    () => calculateBarbellPlates(targetDisplay, barWeight, unit),
    [targetDisplay, barWeight, unit]
  );

  const expandedPlates = useMemo(() => {
    const list: { weight: number; color: string; heightRatio: number }[] = [];
    for (const spec of result.platesPerSide) {
      for (let i = 0; i < spec.count; i++) {
        list.push({ weight: spec.weight, color: spec.color, heightRatio: spec.heightRatio });
      }
    }
    return list;
  }, [result.platesPerSide]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-600 dark:text-ink-2">
            {t('plate_target_weight')} ({unit})
          </label>
          <NumericInput
            decimal
            min={0}
            max={unit === 'lb' ? 1200 : 550}
            fallback={barWeight}
            value={targetDisplay}
            onChange={setTargetDisplay}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-canvas border border-slate-300 dark:border-line rounded-lg font-mono-tabular text-base font-semibold text-slate-900 dark:text-ink focus:outline-none focus:border-amber-500"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-600 dark:text-ink-2">
            {t('plate_bar_weight')} ({unit})
          </label>
          <div className="flex items-center gap-1.5">
            {barPresets.map((bp) => (
              <button
                key={bp}
                type="button"
                onClick={() => setBarWeight(bp)}
                className={`flex-1 py-2 rounded-lg font-mono-tabular text-xs font-semibold border transition-colors ${
                  barWeight === bp
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-slate-100 dark:bg-canvas text-slate-700 dark:text-ink-2 border-slate-300 dark:border-line hover:border-amber-500/50'
                }`}
              >
                {bp}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Visual Barbell Sleeve Preview */}
      <div className="bg-slate-100 dark:bg-canvas border border-slate-200 dark:border-line rounded-xl p-4">
        <div className="flex items-center justify-center min-h-[112px] overflow-x-auto py-2">
          {/* Left Bar Shaft */}
          <div className="w-14 sm:w-20 h-3 bg-gradient-to-b from-slate-400 to-slate-600 rounded-l-sm shrink-0" />
          {/* Collar */}
          <div className="w-2.5 h-8 bg-slate-500 dark:bg-slate-400 rounded-xs shrink-0" />
          {/* Plates */}
          <div className="flex items-center gap-0.5 px-0.5 min-w-[110px] relative">
            {/* Inner sleeve behind plates */}
            <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-3.5 bg-gradient-to-b from-slate-300 to-slate-500 rounded-r-sm z-0" />
            {expandedPlates.length === 0 ? (
              <span className="relative z-10 text-[11px] font-mono text-slate-500 dark:text-ink-muted bg-slate-100/90 dark:bg-canvas/90 px-2 py-0.5 rounded ml-2">
                {t('plate_empty_bar')}
              </span>
            ) : (
              expandedPlates.map((p, idx) => {
                const pxHeight = Math.round(44 + p.heightRatio * 56);
                const isLight = p.color === '#E2E8F0' || p.color === '#EAB308';
                return (
                  <div
                    key={idx}
                    style={{ height: `${pxHeight}px`, backgroundColor: p.color }}
                    className={`relative z-10 w-6 sm:w-7 rounded-[3px] border border-black/30 flex items-center justify-center shadow-sm shrink-0`}
                    title={`${p.weight} ${unit}`}
                  >
                    <span
                      className={`text-[9px] font-mono-tabular font-bold -rotate-90 whitespace-nowrap ${
                        isLight ? 'text-slate-950' : 'text-white'
                      }`}
                    >
                      {p.weight}
                    </span>
                  </div>
                );
              })
            )}
          </div>
          {/* Sleeve end cap */}
          <div className="w-5 h-3.5 bg-gradient-to-b from-slate-300 to-slate-500 rounded-r-sm shrink-0" />
        </div>

        {/* Summary breakdown */}
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-line flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="text-slate-500 dark:text-ink-muted">{t('plate_per_side')}: </span>
            <span className="font-mono-tabular font-semibold text-slate-900 dark:text-ink">
              {result.platesPerSide.length > 0
                ? result.platesPerSide.map((p) => `${p.count}×${p.weight}`).join(' + ')
                : '0'}{' '}
              {unit}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-ink-muted">{t('plate_total_loaded')}: </span>
            <span className="font-mono-tabular font-bold text-amber-600 dark:text-amber-400">
              {result.achievableWeight} {unit}
            </span>
          </div>
        </div>

        {result.remainderPerSide > 0 && (
          <p className="mt-1.5 text-[11px] font-mono text-amber-600 dark:text-amber-300">
            {t('plate_remainder_note', { diff: `${(result.remainderPerSide * 2).toFixed(2)} ${unit}` })}
          </p>
        )}
      </div>

      {onApplyWeightKg && (
        <button
          type="button"
          onClick={() => onApplyWeightKg(displayToKg(result.achievableWeight, unit))}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors"
        >
          <Check className="w-4 h-4" />
          {t('plate_apply_btn')} ({result.achievableWeight} {unit})
        </button>
      )}
    </div>
  );
};

interface PlateCalculatorModalProps {
  open: boolean;
  initialWeightKg: number;
  unit: WeightUnit;
  onClose: () => void;
  onApplyWeightKg?: (weightKg: number) => void;
}

export const PlateCalculatorModal: React.FC<PlateCalculatorModalProps> = ({
  open,
  initialWeightKg,
  unit,
  onClose,
  onApplyWeightKg,
}) => {
  const { t } = useI18n();
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-surface border border-slate-200 dark:border-line-strong rounded-xl p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-line pb-3">
          <div className="flex items-center gap-2">
            <Disc3 className="w-5 h-5 text-amber-500" />
            <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-ink">
              {t('plate_title')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-ink-muted dark:hover:text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <PlateCalculatorWidget
          initialWeightKg={initialWeightKg}
          unit={unit}
          onApplyWeightKg={
            onApplyWeightKg
              ? (kg) => {
                  onApplyWeightKg(kg);
                  onClose();
                }
              : undefined
          }
        />
      </div>
    </div>
  );
};
