import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, X } from 'lucide-react';
import {
  MEASUREMENT_META,
  MeasurementKey,
  PhotoAngle,
  ProgressPhotoSet,
  UnitSystem,
} from '../types/tracker';
import { fileToCompressedDataUrl } from '../utils/storage';
import {
  displayToCm,
  displayToKg,
  measureUnitLabel,
  todayIsoDate,
  weightUnitLabel,
} from '../utils/units';
import { AppButton, AppIconButton } from './ui/app-button';

interface WeeklyCheckInModalProps {
  isOpen: boolean;
  unit: UnitSystem;
  onClose: () => void;
  onSubmitCheckIn: (payload: {
    date: string;
    weightKg?: number;
    bodyFatPct?: number;
    energy: 1 | 2 | 3 | 4 | 5;
    clothesFit?: string;
    notes?: string;
    measurementsCm: Partial<Record<MeasurementKey, number>>;
    photos: Partial<Record<PhotoAngle, string>>;
    winTitle?: string;
    winContent?: string;
  }) => Promise<void>;
}

const CHECKIN_MEASUREMENTS: MeasurementKey[] = [
  'chest',
  'waist',
  'hips',
  'arms',
  'thighs',
  'shoulders',
  'neck',
  'calves',
];

const ANGLES: PhotoAngle[] = ['front', 'side', 'back'];

export const WeeklyCheckInModal: React.FC<WeeklyCheckInModalProps> = ({
  isOpen,
  unit,
  onClose,
  onSubmitCheckIn,
}) => {
  const [date, setDate] = useState(todayIsoDate());
  const [weight, setWeight] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [clothesFit, setClothesFit] = useState('');
  const [notes, setNotes] = useState('');
  const [measures, setMeasures] = useState<Partial<Record<MeasurementKey, string>>>({});
  const [photos, setPhotos] = useState<Partial<Record<PhotoAngle, string>>>({});
  const [winTitle, setWinTitle] = useState('');
  const [winContent, setWinContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handlePhotoUpload = async (angle: PhotoAngle, file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setPhotos((prev) => ({ ...prev, [angle]: dataUrl }));
    } catch (e) {
      console.error('Failed to process check-in photo', e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const parsedW = weight.trim() ? parseFloat(weight) : undefined;
      const parsedBf = bodyFat.trim() ? parseFloat(bodyFat) : undefined;
      const measurementsCm: Partial<Record<MeasurementKey, number>> = {};

      CHECKIN_MEASUREMENTS.forEach((key) => {
        const raw = measures[key];
        if (raw && raw.trim() !== '') {
          const val = parseFloat(raw);
          if (!Number.isNaN(val) && val > 0) {
            measurementsCm[key] = displayToCm(val, unit);
          }
        }
      });

      await onSubmitCheckIn({
        date,
        weightKg:
          parsedW && !Number.isNaN(parsedW) && parsedW > 0
            ? displayToKg(parsedW, unit)
            : undefined,
        bodyFatPct:
          parsedBf && !Number.isNaN(parsedBf) && parsedBf > 0 ? parsedBf : undefined,
        energy,
        clothesFit: clothesFit.trim() || undefined,
        notes: notes.trim() || undefined,
        measurementsCm,
        photos,
        winTitle: winTitle.trim() || undefined,
        winContent: winContent.trim() || undefined,
      });

      setWeight('');
      setBodyFat('');
      setClothesFit('');
      setNotes('');
      setMeasures({});
      setPhotos({});
      setWinTitle('');
      setWinContent('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-theme="dark"
      className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="glass-board rounded-2xl max-w-3xl w-full max-h-[90dvh] overflow-y-auto overflow-x-hidden p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 className="text-lg font-display font-semibold text-white">
              Weekly Check-In Form
            </h2>
            <p className="text-xs text-blue-200/70 mt-0.5">
              Log weight, measurements, fit notes, wins, and progress photos in one place
            </p>
          </div>
          <AppIconButton
            onClick={onClose}
            aria-label="Close weekly check-in"
            iconSize="sm"
          >
            <X className="w-4 h-4" />
          </AppIconButton>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="min-w-0">
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                Check-In Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-w-0 max-w-full block px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                Weight ({weightUnitLabel(unit)})
              </label>
              <input
                type="number"
                step="0.1"
                placeholder={unit === 'metric' ? '69.0' : '152.1'}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full min-w-0 px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                Body Fat % (Optional)
              </label>
              <input
                type="number"
                step="0.1"
                min="3"
                max="60"
                placeholder="20.2"
                value={bodyFat}
                onChange={(e) => setBodyFat(e.target.value)}
                className="w-full min-w-0 px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                Energy ({energy}/5)
              </label>
              <div className="grid grid-cols-5 gap-1">
                {([1, 2, 3, 4, 5] as const).map((lvl) => (
                  <AppButton
                    key={lvl}
                    variant={energy === lvl ? 'segment-active' : 'segment'}
                    size="xs"
                    fullWidth
                    onClick={() => setEnergy(lvl)}
                    className="font-mono-num"
                  >
                    {lvl}
                  </AppButton>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-sm font-semibold text-white mb-3">
              Body Measurements ({measureUnitLabel(unit)})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {CHECKIN_MEASUREMENTS.map((key) => (
                <div key={key}>
                  <label className="block text-xs text-blue-200/75 mb-1">
                    {MEASUREMENT_META[key].label}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="—"
                    value={measures[key] || ''}
                    onChange={(e) =>
                      setMeasures((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className="w-full px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                How Clothes Fit This Week
              </label>
              <input
                type="text"
                placeholder="e.g., Jeans feel looser in waist, sleeves fitted"
                value={clothesFit}
                onChange={(e) => setClothesFit(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                General Check-In Notes
              </label>
              <input
                type="text"
                placeholder="Sleep, recovery, digestion, training consistency..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-sm font-semibold text-white mb-3">
              Progress Photos (Optional)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ANGLES.map((ang) => (
                <label
                  key={ang}
                  className="border border-dashed border-white/25 hover:border-sky-400 rounded-xl p-3 flex flex-col items-center justify-center text-center cursor-pointer bg-white/5 transition-colors"
                >
                  {photos[ang] ? (
                    <img
                      src={photos[ang]}
                      alt={`${ang} check-in preview`}
                      className="w-20 h-28 object-cover rounded-lg mb-1.5"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-xs font-medium text-white capitalize">
                      Upload {ang} Photo
                    </span>
                  )}
                  <span className="text-[11px] text-blue-200/70 mt-0.5">
                    {photos[ang] ? 'Click to replace' : 'Select image'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(ang, e.target.files?.[0])}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-sm font-semibold text-white mb-2">
              Weekly Win / Motivation Note (Optional)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Win title (e.g., 4/4 workouts completed)"
                value={winTitle}
                onChange={(e) => setWinTitle(e.target.value)}
                className="px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
              />
              <input
                type="text"
                placeholder="Details or reflection..."
                value={winContent}
                onChange={(e) => setWinContent(e.target.value)}
                className="px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
            <AppButton
              variant="ghost"
              size="sm"
              onClick={onClose}
            >
              Cancel
            </AppButton>
            <AppButton
              type="submit"
              variant="primary"
              size="md"
              disabled={submitting}
            >
              <Check className="w-4 h-4" />
              {submitting ? 'Saving Check-In...' : 'Complete Weekly Check-In'}
            </AppButton>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export type { ProgressPhotoSet };
