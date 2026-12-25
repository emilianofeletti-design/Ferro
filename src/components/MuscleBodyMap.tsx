import React, { useId, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { MuscleGroup } from '../types/gym';
import type { MuscleRecoveryStatus, MuscleVolumeBreakdown } from '../utils/analytics';
import frontAnatomyImg from '../assets/images/anatomy_muscle_front_1797936321763.jpg';
import backAnatomyImg from '../assets/images/anatomy_muscle_back_1797936321050.jpg';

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

/**
 * Mirrors an SVG path horizontally across the exact x=200 symmetry axis
 * of our 400x600 orthographic anatomical plates.
 */
function mirrorX200(d: string): string {
  return d.replace(
    /(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g,
    (_, x: string, y: string) => `${(400 - parseFloat(x)).toFixed(1)},${y}`
  );
}

function bilateral(leftPath: string): string[] {
  return [leftPath, mirrorX200(leftPath)];
}

/**
 * Precision-traced anatomical muscle belly polygons aligned to the 400x600
 * orthographic front ecorché plate (symmetry axis x = 200).
 */
const FRONT_REGIONS: RegionDef[] = [
  {
    muscle: 'Centro Schiena & Trapezio',
    paths: bilateral(
      'M 150,113 C 163,108 173,103 179,97 L 181,111 C 171,114 160,115 150,113 Z'
    ),
  },
  {
    muscle: 'Deltoidi Laterali',
    paths: bilateral(
      'M 147,114 C 132,115 121,123 118,139 C 116,152 118,166 123,174 C 127,164 131,152 135,138 C 139,126 144,119 147,114 Z'
    ),
  },
  {
    muscle: 'Deltoidi Anteriori',
    paths: bilateral(
      'M 147,114 C 154,114 161,115 166,118 C 158,127 149,140 142,152 C 136,161 129,169 123,174 C 127,164 131,152 135,138 C 139,126 144,119 147,114 Z'
    ),
  },
  {
    muscle: 'Petto',
    paths: bilateral(
      'M 196,125 C 185,121 174,118 166,118 C 157,128 148,141 143,153 C 143,163 149,174 162,179 C 176,183 190,179 196,170 Z'
    ),
  },
  {
    muscle: 'Dorsali',
    paths: bilateral(
      'M 144,162 C 145,176 147,196 151,210 C 154,202 155,188 153,176 C 149,171 146,166 144,162 Z'
    ),
  },
  {
    muscle: 'Bicipiti',
    paths: bilateral(
      'M 142,154 C 136,162 129,169 123,174 C 116,186 112,200 111,214 C 113,221 124,224 132,218 C 139,202 144,182 144,162 Z'
    ),
  },
  {
    muscle: 'Addome & Core',
    paths: [
      'M 176,181 C 185,179 193,176 200,174 C 207,176 215,179 224,181 C 228,200 227,224 224,244 C 221,264 214,284 205,297 C 202,300 198,300 195,297 C 186,284 179,264 176,244 C 173,224 172,200 176,181 Z',
      ...bilateral(
        'M 152,175 C 160,180 168,181 175,181 C 172,202 172,226 175,246 C 178,263 184,280 191,292 C 179,282 165,268 156,256 C 154,240 154,224 152,206 C 150,194 149,183 152,175 Z'
      ),
    ],
  },
  {
    muscle: 'Quadricipiti',
    paths: bilateral(
      'M 153,268 C 164,278 176,291 186,306 C 193,320 195,334 193,352 C 191,372 187,390 183,404 C 178,412 171,412 166,403 C 161,401 156,403 153,406 C 146,386 140,360 140,334 C 140,309 145,285 153,268 Z'
    ),
  },
  {
    muscle: 'Polpacci',
    paths: bilateral(
      'M 151,436 C 159,440 169,440 177,436 C 183,450 185,468 183,486 C 180,504 173,520 169,530 L 159,530 C 154,516 147,494 145,472 C 144,458 147,446 151,436 Z'
    ),
  },
];

/**
 * Precision-traced anatomical muscle belly polygons aligned to the 400x600
 * orthographic rear ecorché plate (symmetry axis x = 200).
 */
const BACK_REGIONS: RegionDef[] = [
  {
    muscle: 'Centro Schiena & Trapezio',
    paths: [
      'M 186,86 C 193,88 207,88 214,86 C 224,99 238,108 256,114 C 244,121 236,128 232,142 C 226,164 214,192 200,214 C 186,192 174,164 168,142 C 164,128 156,121 144,114 C 162,108 176,99 186,86 Z',
      ...bilateral(
        'M 145,132 C 154,128 161,130 167,136 C 171,148 174,160 177,171 C 165,172 153,170 144,164 C 143,152 143,142 145,132 Z'
      ),
    ],
  },
  {
    muscle: 'Deltoidi Laterali',
    paths: bilateral(
      'M 144,114 C 130,115 119,124 116,140 C 114,151 115,159 118,164 C 122,155 127,143 133,131 C 137,123 141,118 144,114 Z'
    ),
  },
  {
    muscle: 'Deltoidi Posteriori',
    paths: bilateral(
      'M 144,114 C 152,118 158,123 162,129 C 154,133 145,140 137,150 C 131,156 125,161 119,163 C 123,154 127,143 133,131 C 137,123 141,118 144,114 Z'
    ),
  },
  {
    muscle: 'Dorsali',
    paths: bilateral(
      'M 144,165 C 155,171 167,173 178,172 C 185,186 192,202 197,215 C 187,228 174,244 162,255 C 158,255 155,253 154,249 C 155,231 152,210 146,192 C 143,181 143,172 144,165 Z'
    ),
  },
  {
    muscle: 'Tricipiti',
    paths: bilateral(
      'M 140,149 C 133,156 125,162 118,165 C 111,179 107,196 107,212 C 109,224 117,229 125,222 C 135,204 142,184 143,164 Z'
    ),
  },
  {
    muscle: 'Glutei',
    paths: bilateral(
      'M 156,258 C 170,261 186,271 198,286 L 198,323 C 188,332 169,334 157,324 C 149,314 148,294 151,274 C 152,266 154,261 156,258 Z'
    ),
  },
  {
    muscle: 'Femorali',
    paths: bilateral(
      'M 152,316 C 162,330 180,334 196,327 C 195,352 192,380 185,406 C 183,414 180,421 177,424 C 171,419 163,418 155,425 C 148,402 143,372 143,344 C 144,332 148,322 152,316 Z'
    ),
  },
  {
    muscle: 'Polpacci',
    paths: bilateral(
      'M 155,427 C 163,421 172,421 178,427 C 185,444 186,468 183,489 C 179,506 173,521 169,534 L 161,534 C 157,518 149,502 146,482 C 145,462 148,442 155,427 Z'
    ),
  },
];

interface RegionStyle {
  color: string;
  tintOpacity: number;
  glowOpacity: number;
  stroke: string;
  strokeOpacity: number;
  strokeWidth: number;
  emphasized: boolean;
}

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
  const uid = useId().replace(/:/g, '');
  const [hoveredMuscle, setHoveredMuscle] = useState<MuscleGroup | null>(null);
  const [imgFailed, setImgFailed] = useState<{ front: boolean; back: boolean }>({
    front: false,
    back: false,
  });

  const volumeByMuscle = new Map<MuscleGroup, MuscleVolumeBreakdown>(
    (volumeStats ?? []).map((v) => [v.muscle, v])
  );
  const recoveryByMuscle = new Map<MuscleGroup, MuscleRecoveryStatus>(
    (recoveryStats ?? []).map((r) => [r.muscle, r])
  );

  const activeInspect: MuscleGroup | null =
    hoveredMuscle ?? (selectedMuscle && selectedMuscle !== 'ALL' ? selectedMuscle : null);

  const getRegionStyle = (muscle: MuscleGroup): RegionStyle => {
    const isSelected = selectedMuscle === muscle;
    const isHovered = hoveredMuscle === muscle;
    const hasSelection = Boolean(selectedMuscle && selectedMuscle !== 'ALL');

    if (mode === 'volume') {
      const stat = volumeByMuscle.get(muscle);
      const zone = stat?.zone ?? 'sotto_mev';
      const hasSets = Boolean(stat && stat.totalEffectiveSets > 0);
      const color =
        zone === 'oltre_mrv'
          ? '#F43F5E'
          : zone === 'alto_mav'
            ? '#F59E0B'
            : zone === 'ottimale'
              ? '#10B981'
              : hasSets
                ? '#38BDF8'
                : '#64748B';

      const dimmed = hasSelection && !isSelected && !isHovered;
      return {
        color,
        tintOpacity: isSelected
          ? 0.94
          : isHovered
            ? 0.88
            : dimmed
              ? hasSets
                ? 0.34
                : 0.06
              : hasSets
                ? 0.78
                : 0.14,
        glowOpacity: isSelected ? 0.34 : isHovered ? 0.26 : hasSets ? 0.18 : 0.03,
        stroke: isSelected ? '#FFFFFF' : color,
        strokeOpacity: isSelected ? 0.95 : isHovered ? 0.88 : hasSets ? 0.62 : 0.18,
        strokeWidth: isSelected ? 2.4 : isHovered ? 1.9 : 1.1,
        emphasized: isSelected || isHovered,
      };
    }

    if (mode === 'recovery') {
      const rec = recoveryByMuscle.get(muscle);
      const pct = rec?.readinessPct ?? 100;
      const trained = rec?.hoursSinceLastTrained != null;
      const color = pct >= 85 ? '#10B981' : pct >= 60 ? '#F59E0B' : '#F43F5E';
      const dimmed = hasSelection && !isSelected && !isHovered;

      return {
        color,
        tintOpacity: isSelected
          ? 0.94
          : isHovered
            ? 0.88
            : dimmed
              ? trained
                ? 0.34
                : 0.08
              : trained
                ? 0.78
                : 0.22,
        glowOpacity: isSelected ? 0.34 : isHovered ? 0.26 : trained ? 0.18 : 0.05,
        stroke: isSelected ? '#FFFFFF' : color,
        strokeOpacity: isSelected ? 0.95 : isHovered ? 0.88 : trained ? 0.62 : 0.22,
        strokeWidth: isSelected ? 2.4 : isHovered ? 1.9 : 1.1,
        emphasized: isSelected || isHovered,
      };
    }

    // Filter mode: pristine sculpted monochrome anatomy at rest; vivid emerald relief on hover/selection
    const count = exerciseCounts?.[muscle] ?? 0;
    if (isSelected) {
      return {
        color: '#10B981',
        tintOpacity: 0.94,
        glowOpacity: 0.32,
        stroke: '#6EE7B7',
        strokeOpacity: 0.96,
        strokeWidth: 2.3,
        emphasized: true,
      };
    }
    if (isHovered) {
      return {
        color: '#34D399',
        tintOpacity: 0.78,
        glowOpacity: 0.22,
        stroke: '#A7F3D0',
        strokeOpacity: 0.86,
        strokeWidth: 1.7,
        emphasized: true,
      };
    }
    return {
      color: '#10B981',
      tintOpacity: count > 0 ? 0.0 : 0.0,
      glowOpacity: 0.001,
      stroke: '#94A3B8',
      strokeOpacity: hasSelection ? 0.06 : 0.14,
      strokeWidth: 0.7,
      emphasized: false,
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

  const handleKeyDown = (e: React.KeyboardEvent, muscle: MuscleGroup) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick(muscle);
    }
  };

  const renderFigure = (side: 'front' | 'back') => {
    const regions = side === 'front' ? FRONT_REGIONS : BACK_REGIONS;
    const plateSrc = side === 'front' ? frontAnatomyImg : backAnatomyImg;
    const label = side === 'front' ? t('bm_front') : t('bm_back');
    const glowFilterId = `muscle-glow-${uid}-${side}`;
    const vignetteId = `plate-vignette-${uid}-${side}`;

    return (
      <div className="flex flex-col items-center w-full">
        <span className="text-[11px] font-medium tracking-[0.12em] uppercase text-slate-500 dark:text-ink-muted mb-2">
          {label}
        </span>

        <div
          className={`relative w-full ${
            compact ? 'max-w-[210px] sm:max-w-[235px]' : 'max-w-[240px] sm:max-w-[290px]'
          } aspect-[2/3] rounded-2xl overflow-hidden bg-[#0F121B] ring-1 ring-slate-300/80 dark:ring-slate-800/90 shadow-sm`}
        >
          {/* Underlying high-resolution monochrome medical ecorché plate */}
          {!imgFailed[side] && (
            <img
              src={plateSrc}
              alt={label}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setImgFailed((prev) => ({ ...prev, [side]: true }))}
              className="absolute inset-0 w-full h-full object-fill select-none pointer-events-none"
            />
          )}

          {/* Layer 2: Dedicated color-blend SVG so muscle fiber striations & tendon shadows shine through across all browsers */}
          <svg
            viewBox="0 0 400 600"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full select-none pointer-events-none"
            style={{ mixBlendMode: 'color' }}
          >
            {regions.map((reg) => {
              const st = getRegionStyle(reg.muscle);
              if (st.tintOpacity <= 0.01) return null;
              return (
                <g
                  key={`blend_${side}_${reg.muscle}`}
                  style={{ transition: 'opacity 160ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                >
                  {reg.paths.map((d, idx) => (
                    <path
                      key={idx}
                      d={d}
                      fill={st.color}
                      fillOpacity={st.tintOpacity}
                    />
                  ))}
                </g>
              );
            })}
          </svg>

          {/* Layer 3: Precision-aligned interactive SVG muscle overlay (luminous rim, glow & keyboard/touch hit targets) */}
          <svg
            viewBox="0 0 400 600"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full select-none"
            role="group"
            aria-label={label}
          >
            <defs>
              <filter id={glowFilterId} x="-15%" y="-15%" width="130%" height="130%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <radialGradient id={vignetteId} cx="50%" cy="46%" r="62%">
                <stop offset="68%" stopColor="#0F121B" stopOpacity="0" />
                <stop offset="100%" stopColor="#090C14" stopOpacity="0.42" />
              </radialGradient>
            </defs>

            {/* Fallback silhouette only if plate fails to load */}
            {imgFailed[side] && (
              <g fill="#1E293B" stroke="#334155" strokeWidth="1.5">
                <ellipse cx="200" cy="54" rx="26" ry="34" />
                <path d="M180,86 L220,86 L256,114 L286,156 L264,256 L256,412 L242,542 L222,542 L214,418 L200,326 L186,418 L178,542 L158,542 L144,412 L136,256 L114,156 L144,114 Z" />
              </g>
            )}

            {/* Subtle studio edge vignette */}
            <rect
              x="0"
              y="0"
              width="400"
              height="600"
              fill={`url(#${vignetteId})`}
              className="pointer-events-none"
            />

            {/* Interactive Muscle Regions */}
            {regions.map((reg) => {
              const st = getRegionStyle(reg.muscle);
              const isSelected = selectedMuscle === reg.muscle;
              return (
                <g
                  key={`${side}_${reg.muscle}`}
                  role="button"
                  tabIndex={0}
                  aria-label={tm(reg.muscle)}
                  aria-pressed={isSelected}
                  onClick={() => handleClick(reg.muscle)}
                  onKeyDown={(e) => handleKeyDown(e, reg.muscle)}
                  onMouseEnter={() => setHoveredMuscle(reg.muscle)}
                  onMouseLeave={() => setHoveredMuscle(null)}
                  onFocus={() => setHoveredMuscle(reg.muscle)}
                  onBlur={() => setHoveredMuscle(null)}
                  filter={st.emphasized ? `url(#${glowFilterId})` : undefined}
                  className="cursor-pointer focus:outline-none"
                  style={{
                    transition: 'opacity 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <title>{tm(reg.muscle)}</title>
                  {reg.paths.map((d, idx) => (
                    <path
                      key={idx}
                      d={d}
                      fill={st.color}
                      fillOpacity={st.glowOpacity}
                      stroke={st.stroke}
                      strokeOpacity={st.strokeOpacity}
                      strokeWidth={st.strokeWidth}
                      strokeLinejoin="round"
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    );
  };

  const inspectVol = activeInspect ? volumeByMuscle.get(activeInspect) : undefined;
  const inspectRec = activeInspect ? recoveryByMuscle.get(activeInspect) : undefined;
  const inspectCount = activeInspect ? (exerciseCounts?.[activeInspect] ?? 0) : 0;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-6 items-start justify-items-center py-1">
        {renderFigure('front')}
        {renderFigure('back')}
      </div>

      {/* Live readout / legend bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-200 dark:border-line">
        <div className="min-w-0">
          {activeInspect ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span className="font-semibold text-slate-900 dark:text-ink">
                {tm(activeInspect)}
              </span>
              {mode === 'filter' && (
                <>
                  <span aria-hidden="true" className="text-slate-400 dark:text-ink-muted">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-emerald-700 dark:text-emerald-400">
                    {t('bm_exercises_count', { n: inspectCount })}
                  </span>
                </>
              )}
              {mode === 'volume' && inspectVol && (
                <>
                  <span aria-hidden="true" className="text-slate-400 dark:text-ink-muted">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-ink-2">
                    {t('bm_sets_wk', { n: inspectVol.totalEffectiveSets.toFixed(1) })} ·{' '}
                    {tZone(inspectVol.zone)} (MEV {inspectVol.mev} / MAV {inspectVol.mav} / MRV{' '}
                    {inspectVol.mrv})
                  </span>
                </>
              )}
              {mode === 'recovery' && inspectRec && (
                <>
                  <span aria-hidden="true" className="text-slate-400 dark:text-ink-muted">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-ink-2">
                    {t('bm_readiness_pct', { pct: inspectRec.readinessPct })}
                    {inspectRec.hoursSinceLastTrained !== null
                      ? ` · ${Math.round(inspectRec.hoursSinceLastTrained)}h`
                      : ''}
                  </span>
                </>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-ink-muted">{t('bm_tap_hint')}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] font-mono tabular-nums">
          {mode === 'volume' && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-500 dark:text-ink-muted">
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
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-500 dark:text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-emerald-500" /> ≥85%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-amber-500" /> 60–84%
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-lg border border-slate-300 dark:border-line-strong text-slate-700 dark:text-ink hover:border-emerald-500/60 transition-colors whitespace-nowrap shrink-0"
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
