import {
  CLOTHING_CATEGORY_LABELS,
  CLOTHING_FIT_LABELS,
  GoalSettings,
  MEASUREMENT_META,
  MeasurementEntry,
  MeasurementKey,
  ProgressPhotoSet,
  TrackerState,
  WeightEntry,
  WinNote,
  ClothingSizeEntry,
} from '../types/tracker';
import {
  calculateBmi,
  cmToDisplay,
  formatDateShort,
  formatMeasure,
  formatMeasureDelta,
  formatWeight,
  formatWeightDelta,
  kgToDisplay,
  measureUnitLabel,
  sumMeasurementsCm,
  todayIsoDate,
  weightUnitLabel,
} from './units';

export type AssistantActionType =
  | { type: 'navigate'; tab: 'overview' | 'logs' | 'photos' | 'goals'; label: string }
  | { type: 'open_checkin'; label: string };

export interface AssistantMetric {
  label: string;
  value: string;
  tone?: 'neutral' | 'positive' | 'accent';
}

export interface AssistantReply {
  summary: string;
  paragraphs: string[];
  metrics?: AssistantMetric[];
  highlights?: string[];
  followUps: string[];
  actions?: AssistantActionType[];
}

export interface AssistantContext {
  state: TrackerState;
  photoSets: ProgressPhotoSet[];
}

function daysBetween(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return 0;
  const s = new Date(sy, sm - 1, sd).getTime();
  const e = new Date(ey, em - 1, ed).getTime();
  return Math.round((e - s) / 86400000);
}

function getSortedWeights(weightLogs: WeightEntry[]): WeightEntry[] {
  return [...weightLogs].sort((a, b) => a.date.localeCompare(b.date));
}

function getSortedMeasures(measurementLogs: MeasurementEntry[]): MeasurementEntry[] {
  return [...measurementLogs].sort((a, b) => a.date.localeCompare(b.date));
}

function getSortedSizes(clothingSizes: ClothingSizeEntry[]): ClothingSizeEntry[] {
  return [...clothingSizes].sort((a, b) => a.date.localeCompare(b.date));
}

function getSortedWins(wins: WinNote[]): WinNote[] {
  return [...wins].sort((a, b) => b.date.localeCompare(a.date));
}

function computeGoalProgressPct(
  firstWeight: WeightEntry | undefined,
  latestWeight: WeightEntry | undefined,
  goals: GoalSettings
): number | null {
  if (!firstWeight || !latestWeight || goals.targetWeightKg === undefined) return null;
  const totalToChange = firstWeight.weightKg - goals.targetWeightKg;
  if (Math.abs(totalToChange) < 0.05) return 100;
  const achieved = firstWeight.weightKg - latestWeight.weightKg;
  return Math.max(0, Math.min(100, Math.round((achieved / totalToChange) * 100)));
}

function computeMeasurementDeltas(sortedMeasures: MeasurementEntry[]) {
  if (sortedMeasures.length < 2) return null;
  const first = sortedMeasures[0];
  const latest = sortedMeasures[sortedMeasures.length - 1];
  const keys = Object.keys(MEASUREMENT_META) as MeasurementKey[];

  const perSite: {
    key: MeasurementKey;
    label: string;
    startCm: number;
    latestCm: number;
    deltaCm: number;
  }[] = [];

  for (const key of keys) {
    const startVal = first.valuesCm[key];
    const latestVal = latest.valuesCm[key];
    if (typeof startVal === 'number' && typeof latestVal === 'number') {
      perSite.push({
        key,
        label: MEASUREMENT_META[key].label,
        startCm: startVal,
        latestCm: latestVal,
        deltaCm: latestVal - startVal,
      });
    }
  }

  const totalStartCm = sumMeasurementsCm(first.valuesCm);
  const totalLatestCm = sumMeasurementsCm(latest.valuesCm);
  return {
    first,
    latest,
    perSite,
    totalDeltaCm: totalLatestCm - totalStartCm,
  };
}

