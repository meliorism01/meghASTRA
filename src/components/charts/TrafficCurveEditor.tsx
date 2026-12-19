import React, { useMemo, useState } from 'react';
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Flame, TrendingDown, TrendingUp } from 'lucide-react';
import { TRAFFIC_PRESETS } from '@/constants/rateCard';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';

export function TrafficCurveEditor({
  hourlyRps,
  onChangeHour,
  onChangeCurve,
}: {
  hourlyRps: number[];
  onChangeHour: (hour: number, rps: number) => void;
  onChangeCurve: (curve: number[]) => void;
}) {
  const [comparePresetKey, setComparePresetKey] = useState<string>('none');
  const [spikeHour, setSpikeHour] = useState<number>(10);

  const comparePattern =
    comparePresetKey !== 'none' ? TRAFFIC_PRESETS[comparePresetKey]?.pattern : null;

  const chartData = useMemo(
    () =>
      hourlyRps.map((rps, hour) => ({
        hourLabel: `${String(hour).padStart(2, '0')}:00`,
        activeRps: rps,
        referenceRps: comparePattern ? comparePattern[hour] : undefined,
      })),
    [hourlyRps, comparePattern]
  );

  const peak = Math.max(...hourlyRps, 0);
  const avg = Math.round(hourlyRps.reduce((a, b) => a + b, 0) / 24);
  const min = Math.min(...hourlyRps);

  const scaleAll = (factor: number) => {
    onChangeCurve(hourlyRps.map((v) => Math.max(5, Math.round(v * factor))));
  };

  const injectSuddenSpike = () => {
    const next = [...hourlyRps];
    const base = Math.max(80, next[spikeHour] || avg);
    next[spikeHour] = Math.round(base * 2.8);
    if (spikeHour + 1 < 24) {
      next[spikeHour + 1] = Math.round(base * 1.9);
    }
    onChangeCurve(next);
  };

  return (
    <div className="cw-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3.5">
        <div>
          <h2 className="text-base font-bold font-display text-[#0A2540]">
            Editable 24-Hour Workload Traffic Curve (RPS)
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#5C6B80] mt-1">
            <span>
              Peak: <strong className="font-mono text-[#0A2540]">{peak} RPS</strong>
            </span>
            <span>•</span>
            <span>
              Average: <strong className="font-mono text-[#0A2540]">{avg} RPS</strong>
            </span>
            <span>•</span>
            <span>
              Floor: <strong className="font-mono text-[#0A2540]">{min} RPS</strong>
            </span>
            <span>•</span>
            <span>
              Peak/Avg:{' '}
              <strong className="font-mono text-[#2459C9]">
                {(peak / Math.max(1, avg)).toFixed(2)}×
              </strong>
            </span>
          </div>
        </div>

        {/* Preset & Spike Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Apply predefined traffic pattern"
            defaultValue=""
            onChange={(e) => {
              const p = TRAFFIC_PRESETS[e.target.value];
              if (p) onChangeCurve([...p.pattern]);
            }}
            className="px-3 py-1.5 rounded-xl border text-[#0A2540] font-semibold"
          >
            <option value="" disabled>
              Apply Traffic Pattern...
            </option>
            {Object.entries(TRAFFIC_PRESETS).map(([key, item]) => (
              <option key={key} value={key}>
                Pattern: {item.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Compare traffic profile"
            value={comparePresetKey}
            onChange={(e) => setComparePresetKey(e.target.value)}
            className="px-3 py-1.5 rounded-xl border text-[#425466] font-medium"
          >
            <option value="none">Compare Overlay: Off</option>
            {Object.entries(TRAFFIC_PRESETS).map(([key, item]) => (
              <option key={key} value={key}>
                Overlay: {item.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => scaleAll(0.8)}
            className="cw-btn-secondary px-2.5 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1"
          >
            <TrendingDown className="w-3.5 h-3.5 text-[#2459C9]" /> -20%
          </button>
          <button
            type="button"
            onClick={() => scaleAll(1.25)}
            className="cw-btn-secondary px-2.5 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1"
          >
            <TrendingUp className="w-3.5 h-3.5 text-[#2459C9]" /> +25%
          </button>

          <div className="inline-flex items-center rounded-xl border border-amber-200 bg-amber-50/90 px-2.5 py-1 gap-1.5">
            <select
              aria-label="Spike hour"
              value={spikeHour}
              onChange={(e) => setSpikeHour(Number(e.target.value))}
              className="!bg-transparent !border-0 !shadow-none text-amber-950 font-mono text-[11px] p-0"
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={injectSuddenSpike}
              className="text-[11px] font-bold text-amber-900 inline-flex items-center gap-1 hover:underline"
            >
              <Flame className="w-3.5 h-3.5 text-[#FF8A6B]" /> Simulate Spike
            </button>
          </div>
        </div>
      </div>

      {/* 24h Traffic Visualization */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="cwTrafficFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2459C9" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#80E5FF" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid {...CHART_GRID_PROPS} />
            <XAxis dataKey="hourLabel" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
            <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} unit=" rps" />
            <Tooltip
              content={<CloudWiseChartTooltip valueFormatter={(v) => `${v} RPS`} />}
            />
            <Legend wrapperStyle={CHART_LEGEND_STYLE} />
            <Area
              type="monotone"
              dataKey="activeRps"
              name="Active Workload (RPS)"
              stroke="#2459C9"
              strokeWidth={2.5}
              fill="url(#cwTrafficFill)"
            />
            {comparePattern && (
              <Line
                type="monotone"
                dataKey="referenceRps"
                name={`Reference: ${TRAFFIC_PRESETS[comparePresetKey]?.name}`}
                stroke="#FF8A6B"
                strokeDasharray="5 4"
                strokeWidth={2.2}
                dot={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Hourly Direct Value Matrix with Intensity Micro-Bars */}
      <div>
        <div className="text-xs font-semibold text-[#425466] mb-2.5">
          Hourly RPS Matrix — Edit any hour to immediately recompute architecture, cost &amp; autoscaling
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2">
          {hourlyRps.map((val, hour) => {
            const intensityPct = Math.min(100, Math.round((val / Math.max(1, peak)) * 100));
            return (
              <label
                key={hour}
                className="cw-surface-subtle p-2 flex flex-col items-center rounded-xl focus-within:border-[#3B82F6] focus-within:bg-white transition-colors"
              >
                <span className="text-[10px] font-mono font-medium text-[#5C6B80]">
                  {String(hour).padStart(2, '0')}:00
                </span>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  value={val}
                  onChange={(e) => onChangeHour(hour, Number(e.target.value))}
                  className="w-full text-center font-mono text-xs font-bold text-[#0A2540] !bg-transparent !border-0 !shadow-none p-0 mt-0.5"
                />
                <div className="w-full h-1 rounded-full bg-[#E3E8EE] mt-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#3B82F6]"
                    style={{ width: `${intensityPct}%` }}
                  />
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
