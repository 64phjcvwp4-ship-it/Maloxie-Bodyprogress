import React, { useMemo, useState } from 'react';
import { Calculator, Plus, Search, Trash2 } from 'lucide-react';
import {
  GoalSettings,
  MEASUREMENT_META,
  MeasurementEntry,
  MeasurementKey,
  UnitSystem,
  WeightEntry,
} from '../types/tracker';
import {
  displayToCm,
  displayToKg,
  formatDateShort,
  formatMeasure,
  formatMeasureDelta,
  formatWeight,
  formatWeightDelta,
  measureUnitLabel,
  todayIsoDate,
  weightUnitLabel,
} from '../utils/units';
import { AnimatedContent } from './ui/animated-content';
import { AppButton, AppIconButton } from './ui/app-button';

interface LogsViewProps {
  unit: UnitSystem;
  weightLogs: WeightEntry[];
  measurementLogs: MeasurementEntry[];
  goals: GoalSettings;
  onAddWeight: (entry: Omit<WeightEntry, 'id'>) => void;
  onDeleteWeight: (id: string) => void;
  onAddMeasurement: (entry: Omit<MeasurementEntry, 'id'>) => void;
  onDeleteMeasurement: (id: string) => void;
}

const ALL_MEASUREMENT_KEYS: MeasurementKey[] = [
  'chest',
  'waist',
  'hips',
  'arms',
  'thighs',
  'shoulders',
  'neck',
  'calves',
];

