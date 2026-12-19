import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import { MetricCard, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

const ENDPOINTS = [
  { route: 'GET /api/v1/catalog/summary', rps: 185, p50: 18, p95: 46, errPct: '0.01%', dbTimeMs: 6 },
  { route: 'POST /api/estimate', rps: 42, p50: 34, p95: 82, errPct: '0.02%', dbTimeMs: 14 },
  { route: 'GET /api/v1/results/scorecard', rps: 110, p50: 29, p95: 118, errPct: '0.08%', dbTimeMs: 38 },
  { route: 'POST /api/v1/auth/token', rps: 54, p50: 22, p95: 55, errPct: '0.00%', dbTimeMs: 9 },
];

export function ApplicationMonitoringPage() {
  const { workload } = useCloudWiseStore();

  const apmData = useMemo(
    () =>
      workload.hourlyTrafficRps
        .filter((_, idx) => idx % 2 === 0)
        .map((rps, idx) => ({
          hour: `${String(idx * 2).padStart(2, '0')}:00`,
          rps,
          p50Ms: Math.round(22 + rps * 0.03),
          p95Ms: Math.round(54 + rps * 0.11),
          errorPct: Number((0.02 + (rps > workload.peakRps * 0.85 ? 0.18 : 0.01)).toFixed(2)),
        })),
    [workload.hourlyTrafficRps, workload.peakRps]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        section="CloudWise Monitor · APM & Query Observability"
        title="Application Performance &amp; API Health Monitoring"
        description="Track request throughput, p50/p95 response latency, HTTP 5xx error rates, availability SLOs, and database query execution times."
        epistemic="demo-telemetry"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Peak Request Rate"
          value={`${workload.peakRps} req/s`}
          subtext="Diurnal peak window"
          icon={<Activity className="w-4 h-4" />}
        />
        <MetricCard
          label="p95 API Response Time"
          value={`${apmData[5]?.p95Ms ?? 92} ms`}
          subtext={`Target: ≤ ${workload.maxLatencyMs} ms`}
          icon={<Clock className="w-4 h-4" />}
        />
        <MetricCard
          label="HTTP 5xx Error Rate"
          value="0.04%"
          subtext="SLO budget < 0.10%"
          trend="Healthy"
          trendTone="positive"
          icon={<AlertCircle className="w-4 h-4" />}
        />
        <MetricCard
          label="Rolling 30d Availability"
          value={`${workload.availabilityTargetPct}%`}
          subtext="Synthetic probe status"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-4">
            API Response Latency Distribution (p50 vs p95 ms)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={apmData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="hour" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} unit="ms" />
                <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => `${v} ms`} />} />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                <Line
                  type="monotone"
                  dataKey="p50Ms"
                  name="p50 Median (ms)"
                  stroke="#0EA5E9"
                  strokeWidth={2.2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="p95Ms"
                  name="p95 Tail (ms)"
                  stroke="#2459C9"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-4">
            Request Throughput Curve (RPS)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={apmData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="cwApmFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#80E5FF" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="hour" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => `${v} req/s`} />} />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                <Area
                  type="monotone"
                  dataKey="rps"
                  name="Throughput (RPS)"
                  stroke="#2459C9"
                  strokeWidth={2.4}
                  fill="url(#cwApmFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="cw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E3E8EE] text-[15px] font-bold font-display text-[#0A2540]">
          Endpoint Latency &amp; PostgreSQL Query Performance (Demo Trace)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#EEF2F7]/90 text-[#425466] uppercase text-[10.5px] font-bold">
              <tr>
                <th className="px-4 py-3">HTTP Route</th>
                <th className="px-4 py-3">Throughput</th>
                <th className="px-4 py-3">p50 Latency</th>
                <th className="px-4 py-3">p95 Latency</th>
                <th className="px-4 py-3">DB Query Time</th>
                <th className="px-4 py-3">Error Rate</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {ENDPOINTS.map((ep) => (
                <tr key={ep.route} className="hover:bg-white/90">
                  <td className="px-4 py-3 font-mono font-semibold text-[#0A2540]">{ep.route}</td>
                  <td className="px-4 py-3 font-mono">{ep.rps} rps</td>
                  <td className="px-4 py-3 font-mono">{ep.p50} ms</td>
                  <td className="px-4 py-3 font-mono font-bold text-[#0A2540]">{ep.p95} ms</td>
                  <td className="px-4 py-3 font-mono">{ep.dbTimeMs} ms</td>
                  <td className="px-4 py-3 font-mono">{ep.errPct}</td>
                  <td className="px-4 py-3">
                    <StatusPill status="Healthy" tone="emerald" />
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
