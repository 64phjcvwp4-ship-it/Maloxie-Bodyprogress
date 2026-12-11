import React, { useEffect, useMemo, useState } from 'react';
import { Check, Pin, Plus, RotateCcw, Shirt, Sparkles, Target, Trash2 } from 'lucide-react';
import {
  CLOTHING_CATEGORY_LABELS,
  CLOTHING_FIT_LABELS,
  ClothingCategory,
  ClothingFit,
  ClothingSizeEntry,
  GoalSettings,
  MEASUREMENT_META,
  MeasurementEntry,
  MeasurementKey,
  UnitSystem,
  WeightEntry,
  WinNote,
} from '../types/tracker';
import {
  calculateBmi,
  cmToDisplay,
  displayToCm,
  displayToKg,
  formatDateShort,
  formatMeasure,
  kgToDisplay,
  measureUnitLabel,
  todayIsoDate,
  weightUnitLabel,
} from '../utils/units';
import { AnimatedContent } from './ui/animated-content';
import { AppButton, AppIconButton } from './ui/app-button';

interface GoalsSizesViewProps {
  unit: UnitSystem;
  goals: GoalSettings;
  weightLogs: WeightEntry[];
  measurementLogs: MeasurementEntry[];
  clothingSizes: ClothingSizeEntry[];
  wins: WinNote[];
  isSampleData: boolean;
  onUpdateGoals: (goals: GoalSettings) => void;
  onAddClothingSize: (entry: Omit<ClothingSizeEntry, 'id'>) => void;
  onDeleteClothingSize: (id: string) => void;
  onAddWin: (win: Omit<WinNote, 'id'>) => void;
  onTogglePinWin: (id: string) => void;
  onDeleteWin: (id: string) => void;
  onClearAllData: () => void;
  onRestoreSampleData: () => void;
}

const GOAL_MEASUREMENT_KEYS: MeasurementKey[] = [
  'chest',
  'waist',
  'hips',
  'arms',
  'thighs',
  'shoulders',
];

const isUntouchedDefaultGoal = (g: GoalSettings) =>
  g.goalTitle === 'My Body Progress Goal' &&
  g.targetWeightKg === undefined &&
  g.targetBodyFatPct === undefined &&
  g.heightCm === undefined &&
  !g.targetDate &&
  Object.keys(g.targetMeasurementsCm || {}).length === 0;

