import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { MuscleGroup } from '../types/gym';
import type { MuscleRecoveryStatus, MuscleVolumeBreakdown } from '../utils/analytics';

export type BodyMapMode = 'filter' | 'volume' | 'recovery';

interface MuscleBodyMapProps {
  mode: BodyMapMode;
  selectedMuscle?: MuscleGroup | 'ALL' | null;
  onSelectMuscle?: (muscle: MuscleGroup | 'ALL') => void;
  exerciseCounts?: Partial<Record<MuscleGroup, number>>;
  volumeStats?: MuscleVolumeBreakdown[];
  recoveryStats?: MuscleRecoveryStatus[];
  compact?: boolean;
}

interface RegionDef {
  muscle: MuscleGroup;
  paths: string[];
}

const FRONT_REGIONS: RegionDef[] = [
  {
    muscle: 'Deltoidi Laterali',
    paths: [
      'M45,67 C37,71 33,81 35,95 L44,93 C45,83 47,74 51,69 Z',
      'M135,67 C143,71 147,81 145,95 L136,93 C135,83 133,74 129,69 Z',
    ],
  },
  {
    muscle: 'Deltoidi Anteriori',
    paths: [
      'M51,69 C47,75 45,84 46,93 L58,89 C60,81 61,74 59,68 Z',
      'M129,69 C133,75 135,84 134,93 L122,89 C120,81 119,74 121,68 Z',
    ],
  },
  {
    muscle: 'Petto',
    paths: [
      'M60,72 C70,69 82,71 88,76 L88,103 C77,106 64,104 56,96 C55,87 57,78 60,72 Z',
      'M120,72 C110,69 98,71 92,76 L92,103 C103,106 116,104 124,96 C125,87 123,78 120,72 Z',
    ],
  },
  {
    muscle: 'Bicipiti',
    paths: [
      'M37,96 L48,94 C50,108 49,122 44,132 L34,129 C34,117 35,106 37,96 Z',
      'M143,96 L132,94 C130,108 131,122 136,132 L146,129 C146,117 145,106 143,96 Z',
    ],
  },
  {
    muscle: 'Addome & Core',
    paths: [
      'M69,106 L111,106 L108,162 C99,167 81,167 72,162 Z',
    ],
  },
  {
    muscle: 'Quadricipiti',
    paths: [
      'M58,172 C69,169 81,171 87,178 L83,248 C74,251 64,249 58,242 C54,218 55,193 58,172 Z',
      'M122,172 C111,169 99,171 93,178 L97,248 C106,251 116,249 122,242 C126,218 125,193 122,172 Z',
    ],
  },
  {
    muscle: 'Polpacci',
    paths: [
      'M61,259 L74,260 C75,277 73,295 69,308 L61,306 C58,292 58,274 61,259 Z',
      'M119,259 L106,260 C105,277 107,295 111,308 L119,306 C122,292 122,274 119,259 Z',
    ],
  },
];

const BACK_REGIONS: RegionDef[] = [
  {
    muscle: 'Centro Schiena & Trapezio',
    paths: [
      'M74,56 L106,56 L120,69 L111,108 L90,126 L69,108 L60,69 Z',
    ],
  },
  {
    muscle: 'Deltoidi Posteriori',
    paths: [
      'M51,68 L61,72 L58,92 L46,90 C46,81 48,73 51,68 Z',
      'M129,68 L119,72 L122,92 L134,90 C134,81 132,73 129,68 Z',
    ],
  },
  {
    muscle: 'Deltoidi Laterali',
    paths: [
      'M44,68 C37,72 34,82 36,94 L45,91 C45,82 47,74 50,69 Z',
      'M136,68 C143,72 146,82 144,94 L135,91 C135,82 133,74 130,69 Z',
    ],
  },
  {
    muscle: 'Dorsali',
    paths: [
      'M57,94 L71,108 L85,127 L83,152 L66,144 C59,129 56,111 57,94 Z',
      'M123,94 L109,108 L95,127 L97,152 L114,144 C121,129 124,111 123,94 Z',
    ],
  },
  {
    muscle: 'Tricipiti',
    paths: [
      'M37,95 L49,94 C50,109 48,123 43,133 L34,130 C34,118 35,107 37,95 Z',
      'M143,95 L131,94 C130,109 132,123 137,133 L146,130 C146,118 145,107 143,95 Z',
    ],
  },
  {
    muscle: 'Glutei',
    paths: [
      'M62,158 C72,154 84,157 89,165 L89,193 C77,198 63,195 57,185 C56,175 58,165 62,158 Z',
      'M118,158 C108,154 96,157 91,165 L91,193 C103,198 117,195 123,185 C124,175 122,165 118,158 Z',
    ],
  },
  {
    muscle: 'Femorali',
    paths: [
      'M58,195 C69,198 81,197 87,194 L83,247 C74,250 64,248 59,241 C56,226 56,210 58,195 Z',
      'M122,195 C111,198 99,197 93,194 L97,247 C106,250 116,248 121,241 C124,226 124,210 122,195 Z',
    ],
  },
  {
    muscle: 'Polpacci',
    paths: [
      'M60,256 C67,254 75,256 79,262 C80,280 76,297 70,310 L62,308 C57,294 56,274 60,256 Z',
      'M120,256 C113,254 105,256 101,262 C100,280 104,297 110,310 L118,308 C123,294 124,274 120,256 Z',
    ],
  },
];

