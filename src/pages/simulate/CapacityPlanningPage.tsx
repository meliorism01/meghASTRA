import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, PiggyBank, Server, TrendingUp } from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import { MetricCard, NoticeBanner, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { formatINR, runCapacityPlanningSimulation } from '@/utils/calculations';

export function CapacityPlanningPage() {
  const { workload, architecture } = useCloudWiseStore();
  const [growthPct, setGrowthPct] = useState(10);
  const [horizonMonths, setHorizonMonths] = useState<12 | 24>(12);

  const summary = useMemo(
    () =>
      runCapacityPlanningSimulation(
        workload,
        growthPct,
        horizonMonths,
        architecture.autoscaling
      ),
    [workload, growthPct, horizonMonths, architecture.autoscaling]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        section="Simulation · Multi-Quarter Capacity & Headroom Forecasting"
        title="Capacity Planning &amp; Reserved Commitment Simulator"
        description="Project compound user & RPS growth across 12–24 months, detect autoscaling maxInstances ceiling exhaustion, and model 40% Reserved baseline commitments."
        epistemic="simulated"
        actions={
          <div className="inline-flex rounded-full bg-white/15 border border-white/25 p-0.5 text-xs text-white">
            {([12, 24] as const).map((h) => (
              <button
                key={h}
                onClick={() => setHorizonMonths(h)}
                className={`px-3.5 py-1 rounded-full font-semibold ${
                  horizonMonths === h ? 'bg-white text-[#0A2540]' : 'text-white/85'
                }`}
              >
                {h}-Month Horizon
              </button>
            ))}
          </div>
        }
      />

      <div className="cw-card p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-[#0A2540]">
            Compound Monthly Growth Rate: <strong>{growthPct}% / month</strong>
          </span>
          <input
            type="range"
            min={2}
            max={25}
            value={growthPct}
            onChange={(e) => setGrowthPct(Number(e.target.value))}
            className="w-48 accent-[#2459C9]"
          />
        </div>
        <div className="font-mono text-[#5C6B80]">
          Baseline: {workload.expectedUsers.toLocaleString('en-IN')} users · {workload.peakRps} RPS · Max Policy {architecture.autoscaling.maxInstances} nodes
        </div>
      </div>

      {summary.saturationMonth && (
        <NoticeBanner title={`Capacity Ceiling Alert in Month ${summary.saturationMonth}`} tone="warning">
          At {growthPct}% monthly compound growth, required instances exceed your current autoscaling policy ceiling (<code>maxInstances = {architecture.autoscaling.maxInstances}</code>) in Month {summary.saturationMonth}. Increase max headroom or upgrade instance tier before Month {Math.max(1, summary.saturationMonth - 1)}.
        </NoticeBanner>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label={`Month ${horizonMonths} Peak Demand`}
          value={`${summary.finalMonthPeakRps.toLocaleString('en-IN')} RPS`}
          subtext={`${summary.finalMonthUsers.toLocaleString('en-IN')} active users`}
          icon={<TrendingUp className="w-4 h-4" />}
        />
        <MetricCard
          label="Horizon Compute Nodes"
          value={`${summary.finalMonthInstances} Nodes`}
          subtext={`Tier: ${architecture.autoscaling.instanceTier.toUpperCase()}`}
          icon={<Server className="w-4 h-4" />}
        />
        <MetricCard
          label="Budget Cap Breach"
          value={summary.budgetBreachMonth ? `Month ${summary.budgetBreachMonth}` : 'Within Cap'}
          subtext={`Cap: ${formatINR(workload.monthlyBudgetINR)}/mo`}
          icon={<Calendar className="w-4 h-4" />}
        />
        <MetricCard
          label="Cumulative Reserved Savings"
          value={formatINR(summary.cumulativeReservedSavingsINR)}
          subtext={`Over ${horizonMonths} months vs pure On-Demand`}
          icon={<PiggyBank className="w-4 h-4" />}
        />
      </div>

      <div className="cw-card p-6">
        <h3 className="text-sm font-semibold font-display text-[#0A2540] mb-4">
          {horizonMonths}-Month Monthly Expenditure &amp; Budget Envelope
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={summary.points}>
              <CartesianGrid {...CHART_GRID_PROPS} />
              <XAxis dataKey="label" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis
                tick={CHART_AXIS_TICK}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
              />
              <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => formatINR(v)} />} />
              <Legend wrapperStyle={CHART_LEGEND_STYLE} />
              <ReferenceLine y={workload.monthlyBudgetINR} stroke="#FF8A6B" strokeDasharray="4 4" />
              <Line
                type="monotone"
                dataKey="onDemandMonthlyINR"
                name="100% On-Demand Spend"
                stroke="#8CA2C0"
                strokeWidth={2.2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="reservedHybridMonthlyINR"
                name="65% Reserved + Elastic Burst"
                stroke="#2459C9"
                strokeWidth={2.6}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="cw-card overflow-hidden p-5 sm:p-6">
        <h3 className="text-sm font-semibold font-display text-[#0A2540] mb-3">
          Month-by-Month Sizing &amp; FinOps Schedule
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="border-b border-[#E3E8EE] bg-[#F6F9FC] text-[10.5px] uppercase text-[#5C6B80]">
                <th className="py-2.5 px-3">Month</th>
                <th className="py-2.5 px-3 text-right">Users</th>
                <th className="py-2.5 px-3 text-right">Peak RPS</th>
                <th className="py-2.5 px-3 text-right">Storage (GB)</th>
                <th className="py-2.5 px-3 text-right">Nodes</th>
                <th className="py-2.5 px-3 text-right">Reserved Hybrid</th>
                <th className="py-2.5 px-3">Headroom Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {summary.points.map((pt) => (
                <tr key={pt.month} className="hover:bg-[#F9FBFE]">
                  <td className="py-2.5 px-3 font-semibold text-[#0A2540]">{pt.label}</td>
                  <td className="py-2.5 px-3 text-right">{pt.projectedUsers.toLocaleString('en-IN')}</td>
                  <td className="py-2.5 px-3 text-right">{pt.projectedPeakRps}</td>
                  <td className="py-2.5 px-3 text-right">{pt.projectedStorageGB}</td>
                  <td className="py-2.5 px-3 text-right font-semibold">{pt.requiredInstances}</td>
                  <td className="py-2.5 px-3 text-right text-[#2459C9] font-semibold">
                    {formatINR(pt.reservedHybridMonthlyINR)}
                  </td>
                  <td className="py-2.5 px-3 font-sans">
                    <StatusPill
                      status={pt.exceedsCurrentMaxInstances ? 'Raise Max Ceiling' : 'Healthy'}
                      tone={pt.exceedsCurrentMaxInstances ? 'amber' : 'emerald'}
                    />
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