export function buildWelcomeReply(ctx: AssistantContext): AssistantReply {
  const { state, photoSets } = ctx;
  const unit = state.unitSystem;
  const weights = getSortedWeights(state.weightLogs);
  const measures = getSortedMeasures(state.measurementLogs);

  if (weights.length === 0 && measures.length === 0 && photoSets.length === 0) {
    return {
      summary: 'Ready to start your baseline',
      paragraphs: [
        'Welcome to Maloxie AI. Your tracker is currently empty, so I do not have any weigh-ins, measurements, or photos to analyze yet.',
        'Once you record your first check-in, I can calculate your weekly pace, estimate goal arrival dates, track waist and body recomposition trends, and summarize your wins.',
      ],
      highlights: [
        'Start with a baseline weight and waist measurement so future comparisons have an anchor.',
        'Add your target weight and height in Goals & Sizes to unlock BMI and goal completion tracking.',
      ],
      followUps: [
        'What should I log first?',
        'How does Maloxie track recomposition?',
      ],
      actions: [
        { type: 'open_checkin', label: 'Start Weekly Check-In' },
        { type: 'navigate', tab: 'goals', label: 'Set Your Goals' },
      ],
    };
  }

  const firstW = weights[0];
  const latestW = weights[weights.length - 1];
  const deltaKg = firstW && latestW ? latestW.weightKg - firstW.weightKg : 0;
  const goalPct = computeGoalProgressPct(firstW, latestW, state.goals);
  const measureSummary = computeMeasurementDeltas(measures);
  const waistSite = measureSummary?.perSite.find((s) => s.key === 'waist');

  const metrics: AssistantMetric[] = [];
  if (latestW) {
    metrics.push({
      label: 'Current Weight',
      value: formatWeight(latestW.weightKg, unit),
      tone: 'neutral',
    });
  }
  if (firstW && latestW && weights.length > 1) {
    metrics.push({
      label: 'Total Change',
      value: formatWeightDelta(deltaKg, unit),
      tone: deltaKg <= 0 ? 'positive' : 'neutral',
    });
  }
  if (waistSite) {
    metrics.push({
      label: 'Waist Change',
      value: formatMeasureDelta(waistSite.deltaCm, unit),
      tone: waistSite.deltaCm <= 0 ? 'positive' : 'neutral',
    });
  }
  if (goalPct !== null) {
    metrics.push({
      label: 'Goal Progress',
      value: `${goalPct}%`,
      tone: 'accent',
    });
  }

  const paragraphs: string[] = [
    `Hi! I am Maloxie AI, your built-in body progress assistant. Everything I share is calculated directly from your ${weights.length} weight log${weights.length === 1 ? '' : 's'}, ${measures.length} measurement log${measures.length === 1 ? '' : 's'}, and ${photoSets.length} photo set${photoSets.length === 1 ? '' : 's'} — no external API needed.`,
  ];

  if (latestW && firstW && weights.length > 1) {
    const spanDays = Math.max(1, daysBetween(firstW.date, latestW.date));
    const weeks = (spanDays / 7).toFixed(1);
    paragraphs.push(
      `Across ${weeks} weeks (${formatDateShort(firstW.date)} to ${formatDateShort(latestW.date)}), your weight moved ${formatWeightDelta(deltaKg, unit)}${waistSite ? ` and your waist shifted ${formatMeasureDelta(waistSite.deltaCm, unit)}` : ''}.`
    );
  }

  return {
    summary: 'Built-in snapshot ready',
    paragraphs,
    metrics: metrics.length > 0 ? metrics : undefined,
    followUps: [
      'Give me a full progress summary',
      'What is my weight pace & goal ETA?',
      'How are my waist and measurements changing?',
      'What should I log next?',
    ],
  };
}

function handleEmptyState(query: string): AssistantReply {
  return {
    summary: 'No tracker data logged yet',
    paragraphs: [
      `I checked your local Maloxie records for "${query.trim()}", and there are currently no weigh-ins, body measurements, or progress photos saved yet.`,
      'Log your starting numbers with Weekly Check-In or visit Logs & Measures, and I will immediately turn those records into pace estimates, measurement breakdowns, and tailored insights.',
    ],
    followUps: ['Open Weekly Check-In', 'How should I set my first goal?'],
    actions: [
      { type: 'open_checkin', label: 'Open Weekly Check-In' },
      { type: 'navigate', tab: 'logs', label: 'Go to Logs & Measures' },
    ],
  };
}

