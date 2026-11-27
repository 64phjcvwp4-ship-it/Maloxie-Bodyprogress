import React, { useMemo, useState } from 'react';
import {
  MEASUREMENT_META,
  MeasurementEntry,
  MeasurementKey,
  UnitSystem,
  WeightEntry,
} from '../types/tracker';
import {
  cmToDisplay,
  formatDateCompact,
  formatMeasure,
  formatWeight,
  kgToDisplay,
  measureUnitLabel,
  weightUnitLabel,
} from '../utils/units';
import { AppButton } from './ui/app-button';

interface WeightTrendChartProps {
  entries: WeightEntry[];
  targetWeightKg?: number;
  unit: UnitSystem;
}

export const WeightTrendChart: React.FC<WeightTrendChartProps> = ({
  entries,
  targetWeightKg,
  unit,
}) => {
  const [range, setRange] = useState<'30d' | '90d' | 'all'>('all');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const sorted = useMemo(() => {
    const asc = [...entries].sort((a, b) => a.date.localeCompare(b.date));
    if (range === 'all' || asc.length === 0) return asc;
    const latestDate = new Date(asc[asc.length - 1].date);
    const days = range === '30d' ? 30 : 90;
    const cutoff = new Date(latestDate.getTime() - days * 86400000);
    return asc.filter((e) => new Date(e.date) >= cutoff);
  }, [entries, range]);

  const width = 680;
  const height = 240;
  const pad = { top: 20, right: 20, bottom: 32, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { points, minVal, maxVal, yTicks, targetY } = useMemo(() => {
    if (sorted.length === 0) {
      return { points: [], minVal: 0, maxVal: 100, yTicks: [], targetY: null };
    }
    const vals = sorted.map((e) => kgToDisplay(e.weightKg, unit));
    const targetDisp = targetWeightKg ? kgToDisplay(targetWeightKg, unit) : undefined;
    const allVals = targetDisp !== undefined ? [...vals, targetDisp] : vals;
    let rawMin = Math.min(...allVals);
    let rawMax = Math.max(...allVals);
    const span = rawMax - rawMin || 4;
    rawMin = Math.floor((rawMin - span * 0.15) * 2) / 2;
    rawMax = Math.ceil((rawMax + span * 0.15) * 2) / 2;
    const rangeSpan = rawMax - rawMin || 1;

    const pts = sorted.map((entry, idx) => {
      const val = kgToDisplay(entry.weightKg, unit);
      const x =
        sorted.length === 1
          ? pad.left + plotW / 2
          : pad.left + (idx / (sorted.length - 1)) * plotW;
      const y = pad.top + plotH - ((val - rawMin) / rangeSpan) * plotH;
      return { x, y, val, entry };
    });

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const v = rawMin + t * rangeSpan;
      const y = pad.top + plotH - t * plotH;
      return { v, y };
    });

    const tY =
      targetDisp !== undefined
        ? pad.top + plotH - ((targetDisp - rawMin) / rangeSpan) * plotH
        : null;

    return { points: pts, minVal: rawMin, maxVal: rawMax, yTicks: ticks, targetY: tY };
  }, [sorted, targetWeightKg, unit, plotW, plotH, pad.left, pad.top]);

  const pathD = useMemo(() => {
    if (points.length === 0) return '';
    return points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
  }, [points]);

  const areaD = useMemo(() => {
    if (points.length < 2) return '';
    const first = points[0];
    const last = points[points.length - 1];
    const bottomY = pad.top + plotH;
    return `${pathD} L ${last.x.toFixed(1)} ${bottomY} L ${first.x.toFixed(1)} ${bottomY} Z`;
  }, [pathD, points, pad.top, plotH]);

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div className="glass-board rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-white">Weight Trend</h3>
          <p className="text-xs text-blue-200/70 mt-0.5">
            {sorted.length > 0
              ? `${sorted.length} entries · ${formatDateCompact(sorted[0].date)} to ${formatDateCompact(sorted[sorted.length - 1].date)}`
              : 'Log your first weight entry to visualize progress'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white/8 border border-white/10 rounded-xl">
          {(['30d', '90d', 'all'] as const).map((r) => (
            <AppButton
              key={r}
              variant={range === r ? 'segment-active' : 'segment'}
              size="xs"
              onClick={() => setRange(r)}
            >
              {r === '30d' ? '30D' : r === '90d' ? '90D' : 'All'}
            </AppButton>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="h-56 flex items-center justify-center border border-dashed border-white/15 rounded-xl text-sm text-blue-200/70">
          No weight entries in this range yet.
        </div>
      ) : (
        <div className="relative">
          {activePoint && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-white/10 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-mono-num font-semibold text-white text-sm">
                  {formatWeight(activePoint.entry.weightKg, unit)}
                </span>
                <span className="text-blue-200/40" aria-hidden="true">·</span>
                <span className="text-blue-100/80">{formatDateCompact(activePoint.entry.date)}</span>
                {activePoint.entry.bodyFatPct !== undefined && (
                  <>
                    <span className="text-blue-200/40" aria-hidden="true">·</span>
                    <span className="font-mono-num text-indigo-300">
                      {activePoint.entry.bodyFatPct.toFixed(1)}% BF
                    </span>
                  </>
                )}
              </div>
              {targetWeightKg !== undefined && (
                <div className="flex items-center gap-1.5 text-emerald-300 font-mono-num">
                  <span className="inline-block w-3 border-t-2 border-dashed border-emerald-400" />
                  <span>Goal: {formatWeight(targetWeightKg, unit)}</span>
                </div>
              )}
            </div>
          )}

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-56 overflow-visible select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="maloxieWeightArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {yTicks.map((tick, i) => (
              <g key={i}>
                <line
                  x1={pad.left}
                  y1={tick.y}
                  x2={width - pad.right}
                  y2={tick.y}
                  stroke="rgba(148,197,255,0.12)"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-blue-200/60 text-[10px] font-mono-num"
                >
                  {tick.v.toFixed(1)}
                </text>
              </g>
            ))}

            {targetY !== null && targetY >= pad.top && targetY <= pad.top + plotH && (
              <line
                x1={pad.left}
                y1={targetY}
                x2={width - pad.right}
                y2={targetY}
                stroke="#34d399"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            )}

            {areaD && <path d={areaD} fill="url(#maloxieWeightArea)" />}

            {pathD && (
              <path
                d={pathD}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {points.length > 0 && (
              <>
                <text
                  x={points[0].x}
                  y={height - 6}
                  textAnchor="start"
                  className="fill-blue-200/60 text-[10px] font-mono-num"
                >
                  {formatDateCompact(points[0].entry.date)}
                </text>
                {points.length > 2 && (
                  <text
                    x={points[Math.floor(points.length / 2)].x}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-blue-200/60 text-[10px] font-mono-num"
                  >
                    {formatDateCompact(points[Math.floor(points.length / 2)].entry.date)}
                  </text>
                )}
                {points.length > 1 && (
                  <text
                    x={points[points.length - 1].x}
                    y={height - 6}
                    textAnchor="end"
                    className="fill-blue-200/60 text-[10px] font-mono-num"
                  >
                    {formatDateCompact(points[points.length - 1].entry.date)}
                  </text>
                )}
              </>
            )}

            {points.map((p, idx) => {
              const isHovered = hoveredIdx === idx;
              const isLatest = hoveredIdx === null && idx === points.length - 1;
              return (
                <g key={p.entry.id}>
                  {(isHovered || isLatest) && (
                    <line
                      x1={p.x}
                      y1={pad.top}
                      x2={p.x}
                      y2={pad.top + plotH}
                      stroke="rgba(125,211,252,0.35)"
                      strokeWidth="1"
                    />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered || isLatest ? 5 : 3.2}
                    fill={isHovered || isLatest ? '#38bdf8' : '#091534'}
                    stroke={isHovered || isLatest ? '#ffffff' : '#38bdf8'}
                    strokeWidth="2"
                  />
                  <rect
                    x={p.x - Math.max(12, plotW / (points.length * 2))}
                    y={pad.top}
                    width={Math.max(24, plotW / points.length)}
                    height={plotH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  />
                </g>
              );
            })}
          </svg>
          <div className="text-[11px] text-blue-200/60 text-right mt-1">
            Values in {weightUnitLabel(unit)} (min {minVal.toFixed(1)} – max {maxVal.toFixed(1)})
          </div>
        </div>
      )}
    </div>
  );
};

