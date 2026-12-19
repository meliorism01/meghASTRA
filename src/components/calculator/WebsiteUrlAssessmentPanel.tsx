import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Calculator,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Download,
  FileText,
  Flame,
  Globe,
  Layers,
  Lock,
  Network,
  Play,
  Plus,
  RefreshCw,
  Scale,
  Server,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import {
  EpistemicBadge,
  MetricCard,
  NoticeBanner,
  StatusPill,
} from '@/components/common/UIPrimitives';
import {
  AdaptiveQuestionItem,
  FullWebsiteAuditDto,
  ModelRuntimeStatusDto,
  QuestionnaireResponseInput,
  ReverseIrmArchitectureDto,
  ReverseIrmNodeDto,
  WebsiteAuditStatusDto,
  WebsiteSimulationRecordDto,
  websiteIntelligenceApi,
} from '@/services/api/websiteIntelligenceApi';
import { useAuthStore } from '@/store/useAuthStore';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import {
  DeploymentModel,
  InfrastructureResource,
  ResourceCategory,
  ServiceModel,
  WorkloadConfig,
} from '@/types/infrastructure';
import { formatINR } from '@/utils/calculations';

const PIPELINE_STAGES = [
  { key: 'URL_VALIDATION', label: '1. URL & SSRF Validation', timingKey: 'urlValidationMs' },
  { key: 'WEBSITE_CRAWLING', label: '2. Bounded Website Crawling', timingKey: 'crawlingMs' },
  { key: 'TECHNOLOGY_DETECTION', label: '3. Technology Detection', timingKey: 'technologyDetectionMs' },
  { key: 'HOSTING_INTELLIGENCE', label: '4. DNS, CDN & TLS Analysis', timingKey: 'hostingIntelligenceMs' },
  { key: 'PERFORMANCE_ANALYSIS', label: '5. Socket Performance Probe', timingKey: 'performanceAnalysisMs' },
  { key: 'SECURITY_AUDIT', label: '6. Passive Security Audit', timingKey: 'securityAuditMs' },
  { key: 'EVIDENCE_NORMALIZATION', label: '7. Evidence Normalization', timingKey: 'evidenceNormalizationMs' },
  { key: 'AI_INTERPRETATION', label: '8. Local Qwen AI Interpretation', timingKey: 'initialAiMs' },
] as const;

const SIMULATION_PRESETS = [
  { id: 'normal', label: 'Normal (1x)', group: 'Traffic' },
  { id: 'traffic-5x', label: '5x Traffic', group: 'Traffic' },
  { id: 'traffic-10x', label: '10x Traffic', group: 'Traffic' },
  { id: 'traffic-20x', label: '20x Surge', group: 'Traffic' },
  { id: 'exam-day-spike', label: 'Exam-Day Spike (8x + 1h Lag)', group: 'Academic' },
  { id: 'autoscaling', label: '24h Autoscaling', group: 'Scaling' },
  { id: 'database-failure', label: 'DB Overload / Failure', group: 'Chaos' },
  { id: 'az-failure', label: 'AZ Outage', group: 'Chaos' },
  { id: 'storage-growth', label: '24m Storage Growth', group: 'Capacity' },
] as const;

interface WebsiteUrlAssessmentPanelProps {
  initialAuditId?: string | null;
  onAuditIdChange?: (auditId: string | null) => void;
  onSyncToManualTab?: (targetTab: 'requirements' | 'models' | 'costs' | 'simulate') => void;
}

