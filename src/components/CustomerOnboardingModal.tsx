import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Globe,
  Ruler,
  Scale,
  Target,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLanguage, LANGUAGE_OPTIONS } from '../i18n/translations';
import {
  GoalSettings,
  MEASUREMENT_META,
  MeasurementKey,
  UnitSystem,
} from '../types/tracker';
import {
  HabitReminder,
  getNotificationPermission,
  loadHabitReminders,
  requestBrowserNotificationPermission,
  saveHabitReminders,
} from '../utils/notifications';
import {
  calculateBmi,
  displayToCm,
  displayToKg,
  measureUnitLabel,
  todayIsoDate,
  weightUnitLabel,
} from '../utils/units';
import { AnimatedContent } from './ui/animated-content';
import { AppButton, AppIconButton } from './ui/app-button';
import { MaloxieLogoMark } from './ui/maloxie-logo';

export interface OnboardingPayload {
  unitSystem: UnitSystem;
  goalTitle: string;
  startWeightKg?: number;
  targetWeightKg?: number;
  heightCm?: number;
  targetDate?: string;
  measurementsCm: Partial<Record<MeasurementKey, number>>;
  reminderCount: number;
}

interface CustomerOnboardingModalProps {
  isOpen: boolean;
  initialUnit: UnitSystem;
  userName?: string | null;
  planName?: string;
  existingGoals: GoalSettings;
  onChangeUnit: (unit: UnitSystem) => void;
  onComplete: (payload: OnboardingPayload) => void;
  onSkip: () => void;
}

const TOTAL_STEPS = 4;

const FOCUS_PRESETS = [
  {
    id: 'fat-loss',
    label: 'Weight Loss',
    subtitle: 'Steady drop in scale weight and waist',
    goalTitle: 'Steady Fat Loss',
  },
  {
    id: 'recomp',
    label: 'Body Recomposition',
    subtitle: 'Build shape while trimming body fat',
    goalTitle: 'Body Recomposition',
  },
  {
    id: 'muscle',
    label: 'Muscle Gain',
    subtitle: 'Track size increases and strength gains',
    goalTitle: 'Lean Muscle Gain',
  },
  {
    id: 'maintain',
    label: 'Maintain & Check-In',
    subtitle: 'Consistent weekly habits and trends',
    goalTitle: 'Healthy Maintenance',
  },
] as const;

const ONBOARDING_MEASURE_KEYS: MeasurementKey[] = [
  'waist',
  'chest',
  'hips',
  'arms',
  'thighs',
  'shoulders',
];

const ONBOARDING_REMINDER_DAILY_ID = 'onboarding-daily-weigh-in';
const ONBOARDING_REMINDER_WEEKLY_ID = 'onboarding-weekly-checkin';