export const GoalsSizesView: React.FC<GoalsSizesViewProps> = ({
  unit,
  goals,
  weightLogs,
  measurementLogs,
  clothingSizes,
  wins,
  isSampleData,
  onUpdateGoals,
  onAddClothingSize,
  onDeleteClothingSize,
  onAddWin,
  onTogglePinWin,
  onDeleteWin,
  onClearAllData,
  onRestoreSampleData,
}) => {
  const [goalTitle, setGoalTitle] = useState(
    isUntouchedDefaultGoal(goals) ? '' : goals.goalTitle
  );
  const [targetWeightInput, setTargetWeightInput] = useState(
    goals.targetWeightKg !== undefined
      ? kgToDisplay(goals.targetWeightKg, unit).toFixed(1)
      : ''
  );
  const [targetBfInput, setTargetBfInput] = useState(
    goals.targetBodyFatPct !== undefined ? goals.targetBodyFatPct.toFixed(1) : ''
  );
  const [heightInput, setHeightInput] = useState(
    goals.heightCm !== undefined ? String(Math.round(goals.heightCm)) : ''
  );
  const [targetDate, setTargetDate] = useState(goals.targetDate || '');
  const [targetMeasureInputs, setTargetMeasureInputs] = useState<
    Partial<Record<MeasurementKey, string>>
  >(() => {
    const obj: Partial<Record<MeasurementKey, string>> = {};
    GOAL_MEASUREMENT_KEYS.forEach((k) => {
      const val = goals.targetMeasurementsCm[k];
      if (val !== undefined) obj[k] = cmToDisplay(val, unit).toFixed(1);
    });
    return obj;
  });
  const [goalsSaved, setGoalsSaved] = useState(false);

  useEffect(() => {
    setGoalTitle(isUntouchedDefaultGoal(goals) ? '' : goals.goalTitle);
    setTargetWeightInput(
      goals.targetWeightKg !== undefined
        ? kgToDisplay(goals.targetWeightKg, unit).toFixed(1)
        : ''
    );
    setTargetBfInput(
      goals.targetBodyFatPct !== undefined ? goals.targetBodyFatPct.toFixed(1) : ''
    );
    setHeightInput(
      goals.heightCm !== undefined ? String(Math.round(goals.heightCm)) : ''
    );
    setTargetDate(goals.targetDate || '');
    const obj: Partial<Record<MeasurementKey, string>> = {};
    GOAL_MEASUREMENT_KEYS.forEach((k) => {
      const val = goals.targetMeasurementsCm[k];
      if (val !== undefined) obj[k] = cmToDisplay(val, unit).toFixed(1);
    });
    setTargetMeasureInputs(obj);
  }, [unit, goals]);

  const [cDate, setCDate] = useState(todayIsoDate());
  const [cCategory, setCCategory] = useState<ClothingCategory>('bottoms');
  const [cSize, setCSize] = useState('');
  const [cFit, setCFit] = useState<ClothingFit>('just_right');
  const [cNotes, setCNotes] = useState('');

  const [winCategory, setWinCategory] = useState<WinNote['category']>('win');
  const [winDate, setWinDate] = useState(todayIsoDate());
  const [winTitle, setWinTitle] = useState('');
  const [winContent, setWinContent] = useState('');
  const [winFilter, setWinFilter] = useState<'all' | WinNote['category']>('all');

  const latestWeight = useMemo(() => {
    if (weightLogs.length === 0) return undefined;
    return [...weightLogs].sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [weightLogs]);

  const latestMeasure = useMemo(() => {
    if (measurementLogs.length === 0) return undefined;
    return [...measurementLogs].sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [measurementLogs]);

  const [bmiWeightInput, setBmiWeightInput] = useState('');
  const [bmiHeightInput, setBmiHeightInput] = useState('');

  const effectiveBmiWeightKg = bmiWeightInput
    ? displayToKg(parseFloat(bmiWeightInput), unit)
    : latestWeight?.weightKg;
  const effectiveBmiHeightCm = bmiHeightInput
    ? parseFloat(bmiHeightInput)
    : goals.heightCm;
  const bmiResult =
    effectiveBmiWeightKg && effectiveBmiHeightCm
      ? calculateBmi(effectiveBmiWeightKg, effectiveBmiHeightCm)
      : null;

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    const nextTargets: Partial<Record<MeasurementKey, number>> = {
      ...goals.targetMeasurementsCm,
    };
    GOAL_MEASUREMENT_KEYS.forEach((k) => {
      const raw = targetMeasureInputs[k];
      if (raw && raw.trim() !== '') {
        const parsed = parseFloat(raw);
        if (!Number.isNaN(parsed) && parsed > 0) {
          nextTargets[k] = displayToCm(parsed, unit);
        }
      } else {
        delete nextTargets[k];
      }
    });

    const parsedW = targetWeightInput.trim() ? parseFloat(targetWeightInput) : undefined;
    const parsedBf = targetBfInput.trim() ? parseFloat(targetBfInput) : undefined;
    const parsedH = heightInput.trim() ? parseFloat(heightInput) : undefined;

    onUpdateGoals({
      ...goals,
      goalTitle: goalTitle.trim() || 'My Body Progress Goal',
      targetWeightKg:
        parsedW && !Number.isNaN(parsedW) ? displayToKg(parsedW, unit) : undefined,
      targetBodyFatPct: parsedBf && !Number.isNaN(parsedBf) ? parsedBf : undefined,
      heightCm: parsedH && !Number.isNaN(parsedH) ? parsedH : undefined,
      targetDate: targetDate || undefined,
      targetMeasurementsCm: nextTargets,
    });
    setGoalsSaved(true);
    setTimeout(() => setGoalsSaved(false), 2000);
  };

  const handleAddClothing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cSize.trim()) return;
    onAddClothingSize({
      date: cDate,
      category: cCategory,
      sizeLabel: cSize.trim(),
      fit: cFit,
      notes: cNotes.trim() || undefined,
    });
    setCSize('');
    setCNotes('');
  };

  const handleAddWinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!winTitle.trim() || !winContent.trim()) return;
    onAddWin({
      date: winDate,
      category: winCategory,
      title: winTitle.trim(),
      content: winContent.trim(),
      pinned: false,
    });
    setWinTitle('');
    setWinContent('');
  };

  const sortedSizes = useMemo(
    () => [...clothingSizes].sort((a, b) => b.date.localeCompare(a.date)),
    [clothingSizes]
  );

  const filteredWins = useMemo(() => {
    return [...wins]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((w) => winFilter === 'all' || w.category === winFilter);
  }, [wins, winFilter]);

  return (
    <div className="space-y-6">
      {/* GOAL SETTING SECTION */}
      <AnimatedContent
        trigger="mount"
        distance={28}
        duration={0.65}
        blur={3}
        className="glass-board rounded-2xl p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <Target className="w-4 h-4 text-sky-300" />
            <div>
              <h3 className="text-base font-semibold text-white">
                Goal Setting (Target Weight & Measurements)
              </h3>
              <p className="text-xs text-blue-200/70">
                Targets automatically draw reference lines on your trend charts
              </p>
            </div>
          </div>

          <AppButton
            variant="secondary"
            size="sm"
            onClick={() =>
              onUpdateGoals({ ...goals, showBmiCalculator: !goals.showBmiCalculator })
            }
          >
            {goals.showBmiCalculator ? 'Hide BMI Calculator' : 'Show BMI Calculator'}
          </AppButton>
        </div>

        <form onSubmit={handleSaveGoals} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                Goal Name
              </label>
              <input
                type="text"
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="e.g., 16-Week Recomposition"
                className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                Target Weight ({weightUnitLabel(unit)})
              </label>
              <input
                type="number"
                step="0.1"
                value={targetWeightInput}
                onChange={(e) => setTargetWeightInput(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                Target Body Fat %
              </label>
              <input
                type="number"
                step="0.1"
                value={targetBfInput}
                onChange={(e) => setTargetBfInput(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                Height (cm, for BMI)
              </label>
              <input
                type="number"
                step="1"
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
                placeholder="173"
                className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-blue-100/80">
                Target Body Measurements ({measureUnitLabel(unit)})
              </span>
              <div className="flex items-center gap-2 text-xs text-blue-200/70">
                <span>Target Date:</span>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="px-2 py-1 bg-white/8 border border-white/15 rounded-lg font-mono-num text-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {GOAL_MEASUREMENT_KEYS.map((key) => {
                const currentVal = latestMeasure?.valuesCm[key];
                const targetVal = goals.targetMeasurementsCm[key];
                return (
                  <div key={key} className="p-3 glass-subcard rounded-xl">
                    <label className="block text-xs font-medium text-blue-100/85 mb-1">
                      {MEASUREMENT_META[key].shortLabel}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Target"
                      value={targetMeasureInputs[key] || ''}
                      onChange={(e) =>
                        setTargetMeasureInputs((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-sm bg-white/10 border border-white/15 text-white rounded-lg font-mono-num"
                    />
                    <div className="mt-1.5 text-[11px] text-blue-200/65 font-mono-num">
                      Now: {formatMeasure(currentVal, unit)}
                      {currentVal !== undefined && targetVal !== undefined && (
                        <span className="block text-sky-300/80">
                          Diff: {formatMeasure(Math.abs(currentVal - targetVal), unit)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end">
            <AppButton
              type="submit"
              variant="primary"
              size="md"
            >
              {goalsSaved ? (
                <>
                  <Check className="w-4 h-4" />
                  Goals Updated
                </>
              ) : (
                'Save Target Goals'
              )}
            </AppButton>
          </div>
        </form>
      </AnimatedContent>

      {/* OPTIONAL BMI CALCULATOR */}
      {goals.showBmiCalculator && (
        <AnimatedContent
          trigger="mount"
          distance={24}
          duration={0.55}
          blur={3}
          className="glass-board rounded-2xl p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-white">
                BMI Calculator (Optional)
              </h3>
              <p className="text-xs text-blue-200/70 mt-0.5">
                Auto-syncs with your latest weight and height, or enter custom values to test
              </p>
            </div>

            {bmiResult && (
              <div className="text-right">
                <span className="text-2xl font-display font-bold text-sky-300 font-mono-num">
                  {bmiResult.bmi.toFixed(1)}
                </span>
                <span className="block text-xs font-medium text-indigo-200">
                  {bmiResult.category}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 pt-4 border-t border-white/10">
            <div>
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                Weight ({weightUnitLabel(unit)})
              </label>
              <input
                type="number"
                step="0.1"
                placeholder={
                  latestWeight
                    ? kgToDisplay(latestWeight.weightKg, unit).toFixed(1)
                    : 'Enter weight'
                }
                value={bmiWeightInput}
                onChange={(e) => setBmiWeightInput(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                Height (cm)
              </label>
              <input
                type="number"
                step="1"
                placeholder={goals.heightCm ? String(goals.heightCm) : '173'}
                value={bmiHeightInput}
                onChange={(e) => setBmiHeightInput(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num"
              />
            </div>
            <div className="flex items-end">
              <p className="text-xs text-blue-200/70 leading-relaxed">
                Standard ranges: Underweight &lt;18.5 · Healthy 18.5–24.9 · Overweight 25–29.9 ·
                30+. Muscle mass is not separated by BMI.
              </p>
            </div>
          </div>
        </AnimatedContent>
      )}

      {/* CLOTHING SIZE TRACKER + MOTIVATION & WINS */}
      <AnimatedContent
        trigger="scroll"
        threshold={0.05}
        distance={32}
        duration={0.65}
        stagger={0.1}
        className="grid grid-cols-1 xl:grid-cols-12 gap-6"
      >
        {/* Clothing Size Tracker */}
        <div className="xl:col-span-5 glass-board rounded-2xl p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Shirt className="w-4 h-4 text-sky-300" />
            <div>
              <h3 className="text-base font-semibold text-white">Clothing Size Tracker</h3>
              <p className="text-xs text-blue-200/70">
                Track how tops, jeans, and activewear fit over time
              </p>
            </div>
          </div>

          <form onSubmit={handleAddClothing} className="space-y-3 pb-4 border-b border-white/10">
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <label className="block text-xs font-medium text-blue-100/80 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={cDate}
                  onChange={(e) => setCDate(e.target.value)}
                  className="w-full min-w-0 max-w-full block px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-blue-100/80 mb-1">
                  Category
                </label>
                <select
                  value={cCategory}
                  onChange={(e) => setCCategory(e.target.value as ClothingCategory)}
                  className="w-full px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white rounded-xl"
                >
                  {Object.entries(CLOTHING_CATEGORY_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k} className="bg-[#091534]">
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-blue-100/80 mb-1">
                  Size Label
                </label>
                <input
                  type="text"
                  required
                  placeholder='e.g., 31" / Medium'
                  value={cSize}
                  onChange={(e) => setCSize(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-blue-100/80 mb-1">Fit</label>
                <select
                  value={cFit}
                  onChange={(e) => setCFit(e.target.value as ClothingFit)}
                  className="w-full px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white rounded-xl"
                >
                  {Object.entries(CLOTHING_FIT_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k} className="bg-[#091534]">
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Fit note (e.g., no belt needed)"
                value={cNotes}
                onChange={(e) => setCNotes(e.target.value)}
                className="flex-1 px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
              />
              <AppButton
                type="submit"
                variant="primary"
                size="sm"
                className="shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </AppButton>
            </div>
          </form>

          <div className="mt-4 space-y-2.5 overflow-y-auto max-h-80">
            {sortedSizes.length === 0 ? (
              <p className="text-sm text-blue-200/70 text-center py-6">
                No clothing size entries yet.
              </p>
            ) : (
              sortedSizes.map((item) => (
                <div
                  key={item.id}
                  className="p-3 glass-subcard rounded-xl flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-white">{item.sizeLabel}</span>
                      <span className="text-blue-200/40" aria-hidden="true">·</span>
                      <span className="text-blue-100/80">
                        {CLOTHING_CATEGORY_LABELS[item.category]}
                      </span>
                      <span className="text-blue-200/40" aria-hidden="true">·</span>
                      <span
                        className={`font-medium ${
                          item.fit === 'just_right' || item.fit === 'loose'
                            ? 'text-emerald-300'
                            : 'text-amber-300'
                        }`}
                      >
                        {CLOTHING_FIT_LABELS[item.fit]}
                      </span>
                    </div>
                    {item.notes && (
                      <p className="text-xs text-blue-200/70 mt-1">{item.notes}</p>
                    )}
                    <span className="text-[11px] text-blue-200/50 font-mono-num block mt-1">
                      {formatDateShort(item.date)}
                    </span>
                  </div>
                  <AppIconButton
                    variant="danger"
                    iconSize="sm"
                    aria-label={`Delete clothing entry ${item.sizeLabel}`}
                    onClick={() => onDeleteClothingSize(item.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </AppIconButton>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Motivation Notes & Wins Section */}
        <div className="xl:col-span-7 glass-board rounded-2xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-300" />
              <div>
                <h3 className="text-base font-semibold text-white">
                  Motivation Notes & Wins
                </h3>
                <p className="text-xs text-blue-200/70">
                  Capture non-scale victories, strength PRs, and personal reminders
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-white/8 border border-white/10 rounded-xl">
              {(['all', 'win', 'milestone', 'motivation'] as const).map((cat) => (
                <AppButton
                  key={cat}
                  variant={winFilter === cat ? 'segment-indigo' : 'segment'}
                  size="xs"
                  onClick={() => setWinFilter(cat)}
                  className="capitalize"
                >
                  {cat === 'all' ? 'All' : `${cat}s`}
                </AppButton>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleAddWinSubmit}
            className="space-y-3 pb-4 border-b border-white/10"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="date"
                required
                value={winDate}
                onChange={(e) => setWinDate(e.target.value)}
                className="w-full min-w-0 max-w-full block px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num"
              />
              <select
                value={winCategory}
                onChange={(e) => setWinCategory(e.target.value as WinNote['category'])}
                className="px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white rounded-xl"
              >
                <option value="win" className="bg-[#091534]">Win / Non-Scale Victory</option>
                <option value="milestone" className="bg-[#091534]">Milestone</option>
                <option value="motivation" className="bg-[#091534]">Motivation Note</option>
              </select>
              <input
                type="text"
                required
                placeholder="Headline (e.g., Belt moved one notch)"
                value={winTitle}
                onChange={(e) => setWinTitle(e.target.value)}
                className="px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Write a note about how you feel or what you achieved..."
                value={winContent}
                onChange={(e) => setWinContent(e.target.value)}
                className="flex-1 px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
              />
              <AppButton
                type="submit"
                variant="primary"
                size="sm"
                className="shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Save Note
              </AppButton>
            </div>
          </form>

          <div className="mt-4 space-y-3 overflow-y-auto max-h-80">
            {filteredWins.length === 0 ? (
              <p className="text-sm text-blue-200/70 text-center py-6">
                No notes in this category yet.
              </p>
            ) : (
              filteredWins.map((w) => (
                <div
                  key={w.id}
                  className="p-3.5 glass-subcard rounded-xl flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-blue-200/70">
                      <span className="capitalize font-medium text-emerald-300">
                        {w.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{formatDateShort(w.date)}</span>
                      {w.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-300 font-medium">Pinned</span>
                        </>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-white mt-1">{w.title}</h4>
                    <p className="text-xs text-blue-100/75 mt-0.5 leading-relaxed">
                      {w.content}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <AppIconButton
                      variant={w.pinned ? 'active' : 'default'}
                      iconSize="sm"
                      onClick={() => onTogglePinWin(w.id)}
                      aria-label="Pin win to overview"
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </AppIconButton>
                    <AppIconButton
                      variant="danger"
                      iconSize="sm"
                      onClick={() => onDeleteWin(w.id)}
                      aria-label="Delete win note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </AppIconButton>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </AnimatedContent>

      {/* DATA MANAGEMENT FOOTER CARD */}
      <AnimatedContent
        trigger="scroll"
        threshold={0.05}
        distance={24}
        duration={0.6}
        className="glass-board rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <h4 className="text-sm font-semibold text-white">Your Tracker Data</h4>
          <p className="text-xs text-blue-200/70 mt-0.5">
            {isSampleData
              ? 'Currently showing sample progress data. Clear it anytime to start your own clean log.'
              : 'All logs, goals, and photos are saved privately to your Maloxie account.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AppButton
            variant="secondary"
            size="sm"
            onClick={onRestoreSampleData}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Load Sample Data
          </AppButton>
          <AppButton
            variant="danger"
            size="sm"
            onClick={onClearAllData}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All & Start Fresh
          </AppButton>
        </div>
      </AnimatedContent>
    </div>
  );
};