function buildWeightAndPaceReply(ctx: AssistantContext): AssistantReply {
  const { state } = ctx;
  const unit = state.unitSystem;
  const weights = getSortedWeights(state.weightLogs);

  if (weights.length === 0) {
    return {
      summary: 'No weight logs recorded',
      paragraphs: [
        'You have not logged any weight entries yet. Recording even one morning weigh-in establishes your starting anchor.',
      ],
      followUps: ['What should I log next?', 'Check my measurements'],
      actions: [{ type: 'open_checkin', label: 'Log First Weigh-In' }],
    };
  }

  const first = weights[0];
  const latest = weights[weights.length - 1];
  const totalDeltaKg = latest.weightKg - first.weightKg;
  const totalDays = Math.max(1, daysBetween(first.date, latest.date));
  const totalWeeks = Math.max(totalDays / 7, 1);
  const weeklyRateKg = weights.length > 1 ? totalDeltaKg / totalWeeks : 0;

  // Recent 3-entry pace
  const recentWindow = weights.slice(-Math.min(3, weights.length));
  const recentFirst = recentWindow[0];
  const recentDays = Math.max(1, daysBetween(recentFirst.date, latest.date));
  const recentWeeklyRateKg =
    recentWindow.length > 1 ? ((latest.weightKg - recentFirst.weightKg) / recentDays) * 7 : weeklyRateKg;

  const targetKg = state.goals.targetWeightKg;
  const remainingKg = targetKg !== undefined ? latest.weightKg - targetKg : null;
  const goalPct = computeGoalProgressPct(first, latest, state.goals);

  const lowest = weights.reduce((min, w) => (w.weightKg < min.weightKg ? w : min), weights[0]);
  const highest = weights.reduce((max, w) => (w.weightKg > max.weightKg ? w : max), weights[0]);

  const metrics: AssistantMetric[] = [
    { label: 'Latest Weight', value: formatWeight(latest.weightKg, unit), tone: 'neutral' },
    {
      label: 'Overall Change',
      value: weights.length > 1 ? formatWeightDelta(totalDeltaKg, unit) : 'Baseline',
      tone: totalDeltaKg <= 0 ? 'positive' : 'neutral',
    },
    {
      label: 'Weekly Pace',
      value:
        weights.length > 1
          ? `${kgToDisplay(weeklyRateKg, unit) >= 0 ? '+' : '−'}${Math.abs(kgToDisplay(weeklyRateKg, unit)).toFixed(2)} ${weightUnitLabel(unit)}/wk`
          : 'Needs 2+ logs',
      tone: 'accent',
    },
  ];

  if (remainingKg !== null && targetKg !== undefined) {
    metrics.push({
      label: 'To Target',
      value:
        Math.abs(remainingKg) < 0.1
          ? 'Reached'
          : `${Math.abs(kgToDisplay(remainingKg, unit)).toFixed(1)} ${weightUnitLabel(unit)} left`,
      tone: Math.abs(remainingKg) < 0.1 ? 'positive' : 'neutral',
    });
  }

  const paragraphs: string[] = [];
  if (weights.length === 1) {
    paragraphs.push(
      `Your single recorded weight is ${formatWeight(latest.weightKg, unit)} on ${formatDateShort(latest.date)}. Log one more weigh-in a few days or a week later so I can compute your weekly pace and goal ETA.`
    );
  } else {
    paragraphs.push(
      `You started at ${formatWeight(first.weightKg, unit)} (${formatDateShort(first.date)}) and are currently at ${formatWeight(latest.weightKg, unit)} (${formatDateShort(latest.date)}), a total change of ${formatWeightDelta(totalDeltaKg, unit)} across ${totalDays} days.`
    );

    const recentDisplay = kgToDisplay(recentWeeklyRateKg, unit);
    const overallDisplay = kgToDisplay(weeklyRateKg, unit);
    paragraphs.push(
      `Your overall pace averages ${overallDisplay >= 0 ? '+' : '−'}${Math.abs(overallDisplay).toFixed(2)} ${weightUnitLabel(unit)}/week, while your most recent entries are moving at ${recentDisplay >= 0 ? '+' : '−'}${Math.abs(recentDisplay).toFixed(2)} ${weightUnitLabel(unit)}/week.`
    );
  }

  const highlights: string[] = [
    `Range recorded: ${formatWeight(lowest.weightKg, unit)} (${formatDateShort(lowest.date)}) to ${formatWeight(highest.weightKg, unit)} (${formatDateShort(highest.date)}).`,
  ];

  if (targetKg !== undefined && remainingKg !== null) {
    const wantsLoss = targetKg < first.weightKg;
    const movingRightWay = wantsLoss ? weeklyRateKg < -0.02 : weeklyRateKg > 0.02;
    if (Math.abs(remainingKg) < 0.1) {
      highlights.push(`You have reached your ${formatWeight(targetKg, unit)} target weight.`);
    } else if (weights.length > 1 && movingRightWay) {
      const estWeeks = Math.abs(remainingKg / weeklyRateKg);
      const estDays = Math.round(estWeeks * 7);
      const etaDate = new Date();
      etaDate.setDate(etaDate.getDate() + estDays);
      const etaStr = etaDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      highlights.push(
        `At your current overall pace, you are roughly ${estWeeks.toFixed(1)} weeks away from ${formatWeight(targetKg, unit)} (around ${etaStr})${goalPct !== null ? ` — ${goalPct}% complete` : ''}.`
      );
    } else if (weights.length > 1) {
      highlights.push(
        `You are ${Math.abs(kgToDisplay(remainingKg, unit)).toFixed(1)} ${weightUnitLabel(unit)} away from ${formatWeight(targetKg, unit)}. Keep logging consistently under similar morning conditions to confirm trend direction.`
      );
    }
  }

  const latestBf = [...weights].reverse().find((w) => w.bodyFatPct !== undefined)?.bodyFatPct;
  const firstBf = weights.find((w) => w.bodyFatPct !== undefined)?.bodyFatPct;
  if (latestBf !== undefined && firstBf !== undefined && latestBf !== firstBf) {
    const bfDiff = latestBf - firstBf;
    highlights.push(
      `Estimated body fat moved from ${firstBf.toFixed(1)}% to ${latestBf.toFixed(1)}% (${bfDiff > 0 ? '+' : '−'}${Math.abs(bfDiff).toFixed(1)}%).`
    );
  }

  return {
    summary: 'Weight trend & goal projection',
    paragraphs,
    metrics,
    highlights,
    followUps: [
      'How are my waist and measurements changing?',
      'Analyze my energy & wins',
      'What does my BMI say?',
    ],
    actions: [
      { type: 'navigate', tab: 'logs', label: 'View Weight Logs' },
      { type: 'open_checkin', label: 'Log New Weight' },
    ],
  };
}

function findMentionedBodyPart(q: string): MeasurementKey | null {
  const map: { key: MeasurementKey; words: string[] }[] = [
    { key: 'waist', words: ['waist', 'belly', 'stomach', 'midsection', 'abs'] },
    { key: 'chest', words: ['chest', 'pec', 'bust'] },
    { key: 'hips', words: ['hips', 'hip', 'glute'] },
    { key: 'arms', words: ['arm', 'arms', 'bicep', 'biceps'] },
    { key: 'thighs', words: ['thigh', 'thighs', 'quad', 'quads', 'leg', 'legs'] },
    { key: 'shoulders', words: ['shoulder', 'shoulders'] },
    { key: 'neck', words: ['neck'] },
    { key: 'calves', words: ['calf', 'calves'] },
  ];
  for (const item of map) {
    if (item.words.some((w) => q.includes(w))) return item.key;
  }
  return null;
}

