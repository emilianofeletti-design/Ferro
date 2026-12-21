import type { EquipmentType, WorkoutSession } from '../types/gym';

export type ProgressionAction = 'increase_weight' | 'increase_reps' | 'hold';

export interface ProgressionSuggestion {
  action: ProgressionAction;
  targetWeightKg: number;
  targetReps: number;
  deltaWeightKg: number;
  basedOnDateLabel: string;
}

/**
 * Deterministic double-progression advisor (pure math, offline).
 * Looks at the most recent completed session containing this exercise:
 * - If all working sets reached >= 10 reps (or >= bestReps with RIR >= 2), suggest small weight increment.
 * - If average RIR >= 1.5, suggest adding +1 rep at the same weight.
 * - Otherwise hold weight & reps to consolidate technique.
 */
export function computeProgressionSuggestion(
  workouts: WorkoutSession[],
  exerciseId: string,
  equipment: EquipmentType | undefined,
  locale: string
): ProgressionSuggestion | null {
  if (!exerciseId || workouts.length === 0) return null;

  const isBodyweight = equipment === 'Corpo Libero';
  const stepKg =
    equipment === 'Bilanciere' || equipment === 'Multipower (Smith)'
      ? 2.5
      : equipment === 'Manubri' || equipment === 'Kettlebell'
        ? 2
        : 2.5;

  const sorted = [...workouts].sort((a, b) =>
    b.performedAtIso.localeCompare(a.performedAtIso)
  );

  for (const session of sorted) {
    const entry = session.entries.find((e) => e.exerciseId === exerciseId);
    if (!entry) continue;
    const working = entry.sets.filter(
      (s) => s.completed && s.setType !== 'riscaldamento' && s.reps > 0
    );
    if (working.length === 0) continue;

    const topWeight = Math.max(...working.map((s) => s.weightKg || 0));
    const atTopWeight = working.filter((s) => Math.abs((s.weightKg || 0) - topWeight) < 0.25);
    const minReps = Math.min(...atTopWeight.map((s) => s.reps));
    const avgRir =
      atTopWeight.reduce((acc, s) => acc + (Number.isFinite(s.rir) ? s.rir : 2), 0) /
      atTopWeight.length;

    const dt = new Date(session.performedAtIso);
    const basedOnDateLabel = Number.isNaN(dt.getTime())
      ? ''
      : dt.toLocaleDateString(locale, { day: '2-digit', month: 'short' });

    if (!isBodyweight && (minReps >= 12 || (minReps >= 8 && avgRir >= 2.5))) {
      return {
        action: 'increase_weight',
        targetWeightKg: Math.round((topWeight + stepKg) * 4) / 4,
        targetReps: Math.max(6, minReps - 2),
        deltaWeightKg: stepKg,
        basedOnDateLabel,
      };
    }

    if (avgRir >= 1 || minReps < 12) {
      return {
        action: 'increase_reps',
        targetWeightKg: topWeight,
        targetReps: minReps + 1,
        deltaWeightKg: 0,
        basedOnDateLabel,
      };
    }

    return {
      action: 'hold',
      targetWeightKg: topWeight,
      targetReps: minReps,
      deltaWeightKg: 0,
      basedOnDateLabel,
    };
  }

  return null;
}
