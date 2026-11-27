export type UnitSystem = 'metric' | 'imperial';

export type MeasurementKey =
  | 'chest'
  | 'waist'
  | 'hips'
  | 'arms'
  | 'thighs'
  | 'shoulders'
  | 'neck'
  | 'calves';

export type PhotoAngle = 'front' | 'side' | 'back';

export type ClothingCategory = 'tops' | 'bottoms' | 'outerwear' | 'activewear';

export type ClothingFit = 'tight' | 'snug' | 'just_right' | 'loose';

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  bodyFatPct?: number;
  energy?: 1 | 2 | 3 | 4 | 5;
  clothesFit?: string;
  notes?: string;
  cadence?: 'daily' | 'weekly';
}

export interface MeasurementEntry {
  id: string;
  date: string; // YYYY-MM-DD
  valuesCm: Partial<Record<MeasurementKey, number>>;
  notes?: string;
}

export interface ProgressPhotoSet {
  id: string;
  date: string; // YYYY-MM-DD
  label?: string;
  notes?: string;
  photos: Partial<Record<PhotoAngle, string>>; // Data URLs stored in IndexedDB
}

export interface ClothingSizeEntry {
  id: string;
  date: string; // YYYY-MM-DD
  category: ClothingCategory;
  sizeLabel: string;
  fit: ClothingFit;
  notes?: string;
}

export interface GoalSettings {
  goalTitle: string;
  targetWeightKg?: number;
  targetBodyFatPct?: number;
  heightCm?: number;
  targetDate?: string;
  targetMeasurementsCm: Partial<Record<MeasurementKey, number>>;
  showBmiCalculator: boolean;
}

export interface WinNote {
  id: string;
  date: string; // YYYY-MM-DD
  category: 'win' | 'motivation' | 'milestone';
  title: string;
  content: string;
  pinned?: boolean;
}

export interface TrackerState {
  unitSystem: UnitSystem;
  weightLogs: WeightEntry[];
  measurementLogs: MeasurementEntry[];
  clothingSizes: ClothingSizeEntry[];
  goals: GoalSettings;
  wins: WinNote[];
  isSampleData: boolean;
}

export const MEASUREMENT_META: Record<
  MeasurementKey,
  { label: string; color: string; shortLabel: string }
> = {
  chest: { label: 'Chest', color: '#0f172a', shortLabel: 'Chest' },
  waist: { label: 'Waist', color: '#059669', shortLabel: 'Waist' },
  hips: { label: 'Hips', color: '#2563eb', shortLabel: 'Hips' },
  arms: { label: 'Arms (Bicep)', color: '#d97706', shortLabel: 'Arms' },
  thighs: { label: 'Thighs', color: '#7c3aed', shortLabel: 'Thighs' },
  shoulders: { label: 'Shoulders', color: '#0891b2', shortLabel: 'Shoulders' },
  neck: { label: 'Neck', color: '#64748b', shortLabel: 'Neck' },
  calves: { label: 'Calves', color: '#be185d', shortLabel: 'Calves' },
};

export const CLOTHING_CATEGORY_LABELS: Record<ClothingCategory, string> = {
  tops: 'Tops & Shirts',
  bottoms: 'Bottoms & Jeans',
  outerwear: 'Dresses & Outerwear',
  activewear: 'Activewear',
};

export const CLOTHING_FIT_LABELS: Record<ClothingFit, string> = {
  tight: 'Tight',
  snug: 'Snug',
  just_right: 'Just Right',
  loose: 'Loose',
};
