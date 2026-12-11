import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Flame,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  GoalSettings,
  MeasurementEntry,
  UnitSystem,
  WeightEntry,
  WinNote,
} from '../types/tracker';
import {
  displayToKg,
  formatDateShort,
  formatMeasure,
  formatMeasureDelta,
  formatMonthLabel,
  formatWeight,
  formatWeightDelta,
  sumMeasurementsCm,
  todayIsoDate,
  weightUnitLabel,
} from '../utils/units';
import { MeasurementTrendChart, WeightTrendChart } from './Charts';
import { AnimatedContent } from './ui/animated-content';
import { AppButton } from './ui/app-button';
import { useLanguage } from '../i18n/LanguageContext';

interface OverviewViewProps {
  unit: UnitSystem;
  weightLogs: WeightEntry[];
  measurementLogs: MeasurementEntry[];
  goals: GoalSettings;
  wins: WinNote[];
  onAddWeight: (entry: Omit<WeightEntry, 'id'>) => void;
  onOpenWeeklyCheckIn: () => void;
  onNavigate: (tab: 'overview' | 'logs' | 'photos' | 'goals') => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  unit,
  weightLogs,
  measurementLogs,
  goals,
  wins,
  onAddWeight,
  onOpenWeeklyCheckIn,
  onNavigate,
}) => {
  const { t } = useLanguage();
  const [date, setDate] = useState(todayIsoDate());
  const [weightInput, setWeightInput] = useState('');
  const [bodyFatInput, setBodyFatInput] = useState('');
  const [cadence, setCadence] = useState<'daily' | 'weekly'>('daily');
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [clothesFit, setClothesFit] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const sortedWeightsAsc = useMemo(
    () => [...weightLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [weightLogs]
  );

  const sortedMeasuresAsc = useMemo(
    () => [...measurementLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [measurementLogs]
  );

  const firstWeight = sortedWeightsAsc[0];
  const latestWeight = sortedWeightsAsc[sortedWeightsAsc.length - 1];
  const weightDeltaKg =
    firstWeight && latestWeight ? latestWeight.weightKg - firstWeight.weightKg : 0;

  const firstMeasure = sortedMeasuresAsc[0];
  const latestMeasure = sortedMeasuresAsc[sortedMeasuresAsc.length - 1];
  const latestWaist = latestMeasure?.valuesCm.waist;
  const firstWaist = firstMeasure?.valuesCm.waist;
  const waistDeltaCm =
    latestWaist !== undefined && firstWaist !== undefined ? latestWaist - firstWaist : null;

  const latestBf = [...sortedWeightsAsc]
    .reverse()
    .find((w) => w.bodyFatPct !== undefined)?.bodyFatPct;
  const firstBf = sortedWeightsAsc.find((w) => w.bodyFatPct !== undefined)?.bodyFatPct;
  const bfDelta =
    latestBf !== undefined && firstBf !== undefined ? latestBf - firstBf : null;

  const goalPct = useMemo(() => {
    if (!firstWeight || !latestWeight || goals.targetWeightKg === undefined) return 0;
    const totalToChange = firstWeight.weightKg - goals.targetWeightKg;
    if (Math.abs(totalToChange) < 0.05) return 100;
    const achieved = firstWeight.weightKg - latestWeight.weightKg;
    return Math.max(0, Math.min(100, Math.round((achieved / totalToChange) * 100)));
  }, [firstWeight, latestWeight, goals.targetWeightKg]);

  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    sortedWeightsAsc.forEach((w) => monthSet.add(w.date.slice(0, 7)));
    sortedMeasuresAsc.forEach((m) => monthSet.add(m.date.slice(0, 7)));
    return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
  }, [sortedWeightsAsc, sortedMeasuresAsc]);

  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const activeMonth =
    selectedMonth && availableMonths.includes(selectedMonth)
      ? selectedMonth
      : availableMonths[0] || todayIsoDate().slice(0, 7);

  const monthlySummary = useMemo(() => {
    const monthWeights = sortedWeightsAsc.filter((w) => w.date.startsWith(activeMonth));
    const monthMeasures = sortedMeasuresAsc.filter((m) => m.date.startsWith(activeMonth));
    const monthWins = wins.filter((w) => w.date.startsWith(activeMonth));

    const startW = monthWeights[0]?.weightKg;
    const endW = monthWeights[monthWeights.length - 1]?.weightKg;
    const netW = startW !== undefined && endW !== undefined ? endW - startW : null;
    const avgW =
      monthWeights.length > 0
        ? monthWeights.reduce((acc, w) => acc + w.weightKg, 0) / monthWeights.length
        : null;

    const avgEnergy =
      monthWeights.filter((w) => w.energy !== undefined).length > 0
        ? monthWeights.reduce((acc, w) => acc + (w.energy || 0), 0) /
          monthWeights.filter((w) => w.energy !== undefined).length
        : null;

    let totalMeasureDeltaCm: number | null = null;
    if (monthMeasures.length >= 2) {
      totalMeasureDeltaCm =
        sumMeasurementsCm(monthMeasures[monthMeasures.length - 1].valuesCm) -
        sumMeasurementsCm(monthMeasures[0].valuesCm);
    } else if (monthMeasures.length === 1) {
      const idx = sortedMeasuresAsc.findIndex((m) => m.id === monthMeasures[0].id);
      if (idx > 0) {
        totalMeasureDeltaCm =
          sumMeasurementsCm(monthMeasures[0].valuesCm) -
          sumMeasurementsCm(sortedMeasuresAsc[idx - 1].valuesCm);
      }
    }

    return {
      checkIns: monthWeights.length,
      startW,
      endW,
      netW,
      avgW,
      avgEnergy,
      totalMeasureDeltaCm,
      topWin: monthWins[0],
    };
  }, [activeMonth, sortedWeightsAsc, sortedMeasuresAsc, wins]);

  const pinnedWins = useMemo(() => {
    const pinned = wins.filter((w) => w.pinned);
    return (pinned.length > 0 ? pinned : wins).slice(0, 3);
  }, [wins]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedW = parseFloat(weightInput);
    if (Number.isNaN(parsedW) || parsedW <= 0) return;

    const parsedBf = bodyFatInput.trim() ? parseFloat(bodyFatInput) : undefined;

    onAddWeight({
      date,
      weightKg: displayToKg(parsedW, unit),
      bodyFatPct: parsedBf && !Number.isNaN(parsedBf) ? parsedBf : undefined,
      cadence,
      energy,
      clothesFit: clothesFit.trim() || undefined,
    });

    setWeightInput('');
    setBodyFatInput('');
    setClothesFit('');
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  // Ring geometry for Hero Circular Gauge
  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - goalPct / 100);

  return (
    <div className="space-y-6">
      {/* HERO BENTO ROW (Glassy Dashboard V24 Inspired) */}
      <AnimatedContent
        trigger="mount"
        distance={32}
        duration={0.65}
        blur={4}
        tilt={3}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5"
      >
        {/* Left Hero Midnight Blue Glass Board (8 cols) */}
        <div className="lg:col-span-8 glass-board-hero rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex-1 min-w-0 w-full">
            <p className="text-xs font-medium text-sky-300">
              {t.activeGoal}
            </p>
            <h2 className="text-2xl sm:text-3xl font-display font-semibold text-white mt-1 leading-tight text-balance">
              {goals.goalTitle || 'Body Transformation'}
            </h2>
            <p className="text-sm text-blue-100/80 mt-1.5">
              {latestWeight && goals.targetWeightKg !== undefined
                ? `${formatWeight(Math.abs(latestWeight.weightKg - goals.targetWeightKg), unit)} ${t.remainingToTarget} (${formatWeight(goals.targetWeightKg, unit)})`
                : t.configureGoalsHint}
            </p>

            {/* 3 Inline Sub-Metrics */}
            <div className="grid grid-cols-3 gap-3 mt-5">
              <div className="glass-subcard rounded-xl p-3">
                <span className="text-[11px] text-blue-200/75 block">{t.netWeight}</span>
                <span className="text-base sm:text-lg font-semibold font-mono-num text-white mt-0.5 block">
                  {sortedWeightsAsc.length >= 2
                    ? formatWeightDelta(weightDeltaKg, unit)
                    : '—'}
                </span>
              </div>
              <div className="glass-subcard rounded-xl p-3">
                <span className="text-[11px] text-blue-200/75 block">{t.waistDelta}</span>
                <span className="text-base sm:text-lg font-semibold font-mono-num text-emerald-300 mt-0.5 block">
                  {waistDeltaCm !== null ? formatMeasureDelta(waistDeltaCm, unit) : '—'}
                </span>
              </div>
              <div className="glass-subcard rounded-xl p-3">
                <span className="text-[11px] text-blue-200/75 block">{t.logsCount}</span>
                <span className="text-base sm:text-lg font-semibold font-mono-num text-white mt-0.5 block">
                  {weightLogs.length}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <AppButton
                variant="primary"
                size="sm"
                onClick={onOpenWeeklyCheckIn}
              >
                <Plus className="w-4 h-4" />
                {t.weeklyCheckIn}
              </AppButton>
              <AppButton
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('goals')}
              >
                {t.editTargets}
              </AppButton>
            </div>
          </div>

          {/* Circular Progress Gauge */}
          <div className="shrink-0 flex flex-col items-center justify-center p-4 glass-subcard rounded-2xl">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 132 132">
                <defs>
                  <linearGradient id="maloxieRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#818cf8" />
                  </linearGradient>
                </defs>
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="10"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#maloxieRingGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-display font-bold text-white font-mono-num">
                  {goalPct}%
                </span>
                <span className="text-[11px] text-blue-200/75">{t.goalLabel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Monthly Summary Card (4 cols) */}
        <div className="lg:col-span-4 glass-board rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div>
                <span className="text-xs text-sky-300 font-medium block">
                  {t.monthlySummary}
                </span>
                <h3 className="text-base font-semibold text-white">
                  {formatMonthLabel(activeMonth)}
                </h3>
              </div>
              {availableMonths.length > 0 && (
                <select
                  aria-label="Select month for progress summary"
                  value={activeMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-medium bg-white/10 border border-white/15 rounded-lg text-white focus:outline-none focus:border-sky-400"
                >
                  {availableMonths.map((m) => (
                    <option key={m} value={m} className="bg-[#091534] text-white">
                      {formatMonthLabel(m)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="glass-subcard rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-blue-200/80">{t.monthlyWeightChange}</span>
                <span
                  className={`font-mono-num font-semibold ${
                    (monthlySummary.netW ?? 0) <= 0 ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {monthlySummary.netW !== null
                    ? formatWeightDelta(monthlySummary.netW, unit)
                    : '—'}
                </span>
              </div>

              <div className="glass-subcard rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-blue-200/80">{t.monthlyAverage}</span>
                <span className="font-mono-num font-semibold text-white">
                  {monthlySummary.avgW !== null
                    ? formatWeight(monthlySummary.avgW, unit)
                    : '—'}
                </span>
              </div>

              <div className="glass-subcard rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-blue-200/80">{t.totalTapeDelta}</span>
                <span
                  className={`font-mono-num font-semibold ${
                    (monthlySummary.totalMeasureDeltaCm ?? 0) <= 0
                      ? 'text-emerald-300'
                      : 'text-white'
                  }`}
                >
                  {monthlySummary.totalMeasureDeltaCm !== null
                    ? formatMeasureDelta(monthlySummary.totalMeasureDeltaCm, unit)
                    : '—'}
                </span>
              </div>

              <div className="glass-subcard rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-blue-200/80">{t.avgEnergyLogs}</span>
                <span className="font-mono-num font-semibold text-white">
                  {monthlySummary.avgEnergy !== null
                    ? `${monthlySummary.avgEnergy.toFixed(1)}/5 · ${monthlySummary.checkIns}`
                    : `${monthlySummary.checkIns}`}
                </span>
              </div>
            </div>
          </div>

          {monthlySummary.topWin && (
            <div className="mt-3 pt-3 border-t border-white/10 flex items-start gap-2 text-xs text-blue-100/85">
              <Flame className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
              <span className="line-clamp-2">{monthlySummary.topWin.title}</span>
            </div>
          )}
        </div>
      </AnimatedContent>

      {/* 4-COLUMN GLASS STAT CARDS ROW */}
      <AnimatedContent
        trigger="mount"
        delay={0.12}
        distance={28}
        duration={0.6}
        stagger={0.07}
        blur={3}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {/* Card 1: Current Weight */}
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ duration: 0.18 }}
          onClick={() => onNavigate('logs')}
          data-crosshair-target=""
          className="glass-board rounded-2xl p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-blue-200/75">
            <span>{t.currentWeight}</span>
            <ArrowUpRight className="w-4 h-4 text-sky-300" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-display font-bold text-white font-mono-num">
              {latestWeight ? formatWeight(latestWeight.weightKg, unit) : '—'}
            </span>
            {sortedWeightsAsc.length >= 2 && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium font-mono-num ${
                  weightDeltaKg <= 0 ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {weightDeltaKg <= 0 ? (
                  <TrendingDown className="w-3.5 h-3.5" />
                ) : (
                  <TrendingUp className="w-3.5 h-3.5" />
                )}
                {formatWeightDelta(weightDeltaKg, unit)}
              </span>
            )}
          </div>
          <p className="text-xs text-blue-200/60 mt-2 font-mono-num">
            {latestWeight ? formatDateShort(latestWeight.date) : t.noEntriesYet}
          </p>
        </motion.div>

        {/* Card 2: Waist Measurement */}
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ duration: 0.18 }}
          onClick={() => onNavigate('logs')}
          data-crosshair-target=""
          className="glass-board rounded-2xl p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-blue-200/75">
            <span>{t.waistMeasurement}</span>
            <ArrowUpRight className="w-4 h-4 text-sky-300" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-display font-bold text-white font-mono-num">
              {latestWaist !== undefined ? formatMeasure(latestWaist, unit) : '—'}
            </span>
            {waistDeltaCm !== null && (
              <span
                className={`text-xs font-medium font-mono-num ${
                  waistDeltaCm <= 0 ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {formatMeasureDelta(waistDeltaCm, unit)}
              </span>
            )}
          </div>
          <p className="text-xs text-blue-200/60 mt-2 font-mono-num">
            {goals.targetMeasurementsCm.waist !== undefined
              ? `${t.targetPrefix}: ${formatMeasure(goals.targetMeasurementsCm.waist, unit)}`
              : t.logTapeMeasurements}
          </p>
        </motion.div>

        {/* Card 3: Body Fat % (Indigo Accent Glass Card) */}
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ duration: 0.18 }}
          onClick={() => onNavigate('goals')}
          data-crosshair-target=""
          className="rounded-2xl p-5 cursor-pointer backdrop-blur-xl border border-indigo-300/30 shadow-lg"
          style={{
            background:
              'linear-gradient(135deg, rgba(67, 56, 202, 0.72) 0%, rgba(30, 41, 108, 0.84) 100%)',
          }}
        >
          <div className="flex items-center justify-between text-xs text-indigo-100/85">
            <span>{t.bodyFatPct}</span>
            <ArrowUpRight className="w-4 h-4 text-indigo-200" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-display font-bold text-white font-mono-num">
              {latestBf !== undefined ? `${latestBf.toFixed(1)}%` : '—'}
            </span>
            {bfDelta !== null && (
              <span className="text-xs font-medium font-mono-num text-emerald-300">
                {bfDelta > 0 ? `+${bfDelta.toFixed(1)}%` : `${bfDelta.toFixed(1)}%`}
              </span>
            )}
          </div>
          <p className="text-xs text-indigo-200/75 mt-2 font-mono-num">
            {goals.targetBodyFatPct !== undefined
              ? `${t.targetPrefix}: ${goals.targetBodyFatPct.toFixed(1)}%`
              : t.optionalMetric}
          </p>
        </motion.div>

        {/* Card 4: Photo & Compare Shortcut */}
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ duration: 0.18 }}
          onClick={() => onNavigate('photos')}
          data-crosshair-target=""
          className="glass-board rounded-2xl p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-blue-200/75">
            <span>{t.checkInConsistency}</span>
            <ArrowUpRight className="w-4 h-4 text-sky-300" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-display font-bold text-white font-mono-num">
              {weightLogs.length + measurementLogs.length}
            </span>
            <span className="text-xs font-medium text-sky-300">{t.totalEntries}</span>
          </div>
          <p className="text-xs text-blue-200/60 mt-2">
            {t.openBeforeAfterPhotos}
          </p>
        </motion.div>
      </AnimatedContent>

      {/* CHARTS GRID */}
      <AnimatedContent
        trigger="scroll"
        threshold={0.05}
        distance={36}
        duration={0.7}
        stagger={0.1}
        blur={3}
        className="grid grid-cols-1 xl:grid-cols-2 gap-6"
      >
        <WeightTrendChart
          entries={weightLogs}
          targetWeightKg={goals.targetWeightKg}
          unit={unit}
        />
        <MeasurementTrendChart
          entries={measurementLogs}
          targetMeasurementsCm={goals.targetMeasurementsCm}
          unit={unit}
        />
      </AnimatedContent>

      {/* QUICK WEIGHT LOG & RECENT WINS */}
      <AnimatedContent
        trigger="scroll"
        threshold={0.05}
        distance={36}
        duration={0.7}
        stagger={0.1}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        {/* Quick Weight Log Form */}
        <div className="lg:col-span-5 glass-board rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-white">{t.quickWeightLog}</h3>
              <p className="text-xs text-blue-200/70 mt-0.5">
                {t.quickWeightSubtitle}
              </p>
            </div>
            <AppButton
              variant="ghost"
              size="xs"
              onClick={onOpenWeeklyCheckIn}
              className="shrink-0"
            >
              {t.fullWeeklyCheckIn}
            </AppButton>
          </div>

          <form onSubmit={handleQuickSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <label className="block text-xs font-medium text-blue-100/80 mb-1">{t.dateLabel}</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-w-0 max-w-full block px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl focus:outline-none focus:border-sky-400 font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-blue-100/80 mb-1">
                  {t.cadenceLabel}
                </label>
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-white/8 border border-white/10 rounded-xl">
                  {(['daily', 'weekly'] as const).map((c) => (
                    <AppButton
                      key={c}
                      variant={cadence === c ? 'segment-active' : 'segment'}
                      size="xs"
                      fullWidth
                      onClick={() => setCadence(c)}
                    >
                      {c === 'daily' ? t.daily : t.weekly}
                    </AppButton>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-blue-100/80 mb-1">
                  {t.weightLabel} ({weightUnitLabel(unit)})
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  placeholder={unit === 'metric' ? '69.3' : '152.8'}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl focus:outline-none focus:border-sky-400 font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-blue-100/80 mb-1">
                  {t.bodyFatOptional}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="3"
                  max="60"
                  placeholder="20.4"
                  value={bodyFatInput}
                  onChange={(e) => setBodyFatInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl focus:outline-none focus:border-sky-400 font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                {t.energyLevel} ({energy}/5)
              </label>
              <div className="grid grid-cols-5 gap-1.5">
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

            <div>
              <label className="block text-xs font-medium text-blue-100/80 mb-1">
                {t.clothesFitLabel}
              </label>
              <input
                type="text"
                placeholder={t.clothesFitPlaceholder}
                value={clothesFit}
                onChange={(e) => setClothesFit(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl focus:outline-none focus:border-sky-400"
              />
            </div>

            <AppButton
              type="submit"
              variant="primary"
              size="md"
              fullWidth
            >
              {justSaved ? (
                <>
                  <Check className="w-4 h-4" />
                  {t.entrySaved}
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  {t.logWeightEntry}
                </>
              )}
            </AppButton>
          </form>
        </div>

        {/* Pinned Motivation & Wins Preview */}
        <div className="lg:col-span-7 glass-board rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-300" />
                <h3 className="text-base font-semibold text-white">
                  {t.recentWinsTitle}
                </h3>
              </div>
              <AppButton
                variant="ghost"
                size="xs"
                onClick={() => onNavigate('goals')}
                className="shrink-0"
              >
                {t.viewAll}
                <ArrowRight className="w-3.5 h-3.5" />
              </AppButton>
            </div>

            {pinnedWins.length === 0 ? (
              <p className="text-sm text-blue-200/70">
                {t.emptyWinsHint}
              </p>
            ) : (
              <div className="space-y-3">
                {pinnedWins.map((win) => (
                  <div key={win.id} className="glass-subcard rounded-xl p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{win.title}</span>
                      <span className="text-xs text-blue-200/60 font-mono-num shrink-0">
                        {formatDateShort(win.date)}
                      </span>
                    </div>
                    <p className="text-xs text-blue-100/75 mt-1 leading-relaxed">
                      {win.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </AnimatedContent>
    </div>
  );
};
