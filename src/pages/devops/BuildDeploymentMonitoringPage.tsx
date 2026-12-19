import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Radar, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import { MetricCard, PageHeader, StatusPill } from '@/components/common/UIPrimitives';

const BUILD_TREND = [
  { sprint: 'W-5', durationSec: 235, passCount: 28, failCount: 3 },
  { sprint: 'W-4', durationSec: 218, passCount: 34, failCount: 2 },
  { sprint: 'W-3', durationSec: 205, passCount: 39, failCount: 4 },
  { sprint: 'W-2', durationSec: 196, passCount: 41, failCount: 1 },
  { sprint: 'W-1', durationSec: 192, passCount: 44, failCount: 2 },
];

const SAFETY_CHECKS = [
  { name: 'Flyway PostgreSQL Transactional Lock Check', status: 'Blocked on feat/exam-ledger-partition', ok: false },
  { name: 'Sovereign Region Pinning (ap-south-1) Manifest Check', status: 'Verified', ok: true },
  { name: 'Post-Deploy /health Readiness Probe Contract', status: 'Verified', ok: true },
  { name: 'Canary GPU VRAM Headroom Policy (< 85%)', status: 'Blocked on canary/v2.4.1', ok: false },
  { name: 'Monthly Budget Overrun Diff Check (< +10%)', status: 'Verified', ok: true },
];

export function BuildDeploymentMonitoringPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        section="DevOps Intelligence · Deployment Safety & Velocity"
        title="Build Velocity &amp; Pre-Deployment Safety Gates"
        description="Monitor build pass/fail ratios, execution duration trends, pre-deployment environment checks, and automated rollback advisories."
        epistemic="demo-telemetry"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Successful Builds (30d)"
          value="186 Passed"
          subtext="93.9% build success rate"
          trend="Healthy"
          trendTone="positive"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
        <MetricCard
          label="Failed Builds &amp; Tests"
          value="12 Failed"
          subtext="2 repeated stage failures"
          trend="2 Active Blocks"
          trendTone="warning"
          icon={<XCircle className="w-4 h-4" />}
        />
        <MetricCard
          label="Median Build Duration"
          value="3m 12s"
          subtext="-18% faster via layer cache"
          icon={<Radar className="w-4 h-4" />}
        />
        <MetricCard
          label="Rollback Readiness"
          value="100% Verified"
          subtext="Immutable container tags retained"
          icon={<RotateCcw className="w-4 h-4" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-4">
            Weekly Build Pass vs Fail Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={BUILD_TREND} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="sprint" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip content={<CloudWiseChartTooltip />} />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                <Bar dataKey="passCount" name="Passing Builds" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="failCount" name="Failed Builds" fill="#EF4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cw-card p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-bold font-display text-[#0A2540] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2459C9]" /> Pre-Deployment Safety Checks
            </h3>
            <StatusPill status="Deployment Risk: Moderate" tone="amber" />
          </div>
          <div className="space-y-2.5 text-xs">
            {SAFETY_CHECKS.map((chk) => (
              <div
                key={chk.name}
                className="cw-surface-subtle p-3 flex items-center justify-between gap-2"
              >
                <span className="font-medium text-[#0A2540]">{chk.name}</span>
                <StatusPill status={chk.status} tone={chk.ok ? 'emerald' : 'rose'} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