function buildMeasurementsReply(ctx: AssistantContext, specificKey: MeasurementKey | null): AssistantReply {
  const { state } = ctx;
  const unit = state.unitSystem;
  const measures = getSortedMeasures(state.measurementLogs);

  if (measures.length === 0) {
    return {
      summary: 'No body measurements recorded',
      paragraphs: [
        'You have not saved any body measurement entries yet. Tape measurements are one of the best ways to spot body recomposition even when scale weight pauses.',
      ],
      followUps: ['What should I log next?', 'Show my weight trend'],
      actions: [{ type: 'navigate', tab: 'logs', label: 'Add Measurements' }],
    };
  }

  const latest = measures[measures.length - 1];
  const first = measures[0];

  if (specificKey) {
    const meta = MEASUREMENT_META[specificKey];
    const startVal = first.valuesCm[specificKey];
    const latestVal = latest.valuesCm[specificKey];
    const targetVal = state.goals.targetMeasurementsCm[specificKey];

    if (latestVal === undefined) {
      return {
        summary: `No ${meta.label.toLowerCase()} measurements yet`,
        paragraphs: [
          `Your latest measurement check-in (${formatDateShort(latest.date)}) does not include a ${meta.label.toLowerCase()} value yet.`,
        ],
        followUps: ['Show all my measurements', 'Open Weekly Check-In'],
        actions: [{ type: 'navigate', tab: 'logs', label: 'Log Measurements' }],
      };
    }

    const deltaCm = startVal !== undefined ? latestVal - startVal : 0;
    const metrics: AssistantMetric[] = [
      { label: `Latest ${meta.shortLabel}`, value: formatMeasure(latestVal, unit), tone: 'neutral' },
    ];
    if (startVal !== undefined && measures.length > 1) {
      metrics.push({
        label: 'Total Change',
        value: formatMeasureDelta(deltaCm, unit),
        tone: deltaCm <= 0 ? 'positive' : 'accent',
      });
    }
    if (targetVal !== undefined) {
      const rem = latestVal - targetVal;
      metrics.push({
        label: 'Target',
        value: formatMeasure(targetVal, unit),
        tone: 'neutral',
      });
      metrics.push({
        label: 'Gap to Target',
        value: Math.abs(rem) < 0.2 ? 'On target' : formatMeasureDelta(rem, unit),
        tone: Math.abs(rem) < 0.2 ? 'positive' : 'accent',
      });
    }

    const paragraphs = [
      measures.length > 1 && startVal !== undefined
        ? `Your ${meta.label.toLowerCase()} moved from ${formatMeasure(startVal, unit)} (${formatDateShort(first.date)}) to ${formatMeasure(latestVal, unit)} (${formatDateShort(latest.date)}), a net change of ${formatMeasureDelta(deltaCm, unit)}.`
        : `Your recorded ${meta.label.toLowerCase()} measurement is ${formatMeasure(latestVal, unit)} as of ${formatDateShort(latest.date)}.`,
    ];

    const highlights: string[] = [];
    if (specificKey === 'waist' && state.goals.heightCm) {
      const whtr = latestVal / state.goals.heightCm;
      highlights.push(
        `Your waist-to-height ratio is ${whtr.toFixed(2)} (${whtr < 0.5 ? 'within the healthy < 0.50 range' : 'trending toward the < 0.50 benchmark'}).`
      );
    }
    if (targetVal !== undefined) {
      const diff = Math.abs(cmToDisplay(latestVal - targetVal, unit));
      highlights.push(
        diff < 0.15
          ? `You are right on your ${meta.label.toLowerCase()} goal of ${formatMeasure(targetVal, unit)}.`
          : `${diff.toFixed(1)} ${measureUnitLabel(unit)} away from your ${formatMeasure(targetVal, unit)} target.`
      );
    }

    return {
      summary: `${meta.label} progress breakdown`,
      paragraphs,
      metrics,
      highlights: highlights.length > 0 ? highlights : undefined,
      followUps: [
        'Show all my measurements',
        'What is my weight pace & goal ETA?',
        'How do my clothes fit lately?',
      ],
      actions: [{ type: 'navigate', tab: 'logs', label: 'View Measurement Table' }],
    };
  }

  const deltas = computeMeasurementDeltas(measures);
  if (!deltas || measures.length === 1) {
    const loggedKeys = (Object.keys(latest.valuesCm) as MeasurementKey[])
      .filter((k) => typeof latest.valuesCm[k] === 'number')
      .map((k) => `${MEASUREMENT_META[k].shortLabel}: ${formatMeasure(latest.valuesCm[k], unit)}`);

    return {
      summary: 'Baseline measurements recorded',
      paragraphs: [
        `You have 1 measurement check-in on ${formatDateShort(latest.date)}. Log another check-in in 1–2 weeks to unlock site-by-site change comparisons.`,
      ],
      highlights: loggedKeys.slice(0, 6),
      followUps: ['Open Weekly Check-In', 'Check my weight logs'],
      actions: [{ type: 'navigate', tab: 'logs', label: 'View Measurements' }],
    };
  }

  const sortedByReduction = [...deltas.perSite].sort((a, b) => a.deltaCm - b.deltaCm);
  const biggestDrop = sortedByReduction[0];
  const biggestGain = sortedByReduction[sortedByReduction.length - 1];
  const waist = deltas.perSite.find((s) => s.key === 'waist');

  const metrics: AssistantMetric[] = [
    {
      label: 'Total Body Change',
      value: formatMeasureDelta(deltas.totalDeltaCm, unit),
      tone: deltas.totalDeltaCm <= 0 ? 'positive' : 'neutral',
    },
    {
      label: 'Sites Tracked',
      value: `${deltas.perSite.length} areas`,
      tone: 'neutral',
    },
  ];
  if (waist) {
    metrics.push({
      label: 'Waist',
      value: `${formatMeasure(waist.latestCm, unit)} (${formatMeasureDelta(waist.deltaCm, unit)})`,
      tone: waist.deltaCm <= 0 ? 'positive' : 'neutral',
    });
  }
  if (biggestDrop && biggestDrop.deltaCm < 0) {
    metrics.push({
      label: 'Largest Reduction',
      value: `${biggestDrop.label} ${formatMeasureDelta(biggestDrop.deltaCm, unit)}`,
      tone: 'positive',
    });
  }

  const highlights = deltas.perSite.map(
    (site) =>
      `${site.label}: ${formatMeasure(site.startCm, unit)} → ${formatMeasure(site.latestCm, unit)} (${formatMeasureDelta(site.deltaCm, unit)})`
  );

  const paragraphs: string[] = [
    `Between ${formatDateShort(deltas.first.date)} and ${formatDateShort(deltas.latest.date)}, your combined tracked measurements shifted by ${formatMeasureDelta(deltas.totalDeltaCm, unit)}.`,
  ];

  if (biggestDrop && biggestDrop.deltaCm < -0.2 && biggestGain && biggestGain.deltaCm > 0.2) {
    paragraphs.push(
      `Noticeable body recomposition signal: ${biggestDrop.label.toLowerCase()} reduced by ${formatMeasureDelta(biggestDrop.deltaCm, unit)} while ${biggestGain.label.toLowerCase()} increased by ${formatMeasureDelta(biggestGain.deltaCm, unit)}.`
    );
  }

  return {
    summary: 'Body measurements & recomposition',
    paragraphs,
    metrics,
    highlights: highlights.slice(0, 6),
    followUps: [
      'How is my waist doing specifically?',
      'What is my weight pace & goal ETA?',
      'Check my clothing sizes & fit',
    ],
    actions: [{ type: 'navigate', tab: 'logs', label: 'Open Measurement Calculator' }],
  };
}

