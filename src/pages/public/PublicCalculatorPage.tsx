import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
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
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookmarkPlus,
  Boxes,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Flame,
  Gauge,
  Globe,
  Link2,
  Link2Off,
  Network,
  RefreshCw,
  Scale,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import { TrafficCurveEditor } from '@/components/charts/TrafficCurveEditor';
import { WebsiteUrlAssessmentPanel } from '@/components/calculator/WebsiteUrlAssessmentPanel';
import { SimulationCommandCenterPanel } from '@/components/simulation/SimulationCommandCenterPanel';
import { SoundFieldCanvas } from '@/components/common/SoundFieldCanvas';
import {
  EpistemicBadge,
  EyebrowPill,
  MetricCard,
  NoticeBanner,
  PageHeader,
  StatusPill,
  WaveformGlyph,
} from '@/components/common/UIPrimitives';
import { TemplateBackground } from '@/components/layout/TemplateBackground';
import {
  ABES_RATE_CARD,
  APPLICATION_TEMPLATES,
  OFFICIAL_AUTOSCALING_DEFAULTS,
} from '@/constants/rateCard';
import { submitBackendEstimate } from '@/services/api/cloudwiseApi';
import {
  FullSimulationJobDto,
  MultiCloudComparisonDto,
  simulationEngineApi,
} from '@/services/api/simulationEngineApi';
import {
  publicCalculatorApi,
  PublicScenarioRecord,
} from '@/services/auth/meghastraAuthApi';
import { useAuthStore } from '@/store/useAuthStore';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { ApplicationTemplateId, InstanceSizeTier } from '@/types/infrastructure';
import {
  buildArchitectureRecommendation,
  calculateBreakEven,
  calculateCostComparison,
  compareAllEightModels,
  formatINR,
  runAutoscalingSimulation,
  runCapacityPlanningSimulation,
  runFailureSimulation,
  runPerformanceSimulation,
} from '@/utils/calculations';

type EntryMode = 'website' | 'manual';
type CalcTab = 'requirements' | 'models' | 'costs' | 'simulate' | 'results' | 'scenarios';
type SimSubTab = 'autoscaling' | 'performance' | 'workload' | 'failure' | 'capacity';

