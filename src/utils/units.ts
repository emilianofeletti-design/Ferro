import type { WeightUnit } from '../types/gym';

export const KG_TO_LB = 2.2046226218;

export function kgToDisplay(kg: number, unit: WeightUnit): number {
  if (!Number.isFinite(kg)) return 0;
  if (unit === 'lb') {
    return Math.round(kg * KG_TO_LB * 10) / 10;
  }
  return Math.round(kg * 100) / 100;
}

export function displayToKg(value: number, unit: WeightUnit): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  if (unit === 'lb') {
    return Math.round((value / KG_TO_LB) * 100) / 100;
  }
  return Math.round(value * 100) / 100;
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  const val = kgToDisplay(kg, unit);
  const rounded = Math.round(val * 10) / 10;
  return `${rounded} ${unit}`;
}

export function formatWeightNumber(kg: number, unit: WeightUnit): number {
  const val = kgToDisplay(kg, unit);
  return Math.round(val * 10) / 10;
}

export function formatTonnage(kg: number, unit: WeightUnit, locale: string): string {
  const val = Math.round(unit === 'lb' ? kg * KG_TO_LB : kg);
  return `${val.toLocaleString(locale)} ${unit}`;
}

export function formatTonnageNumber(kg: number, unit: WeightUnit, locale: string): string {
  const val = Math.round(unit === 'lb' ? kg * KG_TO_LB : kg);
  return val.toLocaleString(locale);
}