function buildGoalsAndBmiReply(ctx: AssistantContext): AssistantReply {
  const { state } = ctx;
  const unit = state.unitSystem;
  const weights = getSortedWeights(state.weightLogs);
  const measures = getSortedMeasures(state.measurementLogs);
  const firstW = weights[0];
  const latestW = weights[weights.length - 1];
  const goalPct = computeGoalProgressPct(firstW, latestW, state.goals);
  const bmiInfo =
    latestW && state.goals.heightCm ? calculateBmi(latestW.weightKg, state.goals.heightCm) : null;

  const metrics: AssistantMetric[] = [];
  if (state.goals.targetWeightKg !== undefined) {
    metrics.push({
      label: 'Target Weight',
      value: formatWeight(state.goals.targetWeightKg, unit),
      tone: 'accent',
    });
  }
  if (goalPct !== null) {
    metrics.push({ label: 'Completion', value: `${goalPct}%`, tone: 'positive' });
  }
  if (state.goals.targetBodyFatPct !== undefined) {
    metrics.push({
      label: 'Target Body Fat',
      value: `${state.goals.targetBodyFatPct.toFixed(1)}%`,
      tone: 'neutral',
    });
  }
  if (bmiInfo) {
    metrics.push({
      label: 'Current BMI',
      value: `${bmiInfo.bmi.toFixed(1)} (${bmiInfo.category})`,
      tone: 'neutral',
    });
  }

  const paragraphs: string[] = [
    `Your active milestone is "${state.goals.goalTitle || 'Personal Body Goal'}"${state.goals.targetDate ? ` targeting ${formatDateShort(state.goals.targetDate)}` : ''}.`,
  ];

  if (state.goals.targetDate) {
    const daysLeft = daysBetween(todayIsoDate(), state.goals.targetDate);
    paragraphs.push(
      daysLeft > 0
        ? `There are ${daysLeft} days remaining until your target date (${Math.max(1, Math.round(daysLeft / 7))} weeks).`
        : daysLeft === 0
          ? 'Your target date is today — a great moment to run a full check-in and review your milestone.'
          : `Your original target date passed ${Math.abs(daysLeft)} days ago. You can update the target date anytime in Goals & Sizes.`
    );
  }

  const highlights: string[] = [];
  const latestMeasure = measures[measures.length - 1];
  if (latestMeasure) {
    const targetKeys = Object.keys(state.goals.targetMeasurementsCm) as MeasurementKey[];
    for (const k of targetKeys) {
      const tVal = state.goals.targetMeasurementsCm[k];
      const cVal = latestMeasure.valuesCm[k];
      if (typeof tVal === 'number' && typeof cVal === 'number') {
        const diff = cVal - tVal;
        highlights.push(
          `${MEASUREMENT_META[k].shortLabel}: ${formatMeasure(cVal, unit)} vs ${formatMeasure(tVal, unit)} goal (${Math.abs(diff) < 0.2 ? 'at target' : `${formatMeasureDelta(diff, unit)} to go`})`
        );
      }
    }
  }

  if (bmiInfo) {
    highlights.push(
      `With height set to ${formatMeasure(state.goals.heightCm, unit)}, your BMI is ${bmiInfo.bmi.toFixed(1)} (${bmiInfo.category}). Remember BMI does not separate muscle from fat, so pair it with waist and progress photos.`
    );
  }

  return {
    summary: 'Goals, timeline & BMI overview',
    paragraphs,
    metrics: metrics.length > 0 ? metrics : undefined,
    highlights: highlights.slice(0, 5),
    followUps: [
      'What is my weight pace & goal ETA?',
      'Show my pinned wins & motivation',
      'What should I log next?',
    ],
    actions: [{ type: 'navigate', tab: 'goals', label: 'Edit Goals & Targets' }],
  };
}