export const LogsView: React.FC<LogsViewProps> = ({
  unit,
  weightLogs,
  measurementLogs,
  goals,
  onAddWeight,
  onDeleteWeight,
  onAddMeasurement,
  onDeleteMeasurement,
}) => {
  const [subTab, setSubTab] = useState<'weights' | 'measurements'>('weights');
  const [searchQuery, setSearchQuery] = useState('');
  const [cadenceFilter, setCadenceFilter] = useState<'all' | 'daily' | 'weekly'>('all');

  const [showAddWeight, setShowAddWeight] = useState(false);
  const [wDate, setWDate] = useState(todayIsoDate());
  const [wVal, setWVal] = useState('');
  const [wBf, setWBf] = useState('');
  const [wCadence, setWCadence] = useState<'daily' | 'weekly'>('weekly');
  const [wEnergy, setWEnergy] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [wClothes, setWClothes] = useState('');
  const [wNotes, setWNotes] = useState('');

  const [showAddMeasure, setShowAddMeasure] = useState(false);
  const [mDate, setMDate] = useState(todayIsoDate());
  const [mValues, setMValues] = useState<Partial<Record<MeasurementKey, string>>>({});
  const [mNotes, setMNotes] = useState('');

  const weightsAsc = useMemo(
    () => [...weightLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [weightLogs]
  );

  const prevWeightMap = useMemo(() => {
    const map = new Map<string, number>();
    for (let i = 1; i < weightsAsc.length; i++) {
      map.set(weightsAsc[i].id, weightsAsc[i].weightKg - weightsAsc[i - 1].weightKg);
    }
    return map;
  }, [weightsAsc]);

  const filteredWeightsDesc = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...weightsAsc]
      .reverse()
      .filter((w) => {
        if (cadenceFilter !== 'all' && (w.cadence || 'weekly') !== cadenceFilter) {
          return false;
        }
        if (!q) return true;
        return (
          w.date.includes(q) ||
          (w.clothesFit || '').toLowerCase().includes(q) ||
          (w.notes || '').toLowerCase().includes(q)
        );
      });
  }, [weightsAsc, cadenceFilter, searchQuery]);

  const measuresAsc = useMemo(
    () => [...measurementLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [measurementLogs]
  );
  const measuresDesc = useMemo(() => [...measuresAsc].reverse(), [measuresAsc]);

  const [calcStartId, setCalcStartId] = useState<string>('');
  const [calcEndId, setCalcEndId] = useState<string>('');

  const startEntry = useMemo(() => {
    if (measuresAsc.length === 0) return undefined;
    return measuresAsc.find((m) => m.id === calcStartId) || measuresAsc[0];
  }, [measuresAsc, calcStartId]);

  const endEntry = useMemo(() => {
    if (measuresAsc.length === 0) return undefined;
    return (
      measuresAsc.find((m) => m.id === calcEndId) || measuresAsc[measuresAsc.length - 1]
    );
  }, [measuresAsc, calcEndId]);

  const calcWeightComparison = useMemo(() => {
    if (!startEntry || !endEntry || weightsAsc.length === 0) return null;
    const findClosestWeight = (targetDate: string) => {
      const exact = weightsAsc.find((w) => w.date === targetDate);
      if (exact) return exact;
      const targetTs = new Date(targetDate).getTime();
      return weightsAsc.reduce((best, curr) => {
        const currDiff = Math.abs(new Date(curr.date).getTime() - targetTs);
        const bestDiff = Math.abs(new Date(best.date).getTime() - targetTs);
        return currDiff < bestDiff ? curr : best;
      });
    };
    const wA = findClosestWeight(startEntry.date);
    const wB = findClosestWeight(endEntry.date);
    return {
      startWeightKg: wA.weightKg,
      endWeightKg: wB.weightKg,
      deltaKg: wB.weightKg - wA.weightKg,
    };
  }, [startEntry, endEntry, weightsAsc]);

  const totalMeasureChangeCm = useMemo(() => {
    if (!startEntry || !endEntry) return 0;
    let total = 0;
    ALL_MEASUREMENT_KEYS.forEach((k) => {
      const a = startEntry.valuesCm[k];
      const b = endEntry.valuesCm[k];
      if (a !== undefined && b !== undefined) {
        total += b - a;
      }
    });
    return total;
  }, [startEntry, endEntry]);

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(wVal);
    if (Number.isNaN(num) || num <= 0) return;
    const bf = wBf.trim() ? parseFloat(wBf) : undefined;
    onAddWeight({
      date: wDate,
      weightKg: displayToKg(num, unit),
      bodyFatPct: bf && !Number.isNaN(bf) ? bf : undefined,
      cadence: wCadence,
      energy: wEnergy,
      clothesFit: wClothes.trim() || undefined,
      notes: wNotes.trim() || undefined,
    });
    setWVal('');
    setWBf('');
    setWClothes('');
    setWNotes('');
    setShowAddWeight(false);
  };

  const handleSaveMeasurements = (e: React.FormEvent) => {
    e.preventDefault();
    const valuesCm: Partial<Record<MeasurementKey, number>> = {};
    ALL_MEASUREMENT_KEYS.forEach((key) => {
      const raw = mValues[key];
      if (raw && raw.trim() !== '') {
        const parsed = parseFloat(raw);
        if (!Number.isNaN(parsed) && parsed > 0) {
          valuesCm[key] = displayToCm(parsed, unit);
        }
      }
    });
    if (Object.keys(valuesCm).length === 0) return;
    onAddMeasurement({
      date: mDate,
      valuesCm,
      notes: mNotes.trim() || undefined,
    });
    setMValues({});
    setMNotes('');
    setShowAddMeasure(false);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <AnimatedContent
        trigger="mount"
        distance={20}
        duration={0.5}
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div className="glass-board flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl">
          <AppButton
            variant={subTab === 'weights' ? 'segment-active' : 'segment'}
            size="sm"
            onClick={() => setSubTab('weights')}
            className="shrink-0"
          >
            Weight & Notes Log ({weightLogs.length})
          </AppButton>
          <AppButton
            variant={subTab === 'measurements' ? 'segment-active' : 'segment'}
            size="sm"
            onClick={() => setSubTab('measurements')}
            className="shrink-0"
          >
            Body Measurements & Calculator ({measurementLogs.length})
          </AppButton>
        </div>

        {subTab === 'weights' ? (
          <AppButton
            variant="primary"
            size="md"
            onClick={() => setShowAddWeight((v) => !v)}
            className="shrink-0"
          >
            <Plus className="w-4 h-4" />
            {showAddWeight ? 'Close Form' : 'Add Weight Entry'}
          </AppButton>
        ) : (
          <AppButton
            variant="primary"
            size="md"
            onClick={() => setShowAddMeasure((v) => !v)}
            className="shrink-0"
          >
            <Plus className="w-4 h-4" />
            {showAddMeasure ? 'Close Form' : 'Log Measurements'}
          </AppButton>
        )}
      </AnimatedContent>

      {/* TAB 1: WEIGHT & NOTES LOG */}
      {subTab === 'weights' && (
        <div className="space-y-6">
          {showAddWeight && (
            <form
              onSubmit={handleSaveWeight}
              className="glass-board rounded-2xl p-5 space-y-4"
            >
              <h3 className="text-base font-semibold text-white">New Weight Log Entry</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="min-w-0">
                  <label className="block text-xs font-medium text-blue-100/80 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={wDate}
                    onChange={(e) => setWDate(e.target.value)}
                    className="w-full min-w-0 max-w-full block px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-blue-100/80 mb-1">
                    Weight ({weightUnitLabel(unit)})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder={unit === 'metric' ? '69.3' : '152.8'}
                    value={wVal}
                    onChange={(e) => setWVal(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-blue-100/80 mb-1">
                    Body Fat % (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="3"
                    max="60"
                    placeholder="20.4"
                    value={wBf}
                    onChange={(e) => setWBf(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-blue-100/80 mb-1">
                    Cadence & Energy
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={wCadence}
                      onChange={(e) => setWCadence(e.target.value as 'daily' | 'weekly')}
                      className="flex-1 px-2.5 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl"
                    >
                      <option value="daily" className="bg-[#091534]">Daily</option>
                      <option value="weekly" className="bg-[#091534]">Weekly</option>
                    </select>
                    <select
                      value={wEnergy}
                      onChange={(e) => setWEnergy(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                      className="flex-1 px-2.5 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num"
                    >
                      <option value={5} className="bg-[#091534]">Energy 5/5</option>
                      <option value={4} className="bg-[#091534]">Energy 4/5</option>
                      <option value={3} className="bg-[#091534]">Energy 3/5</option>
                      <option value={2} className="bg-[#091534]">Energy 2/5</option>
                      <option value={1} className="bg-[#091534]">Energy 1/5</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-blue-100/80 mb-1">
                    How Clothes Fit
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Jeans waist comfortable, shirts fit cleaner..."
                    value={wClothes}
                    onChange={(e) => setWClothes(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-blue-100/80 mb-1">
                    General Notes (sleep, workouts, digestion)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Consistent hydration and 4x strength workouts"
                    value={wNotes}
                    onChange={(e) => setWNotes(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <AppButton
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddWeight(false)}
                >
                  Cancel
                </AppButton>
                <AppButton
                  type="submit"
                  variant="primary"
                  size="sm"
                >
                  Save Entry
                </AppButton>
              </div>
            </form>
          )}

          {/* Filter Toolbar + Table */}
          <AnimatedContent
            trigger="mount"
            delay={0.08}
            distance={28}
            duration={0.65}
            blur={3}
            className="glass-board rounded-2xl overflow-hidden"
          >
            <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-blue-200/50 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search notes, fit comments, or dates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-white/8 border border-white/10 rounded-xl">
                {(['all', 'daily', 'weekly'] as const).map((f) => (
                  <AppButton
                    key={f}
                    variant={cadenceFilter === f ? 'segment-active' : 'segment'}
                    size="xs"
                    onClick={() => setCadenceFilter(f)}
                    className="capitalize"
                  >
                    {f}
                  </AppButton>
                ))}
              </div>
            </div>

            {filteredWeightsDesc.length === 0 ? (
              <div className="p-10 text-center text-sm text-blue-200/70">
                No matching weight logs found. Add an entry to start tracking.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/4 text-xs font-medium text-blue-200/70">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4 text-right">Weight</th>
                      <th className="py-3 px-4 text-right">Change</th>
                      <th className="py-3 px-4 text-right">Body Fat</th>
                      <th className="py-3 px-4 text-center">Energy</th>
                      <th className="py-3 px-4">Clothes Fit & Notes</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8 text-sm">
                    {filteredWeightsDesc.map((entry) => {
                      const delta = prevWeightMap.get(entry.id);
                      return (
                        <tr key={entry.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-mono-num text-white font-medium">
                              {formatDateShort(entry.date)}
                            </div>
                            <div className="text-xs text-blue-200/55 capitalize">
                              {entry.cadence || 'weekly'}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold text-white whitespace-nowrap">
                            {formatWeight(entry.weightKg, unit)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num whitespace-nowrap">
                            {delta !== undefined ? (
                              <span
                                className={
                                  delta <= 0 ? 'text-emerald-300' : 'text-amber-300'
                                }
                              >
                                {formatWeightDelta(delta, unit)}
                              </span>
                            ) : (
                              <span className="text-blue-200/40">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-indigo-200 whitespace-nowrap">
                            {entry.bodyFatPct !== undefined
                              ? `${entry.bodyFatPct.toFixed(1)}%`
                              : '—'}
                          </td>
                          <td className="py-3 px-4 text-center font-mono-num text-blue-100 whitespace-nowrap">
                            {entry.energy !== undefined ? `${entry.energy}/5` : '—'}
                          </td>
                          <td className="py-3 px-4 max-w-md">
                            {entry.clothesFit && (
                              <div className="text-white text-xs font-medium">
                                Fit: {entry.clothesFit}
                              </div>
                            )}
                            {entry.notes && (
                              <div className="text-blue-200/70 text-xs mt-0.5">{entry.notes}</div>
                            )}
                            {!entry.clothesFit && !entry.notes && (
                              <span className="text-blue-200/40 text-xs">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <AppIconButton
                              variant="danger"
                              iconSize="sm"
                              aria-label={`Delete entry ${entry.date}`}
                              onClick={() => onDeleteWeight(entry.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </AppIconButton>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </AnimatedContent>
        </div>
      )}

      {/* TAB 2: BODY MEASUREMENTS & CHANGE CALCULATOR */}
      {subTab === 'measurements' && (
        <div className="space-y-6">
          {showAddMeasure && (
            <form
              onSubmit={handleSaveMeasurements}
              className="glass-board rounded-2xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-white">
                  Log Body Measurements ({measureUnitLabel(unit)})
                </h3>
                <span className="text-xs text-blue-200/70">
                  Leave any field blank if not measured today
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="min-w-0">
                  <label className="block text-xs font-medium text-blue-100/80 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={mDate}
                    onChange={(e) => setMDate(e.target.value)}
                    className="w-full min-w-0 max-w-full block px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num"
                  />
                </div>
                {ALL_MEASUREMENT_KEYS.map((key) => (
                  <div key={key}>
                    <label className="block text-xs font-medium text-blue-100/80 mb-1">
                      {MEASUREMENT_META[key].label} ({measureUnitLabel(unit)})
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="0.0"
                      value={mValues[key] || ''}
                      onChange={(e) =>
                        setMValues((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-blue-100/80 mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="e.g., Measured fasted in the morning, relaxed stance"
                  value={mNotes}
                  onChange={(e) => setMNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2">
                <AppButton
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddMeasure(false)}
                >
                  Cancel
                </AppButton>
                <AppButton
                  type="submit"
                  variant="primary"
                  size="sm"
                >
                  Save Measurements
                </AppButton>
              </div>
            </form>
          )}

          {/* Measurement Change Calculator */}
          <AnimatedContent
            trigger="mount"
            delay={0.08}
            distance={28}
            duration={0.65}
            blur={3}
            className="glass-board rounded-2xl p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-2.5">
                <Calculator className="w-4 h-4 text-sky-300" />
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Measurement Change Calculator
                  </h3>
                  <p className="text-xs text-blue-200/70">
                    Compare any two logged dates to see exact gain or loss per site
                  </p>
                </div>
              </div>

              {measuresAsc.length >= 2 && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-blue-200/70">From:</span>
                    <select
                      aria-label="Start date for comparison"
                      value={startEntry?.id || ''}
                      onChange={(e) => setCalcStartId(e.target.value)}
                      className="px-2.5 py-1.5 bg-white/10 border border-white/15 rounded-lg font-mono-num text-white"
                    >
                      {measuresAsc.map((m) => (
                        <option key={m.id} value={m.id} className="bg-[#091534]">
                          {formatDateShort(m.date)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-blue-200/70">To:</span>
                    <select
                      aria-label="End date for comparison"
                      value={endEntry?.id || ''}
                      onChange={(e) => setCalcEndId(e.target.value)}
                      className="px-2.5 py-1.5 bg-white/10 border border-white/15 rounded-lg font-mono-num text-white"
                    >
                      {measuresAsc.map((m) => (
                        <option key={m.id} value={m.id} className="bg-[#091534]">
                          {formatDateShort(m.date)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {measuresAsc.length === 0 ? (
              <div className="py-8 text-center text-sm text-blue-200/70 border border-dashed border-white/15 rounded-xl">
                Log at least two measurement dates to calculate changes.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5 p-4 glass-subcard rounded-xl">
                  <div>
                    <span className="text-xs text-blue-200/70 block">Combined Tape Change</span>
                    <span
                      className={`text-lg font-semibold font-mono-num mt-0.5 block ${
                        totalMeasureChangeCm <= 0 ? 'text-emerald-300' : 'text-white'
                      }`}
                    >
                      {formatMeasureDelta(totalMeasureChangeCm, unit)}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-blue-200/70 block">Weight Change (Nearest)</span>
                    <span
                      className={`text-lg font-semibold font-mono-num mt-0.5 block ${
                        (calcWeightComparison?.deltaKg ?? 0) <= 0
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {calcWeightComparison
                        ? formatWeightDelta(calcWeightComparison.deltaKg, unit)
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-blue-200/70 block">Comparison Window</span>
                    <span className="text-sm font-medium text-white font-mono-num mt-1 block">
                      {startEntry && endEntry
                        ? `${formatDateShort(startEntry.date)} → ${formatDateShort(endEntry.date)}`
                        : '—'}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-xs font-medium text-blue-200/70">
                        <th className="py-2.5 px-3">Body Site</th>
                        <th className="py-2.5 px-3 text-right">Start</th>
                        <th className="py-2.5 px-3 text-right">End</th>
                        <th className="py-2.5 px-3 text-right">Gain / Loss</th>
                        <th className="py-2.5 px-3 text-right">% Change</th>
                        <th className="py-2.5 px-3 text-right">Target</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/8 text-sm">
                      {ALL_MEASUREMENT_KEYS.map((key) => {
                        const a = startEntry?.valuesCm[key];
                        const b = endEntry?.valuesCm[key];
                        const delta = a !== undefined && b !== undefined ? b - a : null;
                        const pct =
                          delta !== null && a && a > 0 ? (delta / a) * 100 : null;
                        const target = goals.targetMeasurementsCm[key];
                        return (
                          <tr key={key} className="hover:bg-white/5">
                            <td className="py-2.5 px-3 font-medium text-white">
                              {MEASUREMENT_META[key].label}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num text-blue-200/75">
                              {formatMeasure(a, unit)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num font-medium text-white">
                              {formatMeasure(b, unit)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num font-medium">
                              {delta !== null ? (
                                <span
                                  className={
                                    Math.abs(delta) < 0.05
                                      ? 'text-blue-200/60'
                                      : delta < 0
                                      ? 'text-emerald-300'
                                      : 'text-sky-300'
                                  }
                                >
                                  {formatMeasureDelta(delta, unit)}
                                </span>
                              ) : (
                                <span className="text-blue-200/40">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num text-blue-200/75">
                              {pct !== null
                                ? `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`
                                : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num text-indigo-300">
                              {target !== undefined ? formatMeasure(target, unit) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </AnimatedContent>

          {/* Measurement History Table */}
          <AnimatedContent
            trigger="scroll"
            threshold={0.05}
            distance={32}
            duration={0.65}
            className="glass-board rounded-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-white/10">
              <h3 className="text-base font-semibold text-white">Measurement Log History</h3>
            </div>
            {measuresDesc.length === 0 ? (
              <div className="p-8 text-center text-sm text-blue-200/70">
                No measurement entries logged yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/4 text-xs font-medium text-blue-200/70">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-3 text-right">Chest</th>
                      <th className="py-3 px-3 text-right">Waist</th>
                      <th className="py-3 px-3 text-right">Hips</th>
                      <th className="py-3 px-3 text-right">Arms</th>
                      <th className="py-3 px-3 text-right">Thighs</th>
                      <th className="py-3 px-3 text-right">Shoulders</th>
                      <th className="py-3 px-4">Notes</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8 text-sm">
                    {measuresDesc.map((m) => (
                      <tr key={m.id} className="hover:bg-white/5">
                        <td className="py-3 px-4 font-mono-num font-medium text-white whitespace-nowrap">
                          {formatDateShort(m.date)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-blue-100 whitespace-nowrap">
                          {formatMeasure(m.valuesCm.chest, unit)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-semibold text-sky-300 whitespace-nowrap">
                          {formatMeasure(m.valuesCm.waist, unit)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-blue-100 whitespace-nowrap">
                          {formatMeasure(m.valuesCm.hips, unit)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-blue-100 whitespace-nowrap">
                          {formatMeasure(m.valuesCm.arms, unit)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-blue-100 whitespace-nowrap">
                          {formatMeasure(m.valuesCm.thighs, unit)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-blue-100 whitespace-nowrap">
                          {formatMeasure(m.valuesCm.shoulders, unit)}
                        </td>
                        <td className="py-3 px-4 text-xs text-blue-200/70 max-w-xs truncate">
                          {m.notes || '—'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <AppIconButton
                            variant="danger"
                            iconSize="sm"
                            aria-label={`Delete measurement ${m.date}`}
                            onClick={() => onDeleteMeasurement(m.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </AppIconButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AnimatedContent>
        </div>
      )}
    </div>
  );
};
