import React, { useMemo, useState } from 'react';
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
import { Cpu, Database, Gauge, Wifi } from 'lucide-react';
import { INSTANCE_SPECS } from '@/constants/rateCard';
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
import { formatINR } from '@/utils/calculations';

export function PerformanceSimulatorPage() {
  const { workload } = useCloudWiseStore();
  const [stressMultiplier, setStressMultiplier] = useState(1.0);

  const testRps = Math.round(workload.peakRps * stressMultiplier);
  const testConcurrency = Math.round(workload.concurrentUsers * stressMultiplier);

  const profiles = useMemo(() => {
    const configs = [
      {
        id: 'lean',
        name: 'Config A: Lean Single-Tier',
        tier: 'small' as const,
        nodes: Math.max(1, Math.ceil(testRps / 120)),
        cacheHit: 0,
        dbPool: 80,
      },
      {
        id: 'balanced',
        name: 'Config B: Recommended (+Redis +HA)',
        tier: 'medium' as const,
        nodes: Math.max(2, Math.ceil(testRps / 196)),
        cacheHit: 0.72,
        dbPool: 320,
      },
      {
        id: 'perf',
        name: 'Config C: Enterprise High-Headroom',
        tier: 'large' as const,
        nodes: Math.max(2, Math.ceil(testRps / 350)),
        cacheHit: 0.85,
        dbPool: 800,
      },
    ];

    return configs.map((cfg) => {
      const spec = INSTANCE_SPECS[cfg.tier];
      const maxComputeCap = cfg.nodes * spec.capacityRps;
      const cpuUtil = Math.min(99, Math.round((testRps / Math.max(1, maxComputeCap)) * 100));
      const memUtil = Math.min(97, Math.round(38 + cpuUtil * 0.48));
      const dbEffectiveQps = Math.round(testRps * (1 - cfg.cacheHit) * 1.4);
      const dbLoadPct = Math.min(99, Math.round((dbEffectiveQps / cfg.dbPool) * 45));
      const networkMbps = Math.round(testRps * 0.42);
      const queueingPenalty = cpuUtil > 80 ? Math.pow(cpuUtil - 78, 1.85) : cpuUtil * 0.55;
      const dbPenalty = dbLoadPct > 75 ? (dbLoadPct - 70) * 3.4 : dbLoadPct * 0.35;
      const estimatedP95Ms = Math.round(28 + queueingPenalty + dbPenalty);
      const monthlyINR =
        cfg.nodes * spec.hourlyRateINR * 720 +
        (cfg.cacheHit > 0 ? 2880 : 0) +
        (cfg.id === 'lean' ? 2880 : 8640);

      let bottleneck = 'Balanced Headroom';
      if (cpuUtil >= 88) bottleneck = 'Compute CPU Saturation';
      else if (dbLoadPct >= 85) bottleneck = 'PostgreSQL IOPS / Connection Contention';

      return {
        ...cfg,
        maxComputeCap,
        cpuUtil,
        memUtil,
        dbLoadPct,
        networkMbps,
        estimatedP95Ms,
        monthlyINR,
        bottleneck,
      };
    });
  }, [testRps]);

  const selected = profiles[1];

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Simulate · Capacity & Queueing Model"
        title="Infrastructure Performance &amp; Bottleneck Simulator"
        description="Evaluate estimated queueing response times, CPU/memory pressure, database load, and throughput limits across candidate cluster configurations."
        epistemic="simulated"
      />

      <NoticeBanner title="Epistemic Transparency: Simulated Queueing Estimates" tone="info">
        All response times, CPU/memory percentages, and saturation thresholds below are <strong>analytical queueing estimates</strong> derived from workload RPS and instance capacity—not live APM measurements from deployed cloud hosts.
      </NoticeBanner>

      <div className="cw-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div>
          <div className="font-bold text-sm font-display text-[#0A2540]">
            Simulated Load Multiplier:{' '}
            <span className="text-[#2459C9] font-mono">{stressMultiplier.toFixed(2)}×</span>
          </div>
          <div className="text-[#5C6B80]">
            Simulating <strong>{testRps} RPS</strong> &amp;{' '}
            <strong>{testConcurrency.toLocaleString('en-IN')} concurrent users</strong>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-80">
          <span className="font-mono text-[#5C6B80]">0.5×</span>
          <input
            type="range"
            min={0.5}
            max={3.5}
            step={0.25}
            value={stressMultiplier}
            onChange={(e) => setStressMultiplier(Number(e.target.value))}
            className="flex-1 accent-[#2459C9]"
          />
          <span className="font-mono text-[#5C6B80]">3.5×</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Simulated p95 Response Time"
          value={`${selected.estimatedP95Ms} ms`}
          subtext={`Target budget: ≤ ${workload.maxLatencyMs} ms`}
          trend={selected.estimatedP95Ms <= workload.maxLatencyMs ? 'Meets Target' : 'Exceeds Target'}
          trendTone={selected.estimatedP95Ms <= workload.maxLatencyMs ? 'positive' : 'warning'}
          icon={<Gauge className="w-4 h-4" />}
        />
        <MetricCard
          label="Simulated Compute CPU"
          value={`${selected.cpuUtil}%`}
          subtext={`Memory footprint: ${selected.memUtil}%`}
          icon={<Cpu className="w-4 h-4" />}
        />
        <MetricCard
          label="Simulated Database Load"
          value={`${selected.dbLoadPct}%`}
          subtext="72% read offloaded to Redis"
          icon={<Database className="w-4 h-4" />}
        />
        <MetricCard
          label="Estimated Network Throughput"
          value={`${selected.networkMbps} Mbps`}
          subtext={`Ceiling: ${selected.maxComputeCap} RPS`}
          icon={<Wifi className="w-4 h-4" />}
        />
      </div>

      <div className="cw-card p-5 sm:p-6">
        <h2 className="text-[15px] font-bold font-display text-[#0A2540] mb-4">
          Multi-Configuration Comparison (CPU %, DB Load % &amp; Estimated p95 Latency ms)
        </h2>
        <div className="h-68">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={profiles} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid {...CHART_GRID_PROPS} />
              <XAxis dataKey="name" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip content={<CloudWiseChartTooltip />} />
              <Legend wrapperStyle={CHART_LEGEND_STYLE} />
              <Bar dataKey="cpuUtil" name="Simulated CPU %" fill="#2459C9" radius={[6, 6, 0, 0]} />
              <Bar dataKey="dbLoadPct" name="Simulated DB Load %" fill="#0EA5E9" radius={[6, 6, 0, 0]} />
              <Bar
                dataKey="estimatedP95Ms"
                name="Estimated p95 Latency (ms)"
                fill="#FF8A6B"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {profiles.map((p) => (
          <div
            key={p.id}
            className={`cw-card p-5 space-y-3 ${
              p.id === 'balanced' ? 'border-[#3B82F6] bg-white/95' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold font-display text-[#0A2540]">{p.name}</h3>
              {p.id === 'balanced' && <StatusPill status="Recommended" tone="indigo" />}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono cw-surface-subtle p-3">
              <div>Nodes: {p.nodes}× {p.tier}</div>
              <div>Max Cap: {p.maxComputeCap} RPS</div>
              <div>Est p95: {p.estimatedP95Ms} ms</div>
              <div>Cost: {formatINR(p.monthlyINR)}/mo</div>
            </div>
            <div className="text-xs text-[#425466]">
              <strong>Primary Constraint:</strong> {p.bottleneck}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
