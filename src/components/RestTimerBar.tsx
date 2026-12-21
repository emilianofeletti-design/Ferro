import React, { useEffect, useRef } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface RestTimerBarProps {
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  exerciseLabel: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onToggleRun: () => void;
  onAdjust: (deltaSeconds: number) => void;
  onPreset: (seconds: number) => void;
  onDismiss: () => void;
  isMobile?: boolean;
}

let sharedAudioCtx: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playFinishChime() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([160, 70, 160]);
    }
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tones = [880, 1174.66];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.26);
    });
  } catch {
    // Ignore audio context restriction errors
  }
}

function formatPresetLabel(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem ? `${m}m${rem}` : `${m}m`;
}

export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  remainingSeconds,
  totalSeconds,
  isRunning,
  exerciseLabel,
  soundEnabled,
  onToggleSound,
  onToggleRun,
  onAdjust,
  onPreset,
  onDismiss,
  isMobile = false,
}) => {
  const { t } = useI18n();
  const prevStateRef = useRef({ remaining: remainingSeconds, wasRunning: isRunning });

  useEffect(() => {
    const prev = prevStateRef.current;
    if (prev.remaining > 0 && prev.wasRunning && remainingSeconds === 0 && soundEnabled) {
      playFinishChime();
    }
    prevStateRef.current = { remaining: remainingSeconds, wasRunning: isRunning };
  }, [remainingSeconds, isRunning, soundEnabled]);

  const progressRatio =
    totalSeconds > 0
      ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds))
      : 0;

  const cleanSec = Math.max(0, Math.floor(remainingSeconds));
  const mins = Math.floor(cleanSec / 60);
  const secs = cleanSec % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isFinished = cleanSec === 0;

  // Circular SVG rest ring geometry
  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - (isFinished ? 1 : progressRatio));

  return (
    <div
      className={`fixed z-40 bg-surface/95 backdrop-blur-xl border border-line-strong rounded-2xl ferro-panel overflow-hidden ${
        isMobile
          ? 'bottom-[68px] left-2.5 right-2.5'
          : 'bottom-5 left-auto right-6 w-[468px]'
      }`}
      role="region"
      aria-label={t('rest_timer_btn')}
    >
      <div className="px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          {/* Circular Animated Rest Ring */}
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 flex items-center justify-center">
            <svg className="w-12 h-12 sm:w-14 sm:h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
              <circle
                cx="28"
                cy="28"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                className="text-line-strong"
              />
              <circle
                cx="28"
                cy="28"
                r={ringRadius}
                fill="none"
                stroke={isFinished ? '#10B981' : '#F59E0B'}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                className="transition-[stroke-dashoffset] duration-200 ease-linear"
              />
            </svg>
            <span
              className={`absolute font-mono-tabular text-[11px] sm:text-[12px] font-semibold tracking-tight ${
                isFinished ? 'text-emerald-500' : 'text-ink'
              }`}
            >
              {formatted}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span
                className={`font-display text-xl sm:text-2xl font-bold leading-none truncate ${
                  isFinished ? 'text-emerald-500' : 'text-ink'
                }`}
              >
                {isFinished ? t('timer_completed') : t('timer_resting')}
              </span>
            </div>
            {exerciseLabel && (
              <p className="text-[11px] sm:text-xs text-ink-muted truncate mt-0.5 sm:mt-1">{exerciseLabel}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              getSharedAudioContext();
              onAdjust(-15);
            }}
            aria-label="-15s"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-elevated hover:bg-elevated-hover text-ink flex items-center justify-center transition-transform active:scale-95"
            title="-15s"
          >
            <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              getSharedAudioContext();
              onAdjust(15);
            }}
            aria-label="+15s"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-elevated hover:bg-elevated-hover text-ink flex items-center justify-center transition-transform active:scale-95"
            title="+15s"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              getSharedAudioContext();
              if (isFinished) onPreset(totalSeconds || 120);
              else onToggleRun();
            }}
            aria-label={isRunning ? 'Pause' : 'Play'}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center transition-transform active:scale-95"
          >
            {isFinished ? (
              <RotateCcw className="w-4 h-4" />
            ) : isRunning ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              getSharedAudioContext();
              onToggleSound();
            }}
            aria-label="Sound"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-elevated hover:bg-elevated-hover text-ink-2 flex items-center justify-center transition-colors"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t('close')}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl hover:bg-elevated text-ink-muted hover:text-ink flex items-center justify-center transition-colors"
          >
            <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      {/* Quick presets row */}
      <div className="px-3 sm:px-4 pb-2.5 sm:pb-3 flex items-center justify-between gap-2 border-t border-line pt-2 bg-surface-alt/60 overflow-x-auto">
        <span className="text-[11px] font-medium text-ink-muted whitespace-nowrap shrink-0">
          {t('timer_presets')}
        </span>
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {[60, 90, 120, 180, 240].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => {
                getSharedAudioContext();
                onPreset(sec);
              }}
              className={`px-2 sm:px-2.5 py-1 text-[11px] font-mono-tabular font-semibold rounded-lg transition-colors whitespace-nowrap ${
                totalSeconds === sec
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-elevated text-ink-2 hover:text-ink'
              }`}
            >
              {formatPresetLabel(sec)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