export function WebsiteUrlAssessmentPanel({
  initialAuditId,
  onAuditIdChange,
  onSyncToManualTab,
}: WebsiteUrlAssessmentPanelProps) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { updateWorkload, updateArchitectureMeta, updateAutoscalingPolicy } =
    useCloudWiseStore();

  // In /calculator public workflow, use public X-Anonymous-Owner-Key endpoints unless user is authenticated AND owns org audits
  const useAuthEndpoints = false;

  const [urlInput, setUrlInput] = useState('https://erp.abes.ac.in');
  const [maxPages, setMaxPages] = useState(3);
  const [submittingUrl, setSubmittingUrl] = useState(false);
  const [submittingAnswers, setSubmittingAnswers] = useState(false);
  const [retryingAi, setRetryingAi] = useState(false);
  const [updatingIrm, setUpdatingIrm] = useState(false);
  const [runningSimPreset, setRunningSimPreset] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [showHcl, setShowHcl] = useState(false);
  const [newNodeName, setNewNodeName] = useState('');
  const [newNodeCategory, setNewNodeCategory] = useState<ResourceCategory>('cache');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [evidenceFilter, setEvidenceFilter] = useState<string>('ALL');

  const [modelStatus, setModelStatus] = useState<ModelRuntimeStatusDto | null>(null);
  const [auditHistory, setAuditHistory] = useState<WebsiteAuditStatusDto[]>([]);
  const [currentAudit, setCurrentAudit] = useState<FullWebsiteAuditDto | null>(null);
  const [answerState, setAnswerState] = useState<
    Record<string, { value: string; unknown: boolean }>
  >({});
  const [activeSimResult, setActiveSimResult] = useState<WebsiteSimulationRecordDto | null>(
    null
  );

  const hydrateQuestionnaireDraft = useCallback((audit: FullWebsiteAuditDto) => {
    const q = audit.questionnaire;
    if (!q) return;
    const savedMap = new Map<string, QuestionnaireResponseInput>();
    for (const s of q.savedResponses || []) {
      savedMap.set(s.id, s);
    }
    const next: Record<string, { value: string; unknown: boolean }> = {};
    for (const item of q.questions || []) {
      const prev = savedMap.get(item.id);
      if (prev) {
        next[item.id] = {
          value: prev.value != null ? String(prev.value) : '',
          unknown: Boolean(prev.unknown),
        };
      } else {
        next[item.id] = {
          value:
            item.inputType === 'select' && item.options.length > 0
              ? item.options[0]
              : item.placeholder || '',
          unknown: false,
        };
      }
    }
    setAnswerState(next);
  }, []);

  const syncAuditIntoCalculatorStore = useCallback(
    (audit: FullWebsiteAuditDto, notify = false) => {
      const wp = (audit.workloadProfile || audit.report?.workloadProfile) as
        | Record<string, unknown>
        | undefined;
      const irm = (audit.reverseIrm || audit.report?.reverseIrm) as
        | ReverseIrmArchitectureDto
        | undefined;

      if (wp && wp.trafficKnown === true) {
        const patch: Partial<WorkloadConfig> = {
          appName: String(wp.appName || audit.hostname || 'Website Workload'),
          templateId: (wp.templateId as WorkloadConfig['templateId']) || 'custom',
          appType: (wp.appType as WorkloadConfig['appType']) || 'Web Application',
          appCategory: (wp.appCategory as WorkloadConfig['appCategory']) || 'General',
          description: String(wp.description || ''),
          expectedUsers: Math.max(1, Number(wp.expectedUsers || 1000)),
          concurrentUsers: Math.max(1, Number(wp.concurrentUsers || 150)),
          peakRps: Math.max(1, Number(wp.peakRps || 60)),
          storageGB: Math.max(10, Number(wp.storageGB || 250)),
          monthlyDataTransferGB: Math.max(10, Number(wp.monthlyDataTransferGB || 200)),
          osControlRequired: Boolean(wp.osControlRequired),
          strictDataResidency: Boolean(wp.strictDataResidency),
          dataResidencyRegion: String(wp.dataResidencyRegion || 'ap-south-1 (Mumbai)'),
          monthlyBudgetINR: Math.max(5000, Number(wp.monthlyBudgetINR || 45000)),
          availabilityTargetPct: Number(wp.availabilityTargetPct || 99.95),
          maxLatencyMs: Number(wp.maxLatencyMs || 160),
          hourlyTrafficRps: Array.isArray(wp.hourlyTrafficRps)
            ? (wp.hourlyTrafficRps as number[])
            : undefined,
        };
        updateWorkload(patch, true);
      }

      if (irm) {
        updateArchitectureMeta({
          serviceModel: irm.serviceModel as ServiceModel,
          deploymentModel: irm.deploymentModel as DeploymentModel,
          primaryRegion: irm.primaryRegion,
          multiAz: irm.multiAz,
          cdnEnabled: irm.cdnEnabled,
          wafEnabled: irm.wafEnabled,
          cacheEnabled: irm.cacheEnabled,
          automatedBackups: irm.automatedBackups,
          monitoringEnabled: irm.monitoringEnabled,
        });
        if (irm.autoscaling) {
          updateAutoscalingPolicy({
            enabled: irm.autoscaling.enabled,
            minInstances: irm.autoscaling.minInstances,
            maxInstances: irm.autoscaling.maxInstances,
            targetUtilizationPct: irm.autoscaling.targetUtilizationPct,
            scaleUpDelayHours: irm.autoscaling.scaleUpDelayHours,
            instanceTier: irm.autoscaling.instanceTier,
            predictivePrewarm: irm.autoscaling.predictivePrewarm,
          });
        }
        // Also hydrate resources directly if available
        if (Array.isArray(irm.resources) && irm.resources.length > 0) {
          useCloudWiseStore.setState((s) => ({
            architecture: {
              ...s.architecture,
              version: irm.version || s.architecture.version,
              updatedAt: irm.updatedAt || new Date().toISOString(),
              resources: irm.resources as unknown as InfrastructureResource[],
            },
          }));
        }
      }

      if (notify) {
        setSyncNotice(
          `Synced "${audit.hostname || audit.targetUrl}" workload, reverse IRM (${
            irm?.resources?.length ?? 0
          } nodes), and traffic profile into Calculator & Simulator tabs.`
        );
        setTimeout(() => setSyncNotice(null), 4500);
      }
    },
    [updateWorkload, updateArchitectureMeta, updateAutoscalingPolicy]
  );

  const refreshMeta = useCallback(async () => {
    try {
      const [mStatus, history] = await Promise.all([
        websiteIntelligenceApi.getModelStatus(useAuthEndpoints),
        websiteIntelligenceApi.listAudits(useAuthEndpoints),
      ]);
      setModelStatus(mStatus);
      setAuditHistory(history);
    } catch {
      // ignore initial meta load error
    }
  }, [useAuthEndpoints]);

  const loadAuditById = useCallback(
    async (id: string, syncStore = true) => {
      try {
        setErrorBanner(null);
        const full = await websiteIntelligenceApi.getAudit(id, useAuthEndpoints);
        setCurrentAudit(full);
        setUrlInput(full.targetUrl || urlInput);
        onAuditIdChange?.(full.auditId);
        hydrateQuestionnaireDraft(full);
        if (full.simulations && full.simulations.length > 0) {
          setActiveSimResult(full.simulations[0]);
        }
        if (syncStore && full.report) {
          syncAuditIntoCalculatorStore(full, false);
        }
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : 'Unable to retrieve saved website assessment.'
        );
      }
    },
    [
      useAuthEndpoints,
      urlInput,
      onAuditIdChange,
      hydrateQuestionnaireDraft,
      syncAuditIntoCalculatorStore,
    ]
  );

  useEffect(() => {
    void refreshMeta();
  }, [refreshMeta]);

  useEffect(() => {
    if (initialAuditId && (!currentAudit || currentAudit.auditId !== initialAuditId)) {
      void loadAuditById(initialAuditId, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAuditId]);

  // Poll live backend stage transitions while crawling or running Initial Qwen AI
  useEffect(() => {
    if (!currentAudit) return;
    const terminal = new Set([
      'AWAITING_QUESTIONNAIRE',
      'REPORT_READY',
      'FAILED_CRAWL',
      'FAILED_AI',
    ]);
    if (terminal.has(currentAudit.status)) return;

    const timer = setInterval(async () => {
      try {
        const updated = await websiteIntelligenceApi.getAudit(
          currentAudit.auditId,
          useAuthEndpoints
        );
        setCurrentAudit(updated);
        if (updated.questionnaire && Object.keys(answerState).length === 0) {
          hydrateQuestionnaireDraft(updated);
        }
        if (
          updated.status === 'AWAITING_QUESTIONNAIRE' ||
          updated.status === 'REPORT_READY'
        ) {
          void refreshMeta();
        }
      } catch {
        // retry next tick
      }
    }, 1250);
    return () => clearInterval(timer);
  }, [currentAudit, useAuthEndpoints, answerState, hydrateQuestionnaireDraft, refreshMeta]);

  const handleStartAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setErrorBanner(null);
    setSubmittingUrl(true);
    setActiveSimResult(null);
    setAnswerState({});
    try {
      const created = await websiteIntelligenceApi.startAudit(
        urlInput.trim(),
        maxPages,
        useAuthEndpoints
      );
      onAuditIdChange?.(created.auditId);
      await loadAuditById(created.auditId, false);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'URL validation or crawl initiation failed.'
      );
    } finally {
      setSubmittingUrl(false);
    }
  };

  const handleRetryAi = async () => {
    if (!currentAudit) return;
    setRetryingAi(true);
    setErrorBanner(null);
    try {
      const refreshed = await websiteIntelligenceApi.retryAiAnalysis(
        currentAudit.auditId,
        useAuthEndpoints
      );
      setCurrentAudit(refreshed);
      hydrateQuestionnaireDraft(refreshed);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'AI retry failed.');
    } finally {
      setRetryingAi(false);
    }
  };

  const handleSubmitQuestionnaire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAudit?.questionnaire) return;
    setSubmittingAnswers(true);
    setErrorBanner(null);
    try {
      const payload: QuestionnaireResponseInput[] =
        currentAudit.questionnaire.questions.map((q: AdaptiveQuestionItem) => {
          const entry = answerState[q.id] || { value: '', unknown: true };
          const isUnknown = entry.unknown || String(entry.value).trim() === '';
          return {
            id: q.id,
            value: isUnknown ? null : entry.value,
            unknown: isUnknown,
          };
        });
      await websiteIntelligenceApi.submitQuestionnaire(
        currentAudit.auditId,
        payload,
        useAuthEndpoints
      );
      const refreshed = await websiteIntelligenceApi.getAudit(
        currentAudit.auditId,
        useAuthEndpoints
      );
      setCurrentAudit(refreshed);
      if (refreshed.simulations && refreshed.simulations.length > 0) {
        setActiveSimResult(refreshed.simulations[0]);
      }
      syncAuditIntoCalculatorStore(refreshed, true);
      void refreshMeta();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to generate final infrastructure assessment.'
      );
    } finally {
      setSubmittingAnswers(false);
    }
  };

  const handleIrmPatch = async (patch: Record<string, unknown>) => {
    if (!currentAudit) return;
    setUpdatingIrm(true);
    setErrorBanner(null);
    try {
      const updatedIrm = await websiteIntelligenceApi.updateReverseArchitecture(
        currentAudit.auditId,
        patch,
        useAuthEndpoints
      );
      const nextAudit: FullWebsiteAuditDto = {
        ...currentAudit,
        reverseIrm: updatedIrm,
        report: currentAudit.report
          ? { ...currentAudit.report, reverseIrm: updatedIrm }
          : undefined,
      };
      setCurrentAudit(nextAudit);
      syncAuditIntoCalculatorStore(nextAudit, false);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to update reverse IRM.');
    } finally {
      setUpdatingIrm(false);
    }
  };

  const handleAddCustomIrmNode = async () => {
    const irm = currentAudit?.reverseIrm || currentAudit?.report?.reverseIrm;
    if (!currentAudit || !irm || !newNodeName.trim()) return;
    const id = `irm-${newNodeCategory}-${Date.now().toString().slice(-4)}`;
    const newNode: ReverseIrmNodeDto = {
      id,
      name: newNodeName.trim(),
      resourceId: id,
      category: newNodeCategory,
      provider: irm.primaryProvider || 'aws',
      region: irm.primaryRegion,
      projectId: 'public-calc-irm',
      workspaceId: 'public-workspace',
      environment: 'simulation',
      serviceModel: irm.serviceModel,
      tier: 'small',
      replicas: 1,
      vcpu: 2,
      memoryGB: 4,
      storageGB: 40,
      capacityRps: 300,
      status: 'simulated',
      health: 'simulated',
      utilizationPct: 45,
      monthlyCostINR: 1440,
      dependencies: [],
      position: { x: 640, y: 390 },
      reason: `Added interactively by user during Website Intelligence architecture review.`,
      config: { replicas: 1, customAdded: true },
      isSimulated: true,
    };
    setNewNodeName('');
    await handleIrmPatch({ resources: [...irm.resources, newNode] });
  };

  const handleRemoveIrmNode = async (nodeId: string) => {
    const irm = currentAudit?.reverseIrm || currentAudit?.report?.reverseIrm;
    if (!currentAudit || !irm) return;
    const filtered = irm.resources
      .filter((r) => r.id !== nodeId)
      .map((r) => ({
        ...r,
        dependencies: (r.dependencies || []).filter((d) => d !== nodeId),
      }));
    await handleIrmPatch({ resources: filtered });
  };

  const handleRunSimulationPreset = async (preset: string) => {
    if (!currentAudit) return;
    setRunningSimPreset(preset);
    setErrorBanner(null);
    try {
      const sim = await websiteIntelligenceApi.runAuditSimulation(
        currentAudit.auditId,
        { preset },
        useAuthEndpoints
      );
      setActiveSimResult(sim);
      const sims = await websiteIntelligenceApi.listAuditSimulations(
        currentAudit.auditId,
        useAuthEndpoints
      );
      setCurrentAudit((prev) => (prev ? { ...prev, simulations: sims } : prev));
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Simulation execution failed.');
    } finally {
      setRunningSimPreset(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!currentAudit) return;
    setDownloadingPdf(true);
    setErrorBanner(null);
    try {
      await websiteIntelligenceApi.downloadReportPdf(
        currentAudit.auditId,
        useAuthEndpoints
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'PDF report export failed.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const overview = (currentAudit?.findings?.overview || {}) as Record<string, unknown>;
  const hosting = (currentAudit?.findings?.hosting || {}) as Record<string, unknown>;
  const perf = (currentAudit?.findings?.performance || {}) as Record<string, unknown>;
  const sec = (currentAudit?.findings?.security || {}) as Record<string, unknown>;
  const technologies = currentAudit?.findings?.technologies || [];
  const reverseIrm = currentAudit?.reverseIrm || currentAudit?.report?.reverseIrm;
  const detCost = (currentAudit?.report?.deterministicCost || {}) as Record<string, unknown>;
  const costOptions = Array.isArray(detCost.options)
    ? (detCost.options as Array<Record<string, unknown>>)
    : [];
  const eightModels = Array.isArray(detCost.eightModelComparison)
    ? (detCost.eightModelComparison as Array<Record<string, unknown>>)
    : [];
  const managedSvc = (detCost.managedServicesBreakdown || {}) as Record<string, unknown>;

  const allEvidence =
    currentAudit?.report?.normalizedEvidence ||
    currentAudit?.findings?.normalizedEvidence ||
    [];
  const filteredEvidence = useMemo(
    () =>
      evidenceFilter === 'ALL'
        ? allEvidence
        : allEvidence.filter((e) => e.classification === evidenceFilter),
    [allEvidence, evidenceFilter]
  );

  const timingChartData = useMemo(
    () => [
      { stage: 'DNS', ms: Number(perf.dnsLookupMs || 0) },
      { stage: 'TCP', ms: Number(perf.tcpConnectMs || 0) },
      { stage: 'TLS', ms: Number(perf.tlsHandshakeMs || 0) },
      { stage: 'TTFB', ms: Number(perf.ttfbMs || 0) },
      { stage: 'Total', ms: Number(perf.totalResponseMs || 0) },
    ],
    [perf]
  );

  const isRunningPipeline =
    currentAudit &&
    ['QUEUED', 'CRAWLING', 'EVIDENCE_COLLECTED', 'RUNNING_INITIAL_AI'].includes(
      currentAudit.status
    );

  return (
    <div className="space-y-6">
      {errorBanner && (
        <NoticeBanner title="Website Intelligence Notice" tone="warning">
          {errorBanner}
        </NoticeBanner>
      )}
      {syncNotice && (
        <NoticeBanner title="Synchronized with Calculator & Simulators" tone="success">
          {syncNotice}
        </NoticeBanner>
      )}

      {/* =====================================================================
          STEP 1 & 2: URL SUBMISSION + MODEL HEALTH + PREVIOUS ASSESSMENTS
         ===================================================================== */}
      <div className="cw-card p-6 space-y-4 border-[1.5px] border-[#2459C9]/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#2459C9] font-semibold">
              Entry A · Live Website Intelligence Pipeline (No Account Required)
            </div>
            <h2 className="text-lg font-semibold font-display text-[#0A2540] mt-0.5">
              Analyze an Existing Website URL
            </h2>
            <p className="text-xs text-[#425466] mt-0.5">
              Enter your website URL. MEGHASTRA will inspect its publicly observable technology, infrastructure signals, performance and security posture before recommending cloud infrastructure.
            </p>
          </div>
          {modelStatus && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F6F9FC] border border-[#E3E8EE] text-[11px] font-mono">
              <Bot className="w-3.5 h-3.5 text-[#2459C9]" />
              <span className="font-semibold text-[#0A2540]">
                {modelStatus.activeModelId}
              </span>
              <StatusPill
                status={modelStatus.available ? `ONLINE (${modelStatus.probeLatencyMs}ms)` : 'OFFLINE'}
                tone={modelStatus.available ? 'emerald' : 'amber'}
              />
            </div>
          )}
        </div>

        <form onSubmit={handleStartAudit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8">
            <label className="block text-[11px] font-semibold text-[#0A2540] mb-1">
              Public Website URL (HTTP / HTTPS)
            </label>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://erp.abes.ac.in"
              className="w-full px-3.5 py-2.5 border border-[#CBD5E1] rounded-xl text-sm font-mono focus:outline-none focus:border-[#2459C9]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-[#0A2540] mb-1">
              Crawl Limit
            </label>
            <select
              value={maxPages}
              onChange={(e) => setMaxPages(Number(e.target.value))}
              className="w-full px-3 py-2.5 border border-[#CBD5E1] rounded-xl text-xs font-semibold bg-white"
            >
              <option value={1}>1 Page (Fast)</option>
              <option value={2}>2 Pages</option>
              <option value={3}>3 Pages (Max Public)</option>
            </select>
          </div>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={submittingUrl || Boolean(isRunningPipeline)}
              className="w-full py-2.5 px-4 cw-btn-cobalt text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {submittingUrl || isRunningPipeline ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Auditing...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Live Audit</span>
                </>
              )}
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#5C6B80] font-semibold">Quick Test Targets:</span>
            {[
              { label: 'ABES ERP (ASP.NET)', url: 'https://erp.abes.ac.in' },
              { label: 'Example.com (Static)', url: 'https://example.com' },
              { label: 'React.dev (Dynamic SPA)', url: 'https://react.dev' },
              { label: 'Books to Scrape (Catalog)', url: 'https://books.toscrape.com' },
              { label: 'Python.org (Content)', url: 'https://www.python.org' },
            ].map((sample) => (
              <button
                key={sample.url}
                type="button"
                onClick={() => setUrlInput(sample.url)}
                className="px-2.5 py-1 rounded-full bg-[#F6F9FC] hover:bg-[#EAF4FF] border border-[#E3E8EE] text-[#0A2540] font-medium transition-colors"
              >
                {sample.label}
              </button>
            ))}
          </div>
          <span className="text-[#5C6B80] font-mono">
            Passive HTTP/DNS/TLS inspection · SSRF &amp; IMDS blocked
          </span>
        </div>

        {auditHistory.length > 0 && (
          <div className="pt-3 border-t border-[#EEF2F7] flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-semibold text-[#425466]">
              Recent Saved Assessments:
            </span>
            {auditHistory.slice(0, 5).map((item) => (
              <button
                key={item.auditId}
                type="button"
                onClick={() => loadAuditById(item.auditId, true)}
                className={`px-3 py-1 rounded-full border text-[11px] font-mono transition-all ${
                  currentAudit?.auditId === item.auditId
                    ? 'bg-[#0A2540] text-white border-[#0A2540]'
                    : 'bg-white text-[#0A2540] border-[#E3E8EE] hover:bg-[#F6F9FC]'
                }`}
              >
                {item.hostname || item.targetUrl} · {item.status}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* =====================================================================
          STEP 3: LIVE PIPELINE PROGRESS
         ===================================================================== */}
      {currentAudit && (
        <div className="cw-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#2459C9]" />
              <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                Audit Pipeline Telemetry — <span className="font-mono">{currentAudit.auditId}</span>
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <StatusPill
                status={`${currentAudit.status} · ${currentAudit.currentStage}`}
                tone={
                  currentAudit.status === 'REPORT_READY' ||
                  currentAudit.status === 'AWAITING_QUESTIONNAIRE'
                    ? 'emerald'
                    : currentAudit.status.startsWith('FAILED')
                    ? 'rose'
                    : 'indigo'
                }
              />
              {currentAudit.status === 'FAILED_AI' && (
                <button
                  type="button"
                  onClick={handleRetryAi}
                  disabled={retryingAi}
                  className="cw-btn-secondary px-3 py-1 text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <RefreshCw className={`w-3 h-3 ${retryingAi ? 'animate-spin' : ''}`} />
                  Retry Qwen AI Only
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-[11px]">
            {PIPELINE_STAGES.map((st) => {
              const ms = currentAudit.stageTimingsMs?.[st.timingKey];
              const done =
                ms !== undefined ||
                currentAudit.status === 'AWAITING_QUESTIONNAIRE' ||
                currentAudit.status === 'REPORT_READY';
              const active = currentAudit.currentStage === st.key;
              return (
                <div
                  key={st.key}
                  className={`p-2.5 rounded-xl border ${
                    done
                      ? 'bg-[#ECFDF5]/60 border-[#A7F3D0]'
                      : active
                      ? 'bg-[#EAF4FF] border-[#2459C9]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0]'
                  }`}
                >
                  <div className="font-semibold text-[#0A2540] leading-tight">{st.label}</div>
                  <div className="font-mono text-[10px] text-[#5C6B80] mt-1">
                    {ms !== undefined ? `${Math.round(Number(ms))} ms` : active ? 'Running...' : 'Pending'}
                  </div>
                </div>
              );
            })}
          </div>
          {currentAudit.failureReason && (
            <div className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3 font-mono">
              {currentAudit.failureReason}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          STEP 4: EVIDENCE-BACKED INITIAL WEBSITE FINDINGS
         ===================================================================== */}
      {currentAudit?.findings && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <MetricCard
              label="Crawled Pages & Status"
              value={`${overview.pagesCrawled ?? currentAudit.findings.pages?.length ?? 1} page(s)`}
              subtext={`HTTP ${overview.entryStatusCode ?? 200} · ${overview.httpVersion ?? 'HTTP/1.1'}`}
              icon={<Globe className="w-4 h-4" />}
            />
            <MetricCard
              label="Observed Tech Stack"
              value={`${technologies.length} detected`}
              subtext={
                technologies.length > 0
                  ? technologies.map((t) => t.name).slice(0, 3).join(', ')
                  : 'Static / unexposed runtime'
              }
              icon={<Layers className="w-4 h-4" />}
            />
            <MetricCard
              label="Measured Socket TTFB"
              value={`${perf.ttfbMs ?? 0} ms`}
              subtext={`DNS ${perf.dnsLookupMs ?? 0}ms · TCP ${perf.tcpConnectMs ?? 0}ms · TLS ${perf.tlsHandshakeMs ?? '—'}ms`}
              icon={<Clock className="w-4 h-4" />}
            />
            <MetricCard
              label="Passive Security Hygiene"
              value={`${sec.passiveHeaderHygienePct ?? 0}%`}
              subtext={`TLS Valid: ${sec.tlsCertificateValid ? 'Yes' : 'No'} · CDN: ${
                hosting.cdnDetected ? String(hosting.cdnProvider) : 'None'
              }`}
              icon={<Shield className="w-4 h-4" />}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Observed Stack + DNS/TLS */}
            <div className="lg:col-span-7 cw-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                  Observed Technology Stack, DNS &amp; X.509 TLS Evidence
                </h3>
                <EpistemicBadge source="connected-api" />
              </div>

              {technologies.length === 0 ? (
                <p className="text-xs text-[#5C6B80] bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
                  No SPA hydration payload, CMS generator, or server runtime header was exposed publicly (classified as static HTML or reverse-proxied origin).
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {technologies.map((tech) => (
                    <div
                      key={tech.id}
                      className="p-3 rounded-xl border border-[#E3E8EE] bg-[#F8FBFF] space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#0A2540]">{tech.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#EAF4FF] text-[#2459C9] font-mono text-[10px] font-semibold">
                          {tech.classification} · {Math.round(tech.confidence * 100)}%
                        </span>
                      </div>
                      <div className="text-[11px] text-[#5C6B80]">{tech.category}</div>
                      {tech.evidence?.[0] && (
                        <div className="text-[10.5px] font-mono text-[#334155] truncate">
                          {tech.evidence[0].source}: {tech.evidence[0].detail}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#EEF2F7] text-xs">
                <div className="space-y-1">
                  <div className="font-semibold text-[#0A2540]">DNS &amp; Edge Routing</div>
                  <div className="text-[#425466] font-mono text-[11px] break-all">
                    IPs: {Array.isArray(hosting.resolvedIps) ? hosting.resolvedIps.slice(0, 3).join(', ') : '—'}
                  </div>
                  <div className="text-[#425466] text-[11px]">
                    Server: <span className="font-mono">{String(hosting.serverHeader || 'Undisclosed')}</span> · Compression:{' '}
                    <span className="font-mono">{String(hosting.compression || 'none')}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-[#0A2540]">TLS &amp; Missing Headers</div>
                  <div className="text-[#425466] text-[11px]">
                    TLS:{' '}
                    <span className="font-mono">
                      {String(
                        (hosting.tlsCertificate as Record<string, unknown> | undefined)
                          ?.tls_version || 'HTTPS'
                      )}
                    </span>{' '}
                    · Expiry:{' '}
                    <span className="font-mono">
                      {String(
                        (hosting.tlsCertificate as Record<string, unknown> | undefined)
                          ?.days_until_expiry ?? '—'
                      )}{' '}
                      days
                    </span>
                  </div>
                  <div className="text-[#B45309] text-[11px]">
                    Missing Headers:{' '}
                    {Array.isArray(sec.missingHeaders) && sec.missingHeaders.length > 0
                      ? sec.missingHeaders.join(', ')
                      : 'None'}
                  </div>
                </div>
              </div>
            </div>

            {/* Socket Timing Chart */}
            <div className="lg:col-span-5 cw-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                  Measured Socket Latency (ms)
                </h3>
                <span className="text-[10.5px] font-mono text-[#5C6B80]">Single-Probe</span>
              </div>
              <div className="h-[185px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timingChartData}>
                    <CartesianGrid {...CHART_GRID_PROPS} />
                    <XAxis dataKey="stage" tick={CHART_AXIS_TICK} />
                    <YAxis tick={CHART_AXIS_TICK} unit="ms" />
                    <Tooltip content={<CloudWiseChartTooltip />} />
                    <Bar dataKey="ms" name="Measured Duration (ms)" fill="#2459C9" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {currentAudit.initialAiAnalysis && (
                <div className="p-3 rounded-xl bg-[#F6F9FC] border border-[#E3E8EE] text-[11.5px] space-y-1">
                  <div className="flex items-center justify-between font-mono text-[10.5px] text-[#2459C9]">
                    <span>
                      QWEN INITIAL INTERPRETATION ({currentAudit.initialAiAnalysis.validationStatus})
                    </span>
                    <span>{currentAudit.initialAiAnalysis.inferenceLatencyMs} ms</span>
                  </div>
                  <p className="text-[#0A2540]">
                    {String(
                      currentAudit.initialAiAnalysis.structuredOutput
                        ?.technologyInterpretation ||
                        currentAudit.initialAiAnalysis.structuredOutput
                          ?.hostingInterpretation ||
                        'Initial AI stack interpretation complete.'
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          STEP 5: ADAPTIVE CONDITIONAL QUESTIONNAIRE
         ===================================================================== */}
      {currentAudit?.questionnaire && (
        <form onSubmit={handleSubmitQuestionnaire} className="cw-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase text-[#2459C9] font-semibold">
                Step 2 · Resolve Unobservable Parameters (Never Invented by AI)
              </div>
              <h3 className="text-base font-semibold font-display text-[#0A2540]">
                Adaptive Infrastructure Questionnaire ({currentAudit.questionnaire.questions.length} Questions)
              </h3>
              <p className="text-xs text-[#425466]">
                Public crawling cannot observe visitor volume, internal databases, or monthly budgets. Confirm known values or mark any field <strong>Unknown</strong>.
              </p>
            </div>
            <StatusPill
              status={currentAudit.questionnaire.status}
              tone={currentAudit.questionnaire.status === 'COMPLETED' ? 'emerald' : 'indigo'}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            {currentAudit.questionnaire.questions.map((q) => {
              const st = answerState[q.id] || { value: '', unknown: false };
              return (
                <div
                  key={q.id}
                  className="p-3.5 rounded-2xl border border-[#E3E8EE] bg-[#FAFBFD] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono font-semibold text-[#2459C9]">
                        {q.category}
                      </span>
                      <div className="font-semibold text-[#0A2540] mt-0.5">{q.question}</div>
                    </div>
                    {q.allowUnknown && (
                      <label className="inline-flex items-center gap-1 text-[11px] font-mono text-[#5C6B80] shrink-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.unknown}
                          onChange={(e) =>
                            setAnswerState((prev) => ({
                              ...prev,
                              [q.id]: { ...st, unknown: e.target.checked },
                            }))
                          }
                        />
                        Unknown
                      </label>
                    )}
                  </div>

                  {q.inputType === 'select' && q.options.length > 0 ? (
                    <select
                      disabled={st.unknown}
                      value={st.value}
                      onChange={(e) =>
                        setAnswerState((prev) => ({
                          ...prev,
                          [q.id]: { value: e.target.value, unknown: false },
                        }))
                      }
                      className="w-full px-3 py-2 border border-[#CBD5E1] rounded-xl bg-white disabled:opacity-50"
                    >
                      {q.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={q.inputType === 'number' ? 'number' : 'text'}
                      disabled={st.unknown}
                      placeholder={st.unknown ? 'Marked UNKNOWN' : q.placeholder || ''}
                      value={st.unknown ? '' : st.value}
                      onChange={(e) =>
                        setAnswerState((prev) => ({
                          ...prev,
                          [q.id]: { value: e.target.value, unknown: false },
                        }))
                      }
                      className="w-full px-3 py-2 border border-[#CBD5E1] rounded-xl bg-white font-mono disabled:opacity-50"
                    />
                  )}

                  <p className="text-[11px] text-[#5C6B80] leading-snug">
                    <strong>Why asked:</strong> {q.whyAsked}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-[#5C6B80]">
              Submitting executes Qwen Final Infrastructure Analysis, Reverse Canonical IRM synthesis, Deterministic TCO sizing, and 20-section report persistence.
            </span>
            <button
              type="submit"
              disabled={submittingAnswers}
              className="cw-btn-cobalt px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60"
            >
              {submittingAnswers ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Generating Architecture, Cost &amp; Report...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate Complete Infrastructure Assessment</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* =====================================================================
          STEPS 6–11: COMPLETE ASSESSMENT, REVERSE IRM, TCO, SIMULATIONS & PDF
         ===================================================================== */}
      {currentAudit?.report && (
        <div className="space-y-6">
          {/* Action Bar: Sync into Calculator Tabs + Download PDF */}
          <div className="cw-card p-4 bg-[#0A2540] text-white flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono text-[#7DB8FF]">
                ASSESSMENT COMPLETE · {currentAudit.report.reportId} · {currentAudit.report.modelSummary}
              </div>
              <div className="text-sm font-semibold">
                {currentAudit.report.reportTitle}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onSyncToManualTab && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      syncAuditIntoCalculatorStore(currentAudit, true);
                      onSyncToManualTab('costs');
                    }}
                    className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Calculator className="w-3.5 h-3.5 text-[#5AD1FF]" />
                    Open in Cost &amp; Break-Even Tab
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      syncAuditIntoCalculatorStore(currentAudit, true);
                      onSyncToManualTab('requirements');
                    }}
                    className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#6EE7B7]" />
                    Edit in Manual Configurator
                  </button>
                </>
              )}
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    syncAuditIntoCalculatorStore(currentAudit, false);
                    navigate('/platform/design/architecture');
                  }}
                  className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Network className="w-3.5 h-3.5 text-[#FBBF24]" />
                  Open in React Flow Designer
                </button>
              )}
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="px-4 py-2 rounded-full bg-white text-[#0A2540] hover:bg-[#EAF4FF] text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-[#2459C9]" />
                {downloadingPdf ? 'Generating PDF...' : 'Download 20-Section PDF'}
              </button>
            </div>
          </div>

          {/* PHASE 5B: REVERSE INFRASTRUCTURE ARCHITECTURE (CANONICAL IRM) */}
          {reverseIrm && (
            <div className="cw-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase text-[#2459C9] font-semibold">
                    Canonical Infrastructure Resource Model (IRM) · Editable Blueprint
                  </div>
                  <h3 className="text-base font-semibold font-display text-[#0A2540]">
                    Proposed Reverse Cloud Architecture ({reverseIrm.serviceModel} · {reverseIrm.deploymentModel})
                  </h3>
                  <p className="text-xs text-[#425466]">
                    Every proposed resource is linked to observed website signals or questionnaire answers. Toggle architecture controls or add/remove components below.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHcl((v) => !v)}
                    className="cw-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {showHcl ? 'Hide OpenTofu HCL' : 'View OpenTofu HCL'}
                  </button>
                </div>
              </div>

              {/* Interactive IRM Controls */}
              <div className="p-3.5 rounded-2xl bg-[#F6F9FC] border border-[#E3E8EE] flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-[#0A2540]">Service Model:</span>
                  <select
                    disabled={updatingIrm}
                    value={reverseIrm.serviceModel}
                    onChange={(e) => handleIrmPatch({ serviceModel: e.target.value })}
                    className="px-2.5 py-1 border rounded-lg bg-white font-semibold"
                  >
                    <option value="PaaS">PaaS</option>
                    <option value="IaaS">IaaS</option>
                    <option value="SaaS">SaaS</option>
                  </select>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-[#0A2540]">Deployment:</span>
                  <select
                    disabled={updatingIrm}
                    value={reverseIrm.deploymentModel}
                    onChange={(e) => handleIrmPatch({ deploymentModel: e.target.value })}
                    className="px-2.5 py-1 border rounded-lg bg-white font-semibold"
                  >
                    <option value="Public Cloud">Public Cloud</option>
                    <option value="Community Cloud">Community Cloud</option>
                    <option value="Hybrid Cloud">Hybrid Cloud</option>
                    <option value="Private Cloud">Private Cloud</option>
                  </select>
                </div>
                {(
                  [
                    ['multiAz', 'Multi-AZ HA'],
                    ['cdnEnabled', 'Edge CDN'],
                    ['wafEnabled', 'L7 WAF'],
                    ['cacheEnabled', 'Redis Cache'],
                    ['automatedBackups', 'PITR Backups'],
                  ] as const
                ).map(([flag, label]) => (
                  <label
                    key={flag}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#E3E8EE] cursor-pointer font-medium"
                  >
                    <input
                      type="checkbox"
                      disabled={updatingIrm}
                      checked={Boolean(reverseIrm[flag])}
                      onChange={(e) => handleIrmPatch({ [flag]: e.target.checked })}
                    />
                    {label}
                  </label>
                ))}
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#E3E8EE] cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    disabled={updatingIrm}
                    checked={Boolean(reverseIrm.autoscaling?.predictivePrewarm)}
                    onChange={(e) =>
                      handleIrmPatch({
                        autoscaling: { predictivePrewarm: e.target.checked },
                      })
                    }
                  />
                  Predictive Pre-Warm (60m)
                </label>
              </div>

              {/* IRM Component Cards with Explicit Evidence-Backed Reasons */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {reverseIrm.resources.map((node) => (
                  <div
                    key={node.id}
                    className="p-3.5 rounded-2xl border border-[#DCE6F5] bg-white flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-[#EAF4FF] text-[#2459C9] font-mono text-[10px] font-semibold uppercase">
                          {node.category} · {node.replicas}x
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-semibold text-[#0A2540]">
                            {formatINR(node.monthlyCostINR)}/mo
                          </span>
                          {node.category !== 'users' && (
                            <button
                              type="button"
                              onClick={() => handleRemoveIrmNode(node.id)}
                              title="Remove component"
                              className="text-[#94A3B8] hover:text-[#DC2626]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="font-semibold text-[#0A2540]">{node.name}</div>
                      <p className="text-[11px] text-[#425466] leading-relaxed">
                        <strong>Reason:</strong> {node.reason}
                      </p>
                    </div>
                    {node.dependencies?.length > 0 && (
                      <div className="pt-1.5 border-t border-[#F1F5F9] text-[10px] font-mono text-[#64748B] truncate">
                        Routes to → {node.dependencies.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Add Custom IRM Component */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EEF2F7] text-xs">
                <select
                  value={newNodeCategory}
                  onChange={(e) => setNewNodeCategory(e.target.value as ResourceCategory)}
                  className="px-3 py-1.5 border rounded-xl bg-white"
                >
                  <option value="cache">Cache Node</option>
                  <option value="compute">Worker Compute</option>
                  <option value="database">Read Replica DB</option>
                  <option value="storage">Object Storage</option>
                  <option value="security">Security / Bastion</option>
                </select>
                <input
                  type="text"
                  value={newNodeName}
                  onChange={(e) => setNewNodeName(e.target.value)}
                  placeholder="Add custom IRM component (e.g., Async Queue Worker)..."
                  className="px-3 py-1.5 border rounded-xl min-w-[260px]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomIrmNode}
                  disabled={updatingIrm || !newNodeName.trim()}
                  className="cw-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Component
                </button>
              </div>

              {showHcl && (
                <pre className="p-4 rounded-2xl bg-[#0B0F19] text-[#E2E8F0] text-[11px] font-mono overflow-x-auto max-h-[280px]">
                  {reverseIrm.openTofuHcl}
                </pre>
              )}
            </div>
          )}

          {/* PHASE 5C: DETERMINISTIC COST INTELLIGENCE (MONTHLY, ANNUAL, 3Y/5Y TCO, 8-MODEL MATRIX) */}
          <div className="cw-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono uppercase text-[#2459C9] font-semibold">
                  Deterministic Rate-Card &amp; Pricing Catalog Engine (Never LLM-Computed)
                </div>
                <h3 className="text-base font-semibold font-display text-[#0A2540]">
                  Infrastructure Cost &amp; Multi-Year TCO Comparison
                </h3>
              </div>
              <EpistemicBadge source="deterministic" />
            </div>

            {detCost.sufficientEvidence !== true ? (
              <NoticeBanner
                title="Authoritative Cost Calculation Withheld (Traffic Marked UNKNOWN)"
                tone="warning"
              >
                {String(
                  detCost.reason ||
                    'Provide Expected Daily Users, Concurrent Users, or Peak RPS in the Adaptive Questionnaire above to compute deterministic monthly, 3-year, and 5-year TCO.'
                )}
              </NoticeBanner>
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                  <MetricCard
                    label="Monthly Spend"
                    value={formatINR(Number(detCost.estimatedMonthlyCostINR || 0))}
                    subtext={`${String(detCost.recommendedServiceModel)} · ${String(detCost.recommendedDeploymentModel)}`}
                    icon={<Calculator className="w-4 h-4" />}
                  />
                  <MetricCard
                    label="Annual Spend (12m)"
                    value={formatINR(Number(detCost.annualEstimatedCostINR || 0))}
                    subtext={`₹${detCost.costPerUserINR}/user · ₹${detCost.costPerMillionRequestsINR}/1M reqs`}
                    icon={<Layers className="w-4 h-4" />}
                  />
                  <MetricCard
                    label="3-Year TCO (36m)"
                    value={formatINR(Number(detCost.threeYearTcoINR || 0))}
                    subtext={`On-Prem 3Y: ${formatINR(Number(detCost.onPremiseThreeYearTcoINR || 0))}`}
                    icon={<Database className="w-4 h-4" />}
                  />
                  <MetricCard
                    label="5-Year TCO (60m)"
                    value={formatINR(Number(detCost.fiveYearTcoINR || 0))}
                    subtext={`On-Prem 5Y: ${formatINR(Number(detCost.onPremiseFiveYearTcoINR || 0))}`}
                    icon={<Server className="w-4 h-4" />}
                  />
                  <MetricCard
                    label="Managed Services"
                    value={formatINR(Number(managedSvc.totalManagedServicesMonthlyINR || 0))}
                    subtext={`DB ${formatINR(Number(managedSvc.managedDbMonthlyINR || 0))} · Cache ${formatINR(Number(managedSvc.managedCacheMonthlyINR || 0))}`}
                    icon={<Cpu className="w-4 h-4" />}
                  />
                </div>

                {/* 5-Way Cost Breakdown Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E3E8EE] text-left text-[11px] font-mono text-[#5C6B80]">
                        <th className="py-2 pr-3">Option</th>
                        <th className="py-2 pr-3">Compute</th>
                        <th className="py-2 pr-3">Storage</th>
                        <th className="py-2 pr-3">Transfer</th>
                        <th className="py-2 pr-3">Monthly Total</th>
                        <th className="py-2 pr-3">3-Year TCO</th>
                        <th className="py-2">5-Year TCO</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7]">
                      {costOptions.map((opt) => (
                        <tr
                          key={String(opt.id)}
                          className={opt.recommended ? 'bg-[#EAF4FF]/55 font-semibold' : ''}
                        >
                          <td className="py-2.5 pr-3 text-[#0A2540]">
                            {String(opt.label)}
                            {Boolean(opt.recommended) && (
                              <span className="ml-2 px-2 py-0.5 rounded-full bg-[#2459C9] text-white text-[9.5px] font-mono">
                                Recommended
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 font-mono">
                            {formatINR(Number(opt.computeCostINR || opt.licensingCostINR || opt.infrastructureAmortizationINR || 0))}
                          </td>
                          <td className="py-2.5 pr-3 font-mono">{formatINR(Number(opt.storageCostINR || 0))}</td>
                          <td className="py-2.5 pr-3 font-mono">{formatINR(Number(opt.transferCostINR || 0))}</td>
                          <td className="py-2.5 pr-3 font-mono text-[#0A2540]">
                            {formatINR(Number(opt.totalMonthlyINR || 0))}/mo
                          </td>
                          <td className="py-2.5 pr-3 font-mono">
                            {formatINR(Number(opt.threeYearTcoINR || Number(opt.totalMonthlyINR || 0) * 36))}
                          </td>
                          <td className="py-2.5 font-mono">
                            {formatINR(Number(opt.fiveYearTcoINR || Number(opt.totalMonthlyINR || 0) * 60))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* 8-Model Cloud & On-Premise Suitability Grid */}
                {eightModels.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 text-xs">
                    {eightModels.map((m) => (
                      <div
                        key={String(m.id)}
                        className={`p-3 rounded-xl border ${
                          m.recommended
                            ? 'border-[#2459C9] bg-[#F0F7FF]'
                            : 'border-[#E3E8EE] bg-[#FAFBFD]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono text-[#5C6B80]">
                            {String(m.axis)}
                          </span>
                          <span className="font-mono font-semibold text-[#2459C9]">
                            Score {String(m.suitabilityScore)}/100
                          </span>
                        </div>
                        <div className="font-semibold text-[#0A2540] mt-0.5">{String(m.name)}</div>
                        <div className="font-mono text-xs text-[#0A2540] mt-1">
                          {formatINR(Number(m.estimatedMonthlyINR || 0))}/mo
                        </div>
                        <p className="text-[10.5px] text-[#5C6B80] mt-1 leading-snug">
                          {String(m.rationale)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* PHASE 5D: WORKLOAD, SPIKE & FAILURE SIMULATION LAB (LINKED TO AUDIT ID) */}
          <div className="cw-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono uppercase text-[#2459C9] font-semibold">
                  Assessment-Linked Stress &amp; Failure Simulation Engine
                </div>
                <h3 className="text-base font-semibold font-display text-[#0A2540]">
                  Test Normal, 5x/10x/20x Spikes, Exam Surges, DB/AZ Failures &amp; Storage Growth
                </h3>
              </div>
              <EpistemicBadge source="simulated" />
            </div>

            <div className="flex flex-wrap gap-2">
              {SIMULATION_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={runningSimPreset !== null}
                  onClick={() => handleRunSimulationPreset(p.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all inline-flex items-center gap-1.5 ${
                    activeSimResult?.preset === p.id
                      ? 'bg-[#0A2540] text-white border-[#0A2540]'
                      : 'bg-[#F6F9FC] hover:bg-[#EAF4FF] text-[#0A2540] border-[#E3E8EE]'
                  }`}
                >
                  {runningSimPreset === p.id ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : p.group === 'Chaos' ? (
                    <Flame className="w-3 h-3 text-[#DC2626]" />
                  ) : (
                    <Scale className="w-3 h-3 text-[#2459C9]" />
                  )}
                  {p.label}
                </button>
              ))}
            </div>

            {activeSimResult && (
              <div className="p-4 rounded-2xl bg-[#F8FBFF] border border-[#DCE6F5] space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono font-semibold text-[#0A2540]">
                    Simulation ID: {activeSimResult.simulationId} · Type: {activeSimResult.simulationType}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill
                      status={`SLA Breaches: ${activeSimResult.slaBreachCount}`}
                      tone={activeSimResult.slaBreachCount === 0 ? 'emerald' : 'amber'}
                    />
                    <span className="font-mono text-[11px] text-[#5C6B80]">
                      Provenance: {activeSimResult.provenance}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {Object.entries(activeSimResult.results || {})
                    .filter(([, v]) => typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean')
                    .slice(0, 8)
                    .map(([k, v]) => (
                      <div key={k} className="p-2.5 rounded-xl bg-white border border-[#E3E8EE]">
                        <div className="text-[10px] font-mono text-[#5C6B80]">{k}</div>
                        <div className="font-semibold font-mono text-[#0A2540] mt-0.5 truncate">
                          {String(v)}
                        </div>
                      </div>
                    ))}
                </div>

                {Array.isArray(activeSimResult.recommendations) &&
                  activeSimResult.recommendations.length > 0 && (
                    <ul className="list-disc pl-5 text-[#425466] space-y-1">
                      {activeSimResult.recommendations.map((rec, idx) => (
                        <li key={idx}>{rec}</li>
                      ))}
                    </ul>
                  )}
              </div>
            )}
          </div>

          {/* PHASE 5A & STEP 11: 20-SECTION PERSISTED WEBSITE INTELLIGENCE REPORT + EVIDENCE LEDGER */}
          <div className="cw-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono uppercase text-[#2459C9] font-semibold">
                  Persisted 20-Section Assessment Report
                </div>
                <h3 className="text-base font-semibold font-display text-[#0A2540]">
                  {currentAudit.report.reportTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="cw-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingPdf ? 'Exporting PDF...' : 'Export PDF Report'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {currentAudit.report.sections.map((secItem) => (
                <div
                  key={secItem.number}
                  className="p-4 rounded-2xl border border-[#E3E8EE] bg-[#FAFBFD] space-y-1.5"
                >
                  <div className="font-mono text-[11px] font-semibold text-[#2459C9]">
                    SECTION {secItem.number} · {secItem.title.toUpperCase()}
                  </div>
                  <p className="text-[#0A2540] leading-relaxed">{secItem.summary}</p>
                  {secItem.bullets?.length > 0 && (
                    <ul className="list-disc pl-4 text-[11px] text-[#425466] space-y-0.5">
                      {secItem.bullets.slice(0, 5).map((b, idx) => (
                        <li key={idx} className="break-words">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            {/* Normalized Evidence & Confidence Appendix Filter */}
            <div className="pt-4 border-t border-[#EEF2F7] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-[#0A2540]">
                  Normalized Evidence &amp; Epistemic Ledger ({filteredEvidence.length} records)
                </h4>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {['ALL', 'OBSERVED', 'INFERRED', 'USER_PROVIDED', 'UNKNOWN'].map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setEvidenceFilter(cls)}
                      className={`px-2.5 py-1 rounded-full font-mono font-semibold ${
                        evidenceFilter === cls
                          ? 'bg-[#0A2540] text-white'
                          : 'bg-[#F1F5F9] text-[#475569]'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>
              <div className="max-h-[260px] overflow-y-auto border border-[#E3E8EE] rounded-xl">
                <table className="w-full text-[11px] border-collapse">
                  <thead className="bg-[#F8FAFC] sticky top-0">
                    <tr className="text-left font-mono text-[#5C6B80] border-b border-[#E3E8EE]">
                      <th className="p-2">Parameter</th>
                      <th className="p-2">Value</th>
                      <th className="p-2">Classification</th>
                      <th className="p-2">Confidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {filteredEvidence.map((ev, i) => (
                      <tr key={`${ev.parameter}-${i}`}>
                        <td className="p-2 font-mono text-[#0A2540]">{ev.parameter}</td>
                        <td className="p-2 font-mono text-[#425466] max-w-[280px] truncate">
                          {ev.value === null || ev.value === undefined
                            ? 'UNKNOWN'
                            : typeof ev.value === 'object'
                            ? JSON.stringify(ev.value)
                            : String(ev.value)}
                        </td>
                        <td className="p-2 font-mono font-semibold">{ev.classification}</td>
                        <td className="p-2 font-mono">{Math.round(ev.confidence * 100)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
