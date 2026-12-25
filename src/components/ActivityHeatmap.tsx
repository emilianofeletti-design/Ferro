import React, { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { WeightUnit, WorkoutSession } from '../types/gym';
import {
  buildActivityHeatmap,
  computeWorkoutStreak,
  type HeatmapDay,
} from '../utils/calculators';
import { formatTonnage } from '../utils/units';

interface ActivityHeatmapProps {
  workouts: WorkoutSession[];
  unit: WeightUnit;
  weeksCount?: number;
}

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-surface-alt border-line',
  1: 'bg-emerald-500/20 border-emerald-500/30',
  2: 'bg-emerald-500/45 border-emerald-500/50',
  3: 'bg-emerald-500/75 border-emerald-500/80',
  4: 'bg-emerald-500 dark:bg-emerald-400 border-emerald-600 dark:border-emerald-300',
};

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({
  workouts,
  unit,
  weeksCount = 16,
}) => {
  const { locale, t, tDay } = useI18n();
  const [selectedCell, setSelectedCell] = useState<HeatmapDay | null>(null);

  const columns = useMemo(
    () => buildActivityHeatmap(workouts, weeksCount),
    [workouts, weeksCount]
  );
  const streak = useMemo(() => computeWorkoutStreak(workouts), [workouts]);

  const monthMarkers = useMemo(() => {
    const labels: { colIdx: number; label: string }[] = [];
    let lastMonth = -1;
    columns.forEach((col, idx) => {
      const m = col[0].date.getMonth();
      if (m !== lastMonth) {
        labels.push({
          colIdx: idx,
          label: col[0].date.toLocaleDateString(locale, { month: 'short' }),
        });
        lastMonth = m;
      }
    });
    return labels;
  }, [columns, locale]);

  const formatCellSummary = (cell: HeatmapDay): string => {
    const dateLabel = cell.date.toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    if (cell.sessionsCount === 0) {
      return `${dateLabel} · ${t('dash_heatmap_empty')}`;
    }
    return t('dash_heatmap_cell', {
      date: dateLabel,
      sessions: cell.sessionsCount,
      sets: cell.workingSets,
      tonnage: formatTonnage(cell.tonnageKg, unit, locale),
    });
  };

  return (
    <div className="bg-surface border border-line rounded-2xl ferro-panel p-5 sm:p-6 h-full flex flex-col justify-between gap-5">
      {/* Header + Streak Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-positive shrink-0" />
            <h2 className="font-display text-2xl font-bold text-ink leading-tight">
              {t('dash_heatmap_title')}
            </h2>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">{t('dash_streak_title')}</p>
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-3 sm:gap-5 text-xs pt-3 sm:pt-0 border-t sm:border-t-0 border-line">
          <div className="min-w-0">
            <div className="font-display text-2xl font-bold text-positive tabular-nums leading-none">
              {streak.currentWeekStreak}
            </div>
            <div className="text-[11px] text-ink-muted mt-0.5 truncate">{t('dash_streak_weeks')}</div>
          </div>
          <div className="hidden sm:block h-7 w-px bg-line" />
          <div className="min-w-0 border-l sm:border-l-0 border-line pl-3 sm:pl-0">
            <div className="font-display text-2xl font-bold text-ink tabular-nums leading-none">
              {streak.bestWeekStreak}
            </div>
            <div className="text-[11px] text-ink-muted mt-0.5 truncate">{t('dash_streak_best')}</div>
          </div>
          <div className="hidden sm:block h-7 w-px bg-line" />
          <div className="min-w-0 border-l sm:border-l-0 border-line pl-3 sm:pl-0">
            <div className="font-display text-2xl font-bold text-accent-text tabular-nums leading-none">
              {streak.activeDaysLast30}
            </div>
            <div className="text-[11px] text-ink-muted mt-0.5 truncate">{t('dash_streak_days30')}</div>
          </div>
        </div>
      </div>

      {/* Heatmap Matrix */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex flex-col gap-1.5 min-w-max">
          {/* Month labels row */}
          <div className="flex items-center gap-1.5 pl-6 text-[10px] font-mono text-ink-muted h-4 relative">
            {columns.map((_, colIdx) => {
              const marker = monthMarkers.find((m) => m.colIdx === colIdx);
              return (
                <div key={colIdx} className="w-3.5 sm:w-4 text-left overflow-visible whitespace-nowrap">
                  {marker ? marker.label : ''}
                </div>
              );
            })}
          </div>

          <div className="flex items-start gap-1.5">
            {/* Weekday initials */}
            <div className="flex flex-col gap-1.5 pr-1 text-[9.5px] font-mono text-ink-muted w-5">
              {[0, 1, 2, 3, 4, 5, 6].map((dayIdx) => (
                <div key={dayIdx} className="h-3.5 sm:h-4 flex items-center">
                  {dayIdx % 2 === 0 ? tDay(dayIdx).slice(0, 1) : ''}
                </div>
              ))}
            </div>

            {/* 16 Week Columns */}
            {columns.map((col, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-1.5">
                {col.map((cell) => {
                  const isSelected = selectedCell?.dateKey === cell.dateKey;
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onMouseEnter={() => setSelectedCell(cell)}
                      onClick={() => setSelectedCell(cell)}
                      title={formatCellSummary(cell)}
                      aria-label={formatCellSummary(cell)}
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] border transition-transform cursor-pointer ${
                        LEVEL_CLASSES[cell.level]
                      } ${isSelected ? 'ring-2 ring-accent scale-110' : ''}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer readout + intensity legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line text-xs">
        <div className="font-mono-tabular text-[11px] text-ink-2 truncate">
          {selectedCell ? formatCellSummary(selectedCell) : t('dash_heatmap_empty')}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-ink-muted shrink-0">
          <span>{t('dash_heatmap_less')}</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={`w-2.5 h-2.5 rounded-[3px] border ${LEVEL_CLASSES[lvl]}`}
            />
          ))}
          <span>{t('dash_heatmap_more')}</span>
        </div>
      </div>
    </div>
  );
};