export const MuscleBodyMap: React.FC<MuscleBodyMapProps> = ({
  mode,
  selectedMuscle = 'ALL',
  onSelectMuscle,
  exerciseCounts,
  volumeStats,
  recoveryStats,
  compact = false,
}) => {
  const { t, tm, tZone } = useI18n();
  const [hoveredMuscle, setHoveredMuscle] = useState<MuscleGroup | null>(null);

  const volumeByMuscle = new Map<MuscleGroup, MuscleVolumeBreakdown>(
    (volumeStats ?? []).map((v) => [v.muscle, v])
  );
  const recoveryByMuscle = new Map<MuscleGroup, MuscleRecoveryStatus>(
    (recoveryStats ?? []).map((r) => [r.muscle, r])
  );

  const activeInspect: MuscleGroup | null =
    hoveredMuscle ?? (selectedMuscle && selectedMuscle !== 'ALL' ? selectedMuscle : null);

  const getRegionColor = (muscle: MuscleGroup): { fill: string; opacity: number; stroke: string } => {
    const isSelected = selectedMuscle === muscle;
    const isHovered = hoveredMuscle === muscle;

    if (mode === 'volume') {
      const stat = volumeByMuscle.get(muscle);
      const zone = stat?.zone ?? 'sotto_mev';
      const base =
        zone === 'oltre_mrv'
          ? '#F43F5E'
          : zone === 'alto_mav'
            ? '#F59E0B'
            : zone === 'ottimale'
              ? '#10B981'
              : stat && stat.totalEffectiveSets > 0
                ? '#38BDF8'
                : '#64748B';
      return {
        fill: base,
        opacity: isSelected || isHovered ? 0.95 : stat && stat.totalEffectiveSets > 0 ? 0.72 : 0.28,
        stroke: isSelected ? '#FFFFFF' : base,
      };
    }

    if (mode === 'recovery') {
      const rec = recoveryByMuscle.get(muscle);
      const pct = rec?.readinessPct ?? 100;
      const base =
        pct >= 85 ? '#10B981' : pct >= 60 ? '#F59E0B' : '#F43F5E';
      return {
        fill: base,
        opacity: isSelected || isHovered ? 0.95 : rec?.hoursSinceLastTrained == null ? 0.28 : 0.72,
        stroke: isSelected ? '#FFFFFF' : base,
      };
    }

    // Filter mode
    const count = exerciseCounts?.[muscle] ?? 0;
    if (isSelected) {
      return { fill: '#10B981', opacity: 0.92, stroke: '#6EE7B7' };
    }
    if (isHovered) {
      return { fill: '#10B981', opacity: 0.58, stroke: '#34D399' };
    }
    return {
      fill: count > 0 ? '#64748B' : '#475569',
      opacity: count > 0 ? 0.36 : 0.16,
      stroke: 'rgba(148,163,184,0.45)',
    };
  };

  const handleClick = (muscle: MuscleGroup) => {
    if (!onSelectMuscle) return;
    if (selectedMuscle === muscle) {
      onSelectMuscle('ALL');
    } else {
      onSelectMuscle(muscle);
    }
  };

  const renderFigure = (side: 'front' | 'back') => {
    const regions = side === 'front' ? FRONT_REGIONS : BACK_REGIONS;
    return (
      <div className="flex flex-col items-center">
        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-500 dark:text-ink-muted mb-1.5">
          {side === 'front' ? t('bm_front') : t('bm_back')}
        </span>
        <svg
          viewBox="0 0 180 335"
          className={compact ? 'w-32 sm:w-36 h-auto select-none' : 'w-36 sm:w-44 h-auto select-none'}
          role="img"
          aria-label={side === 'front' ? t('bm_front') : t('bm_back')}
        >
          {/* Base anatomical body contour */}
          <g className="fill-slate-200/80 dark:fill-[#1A2332] stroke-slate-300 dark:stroke-slate-700/80" strokeWidth="1.2">
            {/* Head */}
            <ellipse cx="90" cy="27" rx="14" ry="18" />
            {/* Neck */}
            <path d="M81,43 L99,43 L102,57 L78,57 Z" />
            {/* Torso */}
            <path d="M51,64 C66,57 114,57 129,64 L135,94 L122,163 L125,180 L118,248 L119,312 L106,314 L101,252 L93,188 L87,188 L79,252 L74,314 L61,312 L62,248 L55,180 L58,163 L45,94 Z" />
            {/* Arms + forearms */}
            <path d="M46,68 C36,74 32,87 33,104 L28,162 L23,182 L32,184 L39,161 L47,128 L50,94 Z" />
            <path d="M134,68 C144,74 148,87 147,104 L152,162 L157,182 L148,184 L141,161 L133,128 L130,94 Z" />
            {/* Feet */}
            <ellipse cx="67" cy="321" rx="9" ry="5" />
            <ellipse cx="113" cy="321" rx="9" ry="5" />
          </g>

          {/* Interactive Muscle Regions */}
          {regions.map((reg) => {
            const style = getRegionColor(reg.muscle);
            return (
              <g
                key={`${side}_${reg.muscle}`}
                onClick={() => handleClick(reg.muscle)}
                onMouseEnter={() => setHoveredMuscle(reg.muscle)}
                onMouseLeave={() => setHoveredMuscle(null)}
                className="cursor-pointer transition-all duration-150"
              >
                <title>{tm(reg.muscle)}</title>
                {reg.paths.map((d, idx) => (
                  <path
                    key={idx}
                    d={d}
                    fill={style.fill}
                    fillOpacity={style.opacity}
                    stroke={style.stroke}
                    strokeWidth={selectedMuscle === reg.muscle ? 1.8 : 0.9}
                    strokeLinejoin="round"
                  />
                ))}
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  const inspectVol = activeInspect ? volumeByMuscle.get(activeInspect) : undefined;
  const inspectRec = activeInspect ? recoveryByMuscle.get(activeInspect) : undefined;
  const inspectCount = activeInspect ? (exerciseCounts?.[activeInspect] ?? 0) : 0;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:gap-6 items-center justify-items-center py-1">
        {renderFigure('front')}
        {renderFigure('back')}
      </div>

      {/* Live readout / legend bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200 dark:border-line">
        <div className="min-w-0">
          {activeInspect ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-900 dark:text-ink">
                {tm(activeInspect)}
              </span>
              {mode === 'filter' && (
                <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                  {t('bm_exercises_count', { n: inspectCount })}
                </span>
              )}
              {mode === 'volume' && inspectVol && (
                <span className="font-mono text-[11px] text-slate-600 dark:text-ink-2">
                  {t('bm_sets_wk', { n: inspectVol.totalEffectiveSets.toFixed(1) })} · {tZone(inspectVol.zone)} (MEV {inspectVol.mev} / MAV {inspectVol.mav} / MRV {inspectVol.mrv})
                </span>
              )}
              {mode === 'recovery' && inspectRec && (
                <span className="font-mono text-[11px] text-slate-600 dark:text-ink-2">
                  {t('bm_readiness_pct', { pct: inspectRec.readinessPct })}
                  {inspectRec.hoursSinceLastTrained !== null
                    ? ` · ${Math.round(inspectRec.hoursSinceLastTrained)}h`
                    : ''}
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-ink-muted">{t('bm_tap_hint')}</p>
          )}
        </div>

        <div className="flex items-center gap-3 text-[10px] font-mono">
          {mode === 'volume' && (
            <div className="flex items-center gap-2 text-slate-500 dark:text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-sky-400" /> MEV-
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-emerald-500" /> MAV
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-amber-500" /> MRV
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-rose-500" /> +MRV
              </span>
            </div>
          )}
          {mode === 'recovery' && (
            <div className="flex items-center gap-2 text-slate-500 dark:text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-emerald-500" /> ≥85%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-amber-500" /> 60-84%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-rose-500" /> &lt;60%
              </span>
            </div>
          )}
          {onSelectMuscle && selectedMuscle && selectedMuscle !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSelectMuscle('ALL')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-line-strong text-slate-700 dark:text-ink hover:border-emerald-500/50 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              {t('bm_all_muscles')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
