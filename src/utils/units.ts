import { UnitSystem } from '../types/nutrition';

const KG_TO_LB = 2.2046226218;
const CM_TO_IN = 0.3937007874;
const ML_TO_FL_OZ = 0.0338140227;

export function kgToLb(kg: number): number {
  return kg * KG_TO_LB;
}

export function lbToKg(lb: number): number {
  return lb / KG_TO_LB;
}

export function cmToFtIn(cm: number): { feet: number; inches: number } {
  const totalInches = cm * CM_TO_IN;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round(totalInches - feet * 12);
  if (inches === 12) {
    feet += 1;
    inches = 0;
  }
  return { feet, inches };
}

export function ftInToCm(feet: number, inches: number): number {
  const totalInches = feet * 12 + inches;
  return totalInches / CM_TO_IN;
}

export function mlToFlOz(ml: number): number {
  return ml * ML_TO_FL_OZ;
}

export function formatWeight(weightKg: number, unitSystem: UnitSystem): string {
  if (unitSystem === 'imperial') {
    return `${kgToLb(weightKg).toFixed(1)} lb`;
  }
  return `${weightKg.toFixed(1)} kg`;
}

export function formatHeight(heightCm: number, unitSystem: UnitSystem): string {
  if (unitSystem === 'imperial') {
    const { feet, inches } = cmToFtIn(heightCm);
    return `${feet}'${inches}"`;
  }
  return `${Math.round(heightCm)} cm`;
}

export function formatWater(ml: number, unitSystem: UnitSystem): string {
  if (unitSystem === 'imperial') {
    return `${Math.round(mlToFlOz(ml))} fl oz`;
  }
  return `${(ml / 1000).toFixed(2)} L`;
}

export function formatWeightDelta(deltaKg: number, unitSystem: UnitSystem): string {
  const sign = deltaKg > 0 ? '+' : deltaKg < 0 ? '−' : '';
  const abs = Math.abs(deltaKg);
  if (unitSystem === 'imperial') {
    return `${sign}${kgToLb(abs).toFixed(2)} lb`;
  }
  return `${sign}${abs.toFixed(2)} kg`;
}

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPastDateKey(daysAgo: number, from: Date = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() - daysAgo);
  return getTodayKey(d);
}

export function formatShortDay(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
