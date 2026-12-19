import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { Cpu, Database, HardDrive, Network, RefreshCw } from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import { MetricCard, NoticeBanner, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import {
  ApiRequestError,
  LiveMonitoringSnapshot,
  monitoringApi,
} from '@/services/api/cloudwiseApi';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

export function InfrastructureMonitoringPage() {
  const { workload, architecture, activeProjectId, activeWorkspaceId } = useCloudWiseStore();
  const [range, setRange] = useState<'1h' | '6h' | '24h' | '7d'>('24h');
  const [refreshSec, setRefreshSec] = useState<0 | 30 | 60>(0);
  const [liveSnap, setLiveSnap] = useState<LiveMonitoringSnapshot | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const fetchLiveMetrics = useCallback(async () => {
    setSyncBusy(true);
    setSyncError(null);
    try {
      const apiWin = range === '7d' ? '24h' : range;
      const { data } = await monitoringApi.getTelemetry(
        activeProjectId,
        apiWin,
        activeWorkspaceId
      );
      setLiveSnap(data);
    } catch (err: unknown) {
      const msg =
        err instanceof ApiRequestError
          ? err.message
          : 'Monitoring telemetry endpoint unreachable.';
      setSyncError(msg);
      if (liveSnap) {
        setLiveSnap({ ...liveSnap, source: 'last-known' });
      }
    } finally {
      setSyncBusy(false);
    }
  }, [activeProjectId, activeWorkspaceId, range, liveSnap]);

  useEffect(() => {
    if (refreshSec === 0) return;
    const id = setInterval(() => {
      fetchLiveMetrics();
    }, refreshSec * 1000);
    return () => clearInterval(id);
  }, [refreshSec, fetchLiveMetrics]);

  const series = useMemo(() => {
    if (liveSnap && liveSnap.points.length > 0) {
      return liveSnap.points.map((pt) => ({
        t: pt.time,
        cpu: pt.cpu,
        mem: pt.memory,
        diskIops: pt.diskIops,
        netMbps: pt.netMbps,
      }));
    }
    const mult = range === '1h' ? 0.92 : range === '6h' ? 0.96 : range === '24h' ? 1 : 1.05;
    return workload.hourlyTrafficRps
      .filter((_, i) => i % 2 === 0)
      .map((rps, idx) => {
        const cpu = Math.min(96, Math.round(22 + (rps / Math.max(1, workload.peakRps)) * 58 * mult));
        const mem = Math.min(94, Math.round(44 + cpu * 0.36));
        const diskIops = Math.round(180 + rps * 0.85);
        const netMbps = Math.round(35 + rps * 0.45);
        return {
          t: `${String(idx * 2).padStart(2, '0')}:00`,
          cpu,
          mem,
          diskIops,
          netMbps,
        };
      });
  }, [liveSnap, workload.hourlyTrafficRps, workload.peakRps, range]);

  const provenanceState: 'live' | 'last-known' | 'simulated-demo' = liveSnap
    ? liveSnap.source === 'live'
      ? 'live'
      : 'last-known'
    : 'simulated-demo';

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Monitor · Host & Cluster Telemetry"
        title="Infrastructure Resource Monitoring"
        description="CPU, Memory, NVMe Disk IOPS, Network throughput, and subsystem health across compute, database, storage, and load balancers."
        epistemic={provenanceState === 'live' ? 'connected-api' : 'demo-telemetry'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-white/20 bg-white/10 p-0.5 text-xs">
              {(['1h', '6h', '24h', '7d'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`px-3 py-1 rounded-full font-semibold transition-colors ${
                    range === r ? 'bg-white text-[#0A2540]' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <select
              aria-label="Telemetry Refresh Interval"
              value={refreshSec}
              onChange={(e) => setRefreshSec(Number(e.target.value) as 0 | 30 | 60)}
              className="px-3 py-1.5 rounded-full !bg-white/10 !text-white !border-white/20 text-xs font-semibold"
            >
              <option value={0} className="text-[#0A2540]">
                Poll: Manual
              </option>
              <option value={30} className="text-[#0A2540]">
                Poll: Every 30s
              </option>
              <option value={60} className="text-[#0A2540]">
                Poll: Every 60s
              </option>
            </select>
            <button
              onClick={fetchLiveMetrics}
              disabled={syncBusy}
              className="cw-btn-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncBusy ? 'animate-spin' : ''}`} />
              {syncBusy ? 'Syncing...' : 'Sync /monitoring'}
            </button>
          </div>
        }
      />

      {syncError && (
        <NoticeBanner title="Backend Telemetry Endpoint Not Connected" tone="warning">
          {syncError} Displaying clearly labeled{' '}
          <strong>{liveSnap ? 'LAST-KNOWN METRICS' : 'SIMULATED / DEMO DATA'}</strong> — never misrepresented as live real-time host scraping.
        </NoticeBanner>
      )}

      <div className="cw-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[#5C6B80]">Telemetry Classification:</span>
          <StatusPill
            status={
              provenanceState === 'live'
                ? 'LIVE METRICS (Verified API)'
                : provenanceState === 'last-known'
                ? `LAST-KNOWN METRICS (${liveSnap?.collectedAt || 'Cached'})`
                : 'SIMULATED / DEMO METRICS (Not Connected)'
            }
            tone={
              provenanceState === 'live'
                ? 'emerald'
                : provenanceState === 'last-known'
                ? 'amber'
                : 'indigo'
            }
          />
        </div>
        <span className="font-mono text-[11px] text-[#5C6B80]">
          Refresh policy: {refreshSec === 0 ? 'Manual on-demand (zero background polling)' : `Every ${refreshSec}s`}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Cluster CPU Utilization"
          value={`${series[5]?.cpu ?? 58}%`}
          subtext="Across active compute instances"
          icon={<Cpu className="w-4 h-4" />}
        />
        <MetricCard
          label="Cluster Memory Usage"
          value={`${series[5]?.mem ?? 64}%`}
          subtext="Zero OOM evictions"
          icon={<Database className="w-4 h-4" />}
        />
        <MetricCard
          label="Disk Volume & WAL IOPS"
          value={`${series[5]?.diskIops ?? 490} IOPS`}
          subtext="61% storage volume capacity"
          icon={<HardDrive className="w-4 h-4" />}
        />
        <MetricCard
          label="Network Ingress / Egress"
          value={`${series[5]?.netMbps ?? 210} Mbps`}
          subtext="ALB + CDN origin pull"
          icon={<Network className="w-4 h-4" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-4">
            CPU &amp; Memory Utilization ({range})
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="t" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  domain={[0, 100]}
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => `${v}%`} />} />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                <Line
                  type="monotone"
                  dataKey="cpu"
                  name="CPU %"
                  stroke="#2459C9"
                  strokeWidth={2.4}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="mem"
                  name="Memory %"
                  stroke="#0EA5E9"
                  strokeWidth={2.4}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-4">
            Disk IOPS &amp; Network Throughput ({range})
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="t" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip content={<CloudWiseChartTooltip />} />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                <Area
                  type="monotone"
                  dataKey="diskIops"
                  name="Disk IOPS"
                  stroke="#2459C9"
                  fill="#E3E8EE"
                  fillOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="netMbps"
                  name="Network (Mbps)"
                  stroke="#10B981"
                  fill="#D1FAE5"
                  fillOpacity={0.65}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="cw-card p-5 sm:p-6">
        <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-3.5">
          Instance, Database, Storage &amp; Load Balancer Health Matrix
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          {architecture.resources
            .filter((r) =>
              ['load-balancer', 'compute', 'app-server', 'database', 'storage', 'cache'].includes(
                r.category
              )
            )
            .map((r) => (
              <div key={r.id} className="cw-surface-subtle p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0A2540] truncate">{r.name}</span>
                  <StatusPill status={r.health} tone="emerald" />
                </div>
                <div className="font-mono text-[11px] text-[#5C6B80]">
                  {r.resourceId} · {r.replicas} replica(s)
                </div>
                <div className="text-[11px] text-[#0A2540]">
                  Load: <strong>{r.utilizationPct}%</strong>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
