import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Columns2,
  Maximize2,
  Plus,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  MeasurementEntry,
  PhotoAngle,
  ProgressPhotoSet,
  UnitSystem,
  WeightEntry,
} from '../types/tracker';
import { fileToCompressedDataUrl } from '../utils/storage';
import {
  formatDateShort,
  formatMeasureDelta,
  formatWeight,
  formatWeightDelta,
  generateId,
  todayIsoDate,
} from '../utils/units';
import { SilhouettePlaceholder } from './SilhouettePlaceholder';
import { AnimatedContent } from './ui/animated-content';
import { AppButton, AppIconButton } from './ui/app-button';

interface PhotosCompareViewProps {
  unit: UnitSystem;
  photoSets: ProgressPhotoSet[];
  weightLogs: WeightEntry[];
  measurementLogs: MeasurementEntry[];
  onSavePhotoSet: (set: ProgressPhotoSet) => Promise<void>;
  onDeletePhotoSet: (id: string) => Promise<void>;
}

const ANGLES: PhotoAngle[] = ['front', 'side', 'back'];

export const PhotosCompareView: React.FC<PhotosCompareViewProps> = ({
  unit,
  photoSets,
  weightLogs,
  measurementLogs,
  onSavePhotoSet,
  onDeletePhotoSet,
}) => {
  const sortedAsc = useMemo(
    () => [...photoSets].sort((a, b) => a.date.localeCompare(b.date)),
    [photoSets]
  );
  const sortedDesc = useMemo(() => [...sortedAsc].reverse(), [sortedAsc]);

  const [beforeId, setBeforeId] = useState<string>('');
  const [afterId, setAfterId] = useState<string>('');
  const [compareAngle, setCompareAngle] = useState<PhotoAngle>('front');
  const [compareMode, setCompareMode] = useState<'side-by-side' | 'slider'>('side-by-side');
  const [sliderPos, setSliderPos] = useState<number>(50);

  const [galleryAngleFilter, setGalleryAngleFilter] = useState<'all' | PhotoAngle>('all');
  const [lightbox, setLightbox] = useState<{
    src: string;
    date: string;
    angle: PhotoAngle;
    label?: string;
  } | null>(null);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadDate, setUploadDate] = useState(todayIsoDate());
  const [uploadLabel, setUploadLabel] = useState('');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadPhotos, setUploadPhotos] = useState<Partial<Record<PhotoAngle, string>>>({});
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [isProcessingImg, setIsProcessingImg] = useState(false);

  const beforeSet =
    sortedAsc.find((p) => p.id === beforeId) || sortedAsc[0] || undefined;
  const afterSet =
    sortedAsc.find((p) => p.id === afterId) ||
    sortedAsc[sortedAsc.length - 1] ||
    undefined;

  const findNearestWeight = (date: string): WeightEntry | undefined => {
    if (weightLogs.length === 0) return undefined;
    const exact = weightLogs.find((w) => w.date === date);
    if (exact) return exact;
    const target = new Date(date).getTime();
    return weightLogs.reduce((best, curr) => {
      const dCurr = Math.abs(new Date(curr.date).getTime() - target);
      const dBest = Math.abs(new Date(best.date).getTime() - target);
      return dCurr < dBest ? curr : best;
    });
  };

  const findNearestMeasure = (date: string): MeasurementEntry | undefined => {
    if (measurementLogs.length === 0) return undefined;
    const exact = measurementLogs.find((m) => m.date === date);
    if (exact) return exact;
    const target = new Date(date).getTime();
    return measurementLogs.reduce((best, curr) => {
      const dCurr = Math.abs(new Date(curr.date).getTime() - target);
      const dBest = Math.abs(new Date(best.date).getTime() - target);
      return dCurr < dBest ? curr : best;
    });
  };

  const compareStats = useMemo(() => {
    if (!beforeSet || !afterSet) return null;
    const wA = findNearestWeight(beforeSet.date);
    const wB = findNearestWeight(afterSet.date);
    const mA = findNearestMeasure(beforeSet.date);
    const mB = findNearestMeasure(afterSet.date);

    const weightDelta = wA && wB ? wB.weightKg - wA.weightKg : null;
    const waistDelta =
      mA?.valuesCm.waist !== undefined && mB?.valuesCm.waist !== undefined
        ? mB.valuesCm.waist - mA.valuesCm.waist
        : null;

    return { wA, wB, weightDelta, waistDelta };
  }, [beforeSet, afterSet, weightLogs, measurementLogs]);

  const handleFileChange = async (angle: PhotoAngle, file?: File) => {
    if (!file) return;
    setIsProcessingImg(true);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setUploadPhotos((prev) => ({ ...prev, [angle]: dataUrl }));
    } catch (err) {
      console.error('Image upload failed', err);
    } finally {
      setIsProcessingImg(false);
    }
  };

  const handleQuickAttachToSet = async (
    set: ProgressPhotoSet,
    angle: PhotoAngle,
    file?: File
  ) => {
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      await onSavePhotoSet({
        ...set,
        photos: {
          ...set.photos,
          [angle]: dataUrl,
        },
      });
    } catch (err) {
      console.error('Quick photo upload failed', err);
    }
  };

  const openEditModal = (set?: ProgressPhotoSet) => {
    if (set) {
      setEditingSetId(set.id);
      setUploadDate(set.date);
      setUploadLabel(set.label || '');
      setUploadNotes(set.notes || '');
      setUploadPhotos({ ...set.photos });
    } else {
      setEditingSetId(null);
      setUploadDate(todayIsoDate());
      setUploadLabel('');
      setUploadNotes('');
      setUploadPhotos({});
    }
    setShowUploadModal(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const newSet: ProgressPhotoSet = {
      id: editingSetId || generateId(),
      date: uploadDate,
      label: uploadLabel.trim() || undefined,
      notes: uploadNotes.trim() || undefined,
      photos: uploadPhotos,
    };
    await onSavePhotoSet(newSet);
    setShowUploadModal(false);
  };

  return (
    <div className="space-y-6">
      {/* BEFORE & AFTER COMPARISON SECTION */}
      <AnimatedContent
        trigger="mount"
        distance={28}
        duration={0.65}
        blur={3}
        className="glass-board rounded-2xl p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h3 className="text-base font-semibold text-white">
              Before & After Comparison
            </h3>
            <p className="text-xs text-blue-200/70 mt-0.5">
              Compare Front, Side, or Back angles side-by-side or with an interactive split slider
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-white/8 border border-white/10 rounded-xl">
              {ANGLES.map((ang) => (
                <AppButton
                  key={ang}
                  variant={compareAngle === ang ? 'segment-active' : 'segment'}
                  size="xs"
                  onClick={() => setCompareAngle(ang)}
                  className="capitalize"
                >
                  {ang}
                </AppButton>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-white/8 border border-white/10 rounded-xl">
              <AppButton
                variant={compareMode === 'side-by-side' ? 'segment-indigo' : 'segment'}
                size="xs"
                onClick={() => setCompareMode('side-by-side')}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Side-by-Side
              </AppButton>
              <AppButton
                variant={compareMode === 'slider' ? 'segment-indigo' : 'segment'}
                size="xs"
                onClick={() => setCompareMode('slider')}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Split Slider
              </AppButton>
            </div>
          </div>
        </div>

        {sortedAsc.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <Camera className="w-8 h-8 text-blue-200/40 mx-auto" />
            <p className="text-sm text-blue-200/70">
              Upload at least one Front, Side, or Back photo set to compare progress.
            </p>
            <AppButton
              variant="primary"
              size="sm"
              onClick={() => openEditModal()}
            >
              <Plus className="w-4 h-4" />
              Upload Progress Photos
            </AppButton>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 glass-subcard rounded-xl p-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-blue-200/75">Before:</span>
                  <select
                    aria-label="Before comparison date"
                    value={beforeSet?.id || ''}
                    onChange={(e) => setBeforeId(e.target.value)}
                    className="px-2.5 py-1.5 bg-white/10 border border-white/15 rounded-lg font-mono-num text-white"
                  >
                    {sortedAsc.map((s) => (
                      <option key={s.id} value={s.id} className="bg-[#091534]">
                        {formatDateShort(s.date)} {s.label ? `(${s.label})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-blue-200/75">After:</span>
                  <select
                    aria-label="After comparison date"
                    value={afterSet?.id || ''}
                    onChange={(e) => setAfterId(e.target.value)}
                    className="px-2.5 py-1.5 bg-white/10 border border-white/15 rounded-lg font-mono-num text-white"
                  >
                    {sortedAsc.map((s) => (
                      <option key={s.id} value={s.id} className="bg-[#091534]">
                        {formatDateShort(s.date)} {s.label ? `(${s.label})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {compareStats && (
                <div className="flex flex-wrap items-center gap-4 text-xs font-mono-num">
                  {compareStats.weightDelta !== null && (
                    <div>
                      <span className="text-blue-200/70 font-sans mr-1">Weight:</span>
                      <span
                        className={`font-semibold ${
                          compareStats.weightDelta <= 0 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {formatWeightDelta(compareStats.weightDelta, unit)}
                      </span>
                    </div>
                  )}
                  {compareStats.waistDelta !== null && (
                    <div>
                      <span className="text-blue-200/70 font-sans mr-1">Waist:</span>
                      <span
                        className={`font-semibold ${
                          compareStats.waistDelta <= 0 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {formatMeasureDelta(compareStats.waistDelta, unit)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {compareMode === 'side-by-side' && beforeSet && afterSet && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { tag: 'Before', set: beforeSet, weight: compareStats?.wA },
                  { tag: 'After', set: afterSet, weight: compareStats?.wB },
                ].map(({ tag, set, weight }) => {
                  const src = set.photos[compareAngle];
                  return (
                    <div
                      key={`${tag}-${set.id}`}
                      className="border border-white/15 rounded-xl overflow-hidden bg-[#061028]/70 flex flex-col"
                    >
                      <div className="px-3.5 py-2.5 bg-white/6 border-b border-white/10 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">{tag}</span>
                          <span className="text-blue-200/40" aria-hidden="true">·</span>
                          <span className="font-mono-num text-blue-200/80">
                            {formatDateShort(set.date)}
                          </span>
                        </div>
                        <span className="font-mono-num text-sky-300 font-medium">
                          {weight ? formatWeight(weight.weightKg, unit) : set.label || ''}
                        </span>
                      </div>

                      <div className="relative aspect-[3/4] max-h-[420px] w-full">
                        {src ? (
                          <img
                            src={src}
                            alt={`${tag} ${compareAngle} progress photo on ${set.date}`}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <SilhouettePlaceholder
                            angle={compareAngle}
                            date={set.date}
                            label={set.label}
                          />
                        )}

                        <label className="absolute bottom-3 right-3 px-2.5 py-1.5 bg-[#091534]/90 hover:bg-[#0f224d] text-white border border-white/20 rounded-lg text-xs font-medium shadow-xs cursor-pointer inline-flex items-center gap-1.5 transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          {src ? 'Replace' : 'Upload Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleQuickAttachToSet(set, compareAngle, e.target.files?.[0])
                            }
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {compareMode === 'slider' && beforeSet && afterSet && (
              <div className="max-w-lg mx-auto">
                <div className="relative aspect-[3/4] max-h-[480px] w-full rounded-xl overflow-hidden border border-white/20 select-none bg-[#061028]">
                  <div className="absolute inset-0">
                    {afterSet.photos[compareAngle] ? (
                      <img
                        src={afterSet.photos[compareAngle]}
                        alt={`After ${compareAngle} photo`}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <SilhouettePlaceholder
                        angle={compareAngle}
                        date={afterSet.date}
                        label={`After · ${afterSet.label || formatDateShort(afterSet.date)}`}
                      />
                    )}
                  </div>

                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    {beforeSet.photos[compareAngle] ? (
                      <img
                        src={beforeSet.photos[compareAngle]}
                        alt={`Before ${compareAngle} photo`}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <SilhouettePlaceholder
                        angle={compareAngle}
                        date={beforeSet.date}
                        label={`Before · ${beforeSet.label || formatDateShort(beforeSet.date)}`}
                      />
                    )}
                  </div>

                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-sky-400 pointer-events-none"
                    style={{ left: `${sliderPos}%` }}
                  >
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-sky-400 text-slate-950 flex items-center justify-center shadow-md text-[10px] font-bold font-mono-num">
                      ↔
                    </div>
                  </div>

                  <div className="absolute top-3 left-3 px-2.5 py-1 bg-slate-950/80 text-white text-xs rounded-md font-mono-num border border-white/15">
                    Before · {formatDateShort(beforeSet.date)}
                  </div>
                  <div className="absolute top-3 right-3 px-2.5 py-1 bg-slate-950/80 text-white text-xs rounded-md font-mono-num border border-white/15">
                    After · {formatDateShort(afterSet.date)}
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    aria-label="Before and after comparison slider"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
                  />
                </div>
                <p className="text-center text-xs text-blue-200/70 mt-2">
                  Drag across the frame to compare {formatDateShort(beforeSet.date)} against{' '}
                  {formatDateShort(afterSet.date)}
                </p>
              </div>
            )}
          </div>
        )}
      </AnimatedContent>

      {/* PROGRESS PHOTO GALLERY WITH DATES */}
      <AnimatedContent
        trigger="scroll"
        threshold={0.05}
        distance={32}
        duration={0.65}
        blur={3}
        className="glass-board rounded-2xl p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="text-base font-semibold text-white">
              Progress Photo Gallery
            </h3>
            <p className="text-xs text-blue-200/70 mt-0.5">
              Date-stamped Front, Side, and Back check-in sets stored privately in your browser
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-white/8 border border-white/10 rounded-xl">
              {(['all', 'front', 'side', 'back'] as const).map((ang) => (
                <AppButton
                  key={ang}
                  variant={galleryAngleFilter === ang ? 'segment-active' : 'segment'}
                  size="xs"
                  onClick={() => setGalleryAngleFilter(ang)}
                  className="capitalize"
                >
                  {ang === 'all' ? 'All Angles' : ang}
                </AppButton>
              ))}
            </div>

            <AppButton
              variant="primary"
              size="sm"
              onClick={() => openEditModal()}
              className="shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Photo Set
            </AppButton>
          </div>
        </div>

        {sortedDesc.length === 0 ? (
          <div className="py-10 text-center text-sm text-blue-200/70 border border-dashed border-white/15 rounded-xl">
            No progress photo sets logged yet. Click &ldquo;Add Photo Set&rdquo; to upload Front, Side, and Back photos.
          </div>
        ) : (
          <div className="space-y-6">
            {sortedDesc.map((set) => {
              const nearestW = findNearestWeight(set.date);
              const anglesToShow =
                galleryAngleFilter === 'all' ? ANGLES : [galleryAngleFilter];

              return (
                <div
                  key={set.id}
                  className="border border-white/12 rounded-xl overflow-hidden bg-white/4"
                >
                  <div className="px-4 py-3 bg-white/6 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-white font-mono-num">
                          {formatDateShort(set.date)}
                        </span>
                        {set.label && (
                          <>
                            <span className="text-blue-200/40" aria-hidden="true">·</span>
                            <span className="font-medium text-sky-300">{set.label}</span>
                          </>
                        )}
                        {nearestW && (
                          <>
                            <span className="text-blue-200/40" aria-hidden="true">·</span>
                            <span className="font-mono-num text-blue-100/80">
                              {formatWeight(nearestW.weightKg, unit)}
                            </span>
                          </>
                        )}
                      </div>
                      {set.notes && (
                        <p className="text-xs text-blue-200/70 mt-0.5">{set.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <AppButton
                        variant="secondary"
                        size="xs"
                        onClick={() => openEditModal(set)}
                      >
                        Edit / Upload
                      </AppButton>
                      <AppIconButton
                        variant="danger"
                        iconSize="sm"
                        aria-label={`Delete photo set ${set.date}`}
                        onClick={() => onDeletePhotoSet(set.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </AppIconButton>
                    </div>
                  </div>

                  <div
                    className={`grid gap-4 p-4 ${
                      anglesToShow.length === 1
                        ? 'grid-cols-1 max-w-xs'
                        : 'grid-cols-1 sm:grid-cols-3'
                    }`}
                  >
                    {anglesToShow.map((ang) => {
                      const src = set.photos[ang];
                      return (
                        <div
                          key={ang}
                          className="border border-white/15 rounded-xl overflow-hidden bg-[#061028]"
                        >
                          <div className="px-3 py-1.5 bg-white/6 border-b border-white/10 flex items-center justify-between text-xs">
                            <span className="font-medium text-blue-100 capitalize">
                              {ang}
                            </span>
                            {src && (
                              <AppIconButton
                                iconSize="sm"
                                onClick={() =>
                                  setLightbox({
                                    src,
                                    date: set.date,
                                    angle: ang,
                                    label: set.label,
                                  })
                                }
                                aria-label={`Expand ${ang} photo`}
                              >
                                <Maximize2 className="w-3.5 h-3.5" />
                              </AppIconButton>
                            )}
                          </div>
                          <div className="relative aspect-[3/4] w-full">
                            {src ? (
                              <img
                                src={src}
                                alt={`${ang} pose on ${set.date}`}
                                className="w-full h-full object-cover cursor-pointer"
                                referrerPolicy="no-referrer"
                                onClick={() =>
                                  setLightbox({
                                    src,
                                    date: set.date,
                                    angle: ang,
                                    label: set.label,
                                  })
                                }
                              />
                            ) : (
                              <SilhouettePlaceholder
                                angle={ang}
                                date={set.date}
                                label={set.label}
                                compact
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AnimatedContent>

      {/* Upload / Edit Photo Set Modal */}
      {showUploadModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-theme="dark"
            className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          >
            <div className="glass-board rounded-2xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto overflow-x-hidden p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                <h3 className="text-lg font-semibold text-white">
                  {editingSetId ? 'Update Progress Photo Set' : 'Add Progress Photo Set'}
                </h3>
                <AppIconButton
                  aria-label="Close photo upload modal"
                  iconSize="sm"
                  onClick={() => setShowUploadModal(false)}
                >
                  <X className="w-4 h-4" />
                </AppIconButton>
              </div>

              <form onSubmit={handleSaveModal} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <label className="block text-xs font-medium text-blue-100/80 mb-1">Date</label>
                    <input
                      type="date"
                      required
                      value={uploadDate}
                      onChange={(e) => setUploadDate(e.target.value)}
                      className="w-full min-w-0 max-w-full block px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-medium text-blue-100/80 mb-1">
                      Milestone Label (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Week 12 Check-In"
                      value={uploadLabel}
                      onChange={(e) => setUploadLabel(e.target.value)}
                      className="w-full min-w-0 px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
                    />
                  </div>
                </div>

              <div>
                <label className="block text-xs font-medium text-blue-100/80 mb-1">
                  Notes (lighting, time of day, observations)
                </label>
                <input
                  type="text"
                  placeholder="e.g., Morning natural window light"
                  value={uploadNotes}
                  onChange={(e) => setUploadNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {ANGLES.map((ang) => {
                  const preview = uploadPhotos[ang];
                  return (
                    <div
                      key={ang}
                      className="glass-subcard rounded-xl p-3 flex flex-col items-center"
                    >
                      <span className="text-xs font-semibold text-white capitalize mb-2">
                        {ang} Photo
                      </span>
                      <div className="w-full aspect-[3/4] rounded-lg overflow-hidden border border-white/15 bg-[#061028] mb-2 flex items-center justify-center">
                        {preview ? (
                          <img
                            src={preview}
                            alt={`${ang} preview`}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <SilhouettePlaceholder angle={ang} compact />
                        )}
                      </div>
                      <div className="flex items-center gap-2 w-full">
                        <label className="flex-1 py-1.5 px-2 bg-white/10 border border-white/15 hover:bg-white/16 rounded-lg text-xs font-medium text-center text-white cursor-pointer">
                          {preview ? 'Change' : 'Choose File'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileChange(ang, e.target.files?.[0])}
                          />
                        </label>
                        {preview && (
                          <AppIconButton
                            variant="danger"
                            iconSize="sm"
                            onClick={() =>
                              setUploadPhotos((prev) => {
                                const next = { ...prev };
                                delete next[ang];
                                return next;
                              })
                            }
                            aria-label={`Remove ${ang} photo`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </AppIconButton>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <AppButton
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowUploadModal(false)}
                >
                  Cancel
                </AppButton>
                <AppButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isProcessingImg}
                >
                  {isProcessingImg ? 'Processing...' : 'Save Photo Set'}
                </AppButton>
              </div>
            </form>
            </div>
          </div>,
          document.body
        )}

      {/* Lightbox */}
      {lightbox &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-theme="dark"
            className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLightbox(null)}
          >
            <div
              className="max-w-2xl w-full glass-board rounded-2xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <div className="text-sm font-medium text-white capitalize">
                  {lightbox.angle} Pose ·{' '}
                  <span className="font-mono-num">{formatDateShort(lightbox.date)}</span>
                  {lightbox.label && ` · ${lightbox.label}`}
                </div>
                <AppIconButton
                  aria-label="Close photo lightbox"
                  iconSize="sm"
                  onClick={() => setLightbox(null)}
                >
                  <X className="w-4 h-4" />
                </AppIconButton>
              </div>
              <div className="bg-slate-950 flex items-center justify-center max-h-[75dvh]">
                <img
                  src={lightbox.src}
                  alt={`${lightbox.angle} pose`}
                  className="max-h-[75dvh] w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
