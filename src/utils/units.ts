import { MeasurementKey, UnitSystem } from '../types/tracker';

const KG_TO_LBS = 2.2046226218;
const CM_TO_IN = 0.3937007874;

export function kgToDisplay(kg: number, unit: UnitSystem): number {
  return unit === 'metric' ? kg : kg * KG_TO_LBS;
}

export function displayToKg(val: number, unit: UnitSystem): number {
  return unit === 'metric' ? val : val / KG_TO_LBS;
}

export function cmToDisplay(cm: number, unit: UnitSystem): number {
  return unit === 'metric' ? cm : cm * CM_TO_IN;
}

export function displayToCm(val: number, unit: UnitSystem): number {
  return unit === 'metric' ? val : val / CM_TO_IN;
}

export function formatWeight(kg: number | undefined, unit: UnitSystem, includeUnit = true): string {
  if (kg === undefined || Number.isNaN(kg)) return '—';
  const val = kgToDisplay(kg, unit);
  return `${val.toFixed(1)}${includeUnit ? (unit === 'metric' ? ' kg' : ' lbs') : ''}`;
}

export function formatWeightDelta(deltaKg: number, unit: UnitSystem): string {
  const val = kgToDisplay(deltaKg, unit);
  const sign = val > 0.04 ? '+' : val < -0.04 ? '−' : '';
  const absVal = Math.abs(val);
  const unitLabel = unit === 'metric' ? 'kg' : 'lbs';
  return `${sign}${absVal.toFixed(1)} ${unitLabel}`;
}

export function formatMeasure(cm: number | undefined, unit: UnitSystem, includeUnit = true): string {
  if (cm === undefined || Number.isNaN(cm)) return '—';
  const val = cmToDisplay(cm, unit);
  return `${val.toFixed(1)}${includeUnit ? (unit === 'metric' ? ' cm' : ' in') : ''}`;
}

export function formatMeasureDelta(deltaCm: number, unit: UnitSystem): string {
  const val = cmToDisplay(deltaCm, unit);
  const sign = val > 0.04 ? '+' : val < -0.04 ? '−' : '';
  const absVal = Math.abs(val);
  const unitLabel = unit === 'metric' ? 'cm' : 'in';
  return `${sign}${absVal.toFixed(1)} ${unitLabel}`;
}

export function weightUnitLabel(unit: UnitSystem): string {
  return unit === 'metric' ? 'kg' : 'lbs';
}

export function measureUnitLabel(unit: UnitSystem): string {
  return unit === 'metric' ? 'cm' : 'in';
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateCompact(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function calculateBmi(weightKg: number, heightCm: number): {
  bmi: number;
  category: 'Underweight' | 'Healthy Weight' | 'Overweight' | 'Obesity';
} | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  let category: 'Underweight' | 'Healthy Weight' | 'Overweight' | 'Obesity' = 'Healthy Weight';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Healthy Weight';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obesity';
  return { bmi, category };
}

export function sumMeasurementsCm(values: Partial<Record<MeasurementKey, number>>): number {
  return Object.values(values).reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