function buildClothingReply(ctx: AssistantContext): AssistantReply {
  const { state } = ctx;
  const sizes = getSortedSizes(state.clothingSizes);
  const weightsWithFit = getSortedWeights(state.weightLogs).filter((w) => w.clothesFit?.trim());

  if (sizes.length === 0 && weightsWithFit.length === 0) {
    return {
      summary: 'No clothing fit notes logged',
      paragraphs: [
        'You have not added any clothing size entries or fit notes yet. Logging how jeans, shirts, or belts fit is often an earlier indicator of fat loss than the scale.',
      ],
      followUps: ['Give me a full progress summary', 'Open Weekly Check-In'],
      actions: [{ type: 'navigate', tab: 'goals', label: 'Track Clothing Sizes' }],
    };
  }

  const latestSize = sizes[sizes.length - 1];
  const latestFitNote = weightsWithFit[weightsWithFit.length - 1];

  const metrics: AssistantMetric[] = [
    { label: 'Size Entries', value: `${sizes.length}`, tone: 'neutral' },
    { label: 'Fit Notes', value: `${weightsWithFit.length}`, tone: 'neutral' },
  ];
  if (latestSize) {
    metrics.push({
      label: 'Latest Logged',
      value: `${latestSize.sizeLabel} (${CLOTHING_FIT_LABELS[latestSize.fit]})`,
      tone: 'accent',
    });
  }

  const paragraphs: string[] = [];
  if (latestFitNote) {
    paragraphs.push(
      `Your most recent clothing-fit note (${formatDateShort(latestFitNote.date)}): "${latestFitNote.clothesFit}".`
    );
  }
  if (sizes.length > 0) {
    paragraphs.push(
      `Across ${sizes.length} wardrobe check-in${sizes.length === 1 ? '' : 's'}, you are tracking how fit evolves across ${new Set(sizes.map((s) => CLOTHING_CATEGORY_LABELS[s.category])).size} clothing categor${new Set(sizes.map((s) => s.category)).size === 1 ? 'y' : 'ies'}.`
    );
  }

  const highlights = sizes
    .slice(-4)
    .reverse()
    .map(
      (s) =>
        `${formatDateShort(s.date)} · ${CLOTHING_CATEGORY_LABELS[s.category]}: Size ${s.sizeLabel} (${CLOTHING_FIT_LABELS[s.fit]})${s.notes ? ` — ${s.notes}` : ''}`
    );

  return {
    summary: 'Clothing fit & size shifts',
    paragraphs,
    metrics,
    highlights,
    followUps: [
      'How is my waist changing?',
      'Show my wins and motivation notes',
      'Give me a full progress summary',
    ],
    actions: [{ type: 'navigate', tab: 'goals', label: 'View Clothing Size Tracker' }],
  };
}

function buildPhotosReply(ctx: AssistantContext): AssistantReply {
  const { photoSets } = ctx;
  const sorted = [...photoSets].sort((a, b) => a.date.localeCompare(b.date));

  if (sorted.length === 0) {
    return {
      summary: 'No progress photo sets saved',
      paragraphs: [
        'You do not have any saved photo sets yet. Adding front, side, and back photos every 2–4 weeks gives you a clear visual Before & After slider.',
      ],
      highlights: [
        'Use consistent lighting, camera distance, and posture for accurate comparisons.',
        'All photos are stored locally in your browser IndexedDB.',
      ],
      followUps: ['Give me a full progress summary', 'What should I log next?'],
      actions: [{ type: 'navigate', tab: 'photos', label: 'Add First Photo Set' }],
    };
  }

  const first = sorted[0];
  const latest = sorted[sorted.length - 1];
  const totalPhotos = sorted.reduce(
    (sum, s) => sum + Object.values(s.photos).filter(Boolean).length,
    0
  );

  const metrics: AssistantMetric[] = [
    { label: 'Photo Sets', value: `${sorted.length}`, tone: 'accent' },
    { label: 'Total Angles', value: `${totalPhotos}`, tone: 'neutral' },
    { label: 'First Set', value: formatDateShort(first.date), tone: 'neutral' },
    { label: 'Latest Set', value: formatDateShort(latest.date), tone: 'positive' },
  ];

  const daysSinceLast = daysBetween(latest.date, todayIsoDate());
  const paragraphs: string[] = [
    sorted.length >= 2
      ? `You have ${sorted.length} progress photo sets spanning ${formatDateShort(first.date)} to ${formatDateShort(latest.date)}, ready for side-by-side or split-slider comparison.`
      : `You have 1 baseline photo set from ${formatDateShort(first.date)}. Capture a second set after 2–4 weeks to unlock visual Before & After comparisons.`,
  ];

  if (daysSinceLast >= 14) {
    paragraphs.push(
      `It has been ${daysSinceLast} days since your last photo set — this is a great window to take an updated front, side, and back check-in.`
    );
  }

  const highlights = sorted.map((s) => {
    const angles = (['front', 'side', 'back'] as const).filter((a) => Boolean(s.photos[a]));
    return `${formatDateShort(s.date)}${s.label ? ` · ${s.label}` : ''}: ${angles.join(', ') || 'no angles'}`;
  });

  return {
    summary: 'Progress photos & visual comparison',
    paragraphs,
    metrics,
    highlights: highlights.slice(-4),
    followUps: [
      'Give me a full progress summary',
      'What should I log next?',
    ],
    actions: [{ type: 'navigate', tab: 'photos', label: 'Open Photos & Compare' }],
  };
}