interface MeasurementTrendChartProps {
  entries: MeasurementEntry[];
  targetMeasurementsCm: Partial<Record<MeasurementKey, number>>;
  unit: UnitSystem;
}

const CHARTABLE_KEYS: MeasurementKey[] = ['waist', 'chest', 'hips', 'arms', 'thighs', 'shoulders'];

const GLASS_METRIC_COLORS: Record<MeasurementKey, string> = {
  waist: '#38bdf8',
  chest: '#818cf8',
  hips: '#60a5fa',
  arms: '#34d399',
  thighs: '#a78bfa',
  shoulders: '#22d3ee',
  neck: '#94a3b8',
  calves: '#f472b6',
};

export const MeasurementTrendChart: React.FC<MeasurementTrendChartProps> = ({
  entries,
  targetMeasurementsCm,
  unit,
}) => {
  const [selectedMetric, setSelectedMetric] = useState<MeasurementKey>('waist');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const sorted = useMemo(() => {
    return [...entries]
      .filter((e) => typeof e.valuesCm[selectedMetric] === 'number')
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [entries, selectedMetric]);

  const width = 680;
  const height = 240;
  const pad = { top: 20, right: 20, bottom: 32, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const targetCm = targetMeasurementsCm[selectedMetric];
  const meta = MEASUREMENT_META[selectedMetric];
  const strokeColor = GLASS_METRIC_COLORS[selectedMetric] || '#818cf8';

  const { points, yTicks, targetY } = useMemo(() => {
    if (sorted.length === 0) return { points: [], yTicks: [], targetY: null };
    const vals = sorted.map((e) => cmToDisplay(e.valuesCm[selectedMetric]!, unit));
    const targetDisp = targetCm !== undefined ? cmToDisplay(targetCm, unit) : undefined;
    const allVals = targetDisp !== undefined ? [...vals, targetDisp] : vals;
    let rawMin = Math.min(...allVals);
    let rawMax = Math.max(...allVals);
    const span = rawMax - rawMin || 2;
    rawMin = Math.floor((rawMin - span * 0.18) * 2) / 2;
    rawMax = Math.ceil((rawMax + span * 0.18) * 2) / 2;
    const rangeSpan = rawMax - rawMin || 1;

    const pts = sorted.map((entry, idx) => {
      const rawCm = entry.valuesCm[selectedMetric]!;
      const val = cmToDisplay(rawCm, unit);
      const x =
        sorted.length === 1
          ? pad.left + plotW / 2
          : pad.left + (idx / (sorted.length - 1)) * plotW;
      const y = pad.top + plotH - ((val - rawMin) / rangeSpan) * plotH;
      return { x, y, val, rawCm, entry };
    });

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      v: rawMin + t * rangeSpan,
      y: pad.top + plotH - t * plotH,
    }));

    const tY =
      targetDisp !== undefined
        ? pad.top + plotH - ((targetDisp - rawMin) / rangeSpan) * plotH
        : null;

    return { points: pts, yTicks: ticks, targetY: tY };
  }, [sorted, selectedMetric, targetCm, unit, plotW, plotH, pad.left, pad.top]);

  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaD = useMemo(() => {
    if (points.length < 2) return '';
    const first = points[0];
    const last = points[points.length - 1];
    const bottomY = pad.top + plotH;
    return `${pathD} L ${last.x.toFixed(1)} ${bottomY} L ${first.x.toFixed(1)} ${bottomY} Z`;
  }, [pathD, points, pad.top, plotH]);

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div className="glass-board rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-white">Measurement Trends</h3>
          <p className="text-xs text-blue-200/70 mt-0.5">
            Track circumference progression in {measureUnitLabel(unit)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-white/8 border border-white/10 rounded-xl">
          {CHARTABLE_KEYS.map((k) => (
            <AppButton
              key={k}
              variant={selectedMetric === k ? 'segment-indigo' : 'segment'}
              size="xs"
              onClick={() => {
                setSelectedMetric(k);
                setHoveredIdx(null);
              }}
            >
              {MEASUREMENT_META[k].shortLabel}
            </AppButton>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="h-56 flex items-center justify-center border border-dashed border-white/15 rounded-xl text-sm text-blue-200/70">
          No {meta.label.toLowerCase()} measurements logged yet.
        </div>
      ) : (
        <div>
          {activePoint && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-white/10 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-medium text-blue-100/80">{meta.label}:</span>
                <span className="font-mono-num font-semibold text-white text-sm">
                  {formatMeasure(activePoint.rawCm, unit)}
                </span>
                <span className="text-blue-200/40" aria-hidden="true">·</span>
                <span className="text-blue-100/80">{formatDateCompact(activePoint.entry.date)}</span>
              </div>
              {targetCm !== undefined && (
                <div className="flex items-center gap-1.5 text-emerald-300 font-mono-num">
                  <span className="inline-block w-3 border-t-2 border-dashed border-emerald-400" />
                  <span>Target: {formatMeasure(targetCm, unit)}</span>
                </div>
              )}
            </div>
          )}

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-56 overflow-visible select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="maloxieMeasureArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {yTicks.map((tick, i) => (
              <g key={i}>
                <line
                  x1={pad.left}
                  y1={tick.y}
                  x2={width - pad.right}
                  y2={tick.y}
                  stroke="rgba(148,197,255,0.12)"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-blue-200/60 text-[10px] font-mono-num"
                >
                  {tick.v.toFixed(1)}
                </text>
              </g>
            ))}

            {targetY !== null && targetY >= pad.top && targetY <= pad.top + plotH && (
              <line
                x1={pad.left}
                y1={targetY}
                x2={width - pad.right}
                y2={targetY}
                stroke="#34d399"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            )}

            {areaD && <path d={areaD} fill="url(#maloxieMeasureArea)" />}

            {pathD && (
              <path
                d={pathD}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {points.length > 0 && (
              <>
                <text
                  x={points[0].x}
                  y={height - 6}
                  textAnchor="start"
                  className="fill-blue-200/60 text-[10px] font-mono-num"
                >
                  {formatDateCompact(points[0].entry.date)}
                </text>
                {points.length > 1 && (
                  <text
                    x={points[points.length - 1].x}
                    y={height - 6}
                    textAnchor="end"
                    className="fill-blue-200/60 text-[10px] font-mono-num"
                  >
                    {formatDateCompact(points[points.length - 1].entry.date)}
                  </text>
                )}
              </>
            )}

            {points.map((p, idx) => {
              const isHovered = hoveredIdx === idx;
              const isLatest = hoveredIdx === null && idx === points.length - 1;
              return (
                <g key={p.entry.id}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered || isLatest ? 5 : 3.5}
                    fill={isHovered || isLatest ? strokeColor : '#091534'}
                    stroke={isHovered || isLatest ? '#ffffff' : strokeColor}
                    strokeWidth="2"
                  />
                  <rect
                    x={p.x - Math.max(16, plotW / (points.length * 2))}
                    y={pad.top}
                    width={Math.max(32, plotW / points.length)}
                    height={plotH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  />
                </g>
              );
            })}
          </svg>
          <div className="text-[11px] text-blue-200/60 text-right mt-1">
            Values in {measureUnitLabel(unit)}
          </div>
        </div>
      )}
    </div>
  );
};
