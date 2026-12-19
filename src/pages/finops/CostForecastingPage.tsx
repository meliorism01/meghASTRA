import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, LineChart as LineChartIcon, TrendingUp } from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import { MetricCard, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { calculateCostComparison, formatINR } from '@/utils/calculations';

export function CostForecastingPage() {
  const { workload } = useCloudWiseStore();
  const [monthlyGrowthPct, setMonthlyGrowthPct] = useState(6);

  const costs = useMemo(() => calculateCostComparison(workload), [workload]);
  const baseMonthly = (costs.find((c) => c.recommended) ?? costs[0]).totalMonthlyINR;

  const forecastSeries = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const factor = Math.pow(1 + monthlyGrowthPct / 100, idx);
      const unoptimized = Math.round(baseMonthly * factor);
      const reservedAndAutoscaled = Math.round(unoptimized * 0.72);
      return {
        month: `M+${idx + 1}`,
        unoptimized,
        reservedAndAutoscaled,
      };
    });
  }, [baseMonthly, monthlyGrowthPct]);

  const annualUnoptimized = forecastSeries.reduce((s, m) => s + m.unoptimized, 0);
  const annualOptimized = forecastSeries.reduce((s, m) => s + m.reservedAndAutoscaled, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA FinOps · Predictive Economics"
        title="12-Month Cloud Cost Forecasting &amp; Anomaly Detection"
        description="Model compounding user growth against Reserved IaaS commitments, dynamic autoscaling savings, and anomalous spend spikes."
        epistemic="deterministic"
      />

      <div className="cw-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div>
          <div className="text-sm font-bold font-display text-[#0A2540]">
            Monthly User &amp; Traffic Growth Rate:{' '}
            <span className="text-[#2459C9] font-mono">{monthlyGrowthPct}% / mo</span>
          </div>
          <p className="text-[#5C6B80]">
            Adjust expected MoM workload growth to project 12-month cloud expenditure
          </p>
        </div>
        <input
          type="range"
          min={0}
          max={25}
          value={monthlyGrowthPct}
          onChange={(e) => setMonthlyGrowthPct(Number(e.target.value))}
          className="w-full sm:w-72 accent-[#2459C9]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          label="12-Month Baseline Projection"
          value={formatINR(annualUnoptimized)}
          subtext={`At ${monthlyGrowthPct}% MoM traffic growth`}
          icon={<TrendingUp className="w-4 h-4" />}
        />
        <MetricCard
          label="12-Month FinOps Optimized"
          value={formatINR(annualOptimized)}
          subtext="With 40% Reserved baseline + Autoscaling"
          trend={`Saves ${formatINR(annualUnoptimized - annualOptimized)}/yr`}
          trendTone="positive"
          icon={<LineChartIcon className="w-4 h-4" />}
        />
        <MetricCard
          label="Detected Spend Anomalies"
          value="2 Flagged"
          subtext="Sandbox FinOps anomaly detector"
          trend="Review Below"
          trendTone="warning"
          icon={<AlertTriangle className="w-4 h-4" />}
        />
      </div>

      <div className="cw-card p-5 sm:p-6">
        <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-4">
          12-Month Expenditure Trajectory (Unoptimized vs Reserved + Autoscaled)
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={forecastSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="cwUnoptGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF8A6B" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#FF8A6B" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="cwForeOptGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2459C9" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid {...CHART_GRID_PROPS} />
              <XAxis dataKey="month" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis
                tick={CHART_AXIS_TICK}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
              />
              <Tooltip
                content={<CloudWiseChartTooltip valueFormatter={(v) => formatINR(v)} />}
              />
              <Legend wrapperStyle={CHART_LEGEND_STYLE} />
              <Area
                type="monotone"
                dataKey="unoptimized"
                name="On-Demand Unoptimized Spend"
                stroke="#FF8A6B"
                fill="url(#cwUnoptGrad)"
                strokeWidth={2.4}
              />
              <Area
                type="monotone"
                dataKey="reservedAndAutoscaled"
                name="FinOps Optimized Spend"
                stroke="#2459C9"
                fill="url(#cwForeOptGrad)"
                strokeWidth={2.4}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="cw-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540]">
            Cost Anomaly Detection Feed (Demo Telemetry)
          </h3>
          <StatusPill status="Z-Score > 2.5 Threshold" tone="amber" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          <div className="cw-surface-subtle p-4 space-y-1.5">
            <div className="flex items-center justify-between font-bold text-[#0A2540]">
              <span>Cross-AZ Data Transfer Egress Spike (+₹1,420)</span>
              <StatusPill status="+38% vs 7d baseline" tone="amber" />
            </div>
            <p className="text-[#425466] leading-relaxed">
              App server nodes in <code>ap-south-1b</code> queried primary PostgreSQL in{' '}
              <code>ap-south-1a</code> for uncached PDF exports. Enabling local Redis read caching eliminates cross-AZ egress.
            </p>
          </div>
          <div className="cw-surface-subtle p-4 space-y-1.5">
            <div className="flex items-center justify-between font-bold text-[#0A2540]">
              <span>Orphaned Staging EBS Snapshot Accumulation (+₹900/mo)</span>
              <StatusPill status="Idle 14 Days" tone="rose" />
            </div>
            <p className="text-[#425466] leading-relaxed">
              450 GB staging volume remained provisioned after preview cluster teardown. Queued in Approval Center as <code>apr-102</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