function buildEnergyAndWinsReply(ctx: AssistantContext): AssistantReply {
  const { state } = ctx;
  const weights = getSortedWeights(state.weightLogs);
  const wins = getSortedWins(state.wins);

  const energyEntries = weights.filter((w) => w.energy !== undefined);
  const avgEnergy =
    energyEntries.length > 0
      ? energyEntries.reduce((s, w) => s + (w.energy ?? 0), 0) / energyEntries.length
      : null;
  const recentEnergy =
    energyEntries.length > 0 ? energyEntries[energyEntries.length - 1].energy : null;

  const pinnedWins = wins.filter((w) => w.pinned);
  const featuredWins = (pinnedWins.length > 0 ? pinnedWins : wins).slice(0, 3);

  const metrics: AssistantMetric[] = [];
  if (avgEnergy !== null) {
    metrics.push({ label: 'Avg Energy', value: `${avgEnergy.toFixed(1)} / 5`, tone: 'accent' });
  }
  if (recentEnergy !== null && recentEnergy !== undefined) {
    metrics.push({ label: 'Latest Energy', value: `${recentEnergy} / 5`, tone: 'positive' });
  }
  metrics.push({ label: 'Logged Wins', value: `${wins.length}`, tone: 'neutral' });

  const paragraphs: string[] = [];
  if (avgEnergy !== null && recentEnergy !== null && recentEnergy !== undefined) {
    paragraphs.push(
      `Your average check-in energy is ${avgEnergy.toFixed(1)}/5, and your most recent log scored ${recentEnergy}/5. ${recentEnergy >= avgEnergy ? 'Your recovery and routine energy are trending equal to or above your baseline.' : 'Recent energy dipped slightly below your average — prioritize sleep, hydration, and steady protein.'}`
    );
  } else {
    paragraphs.push(
      'Tracking daily or weekly energy alongside your weigh-ins helps spot whether your nutrition and training pace remain sustainable.'
    );
  }

  if (wins.length > 0) {
    paragraphs.push(
      `You have ${wins.length} recorded win${wins.length === 1 ? '' : 's'} and milestone notes to keep perspective during normal scale fluctuations.`
    );
  }

  const highlights = featuredWins.map(
    (w) => `${formatDateShort(w.date)} · ${w.title}: ${w.content}`
  );

  return {
    summary: 'Energy trends, wins & coaching',
    paragraphs,
    metrics,
    highlights:
      highlights.length > 0
        ? highlights
        : ['Log non-scale wins in Goals & Sizes whenever strength, sleep, or confidence improves.'],
    followUps: [
      'Give me a full progress summary',
      'Check my clothing sizes & fit',
      'What should I log next?',
    ],
    actions: [{ type: 'navigate', tab: 'goals', label: 'View Wins & Notes' }],
  };
}

function buildNextActionReply(ctx: AssistantContext): AssistantReply {
  const { state, photoSets } = ctx;
  const weights = getSortedWeights(state.weightLogs);
  const measures = getSortedMeasures(state.measurementLogs);
  const photos = [...photoSets].sort((a, b) => a.date.localeCompare(b.date));
  const today = todayIsoDate();

  const lastW = weights[weights.length - 1];
  const lastM = measures[measures.length - 1];
  const lastP = photos[photos.length - 1];

  const daysSinceW = lastW ? daysBetween(lastW.date, today) : null;
  const daysSinceM = lastM ? daysBetween(lastM.date, today) : null;
  const daysSinceP = lastP ? daysBetween(lastP.date, today) : null;

  const metrics: AssistantMetric[] = [
    {
      label: 'Last Weight',
      value: daysSinceW === null ? 'None' : daysSinceW === 0 ? 'Today' : `${daysSinceW}d ago`,
      tone: daysSinceW !== null && daysSinceW <= 7 ? 'positive' : 'accent',
    },
    {
      label: 'Last Measures',
      value: daysSinceM === null ? 'None' : daysSinceM === 0 ? 'Today' : `${daysSinceM}d ago`,
      tone: daysSinceM !== null && daysSinceM <= 14 ? 'positive' : 'accent',
    },
    {
      label: 'Last Photos',
      value: daysSinceP === null ? 'None' : daysSinceP === 0 ? 'Today' : `${daysSinceP}d ago`,
      tone: daysSinceP !== null && daysSinceP <= 28 ? 'positive' : 'neutral',
    },
  ];

  const recommendations: string[] = [];
  if (daysSinceW === null || daysSinceW >= 3) {
    recommendations.push(
      daysSinceW === null
        ? 'Log your baseline morning weight to anchor your trend chart.'
        : `It has been ${daysSinceW} days since your last weight entry — a quick morning check-in keeps your trend line smooth.`
    );
  }
  if (daysSinceM === null || daysSinceM >= 10) {
    recommendations.push(
      daysSinceM === null
        ? 'Record core tape measurements (waist, chest, hips, arms) for recomposition visibility.'
        : `Your last body measurement check-in was ${daysSinceM} days ago — taking fresh waist and chest/hip numbers helps verify progress beyond scale weight.`
    );
  }
  if (daysSinceP === null || daysSinceP >= 21) {
    recommendations.push(
      daysSinceP === null
        ? 'Save a baseline Front/Side/Back photo set for future Before & After sliders.'
        : `Your latest photo set is ${daysSinceP} days old — consider capturing an updated set under the same lighting.`
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      'All core check-ins are up to date! Review your wins note or adjust milestone targets if you hit a new benchmark.'
    );
  }

  return {
    summary: 'Recommended next check-in',
    paragraphs: [
      'I reviewed the timestamps across your weight logs, body measurements, and photo sets to see what is due next:',
    ],
    metrics,
    highlights: recommendations,
    followUps: [
      'Give me a full progress summary',
      'What is my weight pace & goal ETA?',
    ],
    actions: [
      { type: 'open_checkin', label: 'Open Weekly Check-In' },
      { type: 'navigate', tab: 'photos', label: 'Photos & Compare' },
    ],
  };
}

