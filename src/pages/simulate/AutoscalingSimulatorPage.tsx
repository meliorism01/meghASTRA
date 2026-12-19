import React, { useMemo } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PiggyBank,
  RotateCcw,
  Scale,
  Server,
} from 'lucide-react';
import { INSTANCE_SPECS, OFFICIAL_AUTOSCALING_DEFAULTS } from '@/constants/rateCard';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import {
  MetricCard,
  NoticeBanner,
  PageHeader,
  StatusPill,
} from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { InstanceSizeTier } from '@/types/infrastructure';
import { formatINR, runAutoscalingSimulation } from '@/utils/calculations';

export function AutoscalingSimulatorPage() {
  const {
    workload,
    architecture,
    updateAutoscalingPolicy,
    resetAutoscalingToHackathonDefaults,
  } = useCloudWiseStore();

  const policy = architecture.autoscaling;

  const sim = useMemo(
    () => runAutoscalingSimulation(workload.hourlyTrafficRps, policy),
    [workload.hourlyTrafficRps, policy]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Simulate · Mandatory Deterministic Engine"
        title="24-Hour Dynamic Autoscaling &amp; Provisioning Delay Simulator"
        description={`Models ceil(RPS / (instanceCapacity × ${(policy.targetUtilizationPct / 100).toFixed(2)})) with a ${policy.scaleUpDelayHours}-hour instance boot & warm-up delay before newly requested nodes join active capacity.`}
        epistemic="deterministic"
        actions={
          <button
            onClick={resetAutoscalingToHackathonDefaults}
            className="cw-btn-secondary px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#2459C9]" /> Reset Hackathon Defaults (70% · Min 1 · 1h Delay)
          </button>
        }
      />

      {/* Policy Parameter Controls */}
      <div className="cw-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F7] pb-3">
          <div>
            <h2 className="text-[15px] font-bold font-display text-[#0A2540]">
              Autoscaling Policy Parameters
            </h2>
            <p className="text-[11px] text-[#5C6B80] font-mono mt-0.5">
              Formula: required = max({policy.minInstances}, ceil(RPS / ({sim.instanceCapacityRps} ×{' '}
              {(policy.targetUtilizationPct / 100).toFixed(2)}))) · Unit Rate: ₹{sim.hourlyUnitRateINR}/hr
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A2540] cursor-pointer">
            <input
              type="checkbox"
              checked={policy.enabled}
              onChange={(e) => updateAutoscalingPolicy({ enabled: e.target.checked })}
              className="accent-[#2459C9]"
            />
            Dynamic Autoscaling Enabled
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[#425466] mb-1">Instance Size Tier</label>
            <select
              value={policy.instanceTier}
              onChange={(e) =>
                updateAutoscalingPolicy({ instanceTier: e.target.value as InstanceSizeTier })
              }
              className="w-full px-2.5 py-2 border rounded-xl font-medium"
            >
              {(['small', 'medium', 'large'] as InstanceSizeTier[]).map((t) => (
                <option key={t} value={t}>
                  {INSTANCE_SPECS[t].label} — ₹{INSTANCE_SPECS[t].hourlyRateINR}/hr ({INSTANCE_SPECS[t].capacityRps} RPS)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#425466] mb-1">
              Target Utilization ({policy.targetUtilizationPct}%)
            </label>
            <input
              type="range"
              min={40}
              max={95}
              step={5}
              value={policy.targetUtilizationPct}
              onChange={(e) =>
                updateAutoscalingPolicy({ targetUtilizationPct: Number(e.target.value) })
              }
              className="w-full accent-[#2459C9] mt-1.5"
            />
            <div className="text-[10.5px] text-[#5C6B80] mt-0.5">
              Official benchmark: {OFFICIAL_AUTOSCALING_DEFAULTS.targetUtilizationPct}%
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#425466] mb-1">
              Scale-Up Delay ({policy.scaleUpDelayHours} hr)
            </label>
            <select
              value={policy.scaleUpDelayHours}
              onChange={(e) =>
                updateAutoscalingPolicy({ scaleUpDelayHours: Number(e.target.value) })
              }
              className="w-full px-2.5 py-2 border rounded-xl font-mono"
            >
              <option value={0}>0 Hours (Instant Container)</option>
              <option value={1}>1 Hour (Official Benchmark)</option>
              <option value={2}>2 Hours (Slow Provisioning)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#425466] mb-1">Minimum Instances</label>
            <input
              type="number"
              min={1}
              max={policy.maxInstances}
              value={policy.minInstances}
              onChange={(e) =>
                updateAutoscalingPolicy({
                  minInstances: Math.max(1, Math.min(policy.maxInstances, Number(e.target.value))),
                })
              }
              className="w-full px-2.5 py-2 border rounded-xl font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#425466] mb-1">Maximum Instances</label>
            <input
              type="number"
              min={policy.minInstances}
              max={64}
              value={policy.maxInstances}
              onChange={(e) =>
                updateAutoscalingPolicy({
                  maxInstances: Math.max(policy.minInstances, Number(e.target.value)),
                })
              }
              className="w-full px-2.5 py-2 border rounded-xl font-mono"
            />
          </div>
        </div>
      </div>

      {/* Key Simulation Outcome Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Dynamic Autoscaling Cost"
          value={`${formatINR(sim.monthlyDynamicCostINR)}/mo`}
          subtext={`Daily: ${formatINR(sim.dailyDynamicCostINR)} · Fixed: ${formatINR(sim.monthlyFixedCostINR)}/mo`}
          trend={sim.savingsPct > 0 ? `-${sim.savingsPct}% vs Fixed` : 'Fixed Mode'}
          trendTone="positive"
          icon={<Scale className="w-4 h-4" />}
        />
        <MetricCard
          label="Monthly Money Saved"
          value={formatINR(sim.monthlySavingsINR)}
          subtext={`Compared to ${sim.fixedPeakInstances}× fixed peak instances`}
          trend="Deterministic Savings"
          trendTone="positive"
          icon={<PiggyBank className="w-4 h-4" />}
        />
        <MetricCard
          label="SLA Breaches (Scale-Up Lag)"
          value={`${sim.slaBreachHours} Hour${sim.slaBreachHours === 1 ? '' : 's'}`}
          subtext={`Underprovisioned gap: ${sim.totalUnderprovisionedRpsHours} RPS-hrs`}
          trend={sim.slaBreachHours === 0 ? '100% SLA Met' : 'Pre-Warm Needed'}
          trendTone={sim.slaBreachHours === 0 ? 'positive' : 'critical'}
          icon={<AlertTriangle className="w-4 h-4" />}
        />
        <MetricCard
          label="Scaling Activity & Waste"
          value={`${sim.scaleUpEvents}↑ / ${sim.scaleDownEvents}↓`}
          subtext={`Overprovisioned surplus: ${sim.overprovisionedInstanceHours} inst-hrs/day`}
          trend={`${policy.scaleUpDelayHours}h Boot Delay`}
          trendTone="neutral"
          icon={<Server className="w-4 h-4" />}
        />
      </div>

      {sim.slaBreachHours > 0 && (
        <NoticeBanner
          title={`Scale-Up Delay Alert: ${sim.slaBreachHours} Hour(s) of Capacity Deficit Detected`}
          tone="warning"
        >
          Because newly requested instances require <strong>{policy.scaleUpDelayHours} hour(s)</strong> to boot and pass readiness checks, sharp traffic ramps temporarily exceed active instance capacity. Increase <strong>Minimum Instances</strong> or schedule predictive pre-warming 1 hour before peak surges.
        </NoticeBanner>
      )}

      {/* Dual Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540]">
            Traffic Demand vs Available Raw &amp; Safe Capacity (RPS)
          </h3>
          <p className="text-xs text-[#5C6B80] mb-4">
            SLA breaches occur where Incoming Traffic crosses Available Max Capacity during boot lag
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={sim.steps} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="cwCapGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="label" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip
                  content={<CloudWiseChartTooltip valueFormatter={(v) => `${v} RPS`} />}
                />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                <Area
                  type="monotone"
                  dataKey="availableRawCapacityRps"
                  name="Available Max Capacity"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#cwCapGrad)"
                />
                <Line
                  type="stepAfter"
                  dataKey="targetSafeCapacityRps"
                  name={`Target ${policy.targetUtilizationPct}% Safe Envelope`}
                  stroke="#2459C9"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="trafficRps"
                  name="Incoming Traffic (RPS)"
                  stroke="#FF8A6B"
                  strokeWidth={2.5}
                  dot={{ r: 2.5, fill: '#FF8A6B' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540]">
            Required vs Active Provisioned Instances Over 24 Hours
          </h3>
          <p className="text-xs text-[#5C6B80] mb-4">
            Observe the horizontal {policy.scaleUpDelayHours}-hour lag between Required Instances and Active Ready Nodes
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={sim.steps} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="label" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip content={<CloudWiseChartTooltip />} />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                <Bar
                  dataKey="requiredInstances"
                  name="Required Instances (Formula)"
                  fill="#CFE8FF"
                  radius={[5, 5, 0, 0]}
                />
                <Line
                  type="stepAfter"
                  dataKey="activeInstances"
                  name="Active Ready Nodes (With Lag)"
                  stroke="#0A2540"
                  strokeWidth={2.6}
                />
                <Line
                  type="monotone"
                  dataKey={() => sim.fixedPeakInstances}
                  name="Fixed Peak Baseline"
                  stroke="#94A3B8"
                  strokeDasharray="5 5"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Hour-by-Hour Execution Trace */}
      <div className="cw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E3E8EE] flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-bold font-display text-[#0A2540]">
              Hour-by-Hour Autoscaling Execution Trace
            </h3>
            <p className="text-xs text-[#5C6B80]">
              Reproducible 24-hour trace of boot queues, active instances, utilization, and hourly INR cost
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-[#2459C9] flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> 24 Hourly Steps
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#EEF2F7]/90 text-[#425466] uppercase text-[10.5px] font-bold">
              <tr>
                <th className="px-4 py-3">Hour</th>
                <th className="px-4 py-3">Traffic (RPS)</th>
                <th className="px-4 py-3">Required</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Booting</th>
                <th className="px-4 py-3">Max Cap</th>
                <th className="px-4 py-3">Utilization</th>
                <th className="px-4 py-3">Scaling Event</th>
                <th className="px-4 py-3">SLA Status</th>
                <th className="px-4 py-3 text-right">Dynamic vs Fixed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {sim.steps.map((s) => (
                <tr
                  key={s.hour}
                  className={s.slaBreach ? 'bg-rose-50/60' : 'hover:bg-white/90'}
                >
                  <td className="px-4 py-2.5 font-mono font-semibold text-[#0A2540]">
                    {s.label}
                  </td>
                  <td className="px-4 py-2.5 font-mono">{s.trafficRps}</td>
                  <td className="px-4 py-2.5 font-mono">{s.requiredInstances}</td>
                  <td className="px-4 py-2.5 font-mono font-bold text-[#0A2540]">
                    {s.activeInstances}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[#2459C9]">
                    {s.pendingInstances > 0 ? `+${s.pendingInstances} booting` : '—'}
                  </td>
                  <td className="px-4 py-2.5 font-mono">{s.availableRawCapacityRps} RPS</td>
                  <td className="px-4 py-2.5 font-mono">
                    <span
                      className={
                        s.utilizationPct > 90
                          ? 'text-rose-700 font-bold'
                          : s.utilizationPct > 75
                          ? 'text-amber-700 font-semibold'
                          : 'text-emerald-700 font-medium'
                      }
                    >
                      {s.utilizationPct}%
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {s.scaleEvent === 'scale-up-requested' && (
                      <StatusPill status="Scale-Up Requested (1h lag)" tone="amber" />
                    )}
                    {s.scaleEvent === 'scale-up-ready' && (
                      <StatusPill status="New Nodes Online" tone="indigo" />
                    )}
                    {s.scaleEvent === 'scale-down' && (
                      <StatusPill status="Scaled Down" tone="slate" />
                    )}
                    {s.scaleEvent === 'steady' && (
                      <span className="text-[11px] text-[#5C6B80]">Steady</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    {s.slaBreach ? (
                      <StatusPill status="SLA Breach" tone="rose" />
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> Healthy
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-right">
                    <strong>₹{s.hourlyDynamicCostINR}</strong>{' '}
                    <span className="text-[#5C6B80]">/ ₹{s.hourlyFixedCostINR}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