export function PublicCalculatorPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, setPendingTransferDraft } = useAuthStore();
  const {
    workload,
    architecture,
    updateWorkload,
    applyApplicationTemplate,
    setHourlyTrafficValue,
    setHourlyTrafficCurve,
    updateArchitectureMeta,
    updateAutoscalingPolicy,
    addArchitectureNode,
    removeResourceNode,
    resetAutoscalingToHackathonDefaults,
  } = useCloudWiseStore();

  const initialMode: EntryMode =
    searchParams.get('mode') === 'manual' || Boolean(searchParams.get('tab'))
      ? 'manual'
      : searchParams.get('mode') === 'website' || Boolean(searchParams.get('auditId'))
      ? 'website'
      : 'manual';
  const initialTab = (searchParams.get('tab') as CalcTab) || 'requirements';
  const initialSim = (searchParams.get('sim') as SimSubTab) || 'autoscaling';
  const [entryMode, setEntryMode] = useState<EntryMode>(initialMode);
  const [activeAuditId, setActiveAuditId] = useState<string | null>(
    searchParams.get('auditId')
  );
  const [activeJobId, setActiveJobId] = useState<string | null>(
    searchParams.get('jobId')
  );
  const [latestSimJob, setLatestSimJob] = useState<FullSimulationJobDto | null>(null);
  const [latestMultiCloud, setLatestMultiCloud] = useState<MultiCloudComparisonDto | null>(null);
  const [combinedExportBusy, setCombinedExportBusy] = useState(false);
  const [newNodeName, setNewNodeName] = useState('');
  const [newNodeCat, setNewNodeCat] = useState<'cache' | 'cdn' | 'load-balancer' | 'database' | 'compute'>('cache');
  const [activeTab, setActiveTab] = useState<CalcTab>(initialTab);
  const [simTab, setSimTab] = useState<SimSubTab>(initialSim);

  // Simulator interactive knobs
  const [perfMultiplier, setPerfMultiplier] = useState(1.0);
  const [workloadBurstPct, setWorkloadBurstPct] = useState(0);
  const [failureType, setFailureType] = useState<
    | 'instance-crash'
    | 'db-overload'
    | 'network-partition'
    | 'traffic-spike-300'
    | 'storage-full'
    | 'regional-outage'
  >('traffic-spike-300');
  const [growthPct, setGrowthPct] = useState(8);
  const [horizonMonths, setHorizonMonths] = useState<12 | 24>(12);

  // Live backend /api/estimate & anonymous DB scenarios state
  const [apiEstBusy, setApiEstBusy] = useState(false);
  const [apiEstResult, setApiEstResult] = useState<string | null>(null);
  const [apiEstError, setApiEstError] = useState<string | null>(null);

  const [dbScenarios, setDbScenarios] = useState<PublicScenarioRecord[]>([]);
  const [dbLoading, setDbLoading] = useState(false);
  const [scenarioTitle, setScenarioTitle] = useState('');
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [copiedShareId, setCopiedShareId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<[string, string]>(['', '']);

  useEffect(() => {
    const tpl = searchParams.get('template') as ApplicationTemplateId | null;
    if (tpl && APPLICATION_TEMPLATES[tpl]) {
      applyApplicationTemplate(tpl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = searchParams.get('mode') as EntryMode | null;
    const aid = searchParams.get('auditId');
    if (m === 'website' || m === 'manual') setEntryMode(m);
    if (aid) {
      setActiveAuditId(aid);
      if (!m) setEntryMode('website');
    }
    const t = searchParams.get('tab') as CalcTab | null;
    if (t) setActiveTab(t);
    const s = searchParams.get('sim') as SimSubTab | null;
    if (s) setSimTab(s);
  }, [searchParams]);

  const switchEntryMode = (mode: EntryMode) => {
    setEntryMode(mode);
    const next: Record<string, string> = { mode };
    if (activeAuditId) next.auditId = activeAuditId;
    if (mode === 'manual') next.tab = activeTab;
    setSearchParams(next);
  };

  const handleAuditIdPersist = (aid: string | null) => {
    setActiveAuditId(aid);
    const next: Record<string, string> = { mode: entryMode };
    if (aid) next.auditId = aid;
    if (activeJobId) next.jobId = activeJobId;
    setSearchParams(next, { replace: true });
  };

  const handleJobIdPersist = (jid: string | null) => {
    setActiveJobId(jid);
    const next: Record<string, string> = { mode: 'manual', tab: activeTab };
    if (activeAuditId) next.auditId = activeAuditId;
    if (jid) next.jobId = jid;
    setSearchParams(next, { replace: true });
  };

  const switchTab = (tab: CalcTab) => {
    setEntryMode('manual');
    setActiveTab(tab);
    const next: Record<string, string> = { mode: 'manual', tab };
    if (activeAuditId) next.auditId = activeAuditId;
    if (activeJobId) next.jobId = activeJobId;
    setSearchParams(next);
  };

  // Deterministic Calculations
  const costOptions = useMemo(() => calculateCostComparison(workload), [workload]);
  const recommendedOption = useMemo(
    () => costOptions.find((c) => c.recommended) ?? costOptions[0],
    [costOptions]
  );
  const eightModels = useMemo(
    () => compareAllEightModels(workload, costOptions),
    [workload, costOptions]
  );
  const breakEven = useMemo(
    () => calculateBreakEven(workload, recommendedOption.totalMonthlyINR),
    [workload, recommendedOption.totalMonthlyINR]
  );
  const autoscalingSim = useMemo(
    () => runAutoscalingSimulation(workload.hourlyTrafficRps, architecture.autoscaling),
    [workload.hourlyTrafficRps, architecture.autoscaling]
  );
  const archRec = useMemo(
    () => buildArchitectureRecommendation(workload, costOptions, autoscalingSim),
    [workload, costOptions, autoscalingSim]
  );
  const perfSim = useMemo(
    () =>
      runPerformanceSimulation(
        {
          ...workload,
          peakRps: Math.round(workload.peakRps * perfMultiplier),
          concurrentUsers: Math.round(workload.concurrentUsers * perfMultiplier),
        },
        architecture.autoscaling.instanceTier,
        Math.max(1, autoscalingSim.fixedPeakInstances),
        architecture.cacheEnabled
      ),
    [workload, perfMultiplier, architecture.autoscaling.instanceTier, autoscalingSim.fixedPeakInstances, architecture.cacheEnabled]
  );
  const failureSim = useMemo(
    () => runFailureSimulation(failureType, workload, architecture),
    [failureType, workload, architecture]
  );
  const capacitySim = useMemo(
    () =>
      runCapacityPlanningSimulation(
        workload,
        growthPct,
        horizonMonths,
        architecture.autoscaling
      ),
    [workload, growthPct, horizonMonths, architecture.autoscaling]
  );

  const loadAnonymousScenarios = useCallback(async () => {
    setDbLoading(true);
    try {
      const list = await publicCalculatorApi.listScenarios();
      setDbScenarios(list);
      if (list.length >= 2 && (!compareIds[0] || !compareIds[1])) {
        setCompareIds([list[0].id, list[1].id]);
      }
    } catch {
      // backend optional fallback
    } finally {
      setDbLoading(false);
    }
  }, [compareIds]);

  useEffect(() => {
    loadAnonymousScenarios();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBackendEstimateVerify = async () => {
    setApiEstBusy(true);
    setApiEstError(null);
    setApiEstResult(null);
    try {
      const { response, latencyMs } = await submitBackendEstimate(workload);
      setApiEstResult(
        `Verified via Spring Boot POST /api/estimate (${latencyMs}ms): Recommended ${response.recommendedServiceModel} (${response.recommendedDeploymentModel}) at ${formatINR(Number(response.estimatedMonthlyCostINR || recommendedOption.totalMonthlyINR))}/mo.`
      );
    } catch (err: unknown) {
      setApiEstError(err instanceof Error ? err.message : 'Backend /api/estimate unavailable.');
    } finally {
      setApiEstBusy(false);
    }
  };

  const handleSaveAnonymousScenario = async () => {
    const title =
      scenarioTitle.trim() ||
      `${workload.appName} — ${archRec.recommendedServiceModel} (${formatINR(recommendedOption.totalMonthlyINR)}/mo)`;
    try {
      const created = await publicCalculatorApi.saveScenario({
        name: title,
        description: `${workload.expectedUsers.toLocaleString('en-IN')} users · ${workload.peakRps} peak RPS · ${autoscalingSim.slaBreachHours}h boot-lag breach`,
        recommendedModel: archRec.recommendedServiceModel,
        deploymentModel: archRec.recommendedDeploymentModel,
        estimatedMonthlyInr: recommendedOption.totalMonthlyINR,
        workload,
        architectureJson: JSON.stringify(architecture),
        costSummaryJson: JSON.stringify(costOptions),
        simulationSummaryJson: JSON.stringify({
          monthlyDynamicCostINR: autoscalingSim.monthlyDynamicCostINR,
          slaBreachHours: autoscalingSim.slaBreachHours,
        }),
      });
      setScenarioTitle('');
      setSaveSuccess(`Saved "${created.name}" to MEGHASTRA Scenario Database.`);
      await loadAnonymousScenarios();
      setTimeout(() => setSaveSuccess(null), 3500);
    } catch (err: unknown) {
      setApiEstError(err instanceof Error ? err.message : 'Unable to save scenario.');
    }
  };

  const handleShareToggle = async (sc: PublicScenarioRecord) => {
    try {
      if (sc.shareToken && !sc.shareRevoked) {
        const shareUrl = `${window.location.origin}/share/${sc.shareToken}`;
        navigator.clipboard?.writeText(shareUrl);
        setCopiedShareId(sc.id);
        setTimeout(() => setCopiedShareId(null), 2500);
      } else {
        const res = await publicCalculatorApi.createShareLink(sc.id);
        const shareUrl = `${window.location.origin}/share/${res.shareToken}`;
        navigator.clipboard?.writeText(shareUrl);
        setCopiedShareId(sc.id);
        await loadAnonymousScenarios();
        setTimeout(() => setCopiedShareId(null), 2500);
      }
    } catch {
      // ignore
    }
  };

  const handleRevokeShare = async (id: string) => {
    await publicCalculatorApi.revokeShareLink(id);
    await loadAnonymousScenarios();
  };

  const handleExportMarkdownReport = async () => {
    let md = '';
    try {
      const res = await publicCalculatorApi.exportReport(workload);
      md = res.markdownReport + '\n';
    } catch {
      md = `# MEGHASTRA Infrastructure & Cost Evaluation Report\n\n`;
    }
    md += `\n## 8-Model Cloud & On-Premise Suitability Matrix\n`;
    for (const m of eightModels) {
      md += `- **${m.name}** (${m.axis}): ${formatINR(m.estimatedMonthlyINR)}/mo | Suitability ${m.suitabilityScore}/100 | ${m.rationale}\n`;
    }
    md += `\n## Autoscaling & 1-Hour Provisioning Delay Summary\n`;
    md += `- Dynamic Monthly Cost: ${formatINR(autoscalingSim.monthlyDynamicCostINR)}/mo (Saves ${formatINR(autoscalingSim.monthlySavingsINR)}/mo vs Fixed Peak)\n`;
    md += `- 1-Hour Boot-Lag SLA Breaches: ${autoscalingSim.slaBreachHours} hour(s)\n`;
    md += `- Capacity Planning (${horizonMonths}m @ ${growthPct}%/mo): Final Peak ${capacitySim.finalMonthPeakRps} RPS (${capacitySim.finalMonthInstances} nodes)\n`;

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workload.appName.toLowerCase().replace(/\s+/g, '-')}-meghastra-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJsonReport = () => {
    const payload = {
      generatedBy: 'MEGHASTRA Public Cost Calculator & Simulator',
      generatedAt: new Date().toISOString(),
      workload,
      recommendedArchitecture: archRec,
      fiveOptionCostComparison: costOptions,
      eightModelComparison: eightModels,
      autoscalingSimulation: autoscalingSim,
      capacityPlanning: capacitySim,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workload.appName.toLowerCase().replace(/\s+/g, '-')}-meghastra-spec.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleContinueToPlatform = () => {
    setPendingTransferDraft({
      name: `${workload.appName} — Transferred Evaluation`,
      description: `Transferred from MEGHASTRA Public Calculator (${workload.expectedUsers.toLocaleString('en-IN')} users, ${workload.peakRps} peak RPS).`,
      recommendedModel: archRec.recommendedServiceModel,
      deploymentModel: archRec.recommendedDeploymentModel,
      estimatedMonthlyInr: recommendedOption.totalMonthlyINR,
      workloadJson: JSON.stringify(workload),
      architectureJson: JSON.stringify(architecture),
      costSummaryJson: JSON.stringify(costOptions),
      simulationSummaryJson: JSON.stringify({
        monthlyDynamicCostINR: autoscalingSim.monthlyDynamicCostINR,
        slaBreachHours: autoscalingSim.slaBreachHours,
      }),
    });
    if (isAuthenticated) {
      navigate('/platform/overview/command-center?claim=1');
    } else {
      navigate('/auth/register?transfer=1');
    }
  };

  const workloadBurstCurve = useMemo(
    () =>
      workload.hourlyTrafficRps.map((rps, idx) => ({
        hour: `${String(idx).padStart(2, '0')}:00`,
        baseline: rps,
        stressed: Math.round(rps * (1 + workloadBurstPct / 100)),
      })),
    [workload.hourlyTrafficRps, workloadBurstPct]
  );

  const compScenarioA = dbScenarios.find((s) => s.id === compareIds[0]);
  const compScenarioB = dbScenarios.find((s) => s.id === compareIds[1]);

  return (
    <div className="relative min-h-screen text-[#0A2540]">
      <TemplateBackground />

      {/* Standalone Journey A Public Navigation Bar (Strictly Separated from Enterprise Admin) */}
      <div className="sticky top-0 z-40 pt-3.5 pb-2 px-4 sm:px-6 lg:px-8 pointer-events-none">
        <header className="pointer-events-auto max-w-[1320px] mx-auto h-[56px] ut-nav-pill-light px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <WaveformGlyph colorClass="bg-[#0A2540]" size="sm" />
              <span className="font-display font-semibold text-[15px] tracking-[-0.03em] text-[#0A2540]">
                meghastra
              </span>
            </Link>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF4FF] border border-[#CFE8FF] text-[11px] font-mono font-semibold text-[#2459C9]">
              Public Calculator &amp; Simulator · No Login Required
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleSaveAnonymousScenario}
              className="hidden sm:inline-flex cw-btn-secondary px-3.5 py-1.5 text-xs font-semibold items-center gap-1.5"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-[#2459C9]" /> Save Scenario ({dbScenarios.length})
            </button>
            <button
              onClick={handleContinueToPlatform}
              className="cw-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              Continue with MEGHASTRA Platform <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>
      </div>

      <main className="relative z-10 px-4 sm:px-6 lg:px-8 pb-16">
        <div className="max-w-[1320px] mx-auto border-x border-[#E3E8EE] bg-white/95 px-4 sm:px-7 lg:px-10 py-6 space-y-6">
          <PageHeader
            section="Journey A · Standalone Cloud Cost Calculator & Simulation Sandbox"
            title="Calculate, Compare &amp; Simulate Cloud Infrastructure"
            description="Model expected users, 24-hour request curves, 8 cloud/on-premise deployment models, and 5 deterministic simulators with zero account requirement."
            epistemic="deterministic"
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleExportMarkdownReport}
                  className="cw-btn-secondary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" /> Export Report (.md)
                </button>
                <button
                  onClick={handleBackendEstimateVerify}
                  disabled={apiEstBusy}
                  className="cw-btn-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${apiEstBusy ? 'animate-spin' : ''}`} />
                  {apiEstBusy ? 'Calculating...' : 'Verify via /api/estimate'}
                </button>
              </div>
            }
          />

          {saveSuccess && (
            <NoticeBanner title="Scenario Persisted to Database" tone="success">
              {saveSuccess} You can generate a revocable share link or transfer it directly into a MEGHASTRA workspace anytime.
            </NoticeBanner>
          )}
          {apiEstResult && (
            <NoticeBanner title="Live Spring Boot Cost Estimate Verified" tone="success">
              {apiEstResult}
            </NoticeBanner>
          )}
          {apiEstError && (
            <NoticeBanner title="Backend API Notice" tone="warning">
              {apiEstError}
            </NoticeBanner>
          )}

          {/* DUAL ASSESSMENT ENTRY SELECTOR (PHASE 4: WEBSITE URL vs MANUAL CONFIGURATION) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => switchEntryMode('website')}
              className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 ${
                entryMode === 'website'
                  ? 'border-[2px] border-[#2459C9] bg-[#F0F7FF] shadow-sm'
                  : 'border-[#E3E8EE] bg-white hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF4FF] border border-[#CFE8FF] text-[10.5px] font-mono font-semibold text-[#2459C9]">
                    <Globe className="w-3.5 h-3.5" />
                    ENTRY A · START WITH WEBSITE URL
                  </span>
                  {activeAuditId && (
                    <span className="text-[10.5px] font-mono text-[#059669] font-semibold">
                      ● Active Audit: {activeAuditId}
                    </span>
                  )}
                </div>
                <div className="text-base font-semibold font-display text-[#0A2540]">
                  Analyze an Existing Website
                </div>
                <p className="text-xs text-[#425466] leading-relaxed">
                  Enter your website URL. MEGHASTRA will inspect its publicly observable technology, infrastructure signals, performance and security posture before recommending cloud infrastructure.
                </p>
              </div>
              <div className="text-[11px] font-semibold text-[#2459C9] inline-flex items-center gap-1">
                <span>
                  {entryMode === 'website'
                    ? 'Active: Live Crawler + Local Qwen AI + Reverse IRM'
                    : 'Switch to Website URL Assessment'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => switchEntryMode('manual')}
              className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 ${
                entryMode === 'manual'
                  ? 'border-[2px] border-[#0A2540] bg-[#F8FAFC] shadow-sm'
                  : 'border-[#E3E8EE] bg-white hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EEF2F7] border border-[#CBD5E1] text-[10.5px] font-mono font-semibold text-[#0A2540]">
                    <Calculator className="w-3.5 h-3.5 text-[#2459C9]" />
                    ENTRY B · START WITH MANUAL CONFIGURATION
                  </span>
                  <span className="text-[10.5px] font-mono text-[#5C6B80]">
                    {workload.expectedUsers.toLocaleString('en-IN')} users · {workload.peakRps} RPS
                  </span>
                </div>
                <div className="text-base font-semibold font-display text-[#0A2540]">
                  Configure Workload &amp; Simulators Directly
                </div>
                <p className="text-xs text-[#425466] leading-relaxed">
                  Specify application type, monthly &amp; concurrent users, 24-hour RPS curve, storage, data residency, OS control, and SLA targets—or refine parameters imported from a Website URL audit.
                </p>
              </div>
              <div className="text-[11px] font-semibold text-[#0A2540] inline-flex items-center gap-1">
                <span>
                  {entryMode === 'manual'
                    ? 'Active: 6-Step Manual Calculator & Simulator Suite'
                    : 'Switch to Manual Workload & Simulators (Zero Data Loss)'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          </div>

          {entryMode === 'website' ? (
            <WebsiteUrlAssessmentPanel
              initialAuditId={activeAuditId}
              onAuditIdChange={handleAuditIdPersist}
              onSyncToManualTab={(targetTab) => switchTab(targetTab)}
            />
          ) : (
            <>
              {/* Live Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <MetricCard
              label="Recommended Model"
              value={`${archRec.recommendedServiceModel} · ${archRec.recommendedDeploymentModel.replace(' Cloud', '')}`}
              subtext={recommendedOption.label}
              icon={<Network className="w-4 h-4" />}
            />
            <MetricCard
              label="Estimated Monthly Spend"
              value={formatINR(recommendedOption.totalMonthlyINR)}
              subtext={`₹${recommendedOption.costPerUserINR}/user · ₹${recommendedOption.costPerMillionRequestsINR}/1M reqs`}
              trend="720 hrs/mo"
              trendTone="positive"
              icon={<Calculator className="w-4 h-4" />}
            />
            <MetricCard
              label="Dynamic Autoscaling Cost"
              value={formatINR(autoscalingSim.monthlyDynamicCostINR)}
              subtext={`Saves ${formatINR(autoscalingSim.monthlySavingsINR)}/mo (${autoscalingSim.savingsPct}%)`}
              trend={`${autoscalingSim.slaBreachHours}h boot-lag breach`}
              trendTone={autoscalingSim.slaBreachHours === 0 ? 'positive' : 'warning'}
              icon={<Scale className="w-4 h-4" />}
            />
            <MetricCard
              label="On-Premise Break-Even"
              value={breakEven.breakEvenMonth ? `Month ${breakEven.breakEvenMonth}` : '> 60 Months'}
              subtext={`Upfront CapEx: ${formatINR(breakEven.onPremUpfrontINR)}`}
              icon={<Server className="w-4 h-4" />}
            />
          </div>

          {/* 6-Phase Journey A Product Pipeline (DESIGN → RECOMMEND → CALCULATE → BLUEPRINT → SIMULATE & COMPARE → EXPORT) */}
          <div className="cw-card p-1.5 flex flex-wrap items-center gap-1.5 bg-[#F6F9FC]">
            {(
              [
                ['requirements', 'Phase 1 · Infrastructure Requirements'],
                ['models', 'Phase 2 · Cloud Comparison'],
                ['costs', 'Phase 3 · Cost Calculation'],
                ['results', 'Phase 4 · Infrastructure Blueprint (IRM)'],
                ['simulate', 'Phase 5 · Simulation & Multi-Cloud Lab'],
                ['scenarios', `Phase 6 · Final Report & Scenarios (${dbScenarios.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                data-testid={`calc-phase-${id}`}
                onClick={() => switchTab(id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all ${
                  activeTab === id
                    ? 'bg-[#0B0C14] text-white shadow-xs'
                    : 'text-[#425466] hover:text-[#0A2540] hover:bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* =================================================================
              TAB 1: INFRASTRUCTURE REQUIREMENT FORM (Section 2.A)
             ================================================================= */}
          {activeTab === 'requirements' && (
            <div className="space-y-6">
              <div className="cw-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold font-display text-[#0A2540]">
                    Application Templates (Editable Presets)
                  </h2>
                  <span className="text-[11px] font-mono text-[#5C6B80]">
                    Select a template or customize every parameter below
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
                  {(Object.keys(APPLICATION_TEMPLATES) as ApplicationTemplateId[]).map((tplId) => {
                    const tpl = APPLICATION_TEMPLATES[tplId];
                    const selected = workload.templateId === tplId;
                    return (
                      <button
                        key={tplId}
                        type="button"
                        onClick={() => applyApplicationTemplate(tplId)}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          selected
                            ? 'border-[1.5px] border-[#2459C9] bg-[#EAF4FF]/70 shadow-2xs'
                            : 'border-[#E3E8EE] bg-white hover:bg-[#F6F9FC]'
                        }`}
                      >
                        <div className="text-[9.5px] font-mono uppercase text-[#2459C9] font-semibold">
                          {tpl.badge}
                        </div>
                        <div className="font-semibold text-[#0A2540] mt-0.5">{tpl.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="cw-card p-6 space-y-5">
                <h2 className="text-base font-semibold font-display text-[#0A2540]">
                  Workload, Concurrency, Storage &amp; Governance Specification
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Application Name
                    </label>
                    <input
                      value={workload.appName}
                      onChange={(e) => updateWorkload({ appName: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Application Type
                    </label>
                    <select
                      value={workload.appType}
                      onChange={(e) =>
                        updateWorkload({
                          appType: e.target.value as typeof workload.appType,
                        })
                      }
                      className="w-full px-3 py-2 border rounded-xl"
                    >
                      <option value="Enterprise Portal">Enterprise Portal</option>
                      <option value="Web Application">Web Application</option>
                      <option value="Mobile + API Backend">Mobile + API Backend</option>
                      <option value="Microservices Platform">Microservices Platform</option>
                      <option value="AI/ML Inference Service">AI/ML Inference Service</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Application Workload Category
                    </label>
                    <select
                      value={workload.appCategory}
                      onChange={(e) =>
                        updateWorkload({
                          appCategory: e.target.value as typeof workload.appCategory,
                        })
                      }
                      className="w-full px-3 py-2 border rounded-xl"
                    >
                      <option value="Education">Education / University ERP</option>
                      <option value="Logistics & Commerce">Food Delivery / Logistics</option>
                      <option value="Retail E-Commerce">Retail E-Commerce</option>
                      <option value="B2B SaaS">B2B SaaS</option>
                      <option value="Media & Publishing">Media &amp; Publishing</option>
                      <option value="AI / Data Intensive">AI / Data Intensive</option>
                      <option value="General">General Custom Workload</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Expected Monthly Users
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={workload.expectedUsers}
                      onChange={(e) =>
                        updateWorkload({ expectedUsers: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 border rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Concurrent Users
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={workload.concurrentUsers}
                      onChange={(e) =>
                        updateWorkload({ concurrentUsers: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 border rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Expected Peak Requests / Sec (RPS)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={workload.peakRps}
                      onChange={(e) =>
                        updateWorkload({ peakRps: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 border rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Storage Requirement (GB) · ₹2/GB/mo
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={workload.storageGB}
                      onChange={(e) =>
                        updateWorkload({ storageGB: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 border rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Monthly Data Transfer (GB) · ₹5/GB
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={workload.monthlyDataTransferGB}
                      onChange={(e) =>
                        updateWorkload({
                          monthlyDataTransferGB: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-full px-3 py-2 border rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Data Residency Region &amp; SLA
                    </label>
                    <select
                      value={workload.dataResidencyRegion}
                      onChange={(e) => updateWorkload({ dataResidencyRegion: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl"
                    >
                      <option value="ap-south-1 (Mumbai, India)">ap-south-1 (Mumbai, India)</option>
                      <option value="ap-south-2 (Hyderabad, India)">ap-south-2 (Hyderabad, India)</option>
                      <option value="eu-central-1 (Frankfurt, EU)">eu-central-1 (Frankfurt, EU)</option>
                      <option value="us-east-1 (N. Virginia, US)">us-east-1 (N. Virginia, US)</option>
                    </select>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EEF2F7] flex flex-wrap items-center gap-6 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workload.osControlRequired}
                      onChange={(e) => updateWorkload({ osControlRequired: e.target.checked })}
                      className="accent-[#2459C9]"
                    />
                    <span className="font-medium text-[#0A2540]">
                      Require Operating-System / Kernel Control (favors IaaS / Private / Hybrid)
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workload.strictDataResidency}
                      onChange={(e) => updateWorkload({ strictDataResidency: e.target.checked })}
                      className="accent-[#2459C9]"
                    />
                    <span className="font-medium text-[#0A2540]">
                      Enforce Sovereign Data Residency Governance
                    </span>
                  </label>
                </div>
              </div>

              {/* Editable 24-Hour Traffic Distribution */}
              <div className="cw-card p-6">
                <TrafficCurveEditor
                  hourlyRps={workload.hourlyTrafficRps}
                  onChangeHour={setHourlyTrafficValue}
                  onChangeCurve={setHourlyTrafficCurve}
                />
              </div>
            </div>
          )}

          {/* =================================================================
              TAB 2: 8-MODEL CLOUD DEPLOYMENT & SERVICE COMPARISON (Section 2.B)
             ================================================================= */}
          {activeTab === 'models' && (
            <div className="space-y-5">
              <NoticeBanner title="8-Model Cloud Service & Deployment Suitability Engine" tone="info">
                Evaluates Service Models (<strong>IaaS, PaaS, SaaS</strong>) alongside Deployment Topologies (<strong>Public, Private, Hybrid, Community, On-Premise</strong>) directly from your OS-control, user count, RPS, and residency inputs.
              </NoticeBanner>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {eightModels.map((m) => (
                  <div
                    key={m.id}
                    className={`cw-card p-5 space-y-3 ${
                      m.recommended ? 'border-[1.5px] border-[#2459C9] bg-[#F8FBFF]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase text-[#5C6B80]">
                          {m.axis}
                        </span>
                        <h3 className="text-base font-semibold font-display text-[#0A2540]">
                          {m.name}
                        </h3>
                      </div>
                      {m.recommended ? (
                        <StatusPill status="Recommended Fit" tone="indigo" />
                      ) : (
                        <StatusPill status={`Score ${m.suitabilityScore}/100`} tone="slate" />
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-[#0A2540] font-semibold">
                        Est. {formatINR(m.estimatedMonthlyINR)}/mo
                      </span>
                      <span className="text-[#5C6B80]">
                        {m.controlLevel} · {m.elasticity}
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-[#EEF2F7] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          m.recommended ? 'bg-[#2459C9]' : 'bg-[#8CA2C0]'
                        }`}
                        style={{ width: `${m.suitabilityScore}%` }}
                      />
                    </div>

                    <p className="text-xs text-[#0A2540] font-medium">Best for: {m.bestFor}</p>
                    <p className="text-xs text-[#425466] leading-relaxed">{m.rationale}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* =================================================================
              TAB 3: INFRASTRUCTURE COST CALCULATOR & BREAK-EVEN (Section 2.C)
             ================================================================= */}
          {activeTab === 'costs' && (
            <div className="space-y-6">
              <NoticeBanner title="Transparent Pricing Provenance" tone="info">
                Calculations use the exact ABES demonstration rate card (720 hours/month, 40% Reserved IaaS discount, ₹2,40,000 upfront server amortized over 36 months + ₹3,000/mo maintenance). External hyperscaler AWS/Azure/GCP prices are never invented; connect custom price books in the Enterprise Platform for contract-specific quotes.
              </NoticeBanner>

              <div className="cw-card overflow-hidden p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold font-display text-[#0A2540]">
                    Complete Infrastructure Cost Breakdown (Monthly, Per-User &amp; Per-Request)
                  </h2>
                  <EpistemicBadge source="deterministic" />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E3E8EE] bg-[#F6F9FC] text-[10.5px] font-mono uppercase text-[#5C6B80]">
                        <th className="py-3 px-3">Deployment Option</th>
                        <th className="py-3 px-3 text-right">Compute</th>
                        <th className="py-3 px-3 text-right">Storage</th>
                        <th className="py-3 px-3 text-right">Transfer</th>
                        <th className="py-3 px-3 text-right">Amortization</th>
                        <th className="py-3 px-3 text-right">Maintenance</th>
                        <th className="py-3 px-3 text-right">Total / Mo</th>
                        <th className="py-3 px-3 text-right">Cost / User</th>
                        <th className="py-3 px-3 text-right">Cost / 1M Req</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7] font-mono">
                      {costOptions.map((opt) => (
                        <tr
                          key={opt.id}
                          className={opt.recommended ? 'bg-[#EAF4FF]/55' : 'hover:bg-[#F9FBFE]'}
                        >
                          <td className="py-3 px-3 font-sans">
                            <div className="font-semibold text-[#0A2540]">{opt.label}</div>
                            <div className="text-[11px] text-[#5C6B80]">{opt.tierLabel}</div>
                          </td>
                          <td className="py-3 px-3 text-right">{formatINR(opt.computeMonthlyINR)}</td>
                          <td className="py-3 px-3 text-right">{formatINR(opt.storageMonthlyINR)}</td>
                          <td className="py-3 px-3 text-right">{formatINR(opt.dataTransferMonthlyINR)}</td>
                          <td className="py-3 px-3 text-right">
                            {formatINR(opt.amortizationMonthlyINR || 0)}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {formatINR(opt.maintenanceMonthlyINR || 0)}
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-[#0A2540]">
                            {formatINR(opt.totalMonthlyINR)}
                          </td>
                          <td className="py-3 px-3 text-right">₹{opt.costPerUserINR}</td>
                          <td className="py-3 px-3 text-right">
                            ₹{opt.costPerMillionRequestsINR ?? 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="cw-card p-6">
                  <h3 className="text-sm font-semibold font-display text-[#0A2540] mb-4">
                    Monthly Cost Composition by Model
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={costOptions.filter((c) => c.id !== 'saas')}
                        margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
                      >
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
                        <Bar dataKey="computeMonthlyINR" name="Compute" stackId="a" fill="#2459C9" />
                        <Bar dataKey="infrastructureMonthlyINR" name="Amort + Upkeep" stackId="a" fill="#0A2540" />
                        <Bar dataKey="storageMonthlyINR" name="Storage" stackId="a" fill="#5AD1FF" />
                        <Bar dataKey="dataTransferMonthlyINR" name="Transfer" stackId="a" fill="#9CC5FF" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="cw-card p-6">
                  <h3 className="text-sm font-semibold font-display text-[#0A2540] mb-4">
                    60-Month Cloud vs On-Premise Cumulative Break-Even
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={breakEven.timeline.filter((_, i) => i % 3 === 0)}
                        margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid {...CHART_GRID_PROPS} />
                        <XAxis
                          dataKey="month"
                          tick={CHART_AXIS_TICK}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(m) => `M${m}`}
                        />
                        <YAxis
                          tick={CHART_AXIS_TICK}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `₹${Math.round(v / 100000)}L`}
                        />
                        <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => formatINR(v)} />} />
                        <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                        <Line
                          type="monotone"
                          dataKey="cloudCumulativeINR"
                          name="Cloud Cumulative"
                          stroke="#2459C9"
                          strokeWidth={2.5}
                          dot={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="onPremCumulativeINR"
                          name="On-Premise Cumulative"
                          stroke="#0A2540"
                          strokeWidth={2.5}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              PHASE 5: PRODUCTION WORKLOAD SIMULATION, k6 LOAD TESTING & MULTI-CLOUD LAB
             ================================================================= */}
          {activeTab === 'simulate' && (
            <div className="space-y-6">
              <SimulationCommandCenterPanel
                initialJobId={activeJobId}
                activeAuditId={activeAuditId}
                useOrgAuth={false}
                onJobIdChange={handleJobIdPersist}
                onComparisonUpdate={setLatestMultiCloud}
                onActiveJobUpdate={setLatestSimJob}
              />

              <details className="cw-card p-5 space-y-5">
                <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-sm font-semibold font-display text-[#0A2540]">
                      24-Hour Diurnal Curve &amp; Multi-Year Horizon Calculators (Autoscaling · Performance · Chaos · Capacity)
                    </span>
                    <p className="text-xs text-[#5C6B80]">
                      Inspect 1-hour VM boot-lag SLA breach curves, multi-month expenditure horizons, and diurnal burst graphs alongside Phase 5 live simulation.
                    </p>
                  </div>
                  <EpistemicBadge source="simulated" />
                </summary>

                <div className="pt-4 border-t border-[#EEF2F7] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex flex-wrap gap-1.5 bg-[#EEF2F7] p-1 rounded-full border border-[#E3E8EE]">
                      {(
                        [
                          ['autoscaling', '1. Autoscaling (1h Delay)'],
                          ['performance', '2. Performance'],
                          ['workload', '3. Workload Stress'],
                          ['failure', '4. Failure Chaos'],
                          ['capacity', '5. Capacity Planning'],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          onClick={() => setSimTab(id)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                            simTab === id
                              ? 'bg-[#0B0C14] text-white'
                              : 'text-[#425466] hover:text-[#0A2540]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

              {simTab === 'autoscaling' && (
                <div className="space-y-5">
                  <div className="cw-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs items-end">
                    <div>
                      <label className="block font-semibold text-[#0A2540] mb-1">
                        Instance Tier
                      </label>
                      <select
                        value={architecture.autoscaling.instanceTier}
                        onChange={(e) =>
                          updateAutoscalingPolicy({
                            instanceTier: e.target.value as InstanceSizeTier,
                          })
                        }
                        className="w-full px-3 py-1.5 border rounded-xl"
                      >
                        <option value="small">IaaS Small (₹4/hr · 120 RPS)</option>
                        <option value="medium">IaaS Medium (₹8/hr · 280 RPS)</option>
                        <option value="large">IaaS Large (₹16/hr · 620 RPS)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#0A2540] mb-1">
                        Target Utilization ({architecture.autoscaling.targetUtilizationPct}%)
                      </label>
                      <input
                        type="range"
                        min={45}
                        max={90}
                        value={architecture.autoscaling.targetUtilizationPct}
                        onChange={(e) =>
                          updateAutoscalingPolicy({
                            targetUtilizationPct: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#2459C9]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#0A2540] mb-1">
                        Provisioning Delay (Hours)
                      </label>
                      <select
                        value={architecture.autoscaling.scaleUpDelayHours}
                        onChange={(e) =>
                          updateAutoscalingPolicy({
                            scaleUpDelayHours: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-1.5 border rounded-xl"
                      >
                        <option value={0}>0 Hours (Pre-warmed Instant)</option>
                        <option value={1}>1 Hour (Official Benchmark)</option>
                        <option value={2}>2 Hours (Cold Image Build)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#0A2540] mb-1">
                        Min / Max Instances
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={1}
                          max={32}
                          value={architecture.autoscaling.minInstances}
                          onChange={(e) =>
                            updateAutoscalingPolicy({
                              minInstances: Math.max(1, Number(e.target.value)),
                            })
                          }
                          className="w-1/2 px-2.5 py-1.5 border rounded-xl font-mono"
                        />
                        <input
                          type="number"
                          min={1}
                          max={64}
                          value={architecture.autoscaling.maxInstances}
                          onChange={(e) =>
                            updateAutoscalingPolicy({
                              maxInstances: Math.max(1, Number(e.target.value)),
                            })
                          }
                          className="w-1/2 px-2.5 py-1.5 border rounded-xl font-mono"
                        />
                      </div>
                    </div>
                    <button
                      onClick={resetAutoscalingToHackathonDefaults}
                      className="cw-btn-secondary py-2 px-3 font-semibold"
                    >
                      Reset 70% / 1h Defaults
                    </button>
                  </div>

                  <div className="cw-card p-6">
                    <h3 className="text-sm font-semibold font-display text-[#0A2540] mb-4">
                      24-Hour Traffic vs Available Capacity (Reflecting {architecture.autoscaling.scaleUpDelayHours}h Scale-Up Delay)
                    </h3>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={autoscalingSim.steps}>
                          <CartesianGrid {...CHART_GRID_PROPS} />
                          <XAxis dataKey="label" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                          <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                          <Tooltip content={<CloudWiseChartTooltip />} />
                          <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                          <Area
                            type="monotone"
                            dataKey="availableRawCapacityRps"
                            name="Available Max Capacity (RPS)"
                            stroke="#059669"
                            fill="#D3F6EE"
                            fillOpacity={0.5}
                          />
                          <Area
                            type="monotone"
                            dataKey="trafficRps"
                            name="Incoming Traffic (RPS)"
                            stroke="#2459C9"
                            fill="#CFE8FF"
                            fillOpacity={0.65}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {simTab === 'performance' && (
                <div className="cw-card p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold font-display text-[#0A2540]">
                        Simulated Resource Saturation &amp; Response Latency
                      </h3>
                      <p className="text-xs text-[#5C6B80]">
                        Estimated queuing-model projections—explicitly labeled as simulated, not live APM measurements.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-semibold">Load Multiplier: {perfMultiplier.toFixed(1)}×</span>
                      <input
                        type="range"
                        min={0.5}
                        max={3.0}
                        step={0.1}
                        value={perfMultiplier}
                        onChange={(e) => setPerfMultiplier(Number(e.target.value))}
                        className="accent-[#2459C9]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
                    <MetricCard label="Simulated CPU" value={`${perfSim.cpuUtilizationPct}%`} subtext="Compute pool" />
                    <MetricCard label="Simulated RAM" value={`${perfSim.memoryUtilizationPct}%`} subtext="Heap + buffers" />
                    <MetricCard label="Database Load" value={`${perfSim.dbLoadPct}%`} subtext="Connection pool" />
                    <MetricCard label="Est. p95 Latency" value={`${perfSim.estimatedP95LatencyMs} ms`} subtext="Simulated queueing" />
                    <MetricCard label="Bottleneck" value={perfSim.bottleneckComponent} subtext={`Max ${perfSim.maxSustainableRps} RPS`} />
                  </div>
                </div>
              )}

              {simTab === 'workload' && (
                <div className="cw-card p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold font-display text-[#0A2540]">
                        Diurnal Workload Surge &amp; Flash-Burst Envelope
                      </h3>
                      <p className="text-xs text-[#5C6B80]">
                        Overlay a +{workloadBurstPct}% synthetic burst onto your 24-hour request distribution.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-semibold">Burst +{workloadBurstPct}%</span>
                      <input
                        type="range"
                        min={0}
                        max={300}
                        step={25}
                        value={workloadBurstPct}
                        onChange={(e) => setWorkloadBurstPct(Number(e.target.value))}
                        className="accent-[#2459C9]"
                      />
                    </div>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={workloadBurstCurve}>
                        <CartesianGrid {...CHART_GRID_PROPS} />
                        <XAxis dataKey="hour" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                        <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                        <Tooltip content={<CloudWiseChartTooltip />} />
                        <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                        <Area type="monotone" dataKey="stressed" name="Burst Traffic (RPS)" stroke="#D95D39" fill="#FFE8E2" />
                        <Area type="monotone" dataKey="baseline" name="Baseline Traffic (RPS)" stroke="#2459C9" fill="#EAF4FF" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {simTab === 'failure' && (
                <div className="cw-card p-6 space-y-5">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ['traffic-spike-300', '300% Sudden Traffic Spike'],
                        ['instance-crash', 'Compute Instance Failure'],
                        ['db-overload', 'Database Connection Overload'],
                        ['network-partition', 'AZ Network Interruption'],
                        ['storage-full', 'Storage Volume Exhaustion'],
                        ['regional-outage', 'Regional Service Disruption'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        onClick={() => setFailureType(id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                          failureType === id
                            ? 'bg-[#0B0C14] text-white border-[#0B0C14]'
                            : 'bg-white text-[#425466] border-[#E3E8EE]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="cw-surface-subtle p-4 space-y-1">
                      <div className="font-mono text-[10px] text-[#5C6B80]">AVAILABILITY IMPACT</div>
                      <div className="text-xl font-semibold font-display text-rose-600">
                        {failureSim.projectedAvailabilityPct}%
                      </div>
                      <div className="text-[#425466]">Severity: {failureSim.severity}</div>
                    </div>
                    <div className="cw-surface-subtle p-4 space-y-1">
                      <div className="font-mono text-[10px] text-[#5C6B80]">CAPACITY LOSS</div>
                      <div className="text-xl font-semibold font-display text-[#0A2540]">
                        -{failureSim.capacityLossPct}%
                      </div>
                      <div className="text-[#425466]">Est. RTO: {failureSim.estimatedRtoMinutes} min</div>
                    </div>
                    <div className="cw-surface-subtle p-4 space-y-1">
                      <div className="font-mono text-[10px] text-[#5C6B80]">AFFECTED TIERS</div>
                      <div className="font-semibold text-[#0A2540]">
                        {failureSim.affectedServices.join(', ')}
                      </div>
                      <div className="text-[#425466]">{failureSim.impactSummary}</div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="font-semibold text-[#0A2540]">Deterministic Recovery Actions:</div>
                    <ul className="list-disc pl-5 space-y-1 text-[#425466]">
                      {failureSim.recoveryRecommendations.map((rec, i) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {simTab === 'capacity' && (
                <div className="space-y-5">
                  <div className="cw-card p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-[#0A2540]">
                        Monthly Compound Traffic Growth: {growthPct}%/mo
                      </span>
                      <input
                        type="range"
                        min={2}
                        max={25}
                        value={growthPct}
                        onChange={(e) => setGrowthPct(Number(e.target.value))}
                        className="accent-[#2459C9]"
                      />
                    </div>
                    <div className="inline-flex rounded-full bg-[#EEF2F7] p-0.5 border border-[#E3E8EE]">
                      {([12, 24] as const).map((h) => (
                        <button
                          key={h}
                          onClick={() => setHorizonMonths(h)}
                          className={`px-3.5 py-1 rounded-full font-semibold ${
                            horizonMonths === h ? 'bg-[#0B0C14] text-white' : 'text-[#5C6B80]'
                          }`}
                        >
                          {h} Months
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <MetricCard
                      label={`Month ${horizonMonths} Peak RPS`}
                      value={`${capacitySim.finalMonthPeakRps.toLocaleString('en-IN')} RPS`}
                      subtext={`${capacitySim.finalMonthUsers.toLocaleString('en-IN')} projected users`}
                    />
                    <MetricCard
                      label="Nodes Required at Horizon"
                      value={`${capacitySim.finalMonthInstances} Nodes`}
                      subtext={`Current max policy: ${architecture.autoscaling.maxInstances}`}
                    />
                    <MetricCard
                      label="Policy Ceiling Saturation"
                      value={
                        capacitySim.saturationMonth
                          ? `Month ${capacitySim.saturationMonth}`
                          : 'Within Headroom'
                      }
                      subtext="When required > maxInstances"
                    />
                    <MetricCard
                      label="Cumulative Reserved Savings"
                      value={formatINR(capacitySim.cumulativeReservedSavingsINR)}
                      subtext={`Over ${horizonMonths}-month horizon`}
                    />
                  </div>

                  <div className="cw-card p-6">
                    <h3 className="text-sm font-semibold font-display text-[#0A2540] mb-4">
                      {horizonMonths}-Month Expenditure Trajectory: Pure On-Demand vs Reserved Hybrid
                    </h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={capacitySim.points}>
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
                            name="Pure On-Demand Spend"
                            stroke="#8CA2C0"
                            strokeWidth={2.2}
                            dot={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="reservedHybridMonthlyINR"
                            name="Reserved + Burst Hybrid"
                            stroke="#2459C9"
                            strokeWidth={2.6}
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}
                </div>
              </details>
            </div>
          )}

          {/* =================================================================
              PHASE 4: EDITABLE CANONICAL INFRASTRUCTURE BLUEPRINT (IRM)
             ================================================================= */}
          {activeTab === 'results' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 cw-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold font-display text-[#0A2540]">
                      Phase 4 · Canonical Infrastructure Resource Model (IRM) Blueprint
                    </h2>
                    <StatusPill status={`${archRec.confidencePct}% Deterministic Fit`} tone="emerald" />
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="cw-surface-subtle p-3.5">
                      <div className="font-mono text-[10px] text-[#5C6B80]">COMPUTE SIZING</div>
                      <div className="font-semibold text-[#0A2540] mt-0.5">
                        {archRec.recommendedComputeSummary}
                      </div>
                    </div>
                    <div className="cw-surface-subtle p-3.5">
                      <div className="font-mono text-[10px] text-[#5C6B80]">DATABASE TIER</div>
                      <div className="font-semibold text-[#0A2540] mt-0.5">
                        {archRec.recommendedDatabase}
                      </div>
                    </div>
                    <div className="cw-surface-subtle p-3.5">
                      <div className="font-mono text-[10px] text-[#5C6B80]">STORAGE &amp; BACKUP</div>
                      <div className="font-semibold text-[#0A2540] mt-0.5">
                        {archRec.recommendedStorage}
                      </div>
                    </div>
                    <div className="cw-surface-subtle p-3.5">
                      <div className="font-mono text-[10px] text-[#5C6B80]">SCALING POLICY</div>
                      <div className="font-semibold text-[#0A2540] mt-0.5">
                        {archRec.scalingSummary}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Canonical IRM Feature Toggles */}
                  <div className="p-3.5 rounded-xl bg-[#F6F9FC] border border-[#E3E8EE] space-y-3 text-xs">
                    <div className="font-mono text-[10.5px] font-semibold text-[#2459C9]">
                      CUSTOMIZE CANONICAL IRM BEFORE PHASE 5 SIMULATION
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={architecture.cdnEnabled}
                          onChange={(e) => updateArchitectureMeta({ cdnEnabled: e.target.checked })}
                        />
                        Edge CDN
                      </label>
                      <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={architecture.cacheEnabled}
                          onChange={(e) => updateArchitectureMeta({ cacheEnabled: e.target.checked })}
                        />
                        Redis Cache
                      </label>
                      <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={architecture.multiAz}
                          onChange={(e) => updateArchitectureMeta({ multiAz: e.target.checked })}
                        />
                        Multi-AZ HA
                      </label>
                      <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={architecture.wafEnabled}
                          onChange={(e) => updateArchitectureMeta({ wafEnabled: e.target.checked })}
                        />
                        Managed WAF
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <select
                        value={newNodeCat}
                        onChange={(e) =>
                          setNewNodeCat(
                            e.target.value as 'cache' | 'cdn' | 'load-balancer' | 'database' | 'compute'
                          )
                        }
                        className="px-2.5 py-1.5 border rounded-lg bg-white font-semibold"
                      >
                        <option value="cache">Cache Node</option>
                        <option value="cdn">Edge CDN</option>
                        <option value="load-balancer">Load Balancer</option>
                        <option value="database">Read Replica DB</option>
                        <option value="compute">Compute Pool</option>
                      </select>
                      <input
                        value={newNodeName}
                        onChange={(e) => setNewNodeName(e.target.value)}
                        placeholder="Add IRM component (e.g., Redis Session Cluster)"
                        className="flex-1 min-w-[180px] px-3 py-1.5 border rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const label = newNodeName.trim() || `Custom ${newNodeCat.toUpperCase()} Tier`;
                          addArchitectureNode(newNodeCat, label);
                          setNewNodeName('');
                        }}
                        className="cw-btn-secondary px-3 py-1.5 font-semibold"
                      >
                        + Add IRM Node
                      </button>
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-xs text-[#425466] list-disc pl-5">
                    {archRec.serviceModelRationale.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                    {archRec.deploymentModelRationale.map((r, i) => (
                      <li key={`d-${i}`}>{r}</li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-[#EEF2F7] flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => switchTab('simulate')}
                      className="cw-btn-cobalt px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <span>Proceed to Phase 5: Live Simulation &amp; Multi-Cloud Lab</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={handleExportMarkdownReport}
                      className="cw-btn-secondary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Export Markdown Spec
                    </button>
                  </div>
                </div>

                {/* Editable Canonical IRM Topology Nodes */}
                <div className="lg:col-span-5 ut-dark-cosmos rounded-[24px] p-6 text-white flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#7DB8FF]">
                      CANONICAL IRM TOPOLOGY ({architecture.resources.length} NODES)
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-mono">
                      Editable IRM v1.0.0
                    </span>
                  </div>
                  <div className="space-y-2 text-xs max-h-[380px] overflow-y-auto pr-1">
                    {architecture.resources.map((res) => (
                      <div
                        key={res.id}
                        className="rounded-xl bg-white/[0.07] border border-white/[0.12] px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-white">{res.name}</div>
                          <div className="text-[10.5px] font-mono text-[#9CC7FF]">
                            {res.category.toUpperCase()} · {res.replicas}× replica(s)
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-[#6EE7B7]">
                            {res.monthlyCostINR > 0 ? `${formatINR(res.monthlyCostINR)}/mo` : 'Edge'}
                          </span>
                          {architecture.resources.length > 3 && (
                            <button
                              type="button"
                              onClick={() => removeResourceNode(res.id)}
                              className="text-rose-300 hover:text-rose-200 p-1"
                              title="Remove IRM node"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#C8D8F0]">
                    Phase 5 Simulation &amp; Multi-Cloud Comparison automatically inherits this Canonical IRM configuration as Configuration A (Baseline).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              PHASE 6: FINAL COMBINED REPORT EXPORT & SAVED SCENARIOS
             ================================================================= */}
          {activeTab === 'scenarios' && (
            <div className="space-y-6">
              {/* Combined Phase 1-6 Report Export Card */}
              <div className="cw-card p-6 space-y-4 border-[#CFE8FF] bg-gradient-to-r from-[#F8FBFF] to-white">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono font-semibold text-[#2459C9]">
                      PHASE 6 · UNIFIED INFRASTRUCTURE, COST, MULTI-CLOUD &amp; SIMULATION REPORT
                    </div>
                    <h2 className="text-base font-semibold font-display text-[#0A2540]">
                      Export Combined Assessment Report (PDF, JSON &amp; Markdown)
                    </h2>
                    <p className="text-xs text-[#5C6B80]">
                      Consolidates Website Intelligence findings, Canonical IRM architecture, deterministic cost breakdowns, side-by-side multi-cloud comparisons, simulation telemetry ({latestSimJob?.jobId ?? 'Baseline'}), bottleneck diagnostics, and Qwen AI recommendations.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid="phase6-export-pdf-btn"
                      disabled={combinedExportBusy}
                      onClick={async () => {
                        setCombinedExportBusy(true);
                        try {
                          await simulationEngineApi.downloadCombinedPdf(
                            {
                              jobId: activeJobId ?? latestSimJob?.jobId,
                              simulationJob: latestSimJob ?? undefined,
                              multiCloudComparison: latestMultiCloud ?? undefined,
                            },
                            false
                          );
                        } finally {
                          setCombinedExportBusy(false);
                        }
                      }}
                      className="cw-btn-cobalt px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Download Combined PDF
                    </button>
                    <button
                      type="button"
                      data-testid="phase6-export-json-btn"
                      disabled={combinedExportBusy}
                      onClick={async () => {
                        setCombinedExportBusy(true);
                        try {
                          await simulationEngineApi.downloadCombinedJson(
                            {
                              jobId: activeJobId ?? latestSimJob?.jobId,
                              simulationJob: latestSimJob ?? undefined,
                              multiCloudComparison: latestMultiCloud ?? undefined,
                            },
                            false
                          );
                        } finally {
                          setCombinedExportBusy(false);
                        }
                      }}
                      className="cw-btn-secondary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" /> Export Combined JSON
                    </button>
                    <button
                      type="button"
                      onClick={handleExportMarkdownReport}
                      className="cw-btn-secondary px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Export .md
                    </button>
                  </div>
                </div>
              </div>
              <div className="cw-card p-5 flex flex-wrap items-center gap-3">
                <input
                  value={scenarioTitle}
                  onChange={(e) => setScenarioTitle(e.target.value)}
                  placeholder={`Scenario title (e.g., ${workload.appName} — Peak Surge Eval)`}
                  className="flex-1 min-w-[240px] px-3.5 py-2 text-xs border rounded-full"
                />
                <button
                  onClick={handleSaveAnonymousScenario}
                  className="cw-btn-cobalt px-5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" /> Save Scenario to Database
                </button>
              </div>

              {dbLoading ? (
                <div className="cw-card p-8 text-center text-xs text-[#5C6B80]">
                  Loading your private scenarios from MEGHASTRA database...
                </div>
              ) : dbScenarios.length === 0 ? (
                <div className="cw-card p-8 text-center space-y-2">
                  <div className="text-sm font-semibold text-[#0A2540]">
                    No anonymous scenarios saved in this browser session yet
                  </div>
                  <p className="text-xs text-[#5C6B80]">
                    Save your current calculation above to compare configurations, generate revocable share links, or transfer them into a MEGHASTRA account.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {dbScenarios.map((sc) => (
                      <div key={sc.id} className="cw-card p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                              {sc.name}
                            </h3>
                            <p className="text-[11.5px] text-[#5C6B80]">{sc.description}</p>
                          </div>
                          <StatusPill
                            status={
                              sc.shareToken && !sc.shareRevoked
                                ? 'Share Link Active'
                                : 'Private to You'
                            }
                            tone={sc.shareToken && !sc.shareRevoked ? 'emerald' : 'slate'}
                          />
                        </div>

                        <div className="cw-surface-subtle p-3 flex items-center justify-between text-xs font-mono">
                          <span>
                            {sc.recommendedModel} · {sc.deploymentModel}
                          </span>
                          <strong className="text-[#2459C9]">
                            {formatINR(sc.estimatedMonthlyInr)}/mo
                          </strong>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => {
                                try {
                                  updateWorkload(JSON.parse(sc.workloadJson), true);
                                  switchTab('requirements');
                                } catch {
                                  // ignore
                                }
                              }}
                              className="cw-btn-primary px-3.5 py-1.5 font-semibold"
                            >
                              Load Inputs
                            </button>
                            <button
                              onClick={() => handleShareToggle(sc)}
                              className="cw-btn-secondary px-3 py-1.5 font-semibold inline-flex items-center gap-1"
                            >
                              {copiedShareId === sc.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#059669]" /> Copied URL!
                                </>
                              ) : (
                                <>
                                  <Link2 className="w-3.5 h-3.5 text-[#2459C9]" /> Share Link
                                </>
                              )}
                            </button>
                            {sc.shareToken && !sc.shareRevoked && (
                              <button
                                onClick={() => handleRevokeShare(sc.id)}
                                className="px-3 py-1.5 rounded-full border border-amber-200 bg-amber-50 text-amber-800 font-semibold inline-flex items-center gap-1"
                              >
                                <Link2Off className="w-3.5 h-3.5" /> Revoke
                              </button>
                            )}
                          </div>
                          <button
                            onClick={async () => {
                              await publicCalculatorApi.deleteScenario(sc.id);
                              await loadAnonymousScenarios();
                            }}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-full"
                            title="Delete scenario"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Side-by-Side Two-Scenario Comparison */}
                  {dbScenarios.length >= 2 && (
                    <div className="cw-card p-6 space-y-4">
                      <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                        Side-by-Side Saved Scenario Comparison
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <select
                          value={compareIds[0]}
                          onChange={(e) => setCompareIds([e.target.value, compareIds[1]])}
                          className="px-3 py-2 border rounded-xl font-semibold"
                        >
                          {dbScenarios.map((s) => (
                            <option key={s.id} value={s.id}>
                              Scenario A: {s.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={compareIds[1]}
                          onChange={(e) => setCompareIds([compareIds[0], e.target.value])}
                          className="px-3 py-2 border rounded-xl font-semibold"
                        >
                          {dbScenarios.map((s) => (
                            <option key={s.id} value={s.id}>
                              Scenario B: {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      {compScenarioA && compScenarioB && (
                        <div className="grid grid-cols-2 gap-4 text-xs cw-surface-subtle p-4">
                          <div>
                            <div className="font-semibold text-[#0A2540]">{compScenarioA.name}</div>
                            <div className="font-mono text-[#2459C9] mt-1">
                              {formatINR(compScenarioA.estimatedMonthlyInr)}/mo ·{' '}
                              {compScenarioA.recommendedModel} ({compScenarioA.deploymentModel})
                            </div>
                          </div>
                          <div>
                            <div className="font-semibold text-[#0A2540]">{compScenarioB.name}</div>
                            <div className="font-mono text-[#2459C9] mt-1">
                              {formatINR(compScenarioB.estimatedMonthlyInr)}/mo ·{' '}
                              {compScenarioB.recommendedModel} ({compScenarioB.deploymentModel})
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
            </>
          )}

          {/* =================================================================
              SECTION 2.F: MANDATORY SEAMLESS TRANSITION TO FULL PLATFORM
             ================================================================= */}
          <div className="rounded-[24px] ut-hero-sky p-6 sm:p-8 text-white relative overflow-hidden shadow-lg">
            <SoundFieldCanvas
              clear={0.62}
              step={15}
              speed={0.75}
              className="absolute inset-0 w-full h-full opacity-85"
            />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#9CC7FF]">
                  SEAMLESS WORKSPACE HANDOFF · ZERO DATA LOSS
                </div>
                <h2 className="text-xl sm:text-2xl font-semibold font-display !text-white">
                  Ready to take your infrastructure further?
                </h2>
                <p className="text-xs sm:text-sm text-[#E4F2FF]/90 leading-relaxed">
                  Save your architecture, manage deployments, monitor resources and unlock the complete MEGHASTRA intelligence platform.
                </p>
              </div>
              <button
                onClick={handleContinueToPlatform}
                className="px-6 py-3 rounded-full bg-white text-[#0A2540] text-xs sm:text-sm font-semibold shadow-md hover:bg-[#EAF4FF] transition-colors inline-flex items-center justify-center gap-2 shrink-0"
              >
                <span>Continue with MEGHASTRA Platform</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