export const CustomerOnboardingModal: React.FC<CustomerOnboardingModalProps> = ({
  isOpen,
  initialUnit,
  userName,
  planName,
  existingGoals,
  onChangeUnit,
  onComplete,
  onSkip,
}) => {
  const { language, setLanguage } = useLanguage();
  const [step, setStep] = useState(0);
  const [unit, setUnit] = useState<UnitSystem>(initialUnit);
  const [selectedFocus, setSelectedFocus] = useState<string>('recomp');
  const [goalTitle, setGoalTitle] = useState<string>(() =>
    existingGoals.goalTitle && existingGoals.goalTitle !== 'My Body Progress Goal'
      ? existingGoals.goalTitle
      : 'Body Recomposition'
  );
  const [startWeightInput, setStartWeightInput] = useState('');
  const [targetWeightInput, setTargetWeightInput] = useState('');
  const [heightCmInput, setHeightCmInput] = useState('');
  const [heightFtInput, setHeightFtInput] = useState('');
  const [heightInInput, setHeightInInput] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [measureInputs, setMeasureInputs] = useState<Partial<Record<MeasurementKey, string>>>({});
  const [weeklyReminderEnabled, setWeeklyReminderEnabled] = useState(true);
  const [weeklyReminderTime, setWeeklyReminderTime] = useState('09:00');
  const [dailyReminderEnabled, setDailyReminderEnabled] = useState(false);
  const [dailyReminderTime, setDailyReminderTime] = useState('07:30');
  const [notifPermission, setNotifPermission] = useState(() => getNotificationPermission());
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setUnit(initialUnit);
  }, [initialUnit]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onSkip]);

  const firstName = useMemo(() => {
    if (!userName) return '';
    return userName.trim().split(/\s+/)[0] || '';
  }, [userName]);

  const parsedHeightCm = useMemo(() => {
    if (unit === 'metric') {
      const cm = parseFloat(heightCmInput);
      if (Number.isFinite(cm) && cm >= 50 && cm <= 300) return Number(cm.toFixed(1));
      return undefined;
    }
    const hasFt = heightFtInput.trim() !== '';
    const hasIn = heightInInput.trim() !== '';
    if (!hasFt && !hasIn) return undefined;
    const ft = hasFt ? parseFloat(heightFtInput) : 0;
    const inches = hasIn ? parseFloat(heightInInput) : 0;
    if (!Number.isFinite(ft) || !Number.isFinite(inches) || ft < 0 || inches < 0) return undefined;
    const totalCm = (ft * 12 + inches) * 2.54;
    if (totalCm >= 50 && totalCm <= 300) return Number(totalCm.toFixed(1));
    return undefined;
  }, [unit, heightCmInput, heightFtInput, heightInInput]);

  const parsedStartWeightKg = useMemo(() => {
    const raw = parseFloat(startWeightInput);
    if (!Number.isFinite(raw) || raw <= 0) return undefined;
    const kg = displayToKg(raw, unit);
    if (kg >= 1 && kg <= 500) return Number(kg.toFixed(2));
    return undefined;
  }, [startWeightInput, unit]);

  const parsedTargetWeightKg = useMemo(() => {
    const raw = parseFloat(targetWeightInput);
    if (!Number.isFinite(raw) || raw <= 0) return undefined;
    const kg = displayToKg(raw, unit);
    if (kg >= 1 && kg <= 500) return Number(kg.toFixed(2));
    return undefined;
  }, [targetWeightInput, unit]);

  const bmiPreview = useMemo(() => {
    if (!parsedStartWeightKg || !parsedHeightCm) return null;
    return calculateBmi(parsedStartWeightKg, parsedHeightCm);
  }, [parsedStartWeightKg, parsedHeightCm]);

  const handleUnitSelect = (nextUnit: UnitSystem) => {
    if (nextUnit === unit) return;
    setUnit(nextUnit);
    onChangeUnit(nextUnit);
    setValidationError(null);
  };

  const handleFocusSelect = (presetId: string, title: string) => {
    setSelectedFocus(presetId);
    setGoalTitle(title);
  };

  const handleNext = () => {
    setValidationError(null);
    if (step === 1) {
      if (startWeightInput.trim() && !parsedStartWeightKg) {
        setValidationError(`Please enter a valid starting weight in ${weightUnitLabel(unit)}.`);
        return;
      }
      if (targetWeightInput.trim() && !parsedTargetWeightKg) {
        setValidationError(`Please enter a valid target weight in ${weightUnitLabel(unit)}.`);
        return;
      }
      if (
        (unit === 'metric' && heightCmInput.trim() && !parsedHeightCm) ||
        (unit === 'imperial' &&
          (heightFtInput.trim() || heightInInput.trim()) &&
          !parsedHeightCm)
      ) {
        setValidationError(
          unit === 'metric'
            ? 'Please enter a height between 50 and 300 cm.'
            : 'Please enter a valid height in feet and inches.'
        );
        return;
      }
    }

    if (step === 2) {
      for (const key of ONBOARDING_MEASURE_KEYS) {
        const raw = (measureInputs[key] || '').trim();
        if (!raw) continue;
        const val = parseFloat(raw);
        if (!Number.isFinite(val) || val <= 0) {
          setValidationError(`Please enter a positive value for ${MEASUREMENT_META[key].label}.`);
          return;
        }
        const cm = displayToCm(val, unit);
        const maxCm = key === 'arms' ? 200 : 400;
        if (cm > maxCm) {
          setValidationError(`The ${MEASUREMENT_META[key].label} value looks too large.`);
          return;
        }
      }
    }

    setStep((prev) => Math.min(TOTAL_STEPS - 1, prev + 1));
  };

  const handleEnableBrowserAlerts = async () => {
    const nextPerm = await requestBrowserNotificationPermission();
    setNotifPermission(nextPerm);
  };

  const buildMeasurementsCm = (): Partial<Record<MeasurementKey, number>> => {
    const out: Partial<Record<MeasurementKey, number>> = {};
    for (const key of ONBOARDING_MEASURE_KEYS) {
      const raw = (measureInputs[key] || '').trim();
      if (!raw) continue;
      const num = parseFloat(raw);
      if (!Number.isFinite(num) || num <= 0) continue;
      const cm = Number(displayToCm(num, unit).toFixed(2));
      const maxCm = key === 'arms' ? 200 : 400;
      if (cm > 0 && cm <= maxCm) {
        out[key] = cm;
      }
    }
    return out;
  };

  const handleFinish = () => {
    setSaving(true);
    setValidationError(null);

    const measurementsCm = buildMeasurementsCm();

    // Update or create onboarding reminders without duplicating existing ones
    const existingReminders = loadHabitReminders().filter(
      (r) => r.id !== ONBOARDING_REMINDER_DAILY_ID && r.id !== ONBOARDING_REMINDER_WEEKLY_ID
    );
    const createdReminders: HabitReminder[] = [];
    if (weeklyReminderEnabled) {
      createdReminders.push({
        id: ONBOARDING_REMINDER_WEEKLY_ID,
        title: 'Sunday Weekly Check-In & Measurements',
        time: weeklyReminderTime || '09:00',
        cadence: 'weekly',
        enabled: true,
      });
    }
    if (dailyReminderEnabled) {
      createdReminders.push({
        id: ONBOARDING_REMINDER_DAILY_ID,
        title: 'Morning Weigh-In & Energy Check',
        time: dailyReminderTime || '07:30',
        cadence: 'daily',
        enabled: true,
      });
    }
    saveHabitReminders([...createdReminders, ...existingReminders]);

    onComplete({
      unitSystem: unit,
      goalTitle: goalTitle.trim().slice(0, 120) || 'My Body Progress Goal',
      startWeightKg: parsedStartWeightKg,
      targetWeightKg: parsedTargetWeightKg,
      heightCm: parsedHeightCm,
      targetDate: targetDate || undefined,
      measurementsCm,
      reminderCount: createdReminders.length,
    });
    setSaving(false);
  };

  if (!isOpen) return null;

  const wUnit = weightUnitLabel(unit);
  const mUnit = measureUnitLabel(unit);
  const enteredMeasurementsCount = Object.values(measureInputs).filter((v) => v?.trim()).length;
  const activeReminderCount =
    (weeklyReminderEnabled ? 1 : 0) + (dailyReminderEnabled ? 1 : 0);

  const stepLabels = ['Welcome', 'Goals', 'Baseline', 'Schedule'];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <AnimatedContent
        trigger="mount"
        distance={24}
        duration={0.45}
        className="w-full max-w-2xl my-auto"
      >
        <div className="glass-board-hero rounded-2xl overflow-hidden flex flex-col max-h-[calc(100dvh-2rem)]">
          {/* Header with Brand + Step Progress */}
          <div className="px-6 pt-5 pb-4 border-b border-white/10 space-y-4 shrink-0">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <MaloxieLogoMark className="h-11 w-auto max-w-[64px] shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-blue-200/75">
                    <span>{planName || 'Maloxie'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      Step {step + 1} of {TOTAL_STEPS}
                    </span>
                  </div>
                  <h2
                    id="onboarding-title"
                    className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight truncate"
                  >
                    {step === 0
                      ? firstName
                        ? `Welcome, ${firstName}`
                        : 'Welcome to Maloxie'
                      : step === 1
                        ? 'Set your primary goal'
                        : step === 2
                          ? 'Baseline measurements'
                          : 'Set your check-in rhythm'}
                  </h2>
                </div>
              </div>

              <AppIconButton
                aria-label="Skip onboarding"
                iconSize="sm"
                onClick={onSkip}
                className="shrink-0"
              >
                <X className="w-4 h-4" />
              </AppIconButton>
            </div>

            {/* Clean 4-segment progress track */}
            <div className="grid grid-cols-4 gap-2" aria-label="Onboarding progress">
              {stepLabels.map((label, idx) => {
                const completed = idx <= step;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      if (idx <= step) {
                        setValidationError(null);
                        setStep(idx);
                      }
                    }}
                    disabled={idx > step}
                    className="text-left group focus:outline-none disabled:cursor-default"
                  >
                    <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
                      <div
                        className="h-full w-full origin-left bg-gradient-to-r from-sky-400 to-indigo-400 transition-transform duration-300"
                        style={{ transform: completed ? 'scaleX(1)' : 'scaleX(0)' }}
                      />
                    </div>
                    <span
                      className={`mt-1.5 block text-[11px] font-medium truncate ${
                        idx === step
                          ? 'text-sky-200'
                          : idx < step
                            ? 'text-blue-200/80 group-hover:text-white'
                            : 'text-blue-200/45'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step Content */}
          <div className="px-6 py-5 overflow-y-auto flex-1 space-y-5">
            {validationError && (
              <div
                role="alert"
                className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs sm:text-sm text-rose-100"
              >
                {validationError}
              </div>
            )}

            {step === 0 && (
              <div className="space-y-5">
                <p className="text-sm text-blue-100/80 leading-relaxed max-w-xl">
                  Your tracker starts clean so every weight, tape reading, and goal is yours. Take a minute to pick your preferences—everything can be edited later.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Measurement Units */}
                  <div className="space-y-2">
                    <span className="text-xs font-medium text-blue-100/85 block">
                      Measurement Units
                    </span>
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-white/8 border border-white/12 rounded-xl">
                      <AppButton
                        variant={unit === 'imperial' ? 'segment-active' : 'segment'}
                        size="sm"
                        fullWidth
                        onClick={() => handleUnitSelect('imperial')}
                      >
                        lbs · in
                      </AppButton>
                      <AppButton
                        variant={unit === 'metric' ? 'segment-active' : 'segment'}
                        size="sm"
                        fullWidth
                        onClick={() => handleUnitSelect('metric')}
                      >
                        kg · cm
                      </AppButton>
                    </div>
                  </div>

                  {/* Language */}
                  <div className="space-y-2">
                    <label
                      htmlFor="onboarding-language"
                      className="flex items-center gap-1.5 text-xs font-medium text-blue-100/85"
                    >
                      <Globe className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span>Language</span>
                    </label>
                    <select
                      id="onboarding-language"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                      className="w-full min-h-[42px] px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl focus:outline-none focus:border-sky-400"
                    >
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <option key={opt.code} value={opt.code} className="bg-[#091534] text-white">
                          {opt.nativeLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Focus Selection */}
                <div className="space-y-2.5 pt-1">
                  <span className="text-xs font-medium text-blue-100/85 block">
                    What are you focusing on first?
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {FOCUS_PRESETS.map((preset) => {
                      const active = selectedFocus === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleFocusSelect(preset.id, preset.goalTitle)}
                          className={`text-left rounded-xl p-3.5 border transition-colors min-h-[64px] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                            active
                              ? 'bg-sky-400/18 border-sky-300/60 text-white'
                              : 'bg-white/5 border-white/12 text-blue-100/85 hover:bg-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold">{preset.label}</span>
                            {active && <Check className="w-4 h-4 text-sky-300 shrink-0" />}
                          </div>
                          <span className="text-xs text-blue-200/70 mt-1 block">
                            {preset.subtitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <p className="text-sm text-blue-100/80 leading-relaxed">
                  Add your goal name and optional starting numbers. Leaving a field blank is completely fine—you can update these in Goals & Sizes anytime.
                </p>

                <div>
                  <label
                    htmlFor="onboarding-goal-title"
                    className="flex items-center gap-1.5 text-xs font-medium text-blue-100/85 mb-1.5"
                  >
                    <Target className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span>Goal Name</span>
                  </label>
                  <input
                    id="onboarding-goal-title"
                    type="text"
                    maxLength={120}
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    placeholder="e.g., 16-Week Body Recomposition"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="onboarding-start-weight"
                      className="flex items-center gap-1.5 text-xs font-medium text-blue-100/85 mb-1.5"
                    >
                      <Scale className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span>Starting Weight ({wUnit}, optional)</span>
                    </label>
                    <input
                      id="onboarding-start-weight"
                      type="number"
                      step="0.1"
                      min="1"
                      inputMode="decimal"
                      value={startWeightInput}
                      onChange={(e) => setStartWeightInput(e.target.value)}
                      placeholder={unit === 'metric' ? 'e.g., 75.0' : 'e.g., 165.0'}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="onboarding-target-weight"
                      className="text-xs font-medium text-blue-100/85 block mb-1.5"
                    >
                      Target Weight ({wUnit}, optional)
                    </label>
                    <input
                      id="onboarding-target-weight"
                      type="number"
                      step="0.1"
                      min="1"
                      inputMode="decimal"
                      value={targetWeightInput}
                      onChange={(e) => setTargetWeightInput(e.target.value)}
                      placeholder={unit === 'metric' ? 'e.g., 68.0' : 'e.g., 150.0'}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num focus:outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {unit === 'metric' ? (
                    <div>
                      <label
                        htmlFor="onboarding-height-cm"
                        className="text-xs font-medium text-blue-100/85 block mb-1.5"
                      >
                        Height (cm, optional)
                      </label>
                      <input
                        id="onboarding-height-cm"
                        type="number"
                        step="0.5"
                        min="50"
                        max="300"
                        inputMode="decimal"
                        value={heightCmInput}
                        onChange={(e) => setHeightCmInput(e.target.value)}
                        placeholder="e.g., 173"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num focus:outline-none focus:border-sky-400"
                      />
                    </div>
                  ) : (
                    <div>
                      <span className="text-xs font-medium text-blue-100/85 block mb-1.5">
                        Height (ft / in, optional)
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          id="onboarding-height-ft"
                          aria-label="Height in feet"
                          type="number"
                          min="2"
                          max="8"
                          inputMode="numeric"
                          value={heightFtInput}
                          onChange={(e) => setHeightFtInput(e.target.value)}
                          placeholder="ft (e.g., 5)"
                          className="w-full min-h-[44px] px-3 py-2.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num focus:outline-none focus:border-sky-400"
                        />
                        <input
                          id="onboarding-height-in"
                          aria-label="Height in inches"
                          type="number"
                          min="0"
                          max="11"
                          step="0.5"
                          inputMode="decimal"
                          value={heightInInput}
                          onChange={(e) => setHeightInInput(e.target.value)}
                          placeholder="in (e.g., 8)"
                          className="w-full min-h-[44px] px-3 py-2.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num focus:outline-none focus:border-sky-400"
                        />
                      </div>
                    </div>
                  )}

                  <div className="min-w-0">
                    <label
                      htmlFor="onboarding-target-date"
                      className="text-xs font-medium text-blue-100/85 block mb-1.5"
                    >
                      Target Date (optional)
                    </label>
                    <input
                      id="onboarding-target-date"
                      type="date"
                      min={todayIsoDate()}
                      value={targetDate}
                      onChange={(e) => setTargetDate(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num focus:outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                {(bmiPreview || (parsedStartWeightKg && parsedTargetWeightKg)) && (
                  <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sky-200/90 font-mono-num">
                    {bmiPreview && (
                      <span>
                        Starting BMI: {bmiPreview.bmi.toFixed(1)} ({bmiPreview.category})
                      </span>
                    )}
                    {bmiPreview && parsedStartWeightKg && parsedTargetWeightKg && (
                      <span aria-hidden="true" className="text-white/30">
                        ·
                      </span>
                    )}
                    {parsedStartWeightKg && parsedTargetWeightKg && (
                      <span>
                        Goal distance:{' '}
                        {(
                          Math.abs(parseFloat(startWeightInput) - parseFloat(targetWeightInput))
                        ).toFixed(1)}{' '}
                        {wUnit}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 text-sm text-blue-100/80 leading-relaxed">
                  <Ruler className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                  <p>
                    Optional baseline tape readings in <span className="font-mono-num text-white">{mUnit}</span>. Even logging just your waist gives you a strong Day 1 benchmark.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {ONBOARDING_MEASURE_KEYS.map((key) => {
                    const meta = MEASUREMENT_META[key];
                    return (
                      <div key={key}>
                        <label
                          htmlFor={`onboarding-m-${key}`}
                          className="text-xs font-medium text-blue-100/85 block mb-1.5"
                        >
                          {meta.shortLabel} ({mUnit})
                        </label>
                        <input
                          id={`onboarding-m-${key}`}
                          type="number"
                          step="0.1"
                          min="0"
                          inputMode="decimal"
                          value={measureInputs[key] || ''}
                          onChange={(e) =>
                            setMeasureInputs((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                          placeholder="—"
                          className="w-full min-h-[44px] px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num focus:outline-none focus:border-sky-400"
                        />
                      </div>
                    );
                  })}
                </div>

                <p className="text-xs text-blue-200/65">
                  You can skip any field and log thighs, calves, neck, or clothing sizes anytime inside Logs & Measures.
                </p>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <p className="text-sm text-blue-100/80 leading-relaxed">
                  Pick a lightweight check-in rhythm to keep momentum. Reminders run locally while Maloxie is open or installed on your home screen.
                </p>

                <div className="space-y-2.5">
                  <div className="glass-subcard rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-[200px]">
                      <input
                        type="checkbox"
                        checked={weeklyReminderEnabled}
                        onChange={(e) => setWeeklyReminderEnabled(e.target.checked)}
                        className="w-4 h-4 accent-sky-400 rounded shrink-0"
                      />
                      <div>
                        <span className="text-sm font-medium text-white block">
                          Weekly Check-In (Sundays)
                        </span>
                        <span className="text-xs text-blue-200/65 block">
                          Weigh-in, tape check, and optional progress photos
                        </span>
                      </div>
                    </label>
                    <input
                      aria-label="Weekly check-in reminder time"
                      type="time"
                      value={weeklyReminderTime}
                      disabled={!weeklyReminderEnabled}
                      onChange={(e) => setWeeklyReminderTime(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num disabled:opacity-40 focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <div className="glass-subcard rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-[200px]">
                      <input
                        type="checkbox"
                        checked={dailyReminderEnabled}
                        onChange={(e) => setDailyReminderEnabled(e.target.checked)}
                        className="w-4 h-4 accent-sky-400 rounded shrink-0"
                      />
                      <div>
                        <span className="text-sm font-medium text-white block">
                          Daily Morning Weigh-In
                        </span>
                        <span className="text-xs text-blue-200/65 block">
                          Quick daily average log and energy note
                        </span>
                      </div>
                    </label>
                    <input
                      aria-label="Daily weigh-in reminder time"
                      type="time"
                      value={dailyReminderTime}
                      disabled={!dailyReminderEnabled}
                      onChange={(e) => setDailyReminderTime(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num disabled:opacity-40 focus:outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                {activeReminderCount > 0 && notifPermission === 'default' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-blue-200/75">
                      Allow browser alerts so reminders pop up on time.
                    </span>
                    <AppButton
                      variant="secondary"
                      size="xs"
                      onClick={() => void handleEnableBrowserAlerts()}
                    >
                      <Bell className="w-3.5 h-3.5 shrink-0" />
                      <span>Enable Notifications</span>
                    </AppButton>
                  </div>
                )}

                {notifPermission === 'granted' && activeReminderCount > 0 && (
                  <p className="text-xs text-emerald-300/90">
                    Browser notifications are enabled for your reminders.
                  </p>
                )}

                {/* Quiet Unboxed Setup Summary */}
                <div className="pt-4 border-t border-white/10 space-y-1.5">
                  <span className="text-xs font-medium text-sky-300 block">
                    Ready to start
                  </span>
                  <p className="text-xs sm:text-sm text-blue-100/80 font-mono-num leading-relaxed">
                    {goalTitle.trim() || 'My Body Progress Goal'}
                    {' · '}
                    {unit === 'imperial' ? 'lbs / in' : 'kg / cm'}
                    {parsedStartWeightKg ? ` · Start ${startWeightInput.trim()} ${wUnit}` : ''}
                    {parsedTargetWeightKg ? ` · Target ${targetWeightInput.trim()} ${wUnit}` : ''}
                    {enteredMeasurementsCount > 0
                      ? ` · ${enteredMeasurementsCount} baseline measure${enteredMeasurementsCount > 1 ? 's' : ''}`
                      : ''}
                    {activeReminderCount > 0
                      ? ` · ${activeReminderCount} reminder${activeReminderCount > 1 ? 's' : ''}`
                      : ''}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer Navigation */}
          <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              {step > 0 ? (
                <AppButton
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setValidationError(null);
                    setStep((prev) => Math.max(0, prev - 1));
                  }}
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>Back</span>
                </AppButton>
              ) : (
                <AppButton variant="ghost" size="sm" onClick={onSkip}>
                  <span>Skip setup</span>
                </AppButton>
              )}
            </div>

            <div className="flex items-center gap-2">
              {step > 0 && (
                <AppButton
                  variant="ghost"
                  size="sm"
                  onClick={onSkip}
                  className="hidden sm:inline-flex"
                >
                  <span>Skip</span>
                </AppButton>
              )}

              {step < TOTAL_STEPS - 1 ? (
                <AppButton variant="primary" size="md" onClick={handleNext}>
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </AppButton>
              ) : (
                <AppButton
                  variant="primary"
                  size="md"
                  disabled={saving}
                  onClick={handleFinish}
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{saving ? 'Saving...' : 'Go to Dashboard'}</span>
                </AppButton>
              )}
            </div>
          </div>
        </div>
      </AnimatedContent>
    </div>
  );
};
