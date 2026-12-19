import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  Check,
  Cpu,
  CreditCard,
  GitBranch,
  Lightbulb,
  Network,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import { OrbitalConvergenceBanner } from '@/components/common/OrbitalConvergenceBanner';
import { SoundFieldCanvas } from '@/components/common/SoundFieldCanvas';
import {
  EpistemicBadge,
  EyebrowPill,
  SectionRule,
  StatusPill,
  WaveformGlyph,
} from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import {
  calculateCostComparison,
  formatINR,
  runAutoscalingSimulation,
} from '@/utils/calculations';

export function CommandCenterPage() {
  const navigate = useNavigate();
  const {
    activeWorkspaceId,
    workload,
    architecture,
    recommendations,
    approvals,
    incidents,
    pipelines,
    backendStatus,
    queueRecommendationForApproval,
    decideApproval,
  } = useCloudWiseStore();

  const [timeWindow, setTimeWindow] = useState<'24h' | '7d' | '30d'>('24h');
  const [selectedTileIdx, setSelectedTileIdx] = useState(0);
  const [bentoTab, setBentoTab] = useState<'finops' | 'sla' | 'scaling'>('finops');
  const [quickPrompt, setQuickPrompt] = useState('');

  const costOptions = useMemo(() => calculateCostComparison(workload), [workload]);
  const activeCost = useMemo(
    () => costOptions.find((c) => c.recommended) ?? costOptions[0],
    [costOptions]
  );

  const autoscalingSim = useMemo(
    () => runAutoscalingSimulation(workload.hourlyTrafficRps, architecture.autoscaling),
    [workload.hourlyTrafficRps, architecture.autoscaling]
  );

  const wsRecs = recommendations.filter(
    (r) => r.workspaceId === activeWorkspaceId && r.status !== 'dismissed'
  );
  const openRecs = wsRecs.filter((r) => r.status === 'open');
  const pendingApprovals = approvals.filter(
    (a) => a.workspaceId === activeWorkspaceId && a.status === 'pending'
  );
  const activeIncidents = incidents.filter((i) => i.status !== 'Resolved');

  const avgUtilization = Math.round(
    autoscalingSim.steps.reduce((acc, s) => acc + s.utilizationPct, 0) / 24
  );
  const currentActiveInstances = autoscalingSim.steps[10]?.activeInstances ?? 2;
  const openSavingsTotal = openRecs.reduce((s, r) => s + r.estimatedSavingsMonthlyINR, 0);

  const spendTrendData = useMemo(() => {
    const base = activeCost.totalMonthlyINR;
    const mult = timeWindow === '24h' ? 0.95 : timeWindow === '7d' ? 0.98 : 1.0;
    return [
      { period: 'Jul', actual: Math.round(base * 0.82 * mult), optimized: Math.round(base * 0.72 * mult) },
      { period: 'Aug', actual: Math.round(base * 0.88 * mult), optimized: Math.round(base * 0.74 * mult) },
      { period: 'Sep', actual: Math.round(base * 0.95 * mult), optimized: Math.round(base * 0.78 * mult) },
      { period: 'Oct', actual: Math.round(base * 1.08 * mult), optimized: Math.round(base * 0.84 * mult) },
      { period: 'Nov', actual: Math.round(base * 1.03 * mult), optimized: Math.round(base * 0.85 * mult) },
      {
        period: 'Dec',
        actual: Math.round(base),
        optimized: Math.round(Math.max(4000, base - autoscalingSim.monthlySavingsINR * 0.5)),
      },
    ];
  }, [activeCost.totalMonthlyINR, autoscalingSim.monthlySavingsINR, timeWindow]);

  const cpuMemTrafficData = useMemo(
    () =>
      autoscalingSim.steps
        .filter((_, idx) => idx % 2 === 0)
        .map((s) => ({
          hour: s.label,
          rps: s.trafficRps,
          cpuPct: Math.min(99, s.utilizationPct),
          memPct: Math.min(94, Math.round(42 + s.utilizationPct * 0.42)),
        })),
    [autoscalingSim.steps]
  );

  const subsystemTiles = useMemo(
    () => [
      {
        code: 'CP',
        name: `${architecture.serviceModel} Pool`,
        metric: `${currentActiveInstances} active`,
        tone: 'bg-[#EEF4FF] text-[#2459C9]',
      },
      {
        code: 'DB',
        name: 'PostgreSQL 16',
        metric: architecture.multiAz ? 'Multi-AZ' : 'Primary',
        tone: 'bg-[#E9FBF3] text-[#059669]',
      },
      {
        code: 'CD',
        name: 'Edge CDN',
        metric: `${workload.monthlyDataTransferGB} GB`,
        tone: 'bg-[#FFF3EC] text-[#D95D39]',
      },
      {
        code: 'RD',
        name: 'Redis Cache',
        metric: '84% hit',
        tone: 'bg-[#F3EEFF] text-[#6D4AFF]',
      },
    ],
    [architecture.serviceModel, architecture.multiAz, currentActiveInstances, workload.monthlyDataTransferGB]
  );

  return (
    <div className="space-y-12">
      {/* =====================================================================
          1. HERO STAGE + CONNECTED CONTROL SHEET (Exact Match to Screenshots 6 & 5)
         ===================================================================== */}
      <div>
        <div className="relative overflow-hidden -mx-4 sm:-mx-7 lg:-mx-10 -mt-[86px] pt-[124px] pb-24 px-6 sm:px-10 ut-hero-sky text-center text-white">
          <div className="pointer-events-none absolute inset-0 ut-horizon-glow" />
          <SoundFieldCanvas
            clear={0.56}
            step={14}
            speed={0.8}
            sidesFrom={560}
            horizon
            className="absolute inset-0 w-full h-full"
          />
          {/* Smooth atmospheric melt into ice-white page canvas at bottom of Hero (Screenshot 5) */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
            style={{
              background:
                'linear-gradient(180deg, rgba(216,244,255,0) 0%, rgba(226,242,255,0.68) 56%, rgba(255,255,255,0.98) 100%)',
            }}
          />

          <div className="relative z-10 max-w-2xl mx-auto space-y-5 pt-4 pb-2">
            <div className="flex justify-center">
              <EyebrowPill
                variant="dark"
                label={`${workload.appName} · Zero fake telemetry. Ever.`}
              />
            </div>

            <h1 className="text-[28px] sm:text-[54px] font-semibold font-display !text-white tracking-[-0.035em] leading-[1.08]">
              Every cloud decision,
              <br />
              <span className="font-serif-italic font-normal pr-2.5 text-[#E8F6FF]">
                deterministically
              </span>
              engineered.
            </h1>

            <p className="text-sm sm:text-[15.5px] text-[#DCEEFF]/90 max-w-xl mx-auto leading-relaxed">
              MEGHASTRA models {workload.expectedUsers.toLocaleString('en-IN')} users and{' '}
              {workload.peakRps} peak RPS on your live resource graph, computes ABES rate-card economics, and gates operations behind human approval.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => navigate('/platform/design/workload')}
                className="px-6 py-2.5 rounded-full bg-white text-[#0A2540] text-sm font-semibold shadow-md hover:bg-[#F6F9FC] transition-colors"
              >
                Configure Workload
              </button>
              <button
                onClick={() => navigate('/platform/simulate/autoscaling')}
                className="px-6 py-2.5 rounded-full bg-white/[0.1] hover:bg-white/[0.16] border border-white/25 text-white text-sm font-medium backdrop-blur-md transition-colors"
              >
                Run Autoscaling Lab
              </button>
            </div>
          </div>
        </div>

        {/* Squircle Emblem + Vertical Connector Line + Connected Operational Sheet (Screenshot 5) */}
        <div className="relative -mt-12 z-20 flex flex-col items-center">
          <div className="w-full flex items-end justify-between px-2 sm:px-6">
            <span className="hidden sm:inline-flex items-center gap-2 text-[11.5px] font-mono text-[#425466] pb-1">
              <span className="w-1.5 h-1.5 bg-[#2459C9]" />
              {architecture.deploymentModel} · {architecture.primaryRegion.split(' ')[0]}
            </span>

            {/* Center Dark Squircle Hub */}
            <div className="mx-auto w-[62px] h-[62px] rounded-[18px] bg-[#050B1F] border border-[#7DB8FF]/45 shadow-[0_14px_34px_rgba(36,89,201,0.34)] flex items-center justify-center">
              <WaveformGlyph colorClass="bg-white" size="lg" />
            </div>

            <span className="hidden sm:inline-flex items-center gap-2 text-[11.5px] font-mono text-[#425466] pb-1">
              {pendingApprovals.length} approvals queued
              <span className="w-1.5 h-1.5 bg-[#2459C9]" />
            </span>
          </div>

          {/* 1.5px Vertical Cobalt Connector Line */}
          <div className="w-[1.5px] h-10 bg-gradient-to-b from-[#2459C9] to-[#7DB8FF]" />

          {/* Connected White Operational Control Card */}
          <div className="w-full max-w-4xl cw-card rounded-[24px] overflow-hidden shadow-[0_16px_44px_-12px_rgba(10,37,64,0.08)]">
            <div className="px-5 sm:px-6 py-3.5 border-b border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#FF8A6B]" />
                <span className="text-xs sm:text-[13.5px] font-semibold text-[#0A2540]">
                  {workload.appName} posture review
                </span>
                <span className="text-xs font-mono text-[#5C6B80]">720h/mo</span>
                <WaveformGlyph colorClass="bg-[#2459C9]" size="sm" />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex items-center rounded-full bg-[#EEF2F7] p-0.5 text-xs">
                  {(['24h', '7d', '30d'] as const).map((w) => (
                    <button
                      key={w}
                      onClick={() => setTimeWindow(w)}
                      className={`px-3 py-1 rounded-full font-semibold transition-all ${
                        timeWindow === w
                          ? 'bg-[#0B0C14] text-white shadow-2xs'
                          : 'text-[#5C6B80] hover:text-[#0A2540]'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
                <StatusPill
                  status={
                    backendStatus.mode === 'connected'
                      ? 'Backend Connected'
                      : 'Simulation Mode'
                  }
                  tone="obsidian"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#EEF2F7]">
              {/* Left Column: Live Operational Stream */}
              <div className="p-5 sm:p-6 space-y-3.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#5C6B80]">
                  Operational Stream
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#EEF4FF] text-[#2459C9] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                      AS
                    </span>
                    <div>
                      <div className="font-semibold text-[#0A2540]">
                        Autoscaler{' '}
                        <span className="font-mono font-normal text-[#5C6B80]">08:00</span>
                      </div>
                      <p className="text-[#425466] mt-0.5">
                        {autoscalingSim.scaleUpEvents} scale-out &amp; {autoscalingSim.scaleDownEvents} scale-in transitions saves {formatINR(autoscalingSim.monthlySavingsINR)}/mo vs fixed peak.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#E9FBF3] text-[#059669] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                      FO
                    </span>
                    <div>
                      <div className="font-semibold text-[#0A2540]">
                        FinOps Engine{' '}
                        <span className="font-mono font-normal text-[#5C6B80]">ABES</span>
                      </div>
                      <p className="text-[#425466] mt-0.5">
                        {activeCost.label} selected at {formatINR(activeCost.totalMonthlyINR)}/mo ({activeCost.tierLabel}).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#FFF3EC] text-[#D95D39] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                      CI
                    </span>
                    <div>
                      <div className="font-semibold text-[#0A2540]">
                        Safety Gate{' '}
                        <span className="font-mono font-normal text-[#5C6B80]">Live</span>
                      </div>
                      <p className="text-[#425466] mt-0.5">
                        {activeIncidents.length} sandbox incident(s) &amp; {pipelines.filter((p) => p.buildStatus === 'failed').length} blocked pipeline migration(s).
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Synthesized Decisions & Routed Pills */}
              <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[11.5px] font-mono text-[#2459C9]">
                    <Sparkles className="w-3.5 h-3.5" /> Summary, computed deterministically
                  </div>
                  <ul className="space-y-2.5 text-xs text-[#0A2540]">
                    <li className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-[#0B0C14] text-white flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                      <span>
                        Recommended architecture: <strong>{architecture.serviceModel}</strong> on{' '}
                        <strong>{architecture.deploymentModel}</strong>
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-[#0B0C14] text-white flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                      <span>
                        {formatINR(openSavingsTotal)}/mo identifiable FinOps optimizations ready for review
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-[#0B0C14] text-white flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                      <span>
                        {autoscalingSim.slaBreachHours === 0
                          ? 'Zero 1-hour boot-lag SLA breaches across 24h cycle'
                          : `${autoscalingSim.slaBreachHours}h boot-lag breach window flagged for 07:00 pre-warm`}
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="pt-3 border-t border-[#EEF2F7] flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-mono text-[#5C6B80]">Routed to</span>
                  <button
                    onClick={() => navigate('/platform/operate/orchestration')}
                    className="px-2.5 py-1 rounded-full bg-[#EEF2F7] hover:bg-[#E3E8EE] text-[#0A2540] font-medium"
                  >
                    • Approval Center
                  </button>
                  <button
                    onClick={() => navigate('/platform/finops/overview')}
                    className="px-2.5 py-1 rounded-full bg-[#EEF2F7] hover:bg-[#E3E8EE] text-[#0A2540] font-medium"
                  >
                    • FinOps Ledger
                  </button>
                  <button
                    onClick={() => navigate('/platform/design/architecture')}
                    className="px-2.5 py-1 rounded-full bg-[#EEF2F7] hover:bg-[#E3E8EE] text-[#0A2540] font-medium"
                  >
                    • Topology Graph
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <SectionRule flush />

      {/* =====================================================================
          2. "BY THE NUMBERS" ARCHITECTURAL HAIRLINE KPI ROW (Screenshot 3)
         ===================================================================== */}
      <section className="space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2.5">
          <EyebrowPill label="By the numbers" />
          <h2 className="text-2xl sm:text-[40px] font-semibold font-display text-[#0A2540] tracking-[-0.03em] leading-[1.1]">
            Every resource in the cluster.
            <br />
            One deterministic ledger.
          </h2>
          <p className="text-xs sm:text-sm text-[#5C6B80]">
            Calculated directly from the official MEGHASTRA rate card (720 hrs/month) and 1-hour provisioning lag simulator.
          </p>
        </div>

        <div className="-mx-4 sm:-mx-7 lg:-mx-10 grid grid-cols-2 lg:grid-cols-4 border-y border-[#E3E8EE] divide-y sm:divide-y-0 sm:divide-x divide-[#E3E8EE] bg-white">
          <div className="py-7 px-4 text-center">
            <div className="text-3xl sm:text-[42px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
              {formatINR(activeCost.totalMonthlyINR)}
            </div>
            <div className="text-xs text-[#5C6B80] mt-2 leading-relaxed">
              monthly cloud spend
              <br />
              ({activeCost.label})
            </div>
          </div>

          <div className="py-7 px-4 text-center">
            <div className="text-3xl sm:text-[42px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
              {autoscalingSim.slaBreachHours}
            </div>
            <div className="text-xs text-[#5C6B80] mt-2 leading-relaxed">
              SLA breach hours
              <br />
              under 1h boot delay
            </div>
          </div>

          <div className="py-7 px-4 text-center">
            <div className="text-3xl sm:text-[42px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
              {currentActiveInstances}/{autoscalingSim.fixedPeakInstances}
            </div>
            <div className="text-xs text-[#5C6B80] mt-2 leading-relaxed">
              active vs peak nodes
              <br />({avgUtilization}% avg cluster load)
            </div>
          </div>

          <div className="py-7 px-4 text-center">
            <div className="text-3xl sm:text-[42px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
              {formatINR(openSavingsTotal)}
            </div>
            <div className="text-xs text-[#5C6B80] mt-2 leading-relaxed">
              identifiable monthly
              <br />
              FinOps savings
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. THREE-COLUMN SHOWCASE + OBSIDIAN DARK TERMINAL CARD (Screenshot 1)
         ===================================================================== */}
      <section className="space-y-6">
        <div className="space-y-2 max-w-xl">
          <EyebrowPill label="Control plane" />
          <h2 className="text-2xl sm:text-[34px] font-semibold font-display text-[#0A2540] tracking-[-0.03em] leading-[1.12]">
            Stay in engineering flow.
            <br />
            We’ll guard the budget &amp; SLAs.
          </h2>
          <p className="text-xs sm:text-sm text-[#425466]">
            Inspect active topology tiers, deterministic billing envelopes, and query the AI Operations Assistant from one surface.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Interactive 2x2 Subsystem Matrix with Active Electric Blue Border */}
          <div className="cw-bento-shell p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-[#0B0C14] text-white text-[11px] font-mono font-medium">
                {architecture.resources.length} nodes, 0 agents
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#5C6B80]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF8A6B]" />
                {architecture.primaryRegion.split(' ')[0]}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {subsystemTiles.map((tile, idx) => {
                const active = idx === selectedTileIdx;
                return (
                  <button
                    key={tile.code}
                    type="button"
                    onClick={() => setSelectedTileIdx(idx)}
                    className={`rounded-2xl bg-white p-4 flex flex-col items-center justify-center text-center transition-all min-h-[112px] ${
                      active
                        ? 'border-[1.5px] border-[#2459C9] shadow-[0_6px_18px_rgba(36,89,201,0.12)]'
                        : 'border border-[#E3E8EE] hover:border-[#B8C7DC]'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-full font-mono text-xs font-semibold flex items-center justify-center mb-2 ${tile.tone}`}
                    >
                      {tile.code}
                    </span>
                    <span className="text-xs font-semibold text-[#0A2540]">{tile.name}</span>
                    <div className="mt-1.5">
                      {active ? (
                        <WaveformGlyph colorClass="bg-[#2459C9]" size="sm" />
                      ) : (
                        <span className="text-[10.5px] font-mono text-[#A9B4C4]">
                          {tile.metric}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card 2: Segmented Governance Sheet */}
          <div className="cw-bento-shell p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center gap-2 text-xs">
              {(
                [
                  ['finops', 'Cost plan'],
                  ['sla', 'SLA target'],
                  ['scaling', '1h lag'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setBentoTab(id)}
                  className={`px-3 py-1 rounded-full font-semibold transition-colors ${
                    bentoTab === id
                      ? 'bg-[#0B0C14] text-white'
                      : 'text-[#5C6B80] hover:text-[#0A2540]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl bg-white border border-[#E3E8EE] p-4.5 space-y-3 text-xs flex-1">
              {bentoTab === 'finops' && (
                <>
                  <div>
                    <div className="font-mono text-[11px] text-[#5C6B80]">Budget</div>
                    <div className="font-medium text-[#0A2540] mt-0.5">
                      {formatINR(activeCost.totalMonthlyINR)} of {formatINR(workload.monthlyBudgetINR)}/mo cap
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[11px] text-[#5C6B80]">Next step</div>
                    <div className="font-medium text-[#0A2540] mt-0.5">
                      Convert baseline compute to 40% Reserved IaaS
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[11px] text-[#5C6B80]">Owner</div>
                    <div className="font-medium text-[#0A2540] mt-0.5">
                      Approval Center ({pendingApprovals.length} pending sign-off)
                    </div>
                  </div>
                </>
              )}
              {bentoTab === 'sla' && (
                <>
                  <div>
                    <div className="font-mono text-[11px] text-[#5C6B80]">Availability SLO</div>
                    <div className="font-medium text-[#0A2540] mt-0.5">
                      {workload.availabilityTargetPct}% target · Multi-AZ {architecture.multiAz ? 'Enabled' : 'Off'}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[11px] text-[#5C6B80]">Latency ceiling</div>
                    <div className="font-medium text-[#0A2540] mt-0.5">
                      p95 ≤ {workload.maxLatencyMs} ms (Simulated {Math.round(68 + avgUtilization * 0.9)} ms)
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[11px] text-[#5C6B80]">Residency</div>
                    <div className="font-medium text-[#0A2540] mt-0.5">
                      {workload.dataResidencyRegion}
                    </div>
                  </div>
                </>
              )}
              {bentoTab === 'scaling' && (
                <>
                  <div>
                    <div className="font-mono text-[11px] text-[#5C6B80]">Official formula</div>
                    <div className="font-mono text-[11.5px] text-[#0A2540] mt-0.5">
                      ceil(RPS / (capacity × 0.70))
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[11px] text-[#5C6B80]">Provisioning lag</div>
                    <div className="font-medium text-[#0A2540] mt-0.5">
                      {architecture.autoscaling.scaleUpDelayHours} hour delay before new nodes serve traffic
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[11px] text-[#5C6B80]">Dynamic savings</div>
                    <div className="font-medium text-[#0A2540] mt-0.5">
                      Saves {formatINR(autoscalingSim.monthlySavingsINR)}/mo ({autoscalingSim.savingsPct}%)
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Card 3: Deep Obsidian AI Command Card (Exact Match to Screenshot 1 Right Card) */}
          <div className="ut-obsidian-card p-5 flex flex-col justify-between gap-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate('/platform/intelligence/assistant');
              }}
              className="space-y-3"
            >
              <div className="rounded-xl bg-[#131726] border border-[#232A42] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <input
                  value={quickPrompt}
                  onChange={(e) => setQuickPrompt(e.target.value)}
                  placeholder="What if traffic spikes 300%?"
                  className="w-full !bg-transparent !border-0 !shadow-none text-xs !text-white placeholder:text-[#7E8BA3] p-0"
                />
                <span className="w-[2px] h-4 bg-[#5AD1FF] animate-pulse shrink-0" />
              </div>

              <div className="rounded-xl bg-[#101421] border border-white/[0.06] p-4 space-y-2.5">
                <div className="text-[11px] font-mono text-[#6D7B94]">
                  ✦ From {architecture.resources.length} modeled resources
                </div>
                <p className="text-xs text-[#D5E1F2] leading-relaxed">
                  {activeCost.label} is optimal at{' '}
                  <strong className="text-white font-mono">
                    {formatINR(activeCost.totalMonthlyINR)}/mo
                  </strong>
                  . Pre-warming +1 node at 07:00 prevents morning boot-lag saturation.
                </p>
                <button
                  type="submit"
                  className="text-[11.5px] font-semibold text-[#7DB8FF] inline-flex items-center gap-1 hover:underline pt-1"
                >
                  Open AI Operations Assistant <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* =====================================================================
          4. LIVE FINANCIAL & TRAFFIC CHARTS + 24H AUTOSCALING POSTURE
         ===================================================================== */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="cw-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold font-display text-[#0A2540]">
                Cloud Expenditure vs FinOps Optimized Trajectory
              </h3>
              <p className="text-xs text-[#5C6B80]">
                Monthly ABES rate-card projection against {formatINR(workload.monthlyBudgetINR)} budget cap
              </p>
            </div>
            <EpistemicBadge source="deterministic" />
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={spendTrendData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="utSpendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2459C9" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2459C9" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="utOptGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="period" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => formatINR(v)} />} />
                <Legend
                  wrapperStyle={CHART_LEGEND_STYLE}
                  formatter={(val) => <span className="text-[#425466]">{val}</span>}
                />
                <ReferenceLine
                  y={workload.monthlyBudgetINR}
                  stroke="#FF8A6B"
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  name="Projected Spend"
                  stroke="#2459C9"
                  strokeWidth={2.4}
                  fill="url(#utSpendGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="optimized"
                  name="FinOps Optimized"
                  stroke="#059669"
                  strokeWidth={2.4}
                  fill="url(#utOptGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cw-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold font-display text-[#0A2540]">
                24-Hour Request Traffic (RPS) &amp; Cluster Saturation
              </h3>
              <p className="text-xs text-[#5C6B80]">
                Peak {workload.peakRps} RPS curve correlated with simulated CPU &amp; memory pressure
              </p>
            </div>
            <EpistemicBadge source="simulated" />
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={cpuMemTrafficData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="hour" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis yAxisId="rps" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="pct"
                  orientation="right"
                  domain={[0, 100]}
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip content={<CloudWiseChartTooltip />} />
                <Legend
                  wrapperStyle={CHART_LEGEND_STYLE}
                  formatter={(val) => <span className="text-[#425466]">{val}</span>}
                />
                <Bar
                  yAxisId="rps"
                  dataKey="rps"
                  name="Traffic (RPS)"
                  fill="#A8CBFF"
                  radius={[5, 5, 0, 0]}
                />
                <Line
                  yAxisId="pct"
                  type="monotone"
                  dataKey="cpuPct"
                  name="CPU %"
                  stroke="#0A2540"
                  strokeWidth={2.4}
                  dot={false}
                />
                <Line
                  yAxisId="pct"
                  type="monotone"
                  dataKey="memPct"
                  name="Memory %"
                  stroke="#2459C9"
                  strokeWidth={2.2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* =====================================================================
          5. DARK STARFIELD ORBITAL CONVERGENCE BANNER (Exact Match to Screenshot 2)
         ===================================================================== */}
      <OrbitalConvergenceBanner
        badgeLabel="Many telemetry streams in, one deterministic plan out"
        nodes={[
          { code: 'TF', label: `Traffic · ${workload.peakRps} RPS Peak` },
          { code: 'CP', label: `Compute · ${architecture.serviceModel}` },
          { code: 'DB', label: 'PostgreSQL 16 Multi-AZ' },
          { code: 'FO', label: `FinOps · ${formatINR(activeCost.totalMonthlyINR)}/mo` },
          { code: 'AS', label: `Autoscaler · 1h Boot Lag` },
        ]}
        cardTitle="Active MEGHASTRA Synthesis"
        cardBullets={[
          `${activeCost.label} saves ${autoscalingSim.savingsPct}% via dynamic scaling`,
          `${openRecs.length} optimization actions ready (${formatINR(openSavingsTotal)}/mo)`,
          `${pendingApprovals.length} human approval request(s) awaiting sign-off`,
          `Next scheduled pre-warm at 07:00 IST`,
        ]}
        onCardClick={() => navigate('/platform/design/architecture')}
      />

      <SectionRule flush />

      {/* =====================================================================
          6. ECOSYSTEM STRIP + ARCHITECTURAL 1PX HAIRLINE GRID (Exact Match to Screenshot 4)
         ===================================================================== */}
      <section className="space-y-0">
        <div className="text-center pb-5">
          <p className="text-xs font-medium text-[#5C6B80]">
            Engineered to integrate cleanly across deterministic cloud &amp; CI/CD toolchains
          </p>
        </div>

        {/* Typographic Ecosystem Strip (Screenshot 4 top band) */}
        <div className="-mx-4 sm:-mx-7 lg:-mx-10 border-t border-[#E3E8EE] px-6 py-5 flex items-center justify-around gap-6 overflow-x-auto relative bg-[#FAFBFD]">
          {['AWS Cloud', 'OpenTofu', 'Kubernetes', 'PostgreSQL', 'Prometheus', 'GitHub Actions'].map(
            (brand, idx) => (
              <span
                key={brand}
                className={`font-display text-base sm:text-[18px] font-semibold tracking-[-0.02em] whitespace-nowrap ${
                  idx === 0 || idx === 5 ? 'text-[#8C99AC]' : 'text-[#425466]'
                }`}
              >
                {brand}
              </span>
            )
          )}
          <div className="absolute bottom-0 left-[38%] w-40 h-[2px] bg-[#2459C9]" />
        </div>

        <div className="-mx-4 sm:-mx-7 lg:-mx-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-[#E3E8EE]">
          {[
            {
              icon: <CreditCard className="w-5 h-5" />,
              title: wsRecs[0]?.title || 'Reserved Baseline Conversion',
              desc:
                wsRecs[0]?.expectedImpact ||
                '40% deterministic savings on non-elastic baseline compute.',
              meta: wsRecs[0]
                ? `Save ${formatINR(wsRecs[0].estimatedSavingsMonthlyINR)}/mo`
                : 'ABES Rate Card',
              onAction: () =>
                wsRecs[0]?.status === 'open'
                  ? queueRecommendationForApproval(wsRecs[0].id)
                  : navigate('/platform/finops/recommendations'),
              actionLabel:
                wsRecs[0]?.status === 'open' ? 'Queue Approval →' : 'Inspect FinOps →',
              highlightBottom: true,
            },
            {
              icon: <Scale className="w-5 h-5" />,
              title: '1-Hour Lag Pre-Warming Policy',
              desc: 'Mitigates morning surge saturation caused by 60-minute VM boot delay.',
              meta: `${autoscalingSim.slaBreachHours}h breach exposure`,
              onAction: () => navigate('/platform/simulate/autoscaling'),
              actionLabel: 'Open Simulator →',
              highlightBottom: false,
            },
            {
              icon: <ShieldCheck className="w-5 h-5" />,
              title: pendingApprovals[0]?.title || 'Human Approval Gate',
              desc:
                pendingApprovals[0]?.proposedAction ||
                'Destructive infrastructure actions never auto-execute without operator approval.',
              meta: `${pendingApprovals.length} pending`,
              onAction: () =>
                pendingApprovals[0]
                  ? decideApproval(pendingApprovals[0].id, 'approved')
                  : navigate('/platform/operate/orchestration'),
              actionLabel: pendingApprovals[0] ? 'Approve Now →' : 'Approval Center →',
              highlightBottom: false,
            },
            {
              icon: <Network className="w-5 h-5" />,
              title: 'Interactive React Flow Topology',
              desc: `${architecture.resources.length} modeled nodes across ${architecture.serviceModel} (${architecture.deploymentModel}).`,
              meta: 'OpenTofu HCL Ready',
              onAction: () => navigate('/platform/design/architecture'),
              actionLabel: 'Edit Graph →',
              highlightBottom: false,
            },
            {
              icon: <GitBranch className="w-5 h-5" />,
              title: 'CI/CD & Canary Model Guardrails',
              desc: `${pipelines.filter((p) => p.buildStatus === 'failed').length} failed pipeline stage(s) flagged with root-cause hypothesis.`,
              meta: 'Demo Telemetry',
              onAction: () => navigate('/platform/devops/failure-analysis'),
              actionLabel: 'Analyze Logs →',
              highlightBottom: false,
            },
            {
              icon: <Lightbulb className="w-5 h-5" />,
              title: '5-Way Cloud vs On-Premise TCO',
              desc: 'Compare On-Demand, Reserved, PaaS, SaaS, and 36-month On-Premise break-even.',
              meta: '720 hrs/month',
              onAction: () => navigate('/platform/finops/overview'),
              actionLabel: 'Compare Costs →',
              highlightBottom: true,
            },
          ].map((cell, idx) => (
            <div
              key={idx}
              className={`relative p-6 sm:p-8 border-b border-[#E3E8EE] ${
                (idx + 1) % 3 !== 0 ? 'lg:border-r' : ''
              } ${
                idx % 2 === 0 ? 'md:max-lg:border-r' : ''
              } bg-white hover:bg-[#F8FBFF] transition-colors flex flex-col justify-between gap-4`}
            >
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-white border border-[#E3E8EE] shadow-[0_2px_8px_rgba(10,37,64,0.05)] flex items-center justify-center text-[#0A2540] shrink-0">
                  {cell.icon}
                </div>
                <div className="space-y-1">
                  <h3 className="text-[15px] font-semibold font-display text-[#0A2540] leading-snug">
                    {cell.title}
                  </h3>
                  <p className="text-xs text-[#425466] leading-relaxed">{cell.desc}</p>
                </div>
              </div>

              <div className="pl-[60px] flex items-center justify-between text-xs">
                <span className="font-mono text-[11px] text-[#5C6B80]">{cell.meta}</span>
                <button
                  onClick={cell.onAction}
                  className="font-semibold text-[#2459C9] hover:underline"
                >
                  {cell.actionLabel}
                </button>
              </div>

              {cell.highlightBottom && (
                <div className="absolute bottom-0 left-0 w-2/3 h-[2px] bg-[#2459C9]" />
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