function buildFullSummaryReply(ctx: AssistantContext): AssistantReply {
  const { state, photoSets } = ctx;
  const unit = state.unitSystem;
  const weights = getSortedWeights(state.weightLogs);
  const measures = getSortedMeasures(state.measurementLogs);
  const firstW = weights[0];
  const latestW = weights[weights.length - 1];
  const goalPct = computeGoalProgressPct(firstW, latestW, state.goals);
  const mDeltas = computeMeasurementDeltas(measures);
  const waist = mDeltas?.perSite.find((s) => s.key === 'waist');
  const latestWin = getSortedWins(state.wins)[0];

  const metrics: AssistantMetric[] = [];
  if (latestW && firstW) {
    metrics.push({
      label: 'Weight',
      value: `${formatWeight(latestW.weightKg, unit)} (${formatWeightDelta(latestW.weightKg - firstW.weightKg, unit)})`,
      tone: latestW.weightKg <= firstW.weightKg ? 'positive' : 'neutral',
    });
  }
  if (waist) {
    metrics.push({
      label: 'Waist',
      value: `${formatMeasure(waist.latestCm, unit)} (${formatMeasureDelta(waist.deltaCm, unit)})`,
      tone: waist.deltaCm <= 0 ? 'positive' : 'neutral',
    });
  }
  if (goalPct !== null) {
    metrics.push({ label: 'Goal Progress', value: `${goalPct}%`, tone: 'accent' });
  }
  metrics.push({ label: 'Photo Sets', value: `${photoSets.length}`, tone: 'neutral' });

  const paragraphs: string[] = [];
  if (firstW && latestW) {
    const spanDays = Math.max(1, daysBetween(firstW.date, latestW.date));
    const weeklyKg = weights.length > 1 ? ((latestW.weightKg - firstW.weightKg) / spanDays) * 7 : 0;
    const weeklyDisp = kgToDisplay(weeklyKg, unit);
    paragraphs.push(
      `Here is your complete Maloxie progress brief: from ${formatDateShort(firstW.date)} to ${formatDateShort(latestW.date)}, your weight changed by ${formatWeightDelta(latestW.weightKg - firstW.weightKg, unit)}${weights.length > 1 ? ` (${weeklyDisp >= 0 ? '+' : '−'}${Math.abs(weeklyDisp).toFixed(2)} ${weightUnitLabel(unit)}/wk)` : ''}${goalPct !== null ? `, putting you ${goalPct}% of the way toward your "${state.goals.goalTitle}" goal` : ''}.`
    );
  }

  const highlights: string[] = [];
  if (mDeltas) {
    highlights.push(
      `Combined body measurements changed by ${formatMeasureDelta(mDeltas.totalDeltaCm, unit)} across ${mDeltas.perSite.length} tracked sites.`
    );
  }
  if (latestW?.clothesFit) {
    highlights.push(`Latest clothes fit note: "${latestW.clothesFit}"`);
  }
  if (latestWin) {
    highlights.push(`Recent win (${formatDateShort(latestWin.date)}): ${latestWin.title} — ${latestWin.content}`);
  }

  return {
    summary: 'Complete body progress brief',
    paragraphs,
    metrics,
    highlights,
    followUps: [
      'What is my weight pace & goal ETA?',
      'How are my measurements changing?',
      'What should I log next?',
    ],
    actions: [
      { type: 'navigate', tab: 'overview', label: 'Back to Overview' },
      { type: 'open_checkin', label: 'Weekly Check-In' },
    ],
  };
}

export function generateMaloxieReply(rawQuery: string, ctx: AssistantContext): AssistantReply {
  const query = rawQuery.trim();
  const q = query.toLowerCase();
  const { state, photoSets } = ctx;

  const hasAnyData =
    state.weightLogs.length > 0 ||
    state.measurementLogs.length > 0 ||
    photoSets.length > 0 ||
    state.clothingSizes.length > 0;

  if (!hasAnyData) {
    return handleEmptyState(query);
  }

  const mentionedPart = findMentionedBodyPart(q);
  if (mentionedPart) {
    return buildMeasurementsReply(ctx, mentionedPart);
  }

  if (
    /\b(next|today|due|should i|check-?in|reminder|what.*log)\b/.test(q)
  ) {
    return buildNextActionReply(ctx);
  }

  if (
    /\b(photo|photos|picture|pics|before|after|compare|slider|camera)\b/.test(q)
  ) {
    return buildPhotosReply(ctx);
  }

  if (
    /\b(cloth|clothes|size|sizes|jeans|shirt|trouser|pant|fit|belt|wardrobe|outfit)\b/.test(q)
  ) {
    return buildClothingReply(ctx);
  }

  if (
    /\b(energy|tired|sleep|motivat|win|wins|milestone|note|notes|advice|coach|stuck|plateau|discourag)\b/.test(q)
  ) {
    return buildEnergyAndWinsReply(ctx);
  }

  if (
    /\b(goal|goals|target|bmi|height|deadline|when will|eta)\b/.test(q) &&
    !/\b(pace|rate|weight)\b/.test(q)
  ) {
    return buildGoalsAndBmiReply(ctx);
  }

  if (
    /\b(weight|weigh|lbs|kg|pound|kilo|pace|rate|eta|trend|body fat|fat|scale)\b/.test(q)
  ) {
    return buildWeightAndPaceReply(ctx);
  }

  if (
    /\b(measure|measurements|inches|cm|recomp|recomposition|circumference|tape)\b/.test(q)
  ) {
    return buildMeasurementsReply(ctx, null);
  }

  if (
    /\b(summary|overview|progress|status|report|how am i|how's it going|everything|full)\b/.test(q)
  ) {
    return buildFullSummaryReply(ctx);
  }

  if (/^(hi|hello|hey|yo|sup|good morning|good evening|help|what can you do)\b/.test(q)) {
    return {
      summary: 'Maloxie AI ready to help',
      paragraphs: [
        'Ask me anything about your Maloxie tracker data. I compute every answer directly from your local logs, goals, and photo sets without needing any external API key.',
        'You can ask about your weekly weight pace, estimated goal date, waist or site-by-site measurements, BMI, clothing fit shifts, progress photos, or what to log next.',
      ],
      followUps: [
        'Give me a full progress summary',
        'What is my weight pace & goal ETA?',
        'How are my waist and measurements changing?',
        'What should I log next?',
      ],
    };
  }

  // Intelligent fallback: combine a concise summary of what they DO have + guide them to specific topics
  const base = buildFullSummaryReply(ctx);
  return {
    ...base,
    summary: 'Built-in analysis for your tracker',
    paragraphs: [
      `I scanned your local Maloxie records for "${query}". Here is your current progress snapshot — or pick one of the focused topics below for a deeper breakdown.`,
      ...base.paragraphs,
    ],
  };
}
