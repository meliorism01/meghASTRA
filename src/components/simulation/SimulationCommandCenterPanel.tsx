import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cloud,
  Cpu,
  Database,
  Download,
  FileText,
  Flame,
  Gauge,
  Globe,
  HardDrive,
  Layers,
  Lock,
  Network,
  Play,
  Plus,
  RefreshCw,
  Scale,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Zap,
} from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import {
  EpistemicBadge,
  NoticeBanner,
  StatusPill,
} from '@/components/common/UIPrimitives';
import { getConfiguredApiBaseUrl } from '@/services/api/cloudwiseApi';
import {
  CloudComparisonConfigInput,
  EngineCapabilitiesDto,
  FullSimulationJobDto,
  K6ExecutorType,
  LoadTestAuthorizationDto,
  MultiCloudComparisonDto,
  SimulationAiAnalysisDto,
  SimulationJobSummaryDto,
  SimulationModeType,
  SimulationProfileDto,
  SimulationTimeSeriesPoint,
  WhatIfResultDto,
  simulationEngineApi,
} from '@/services/api/simulationEngineApi';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { formatINR } from '@/utils/calculations';

const K6_EXECUTORS: Array<{ id: K6ExecutorType; label: string; desc: string }> = [
  { id: 'ramping-vus', label: 'Ramping VUs', desc: 'Gradual ramp-up, steady plateau, ramp-down' },
  { id: 'constant-vus', label: 'Constant VUs', desc: 'Fixed concurrent virtual users' },
  { id: 'constant-arrival-rate', label: 'Constant Arrival Rate', desc: 'Open-model fixed RPS target' },
  { id: 'ramping-arrival-rate', label: 'Ramping Arrival Rate', desc: 'Stepped RPS arrival stages' },
  { id: 'spike', label: 'Spike Test', desc: 'Sudden synchronized flash traffic burst' },
  { id: 'stress', label: 'Stress Test', desc: '1.5x overload push beyond nominal RPS' },
  { id: 'soak', label: 'Soak Endurance', desc: 'Sustained steady concurrency window' },
  { id: 'smoke', label: 'Smoke Probe', desc: 'Minimal 1–2 VU sanity verification' },
  { id: 'breakpoint', label: 'Breakpoint', desc: '2x ramp with automatic threshold abort' },
];

const WHAT_IF_PRESETS = [
  { id: 'double-traffic', label: '2x Traffic' },
  { id: '5x-traffic', label: '5x Surge' },
  { id: '10x-traffic', label: '10x Event' },
  { id: '20x-traffic', label: '20x Viral' },
  { id: 'database-failure', label: 'DB Pool Throttle' },
  { id: 'az-failure', label: 'Single-AZ Loss' },
  { id: 'storage-growth', label: '4x Storage Growth' },
  { id: 'geo-expansion', label: 'Geo Edge Expansion' },
  { id: 'cache-disabled', label: 'Cache Disabled' },
  { id: 'autoscaling-disabled', label: 'Autoscaling Off' },
  { id: 'instance-failure', label: 'Node Crash (-1)' },
  { id: 'baseline', label: 'Reset Baseline' },
] as const;

const LIFECYCLE_STEPS = [
  'CREATED',
  'VALIDATING',
  'QUEUED',
  'INITIALIZING',
  'RUNNING',
  'COLLECTING_METRICS',
  'ANALYZING',
  'COMPLETED',
] as const;

function mapTemplateToProfileCode(tpl?: string): string {
  switch (tpl) {
    case 'college-erp':
      return 'college-erp';
    case 'ecommerce':
      return 'ecommerce';
    case 'food-delivery':
      return 'food-delivery';
    case 'saas':
    case 'saas-app':
      return 'saas';
    case 'ai-ml':
      return 'ai-ml';
    case 'cms':
      return 'cms';
    default:
      return 'college-erp';
  }
}

interface SimulationCommandCenterPanelProps {
  initialJobId?: string | null;
  activeAuditId?: string | null;
  useOrgAuth?: boolean;
  onJobIdChange?: (jobId: string | null) => void;
  onComparisonUpdate?: (comparison: MultiCloudComparisonDto | null) => void;
  onActiveJobUpdate?: (job: FullSimulationJobDto | null) => void;
}

export function SimulationCommandCenterPanel({
  initialJobId,
  activeAuditId,
  useOrgAuth = false,
  onJobIdChange,
  onComparisonUpdate,
  onActiveJobUpdate,
}: SimulationCommandCenterPanelProps) {
  const { workload, architecture, updateAutoscalingPolicy, updateArchitectureMeta } =
    useCloudWiseStore();

  const [subView, setSubView] = useState<'telemetry' | 'topology' | 'multicloud' | 'ai'>(
    'telemetry'
  );

  // Runtime capabilities & profiles
  const [capabilities, setCapabilities] = useState<EngineCapabilitiesDto | null>(null);
  const [profiles, setProfiles] = useState<SimulationProfileDto[]>([]);
  const [selectedProfileCode, setSelectedProfileCode] = useState<string>(() =>
    mapTemplateToProfileCode(workload.templateId)
  );

  // Simulation Configuration (automatically seeded from Phase 1-4 store as Baseline!)
  const [simMode, setSimMode] = useState<SimulationModeType>('THEORETICAL');
  const [executorType, setExecutorType] = useState<K6ExecutorType>('ramping-vus');
  const [virtualUsers, setVirtualUsers] = useState<number>(() =>
    Math.max(10, workload.concurrentUsers || 450)
  );
  const [targetRps, setTargetRps] = useState<number>(() => Math.max(10, workload.peakRps || 320));
  const [durationSec, setDurationSec] = useState<number>(60);
  const [rampUpSec, setRampUpSec] = useState<number>(10);
  const [burstIntensity, setBurstIntensity] = useState<number>(1.0);
  const [thinkTimeSec, setThinkTimeSec] = useState<number>(1.0);

  // Canonical IRM baseline controls
  const [irmProvider, setIrmProvider] = useState<string>(() => {
    const p = String(architecture.primaryProvider || 'aws');
    return p === 'abes-cloud' ? 'aws' : p;
  });
  const [irmServiceModel, setIrmServiceModel] = useState<string>(
    architecture.serviceModel || 'PaaS'
  );
  const [irmDeploymentModel, setIrmDeploymentModel] = useState<string>(
    architecture.deploymentModel || 'Public Cloud'
  );
  const [irmPricingModel, setIrmPricingModel] = useState<'ON_DEMAND' | 'RESERVED_1YR' | 'SAVINGS_PLAN'>('ON_DEMAND');
  const [irmTier, setIrmTier] = useState<'small' | 'medium' | 'large'>(
    architecture.autoscaling.instanceTier || 'medium'
  );
  const [irmInstances, setIrmInstances] = useState<number>(() =>
    Math.max(2, architecture.autoscaling.minInstances || 2)
  );
  const [irmMultiAz, setIrmMultiAz] = useState<boolean>(architecture.multiAz ?? true);
  const [irmCacheEnabled, setIrmCacheEnabled] = useState<boolean>(
    architecture.cacheEnabled ?? true
  );
  const [irmCdnEnabled, setIrmCdnEnabled] = useState<boolean>(architecture.cdnEnabled ?? true);
  const [irmAutoscaling, setIrmAutoscaling] = useState<boolean>(
    architecture.autoscaling.enabled ?? true
  );

  // Mode B Grafana k6 target & authorization state
  const [targetUrl, setTargetUrl] = useState<string>(
    () => `${getConfiguredApiBaseUrl()}/api/v1/public/sandbox-target/college-erp`
  );
  const [authMethod, setAuthMethod] = useState<
    'LOCAL_CONTROLLED_SANDBOX' | 'DNS_TXT' | 'WELL_KNOWN_HTTP' | 'ADMIN_SANDBOX_APPROVAL'
  >('LOCAL_CONTROLLED_SANDBOX');
  const [activeAuthorization, setActiveAuthorization] = useState<LoadTestAuthorizationDto | null>(
    null
  );
  const [authHeaderName, setAuthHeaderName] = useState<string>('');
  const [authHeaderValue, setAuthHeaderValue] = useState<string>('');
  const [authStatusMsg, setAuthStatusMsg] = useState<string | null>(null);

  // Job Execution, SSE Live Ticks, History, Multi-Cloud & AI state
  const [activeJob, setActiveJob] = useState<FullSimulationJobDto | null>(null);
  const [liveSummary, setLiveSummary] = useState<SimulationJobSummaryDto | null>(null);
  const [liveTicks, setLiveTicks] = useState<SimulationTimeSeriesPoint[]>([]);
  const [jobHistory, setJobHistory] = useState<SimulationJobSummaryDto[]>([]);
  const [runningBusy, setRunningBusy] = useState<boolean>(false);
  const [stoppingBusy, setStoppingBusy] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Multi-Cloud Comparison state
  const [cloudConfigs, setCloudConfigs] = useState<CloudComparisonConfigInput[]>(() => [
    {
      configId: 'cfg-aws',
      name: 'Configuration A · AWS Baseline (ap-south-1)',
      provider: 'aws',
      serviceModel: architecture.serviceModel || 'PaaS',
      deploymentModel: 'Public Cloud',
      pricingModel: 'ON_DEMAND',
      instanceTier: architecture.autoscaling.instanceTier || 'medium',
      instances: Math.max(2, architecture.autoscaling.minInstances || 2),
      multiAz: true,
      cacheEnabled: architecture.cacheEnabled ?? true,
      cdnEnabled: architecture.cdnEnabled ?? true,
      storageGB: workload.storageGB || 400,
    },
    {
      configId: 'cfg-azure',
      name: 'Configuration B · Azure (centralindia)',
      provider: 'azure',
      serviceModel: architecture.serviceModel || 'PaaS',
      deploymentModel: 'Public Cloud',
      pricingModel: 'ON_DEMAND',
      instanceTier: architecture.autoscaling.instanceTier || 'medium',
      instances: Math.max(2, architecture.autoscaling.minInstances || 2),
      multiAz: true,
      cacheEnabled: architecture.cacheEnabled ?? true,
      cdnEnabled: architecture.cdnEnabled ?? true,
      storageGB: workload.storageGB || 400,
    },
    {
      configId: 'cfg-gcp',
      name: 'Configuration C · Google Cloud (asia-south1)',
      provider: 'gcp',
      serviceModel: architecture.serviceModel || 'PaaS',
      deploymentModel: 'Public Cloud',
      pricingModel: 'SAVINGS_PLAN',
      instanceTier: architecture.autoscaling.instanceTier || 'medium',
      instances: Math.max(2, architecture.autoscaling.minInstances || 2),
      multiAz: true,
      cacheEnabled: architecture.cacheEnabled ?? true,
      cdnEnabled: architecture.cdnEnabled ?? true,
      storageGB: workload.storageGB || 400,
    },
    {
      configId: 'cfg-private',
      name: 'Configuration D · Private Cloud (1Y Reserved)',
      provider: 'private-cloud',
      serviceModel: 'IaaS',
      deploymentModel: 'Private Cloud',
      pricingModel: 'RESERVED_1YR',
      instanceTier: architecture.autoscaling.instanceTier || 'medium',
      instances: Math.max(2, architecture.autoscaling.minInstances || 2),
      multiAz: true,
      cacheEnabled: architecture.cacheEnabled ?? true,
      cdnEnabled: false,
      storageGB: workload.storageGB || 400,
    },
  ]);
  const [comparisonMatrix, setComparisonMatrix] = useState<MultiCloudComparisonDto | null>(null);
  const [comparingBusy, setComparingBusy] = useState<boolean>(false);

  // What-If state
  const [activeWhatIfPreset, setActiveWhatIfPreset] = useState<string | null>(null);
  const [whatIfResult, setWhatIfResult] = useState<WhatIfResultDto | null>(null);
  const [whatIfBusy, setWhatIfBusy] = useState<boolean>(false);

  // Qwen AI Advisor & Export state
  const [aiBusy, setAiBusy] = useState<boolean>(false);
  const [exportBusy, setExportBusy] = useState<boolean>(false);

  const eventSourceRef = useRef<EventSource | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const activeProfile = useMemo(
    () =>
      profiles.find((p) => p.profileCode === selectedProfileCode) ??
      profiles[0] ??
      null,
    [profiles, selectedProfileCode]
  );

  const closeActiveStreams = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => closeActiveStreams();
  }, [closeActiveStreams]);

  const refreshJobHistory = useCallback(async () => {
    try {
      const list = await simulationEngineApi.listSimulationJobs(useOrgAuth);
      setJobHistory(list);
    } catch {
      // ignore
    }
  }, [useOrgAuth]);

  const buildCurrentIrmPayload = useCallback(
    () => ({
      version: 'v1.0.0-irm',
      provider: irmProvider,
      serviceModel: irmServiceModel,
      deploymentModel: irmDeploymentModel,
      pricingModel: irmPricingModel,
      instanceTier: irmTier,
      instances: irmInstances,
      minInstances: architecture.autoscaling.minInstances,
      maxInstances: architecture.autoscaling.maxInstances,
      autoscalingEnabled: irmAutoscaling,
      multiAz: irmMultiAz,
      cacheEnabled: irmCacheEnabled,
      cdnEnabled: irmCdnEnabled,
      storageGB: workload.storageGB,
      monthlyDataTransferGB: workload.monthlyDataTransferGB,
    }),
    [
      irmProvider,
      irmServiceModel,
      irmDeploymentModel,
      irmPricingModel,
      irmTier,
      irmInstances,
      architecture.autoscaling.minInstances,
      architecture.autoscaling.maxInstances,
      irmAutoscaling,
      irmMultiAz,
      irmCacheEnabled,
      irmCdnEnabled,
      workload.storageGB,
      workload.monthlyDataTransferGB,
    ]
  );

  // Initial load: capabilities, 8 profiles, job history, initialJobId recovery OR auto-baseline simulation!
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [caps, profs] = await Promise.all([
          simulationEngineApi.getCapabilities(useOrgAuth),
          simulationEngineApi.listProfiles(useOrgAuth),
        ]);
        if (!mounted) return;
        setCapabilities(caps);
        setProfiles(profs);
        if (caps.controlledSandboxTargetUrl) {
          setTargetUrl(caps.controlledSandboxTargetUrl);
        }
        await refreshJobHistory();

        if (initialJobId) {
          const recovered = await simulationEngineApi.getSimulationJob(initialJobId, useOrgAuth);
          if (!mounted) return;
          setActiveJob(recovered);
          setLiveSummary(recovered);
          onActiveJobUpdate?.(recovered);
          setSelectedProfileCode(recovered.profileCode);
          setSimMode(recovered.simulationMode);
          if (recovered.results?.timeSeries) {
            setLiveTicks(recovered.results.timeSeries);
          }
        } else {
          // Run instant baseline Mode A simulation from Phase 1-4 calculator state!
          const autoJob = await simulationEngineApi.createSimulationJob(
            {
              simulationMode: 'THEORETICAL',
              profileCode: mapTemplateToProfileCode(workload.templateId),
              auditId: activeAuditId ?? undefined,
              trafficParams: {
                virtualUsers: Math.max(10, workload.concurrentUsers || 450),
                expectedUsers: workload.expectedUsers || 5000,
                targetRps: Math.max(10, workload.peakRps || 320),
                durationSec: 60,
                rampUpSec: 10,
                burstIntensity: 1.0,
              },
              irmConfig: buildCurrentIrmPayload(),
            },
            useOrgAuth
          );
          if (!mounted) return;
          setActiveJob(autoJob);
          setLiveSummary(autoJob);
          onActiveJobUpdate?.(autoJob);
          onJobIdChange?.(autoJob.jobId);
          if (autoJob.results?.timeSeries) {
            setLiveTicks(autoJob.results.timeSeries);
          }
          await refreshJobHistory();
        }
      } catch (err) {
        if (mounted) {
          setErrorBanner(err instanceof Error ? err.message : 'Simulation backend unreachable.');
        }
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recompute Multi-Cloud Comparison automatically whenever cloudConfigs, targetRps, virtualUsers, or profile changes
  const refreshMultiCloudComparison = useCallback(
    async (configsToCompare: CloudComparisonConfigInput[], save = false) => {
      setComparingBusy(true);
      try {
        const res = await simulationEngineApi.compareMultiCloud(
          {
            profileCode: selectedProfileCode,
            saveComparison: save,
            jobId: activeJob?.jobId,
            trafficParams: {
              virtualUsers,
              expectedUsers: workload.expectedUsers,
              targetRps,
              durationSec: 60,
              burstIntensity,
            },
            configurations: configsToCompare,
          },
          useOrgAuth
        );
        setComparisonMatrix(res);
        onComparisonUpdate?.(res);
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : 'Multi-cloud comparison failed.');
      } finally {
        setComparingBusy(false);
      }
    },
    [
      selectedProfileCode,
      activeJob?.jobId,
      virtualUsers,
      workload.expectedUsers,
      targetRps,
      burstIntensity,
      useOrgAuth,
      onComparisonUpdate,
    ]
  );

  useEffect(() => {
    void refreshMultiCloudComparison(cloudConfigs, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudConfigs, selectedProfileCode, targetRps, virtualUsers]);

  // Switch workload profile WITHOUT losing user's VUs, RPS, or IRM configuration (Part 3 requirement!)
  const handleSelectProfile = (code: string) => {
    setSelectedProfileCode(code);
    if (targetUrl.includes('/api/v1/public/sandbox-target/')) {
      const origin = targetUrl.split('/api/v1/public/sandbox-target/')[0];
      setTargetUrl(`${origin}/api/v1/public/sandbox-target/${code}`);
    }
  };

  // Sync latest Phase 1-4 calculator store values into Simulation Baseline on demand
  const handleSyncFromPhase1To4 = () => {
    const mapped = mapTemplateToProfileCode(workload.templateId);
    setSelectedProfileCode(mapped);
    setVirtualUsers(Math.max(10, workload.concurrentUsers));
    setTargetRps(Math.max(10, workload.peakRps));
    setIrmServiceModel(architecture.serviceModel);
    setIrmDeploymentModel(architecture.deploymentModel);
    setIrmTier(architecture.autoscaling.instanceTier);
    setIrmInstances(Math.max(2, architecture.autoscaling.minInstances));
    setIrmMultiAz(architecture.multiAz);
    setIrmCacheEnabled(architecture.cacheEnabled);
    setIrmCdnEnabled(architecture.cdnEnabled);
    setIrmAutoscaling(architecture.autoscaling.enabled);
  };

  // Switch Mode A <-> Mode B safely enforcing public k6 governance caps
  const handleSwitchSimMode = (nextMode: SimulationModeType) => {
    setSimMode(nextMode);
    setErrorBanner(null);
    if (nextMode === 'REAL_HTTP_K6' && capabilities) {
      const maxV = useOrgAuth
        ? capabilities.governanceLimits.orgMaxVus
        : capabilities.governanceLimits.publicMaxVus;
      const maxR = useOrgAuth
        ? capabilities.governanceLimits.orgMaxRps
        : capabilities.governanceLimits.publicMaxRps;
      const maxD = useOrgAuth
        ? capabilities.governanceLimits.orgMaxDurationSec
        : capabilities.governanceLimits.publicMaxDurationSec;
      setVirtualUsers((v) => Math.min(v, maxV));
      setTargetRps((r) => Math.min(r, maxR));
      setDurationSec((d) => Math.min(d, Math.min(12, maxD)));
      setRampUpSec(2);
    } else if (nextMode === 'THEORETICAL') {
      setDurationSec(60);
      setRampUpSec(10);
    }
  };

  const handleVerifyTargetAuthorization = async () => {
    setErrorBanner(null);
    setAuthStatusMsg(null);
    try {
      const dto = await simulationEngineApi.authorizeLoadTestTarget(
        targetUrl,
        authMethod,
        useOrgAuth
      );
      setActiveAuthorization(dto);
      setAuthStatusMsg(`${dto.status}: ${dto.instructions}`);
    } catch (err) {
      setActiveAuthorization(null);
      setErrorBanner(err instanceof Error ? err.message : 'Target authorization rejected.');
    }
  };

  const attachLiveMonitoringToJob = useCallback(
    (jobId: string) => {
      closeActiveStreams();

      if (!useOrgAuth) {
        const es = simulationEngineApi.subscribePublicJobStream(jobId, {
          onStatus: (summary) => setLiveSummary(summary),
          onHistory: (pts) => setLiveTicks(pts),
          onTick: (pt) =>
            setLiveTicks((prev) => {
              const filtered = prev.filter((x) => x.seq !== pt.seq);
              return [...filtered, pt];
            }),
          onComplete: (full) => {
            setActiveJob(full);
            setLiveSummary(full);
            onActiveJobUpdate?.(full);
            if (full.results?.timeSeries?.length) {
              setLiveTicks(full.results.timeSeries);
            }
            setRunningBusy(false);
            void refreshJobHistory();
            closeActiveStreams();
          },
          onError: () => {
            // Fallback polling below keeps state synchronized even if SSE reconnects
          },
        });
        eventSourceRef.current = es;
      }

      // Companion lightweight status/recovery poll (every 1.2s while job is active)
      pollTimerRef.current = window.setInterval(async () => {
        try {
          const latest = await simulationEngineApi.getSimulationJob(jobId, useOrgAuth);
          setLiveSummary(latest);
          if (['COMPLETED', 'FAILED', 'CANCELLED', 'TIMED_OUT'].includes(latest.status)) {
            setActiveJob(latest);
            onActiveJobUpdate?.(latest);
            if (latest.results?.timeSeries?.length) {
              setLiveTicks(latest.results.timeSeries);
            }
            setRunningBusy(false);
            setStoppingBusy(false);
            void refreshJobHistory();
            closeActiveStreams();
          }
        } catch {
          // ignore transient poll glitch
        }
      }, 1200);
    },
    [closeActiveStreams, onActiveJobUpdate, refreshJobHistory, useOrgAuth]
  );

  const handleStartSimulation = async (overrideIrm?: Record<string, unknown>) => {
    setErrorBanner(null);
    setRunningBusy(true);
    closeActiveStreams();

    try {
      const irmPayload = overrideIrm ?? buildCurrentIrmPayload();
      const job = await simulationEngineApi.createSimulationJob(
        {
          simulationMode: simMode,
          profileCode: selectedProfileCode,
          executorType: simMode === 'THEORETICAL' ? 'analytical' : executorType,
          auditId: activeAuditId ?? undefined,
          targetUrl: simMode === 'REAL_HTTP_K6' ? targetUrl : undefined,
          authorizationId:
            simMode === 'REAL_HTTP_K6' ? activeAuthorization?.authorizationId : undefined,
          authHeaderName: simMode === 'REAL_HTTP_K6' && authHeaderName ? authHeaderName : undefined,
          authHeaderValue:
            simMode === 'REAL_HTTP_K6' && authHeaderValue ? authHeaderValue : undefined,
          async: true,
          trafficParams: {
            virtualUsers,
            expectedUsers: workload.expectedUsers,
            targetRps,
            durationSec,
            rampUpSec,
            rampDownSec: rampUpSec,
            burstIntensity,
            thinkTimeSec,
          },
          irmConfig: irmPayload,
        },
        useOrgAuth
      );

      setActiveJob(job);
      setLiveSummary(job);
      onActiveJobUpdate?.(job);
      onJobIdChange?.(job.jobId);

      if (job.simulationMode === 'THEORETICAL' || job.status === 'COMPLETED') {
        setLiveTicks(job.results?.timeSeries ?? []);
        setRunningBusy(false);
        await refreshJobHistory();
      } else {
        setLiveTicks([]);
        attachLiveMonitoringToJob(job.jobId);
      }
    } catch (err) {
      setRunningBusy(false);
      setErrorBanner(err instanceof Error ? err.message : 'Simulation execution failed.');
    }
  };

  // Emergency STOP handler (Part 5 & Part 14 mandatory requirement!)
  const handleEmergencyStop = async () => {
    const jobId = liveSummary?.jobId || activeJob?.jobId;
    if (!jobId) return;
    setStoppingBusy(true);
    try {
      const stopped = await simulationEngineApi.stopSimulationJob(jobId, useOrgAuth);
      setActiveJob(stopped);
      setLiveSummary(stopped);
      onActiveJobUpdate?.(stopped);
      setRunningBusy(false);
      closeActiveStreams();
      await refreshJobHistory();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to stop worker.');
    } finally {
      setStoppingBusy(false);
    }
  };

  const handleLoadHistoricalJob = async (jobId: string) => {
    setErrorBanner(null);
    try {
      const loaded = await simulationEngineApi.getSimulationJob(jobId, useOrgAuth);
      setActiveJob(loaded);
      setLiveSummary(loaded);
      onActiveJobUpdate?.(loaded);
      onJobIdChange?.(loaded.jobId);
      setSelectedProfileCode(loaded.profileCode);
      setSimMode(loaded.simulationMode);
      setLiveTicks(loaded.results?.timeSeries ?? []);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not load simulation job.');
    }
  };

  const handleRunWhatIf = async (presetId: string) => {
    setActiveWhatIfPreset(presetId);
    setWhatIfBusy(true);
    try {
      const res = await simulationEngineApi.evaluateWhatIf({
        preset: presetId,
        profileCode: selectedProfileCode,
        trafficParams: {
          virtualUsers,
          expectedUsers: workload.expectedUsers,
          targetRps,
          durationSec: 60,
        },
        irmConfig: buildCurrentIrmPayload(),
      });
      setWhatIfResult(res);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'What-if analysis failed.');
    } finally {
      setWhatIfBusy(false);
    }
  };

  const handleRunQwenAnalysis = async () => {
    if (!activeJob?.jobId) return;
    setAiBusy(true);
    setErrorBanner(null);
    try {
      const aiDto: SimulationAiAnalysisDto = await simulationEngineApi.runQwenAiAnalysis(
        activeJob.jobId,
        useOrgAuth
      );
      const updatedJob: FullSimulationJobDto = { ...activeJob, aiAnalysis: aiDto };
      setActiveJob(updatedJob);
      onActiveJobUpdate?.(updatedJob);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Qwen AI optimization analysis failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleExportCombinedReport = async (format: 'pdf' | 'json') => {
    setExportBusy(true);
    try {
      const payload = {
        jobId: activeJob?.jobId,
        multiCloudComparison: comparisonMatrix ?? undefined,
        irmBlueprint: buildCurrentIrmPayload(),
      };
      if (format === 'pdf') {
        await simulationEngineApi.downloadCombinedPdf(payload, useOrgAuth);
      } else {
        await simulationEngineApi.downloadCombinedJson(payload, useOrgAuth);
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Combined report export failed.');
    } finally {
      setExportBusy(false);
    }
  };

  const updateCloudConfigRow = (
    idx: number,
    patch: Partial<CloudComparisonConfigInput>
  ) => {
    setCloudConfigs((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const handleAddCloudConfig = () => {
    const letter = String.fromCharCode(65 + cloudConfigs.length);
    setCloudConfigs((prev) => [
      ...prev,
      {
        configId: `cfg-custom-${Date.now()}`,
        name: `Configuration ${letter} · Hybrid / On-Prem Alternative`,
        provider: 'on-premise',
        serviceModel: 'IaaS',
        deploymentModel: 'On-Premise',
        pricingModel: 'ON_DEMAND',
        instanceTier: irmTier,
        instances: irmInstances,
        multiAz: false,
        cacheEnabled: true,
        cdnEnabled: false,
        storageGB: workload.storageGB || 400,
      },
    ]);
  };

  const isJobActive =
    runningBusy ||
    (liveSummary != null &&
      ['VALIDATING', 'QUEUED', 'INITIALIZING', 'RUNNING', 'COLLECTING_METRICS', 'ANALYZING'].includes(
        liveSummary.status
      ));

  const res = activeJob?.results;
  const chartSeries = liveTicks.length > 0 ? liveTicks : res?.timeSeries ?? [];
  const bottlenecks = activeJob?.bottlenecks ?? [];
  const bottleneckCategories = new Set(bottlenecks.map((b) => b.category));

  const statusTone = (st?: string): 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate' => {
    switch (st) {
      case 'HEALTHY':
      case 'COMPLETED':
      case 'VERIFIED':
        return 'emerald';
      case 'NEAR_CAPACITY':
      case 'DEGRADED':
      case 'RUNNING':
        return 'amber';
      case 'SATURATED':
      case 'FAILED':
      case 'CANCELLED':
      case 'TIMED_OUT':
        return 'rose';
      default:
        return 'indigo';
    }
  };

  return (
    <div className="space-y-5" data-testid="simulation-command-center">
      {/* Top Engine Capabilities & Progressive Sub-Navigation Bar */}
      <div className="cw-card p-4 sm:p-5 space-y-4 border-[#CFE8FF] bg-gradient-to-r from-[#F8FBFF] to-white">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0A2540] text-white text-[10.5px] font-mono font-semibold">
                <Activity className="w-3 h-3 text-[#5AD1FF]" />
                PHASE 5 · SIMULATION, REAL-TIME k6 LOAD TESTING &amp; MULTI-CLOUD LAB
              </span>
              {capabilities && (
                <>
                  <StatusPill
                    status={capabilities.k6Installed ? 'Grafana k6 v0.54 Ready' : 'k6 Unavailable'}
                    tone={capabilities.k6Installed ? 'emerald' : 'amber'}
                  />
                  <StatusPill
                    status={
                      capabilities.prometheusAvailable
                        ? 'Prometheus :9090 Live'
                        : 'Prometheus Offline'
                    }
                    tone={capabilities.prometheusAvailable ? 'emerald' : 'slate'}
                  />
                  <StatusPill status="OTel Bridge Active" tone="indigo" />
                </>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-semibold font-display text-[#0A2540]">
              Production Workload Simulation, Multi-Cloud Cost Comparison &amp; Qwen AI Optimizer
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncFromPhase1To4}
              className="cw-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
              title="Re-import current Phase 1-4 calculator inputs as Baseline"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#2459C9]" /> Sync Phase 1–4 Baseline
            </button>
            <button
              type="button"
              onClick={() => handleExportCombinedReport('pdf')}
              disabled={exportBusy || !activeJob}
              className="cw-btn-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export Combined PDF
            </button>
          </div>
        </div>

        {/* 4 Focused Sub-Views inside Phase 5 Command Center */}
        <div className="p-1 rounded-xl bg-[#EEF4FB] border border-[#D8E5F5] flex flex-wrap gap-1.5">
          {(
            [
              ['telemetry', '1. Control Center & Live Telemetry', Activity],
              ['topology', `2. Canonical IRM & Bottlenecks (${bottlenecks.length})`, Network],
              ['multicloud', '3. Multi-Cloud, Cost & What-If Lab', Cloud],
              ['ai', `4. Qwen AI Advisor & History (${jobHistory.length})`, Bot],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              data-testid={`sim-subview-${id}`}
              onClick={() => setSubView(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                subView === id
                  ? 'bg-[#0A2540] text-white shadow-sm'
                  : 'text-[#425466] hover:text-[#0A2540] hover:bg-white/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {errorBanner && (
        <NoticeBanner title="Simulation Governance / Execution Notice" tone="warning">
          {errorBanner}
        </NoticeBanner>
      )}

      {/* =====================================================================
          SUB-VIEW 1: CONTROL CENTER, 8 PROFILES, k6 RUNNER & LIVE TELEMETRY
         ===================================================================== */}
      {subView === 'telemetry' && (
        <div className="space-y-5">
          {/* 8 Built-in Platform Workload Profiles */}
          <div className="cw-card p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                  1. Platform-Specific Workload Intelligence Profile (8 Built-In Profiles)
                </h3>
                <p className="text-[11.5px] text-[#5C6B80]">
                  Switching application profiles updates endpoint distributions and arrival models without resetting your configured VUs, RPS, or IRM resources.
                </p>
              </div>
              {activeProfile && (
                <StatusPill
                  status={`${activeProfile.parameterSource} · R/W ${activeProfile.readWriteRatio} · ${activeProfile.arrivalDistribution}`}
                  tone="indigo"
                />
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {profiles.map((prf) => {
                const selected = prf.profileCode === selectedProfileCode;
                return (
                  <button
                    key={prf.profileCode}
                    type="button"
                    data-testid={`profile-btn-${prf.profileCode}`}
                    onClick={() => handleSelectProfile(prf.profileCode)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      selected
                        ? 'border-[1.5px] border-[#2459C9] bg-[#EAF4FF] text-[#0A2540] shadow-xs'
                        : 'border-[#E3E8EE] bg-white hover:bg-[#F8FAFC] text-[#425466]'
                    }`}
                  >
                    <div className="text-[11px] font-semibold leading-tight line-clamp-2">
                      {prf.displayName.split('/')[0].trim()}
                    </div>
                    <div className="text-[9.5px] font-mono text-[#5C6B80] mt-1">
                      {prf.readWriteRatio} R/W
                    </div>
                  </button>
                );
              })}
            </div>

            {activeProfile && (
              <div className="cw-surface-subtle p-3.5 rounded-xl space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#0A2540]">
                    {activeProfile.displayName} — Default Operations Mix:
                  </span>
                  <span className="font-mono text-[11px] text-[#2459C9]">
                    Complexity: {activeProfile.requestComplexity} · Target Cache Hit:{' '}
                    {activeProfile.cacheHitRatioPct}% · SLO P95 ≤{' '}
                    {activeProfile.sloThresholds?.healthyP95Ms ?? 180}ms
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeProfile.defaultEndpoints.map((ep, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-md bg-white border border-[#E3E8EE] font-mono text-[10.5px] text-[#0A2540]"
                    >
                      <strong>{ep.method}</strong> {ep.path} ({ep.weightPct}%)
                    </span>
                  ))}
                </div>
                <p className="text-[11px] text-[#5C6B80] italic">{activeProfile.disclaimer}</p>
              </div>
            )}
          </div>

          {/* Mode A vs Mode B Control Panel + Emergency STOP */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 cw-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                  2. Simulation Mode &amp; Traffic Generator
                </h3>
                <EpistemicBadge
                  source={simMode === 'REAL_HTTP_K6' ? 'connected-api' : 'simulated'}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="mode-btn-theoretical"
                  onClick={() => handleSwitchSimMode('THEORETICAL')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    simMode === 'THEORETICAL'
                      ? 'border-[2px] border-[#0A2540] bg-[#F8FAFC]'
                      : 'border-[#E3E8EE] bg-white'
                  }`}
                >
                  <div className="text-xs font-semibold text-[#0A2540]">
                    Mode A · Theoretical Model
                  </div>
                  <div className="text-[10px] font-mono text-[#5C6B80] mt-0.5">
                    SIMULATED_THEORETICAL_ESTIMATE
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="mode-btn-k6"
                  onClick={() => handleSwitchSimMode('REAL_HTTP_K6')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    simMode === 'REAL_HTTP_K6'
                      ? 'border-[2px] border-[#2459C9] bg-[#F0F7FF]'
                      : 'border-[#E3E8EE] bg-white'
                  }`}
                >
                  <div className="text-xs font-semibold text-[#2459C9]">
                    Mode B · Grafana k6 HTTP
                  </div>
                  <div className="text-[10px] font-mono text-[#059669] mt-0.5">
                    ACTUAL_MEASURED LIVE TRAFFIC
                  </div>
                </button>
              </div>

              {simMode === 'REAL_HTTP_K6' && (
                <div className="p-3.5 rounded-xl bg-[#F0F7FF] border border-[#CFE8FF] space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0A2540] inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#2459C9]" /> Authorized Target &amp;
                      k6 Executor
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const base =
                          capabilities?.controlledSandboxTargetUrl?.split(
                            '/api/v1/public/sandbox-target/'
                          )[0] || getConfiguredApiBaseUrl();
                        setTargetUrl(`${base}/api/v1/public/sandbox-target/${selectedProfileCode}`);
                        setAuthMethod('LOCAL_CONTROLLED_SANDBOX');
                      }}
                      className="text-[10.5px] font-mono font-semibold text-[#2459C9] underline"
                    >
                      Use Controlled Sandbox
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#425466] mb-1">
                      Target HTTP/HTTPS Endpoint
                    </label>
                    <input
                      data-testid="k6-target-url-input"
                      value={targetUrl}
                      onChange={(e) => setTargetUrl(e.target.value)}
                      className="w-full px-3 py-1.5 border rounded-lg font-mono text-[11px] bg-white"
                      placeholder="http://127.0.0.1:8080/api/v1/public/sandbox-target/college-erp"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-[#425466] mb-1">
                        k6 Execution Strategy
                      </label>
                      <select
                        data-testid="k6-executor-select"
                        value={executorType}
                        onChange={(e) => setExecutorType(e.target.value as K6ExecutorType)}
                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs bg-white font-semibold"
                      >
                        {K6_EXECUTORS.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#425466] mb-1">
                        Ownership Verification
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          value={authMethod}
                          onChange={(e) =>
                            setAuthMethod(
                              e.target.value as
                                | 'LOCAL_CONTROLLED_SANDBOX'
                                | 'DNS_TXT'
                                | 'WELL_KNOWN_HTTP'
                                | 'ADMIN_SANDBOX_APPROVAL'
                            )
                          }
                          className="flex-1 min-w-0 px-2 py-1.5 border rounded-lg text-[11px] bg-white"
                        >
                          <option value="LOCAL_CONTROLLED_SANDBOX">Local Sandbox</option>
                          <option value="DNS_TXT">DNS TXT Proof</option>
                          <option value="WELL_KNOWN_HTTP">.well-known File</option>
                          {useOrgAuth && (
                            <option value="ADMIN_SANDBOX_APPROVAL">Admin Approval</option>
                          )}
                        </select>
                        <button
                          type="button"
                          data-testid="verify-target-btn"
                          onClick={handleVerifyTargetAuthorization}
                          className="px-2.5 py-1.5 rounded-lg bg-[#2459C9] text-white font-semibold text-[11px] shrink-0"
                        >
                          Verify
                        </button>
                      </div>
                    </div>
                  </div>

                  {authStatusMsg && (
                    <div className="text-[10.5px] font-mono text-[#065F46] bg-[#D3F6EE]/70 border border-[#9FE6D8] rounded-lg px-2.5 py-1.5">
                      {authStatusMsg}
                    </div>
                  )}

                  <details className="text-[11px] text-[#425466]">
                    <summary className="cursor-pointer font-semibold">
                      Optional Runtime Auth Header (Redacted from DB/Reports)
                    </summary>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <input
                        value={authHeaderName}
                        onChange={(e) => setAuthHeaderName(e.target.value)}
                        placeholder="X-Staging-Token"
                        className="px-2.5 py-1 border rounded bg-white font-mono text-[11px]"
                      />
                      <input
                        type="password"
                        value={authHeaderValue}
                        onChange={(e) => setAuthHeaderValue(e.target.value)}
                        placeholder="Secret value (env-only)"
                        className="px-2.5 py-1 border rounded bg-white font-mono text-[11px]"
                      />
                    </div>
                  </details>
                </div>
              )}

              {/* Numeric Traffic Parameters */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-[#425466] mb-1">
                    Virtual Users (VUs)
                  </label>
                  <input
                    data-testid="sim-vus-input"
                    type="number"
                    min={1}
                    max={simMode === 'REAL_HTTP_K6' && !useOrgAuth ? 15 : 50000}
                    value={virtualUsers}
                    onChange={(e) => setVirtualUsers(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-1.5 border rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#425466] mb-1">
                    Target Requests / Sec (RPS)
                  </label>
                  <input
                    data-testid="sim-rps-input"
                    type="number"
                    min={1}
                    max={simMode === 'REAL_HTTP_K6' && !useOrgAuth ? 60 : 100000}
                    value={targetRps}
                    onChange={(e) => setTargetRps(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-1.5 border rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#425466] mb-1">
                    Duration (Seconds)
                  </label>
                  <input
                    data-testid="sim-duration-input"
                    type="number"
                    min={5}
                    max={simMode === 'REAL_HTTP_K6' && !useOrgAuth ? 20 : 3600}
                    value={durationSec}
                    onChange={(e) => setDurationSec(Math.max(5, Number(e.target.value) || 10))}
                    className="w-full px-3 py-1.5 border rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#425466] mb-1">
                    Burst Multiplier ({burstIntensity}x)
                  </label>
                  <input
                    type="number"
                    step={0.25}
                    min={1}
                    max={25}
                    value={burstIntensity}
                    onChange={(e) => setBurstIntensity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-1.5 border rounded-xl font-mono"
                  />
                </div>
              </div>

              {/* Quick IRM Baseline Adjusters */}
              <div className="pt-2 border-t border-[#EEF2F7] grid grid-cols-3 gap-2 text-xs">
                <div>
                  <label className="block text-[10.5px] font-mono text-[#5C6B80] mb-1">
                    PROVIDER
                  </label>
                  <select
                    value={irmProvider}
                    onChange={(e) => setIrmProvider(e.target.value)}
                    className="w-full px-2 py-1.5 border rounded-lg font-semibold"
                  >
                    <option value="aws">AWS</option>
                    <option value="azure">Azure</option>
                    <option value="gcp">GCP</option>
                    <option value="private-cloud">Private Cloud</option>
                    <option value="on-premise">On-Premise</option>
                    <option value="abes-demo">ABES Rate Card</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-mono text-[#5C6B80] mb-1">
                    INSTANCES
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={64}
                    value={irmInstances}
                    onChange={(e) => setIrmInstances(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-2.5 py-1.5 border rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-mono text-[#5C6B80] mb-1">
                    NODE TIER
                  </label>
                  <select
                    value={irmTier}
                    onChange={(e) => setIrmTier(e.target.value as 'small' | 'medium' | 'large')}
                    className="w-full px-2 py-1.5 border rounded-lg font-semibold"
                  >
                    <option value="small">Small (2 vCPU)</option>
                    <option value="medium">Medium (4 vCPU)</option>
                    <option value="large">Large (8 vCPU)</option>
                  </select>
                </div>
              </div>

              {/* Action Buttons: Start + Prominent Red EMERGENCY STOP */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  data-testid="start-simulation-btn"
                  disabled={isJobActive}
                  onClick={() => handleStartSimulation()}
                  className="flex-1 cw-btn-cobalt py-2.5 px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {simMode === 'REAL_HTTP_K6'
                      ? isJobActive
                        ? 'Executing Live Grafana k6...'
                        : 'Launch Authorized k6 Load Test'
                      : 'Run Analytical Simulation'}
                  </span>
                </button>

                {isJobActive && (
                  <button
                    type="button"
                    data-testid="emergency-stop-btn"
                    disabled={stoppingBusy}
                    onClick={handleEmergencyStop}
                    className="px-4 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>{stoppingBusy ? 'STOPPING...' : 'EMERGENCY STOP'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Lifecycle Progress + 12 Provenance-Labeled KPIs */}
            <div className="lg:col-span-7 space-y-4">
              {/* Lifecycle Stepper Card */}
              {liveSummary && (
                <div className="cw-card p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[#0A2540]">
                        Job: {liveSummary.jobId}
                      </span>
                      <StatusPill
                        status={`${liveSummary.status} · ${liveSummary.currentStage}`}
                        tone={statusTone(liveSummary.status)}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-[#5C6B80]">
                      Elapsed: {liveSummary.elapsedSec}s / {liveSummary.durationSec}s (
                      {liveSummary.progressPct}%)
                      {liveSummary.workerId ? ` · Worker ${liveSummary.workerId}` : ''}
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-[#EEF2F7] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        liveSummary.status === 'CANCELLED' || liveSummary.status === 'FAILED'
                          ? 'bg-rose-500'
                          : 'bg-[#2459C9]'
                      }`}
                      style={{ width: `${Math.max(5, liveSummary.progressPct)}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {LIFECYCLE_STEPS.map((st) => {
                      const activeIdx = LIFECYCLE_STEPS.indexOf(
                        liveSummary.status as (typeof LIFECYCLE_STEPS)[number]
                      );
                      const thisIdx = LIFECYCLE_STEPS.indexOf(st);
                      const done = liveSummary.status === 'COMPLETED' || thisIdx <= activeIdx;
                      return (
                        <span
                          key={st}
                          className={`px-2 py-0.5 rounded text-[9.5px] font-mono ${
                            done
                              ? 'bg-[#EAF4FF] text-[#2459C9] font-semibold'
                              : 'bg-[#F8FAFC] text-[#8CA2C0]'
                          }`}
                        >
                          {st}
                        </span>
                      );
                    })}
                  </div>

                  {liveSummary.failureReason && (
                    <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 font-mono">
                      {liveSummary.failureReason}
                    </div>
                  )}
                </div>
              )}

              {/* Provenance Honesty Banner */}
              {res && (
                <div
                  className={`rounded-xl px-4 py-2.5 border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    res.provenance === 'ACTUAL_MEASURED'
                      ? 'bg-[#D3F6EE]/55 border-[#9FE6D8] text-[#065F46]'
                      : 'bg-[#EAF4FF] border-[#CFE8FF] text-[#1E40AF]'
                  }`}
                >
                  <div className="font-semibold">
                    [{res.provenance}] {res.telemetryNotice}
                  </div>
                  <StatusPill
                    status={`SLO: ${res.performanceStatus}`}
                    tone={statusTone(res.performanceStatus)}
                  />
                </div>
              )}

              {/* 12 Core Performance, Utilization & Cost KPI Cards */}
              {res && (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                  <div className="cw-card p-3.5">
                    <div className="text-[10.5px] font-mono text-[#5C6B80]">AVG / P50 LATENCY</div>
                    <div className="text-lg font-semibold font-display text-[#0A2540] mt-1">
                      {res.avgLatencyMs}ms{' '}
                      <span className="text-xs text-[#5C6B80]">/ {res.p50LatencyMs}ms</span>
                    </div>
                    <div className="text-[10px] font-mono text-[#2459C9] mt-1">{res.provenance}</div>
                  </div>

                  <div className="cw-card p-3.5">
                    <div className="text-[10.5px] font-mono text-[#5C6B80]">P95 / P99 TAIL</div>
                    <div className="text-lg font-semibold font-display text-[#0A2540] mt-1">
                      {res.p95LatencyMs}ms{' '}
                      <span className="text-xs text-[#5C6B80]">/ {res.p99LatencyMs}ms</span>
                    </div>
                    <div className="text-[10px] font-mono text-[#5C6B80] mt-1">
                      Max {res.maxLatencyMs}ms
                    </div>
                  </div>

                  <div className="cw-card p-3.5">
                    <div className="text-[10.5px] font-mono text-[#5C6B80]">THROUGHPUT (RPS)</div>
                    <div className="text-lg font-semibold font-display text-[#0A2540] mt-1">
                      {res.achievedRps} RPS
                    </div>
                    <div className="text-[10px] font-mono text-[#059669] mt-1">
                      Cap: {res.maxSustainableRps} RPS
                    </div>
                  </div>

                  <div className="cw-card p-3.5">
                    <div className="text-[10.5px] font-mono text-[#5C6B80]">HTTP REQUESTS</div>
                    <div className="text-lg font-semibold font-display text-[#0A2540] mt-1">
                      {res.totalRequests.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[10px] font-mono text-[#5C6B80] mt-1">
                      2xx: {res.http2xx.toLocaleString('en-IN')} · Fail: {res.failedRequests}
                    </div>
                  </div>

                  <div className="cw-card p-3.5">
                    <div className="text-[10.5px] font-mono text-[#5C6B80]">ERROR RATE</div>
                    <div
                      className={`text-lg font-semibold font-display mt-1 ${
                        res.errorRatePct > 1 ? 'text-rose-600' : 'text-[#059669]'
                      }`}
                    >
                      {res.errorRatePct}%
                    </div>
                    <div className="text-[10px] font-mono text-[#5C6B80] mt-1">
                      Checks ✓ {res.checksPassed}
                    </div>
                  </div>

                  <div className="cw-card p-3.5">
                    <div className="text-[10.5px] font-mono text-[#5C6B80]">CPU UTILIZATION</div>
                    <div className="text-lg font-semibold font-display text-[#0A2540] mt-1">
                      {res.cpuUtilizationPct != null ? `${res.cpuUtilizationPct}%` : 'Ext. Only'}
                    </div>
                    <div className="text-[10px] font-mono text-[#5C6B80] mt-1">
                      {res.internalTelemetryAvailable ? 'Prometheus Live' : res.provenance}
                    </div>
                  </div>

                  <div className="cw-card p-3.5">
                    <div className="text-[10.5px] font-mono text-[#5C6B80]">MEMORY / DB POOL</div>
                    <div className="text-lg font-semibold font-display text-[#0A2540] mt-1">
                      {res.memoryUtilizationPct != null ? `${res.memoryUtilizationPct}%` : 'N/A'} /{' '}
                      {res.dbConnUtilizationPct != null ? `${res.dbConnUtilizationPct}%` : 'N/A'}
                    </div>
                    <div className="text-[10px] font-mono text-[#5C6B80] mt-1">
                      Headroom: {res.capacityHeadroomPct}%
                    </div>
                  </div>

                  <div className="cw-card p-3.5 bg-[#F8FBFF] border-[#CFE8FF]">
                    <div className="text-[10.5px] font-mono text-[#2459C9]">MONTHLY COST</div>
                    <div className="text-lg font-semibold font-display text-[#0A2540] mt-1">
                      {formatINR(res.estimatedMonthlyCostINR)}
                    </div>
                    <div className="text-[10px] font-mono text-[#5C6B80] mt-1">
                      {res.networkThroughputMbps} Mbps · {irmProvider.toUpperCase()}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Synchronized Time-Series Charts */}
          {chartSeries.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="cw-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                    Response Latency Trajectory (Avg vs P95 vs P99 ms)
                  </h3>
                  <span className="text-[10.5px] font-mono text-[#2459C9]">
                    {simMode === 'REAL_HTTP_K6' ? 'ACTUAL_MEASURED STREAM' : 'ANALYTICAL STEP CURVE'}
                  </span>
                </div>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartSeries}>
                      <CartesianGrid {...CHART_GRID_PROPS} />
                      <XAxis dataKey="label" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                      <YAxis
                        tick={CHART_AXIS_TICK}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `${v}ms`}
                      />
                      <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => `${v} ms`} />} />
                      <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                      <Line
                        type="monotone"
                        dataKey="avgLatencyMs"
                        name="Avg Latency"
                        stroke="#10B981"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="p95LatencyMs"
                        name="P95 Latency"
                        stroke="#2459C9"
                        strokeWidth={2.4}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="p99LatencyMs"
                        name="P99 Tail"
                        stroke="#FF8A6B"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="cw-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                    Request Throughput (RPS), Virtual Users &amp; Error Rate
                  </h3>
                  <span className="text-[10.5px] font-mono text-[#5C6B80]">
                    {chartSeries.length} Intervals
                  </span>
                </div>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartSeries}>
                      <CartesianGrid {...CHART_GRID_PROPS} />
                      <XAxis dataKey="label" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                      <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                      <Tooltip content={<CloudWiseChartTooltip />} />
                      <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                      <Area
                        type="monotone"
                        dataKey="rps"
                        name="Requests / Sec"
                        stroke="#2459C9"
                        fill="#CFE8FF"
                        fillOpacity={0.55}
                      />
                      <Area
                        type="monotone"
                        dataKey="vus"
                        name="Active VUs"
                        stroke="#0A2540"
                        fill="#E2E8F0"
                        fillOpacity={0.4}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          SUB-VIEW 2: LIVE CANONICAL IRM TOPOLOGY & DETERMINISTIC BOTTLENECKS
         ===================================================================== */}
      {subView === 'topology' && (
        <div className="space-y-5">
          <div className="cw-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold font-display text-[#0A2540]">
                  Interactive Canonical Infrastructure Resource Model (IRM v1.0.0)
                </h3>
                <p className="text-xs text-[#5C6B80]">
                  Toggle or resize IRM tiers below—saturated components highlight automatically and recalculate costs + latency in one click.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  updateAutoscalingPolicy({
                    enabled: irmAutoscaling,
                    instanceTier: irmTier,
                    minInstances: irmInstances,
                  });
                  updateArchitectureMeta({
                    multiAz: irmMultiAz,
                    cacheEnabled: irmCacheEnabled,
                    cdnEnabled: irmCdnEnabled,
                  });
                  void handleStartSimulation();
                }}
                className="cw-btn-cobalt px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" /> Apply IRM Changes &amp; Re-Simulate
              </button>
            </div>

            {/* Interactive IRM Toggles */}
            <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl bg-[#F6F9FC] border border-[#E3E8EE] text-xs">
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={irmCdnEnabled}
                  onChange={(e) => setIrmCdnEnabled(e.target.checked)}
                />
                Edge CDN
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={irmCacheEnabled}
                  onChange={(e) => setIrmCacheEnabled(e.target.checked)}
                />
                Redis Cache
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={irmMultiAz}
                  onChange={(e) => setIrmMultiAz(e.target.checked)}
                />
                Multi-AZ HA
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={irmAutoscaling}
                  onChange={(e) => setIrmAutoscaling(e.target.checked)}
                />
                Autoscaling (70% CPU)
              </label>
              <div className="inline-flex items-center gap-1.5 ml-auto">
                <span className="font-mono text-[#5C6B80]">App Nodes:</span>
                <input
                  type="number"
                  min={1}
                  max={32}
                  value={irmInstances}
                  onChange={(e) => setIrmInstances(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 px-2 py-1 border rounded bg-white font-mono"
                />
              </div>
            </div>

            {/* Visual Flow Nodes */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {[
                {
                  key: 'USERS',
                  title: 'Traffic Ingress',
                  sub: `${virtualUsers} VUs · ${targetRps} RPS`,
                  enabled: true,
                  hot: false,
                },
                {
                  key: 'DNS',
                  title: 'Managed DNS',
                  sub: 'Anycast Geo-DNS',
                  enabled: true,
                  hot: false,
                },
                {
                  key: 'NETWORK',
                  title: 'Edge CDN & WAF',
                  sub: irmCdnEnabled ? 'Multi-PoP Active' : 'Bypassed (Origin)',
                  enabled: irmCdnEnabled,
                  hot: bottleneckCategories.has('NETWORK'),
                },
                {
                  key: 'APPLICATION',
                  title: 'L7 Load Balancer',
                  sub: irmMultiAz ? 'Multi-AZ ALB' : 'Single-AZ LB',
                  enabled: true,
                  hot: bottleneckCategories.has('APPLICATION'),
                },
                {
                  key: 'COMPUTE',
                  title: `App Tier (${irmInstances}×)`,
                  sub: `${irmTier.toUpperCase()} · CPU ${res?.cpuUtilizationPct ?? '—'}%`,
                  enabled: true,
                  hot: bottleneckCategories.has('COMPUTE'),
                },
                {
                  key: 'CACHE',
                  title: 'Redis Cache',
                  sub: irmCacheEnabled
                    ? `Hit ${res?.cacheHitRatioPct ?? 72}%`
                    : 'Disabled',
                  enabled: irmCacheEnabled,
                  hot: bottleneckCategories.has('CACHE'),
                },
                {
                  key: 'DATABASE',
                  title: 'Primary RDBMS',
                  sub: `${irmMultiAz ? 'Multi-AZ' : 'Single'} · Pool ${res?.dbConnUtilizationPct ?? '—'}%`,
                  enabled: true,
                  hot: bottleneckCategories.has('DATABASE'),
                },
                {
                  key: 'STORAGE',
                  title: 'Object Vault',
                  sub: `${workload.storageGB} GB + Backups`,
                  enabled: true,
                  hot: false,
                },
              ].map((node, i) => (
                <div
                  key={node.key}
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                    node.hot
                      ? 'border-[2px] border-rose-500 bg-rose-50/80 shadow-xs'
                      : !node.enabled
                      ? 'border-dashed border-slate-300 bg-slate-50 opacity-65'
                      : 'border-[#CFE8FF] bg-[#F8FBFF]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-[#5C6B80]">0{i + 1}</span>
                    {node.hot ? (
                      <span className="text-rose-700 font-bold">BOTTLENECK</span>
                    ) : (
                      <span className="text-[#059669]">{node.enabled ? 'ACTIVE' : 'OFF'}</span>
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#0A2540]">{node.title}</div>
                    <div className="text-[10.5px] font-mono text-[#5C6B80] mt-0.5">{node.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Deterministic Bottleneck Cards */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold font-display text-[#0A2540]">
              Deterministic Infrastructure Bottleneck Diagnostics ({bottlenecks.length})
            </h3>
            {bottlenecks.length === 0 ? (
              <div className="cw-card p-5 flex items-center gap-3 text-xs text-[#065F46] bg-[#D3F6EE]/35 border-[#9FE6D8]">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-[#059669]" />
                <div>
                  <strong>Zero Saturation Bottlenecks Triggered:</strong> Current Canonical IRM sizing maintains healthy CPU, connection pool, cache offload, and tail latency margins at {targetRps} RPS.
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bottlenecks.map((bn) => (
                  <div
                    key={bn.id}
                    className="cw-card p-5 space-y-2.5 border-l-4 border-l-rose-500"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0A2540]">
                        {bn.category} · {bn.componentAffected}
                      </span>
                      <StatusPill
                        status={`${bn.severity} · ${bn.triggerMetric}`}
                        tone={bn.severity === 'CRITICAL' || bn.severity === 'HIGH' ? 'rose' : 'amber'}
                      />
                    </div>
                    <p className="text-xs text-[#425466]">
                      <strong>Evidence:</strong> {bn.observedEvidence}
                    </p>
                    <p className="text-xs text-[#425466]">
                      <strong>Root-Cause Hypothesis:</strong> {bn.rootCauseHypothesis}
                    </p>
                    <div className="cw-surface-subtle p-3 rounded-lg text-xs space-y-1">
                      <div className="text-[#0A2540]">
                        <strong>Remediation:</strong> {bn.recommendedRemediation}
                      </div>
                      <div className="text-[#5C6B80]">
                        <strong>Trade-off:</strong> {bn.expectedTradeoffs} (Est. Δ{' '}
                        {bn.estimatedCostImpactInr >= 0
                          ? `+${formatINR(bn.estimatedCostImpactInr)}/mo`
                          : `-${formatINR(Math.abs(bn.estimatedCostImpactInr))}/mo`}
                        )
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-VIEW 3: MULTI-CLOUD SIDE-BY-SIDE, COST RECALCULATION & WHAT-IF LAB
         ===================================================================== */}
      {subView === 'multicloud' && (
        <div className="space-y-5">
          <div className="cw-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold font-display text-[#0A2540]">
                  Side-by-Side Cloud Provider &amp; Deployment Architecture Comparison
                </h3>
                <p className="text-xs text-[#5C6B80]">
                  All configurations are evaluated under identical workload inputs ({virtualUsers} VUs · {targetRps} RPS · {selectedProfileCode}). Modifying any parameter recalculates monthly/multi-year TCO and latency immediately.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddCloudConfig}
                  className="cw-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Alternative Config
                </button>
                <button
                  type="button"
                  disabled={comparingBusy}
                  onClick={() => refreshMultiCloudComparison(cloudConfigs, true)}
                  className="cw-btn-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${comparingBusy ? 'animate-spin' : ''}`} />
                  Save Comparison Snapshot
                </button>
              </div>
            </div>

            {comparisonMatrix && (
              <div className="text-[11px] font-mono text-[#425466] bg-[#F8FAFC] border border-[#E3E8EE] rounded-xl px-3.5 py-2">
                {comparisonMatrix.comparisonDisclaimer} (Catalog {comparisonMatrix.pricingVersion})
              </div>
            )}

            {/* Editable Side-by-Side Configuration Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {cloudConfigs.map((cfg, idx) => {
                const evalRow = comparisonMatrix?.configurations[idx];
                return (
                  <div
                    key={cfg.configId}
                    className={`p-4 rounded-2xl border space-y-3 ${
                      idx === 0
                        ? 'border-[2px] border-[#0A2540] bg-[#F8FBFF]'
                        : 'border-[#E3E8EE] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <input
                        value={cfg.name}
                        onChange={(e) => updateCloudConfigRow(idx, { name: e.target.value })}
                        className="text-xs font-semibold text-[#0A2540] bg-transparent border-b border-transparent focus:border-[#2459C9] w-full"
                      />
                      {idx === 0 && <StatusPill status="Baseline" tone="obsidian" />}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-[10px] font-mono text-[#5C6B80]">PROVIDER</span>
                        <select
                          value={cfg.provider}
                          onChange={(e) => updateCloudConfigRow(idx, { provider: e.target.value })}
                          className="w-full px-2 py-1 border rounded bg-white font-semibold"
                        >
                          <option value="aws">AWS</option>
                          <option value="azure">Azure</option>
                          <option value="gcp">Google Cloud</option>
                          <option value="private-cloud">Private Cloud</option>
                          <option value="hybrid-cloud">Hybrid Cloud</option>
                          <option value="on-premise">On-Premise</option>
                          <option value="abes-demo">ABES Rate Card</option>
                        </select>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono text-[#5C6B80]">MODEL</span>
                        <select
                          value={cfg.serviceModel}
                          onChange={(e) =>
                            updateCloudConfigRow(idx, { serviceModel: e.target.value })
                          }
                          className="w-full px-2 py-1 border rounded bg-white font-semibold"
                        >
                          <option value="IaaS">IaaS</option>
                          <option value="PaaS">PaaS</option>
                          <option value="SaaS">SaaS</option>
                        </select>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono text-[#5C6B80]">PRICING</span>
                        <select
                          value={cfg.pricingModel}
                          onChange={(e) =>
                            updateCloudConfigRow(idx, {
                              pricingModel: e.target.value as
                                | 'ON_DEMAND'
                                | 'RESERVED_1YR'
                                | 'SAVINGS_PLAN',
                            })
                          }
                          className="w-full px-2 py-1 border rounded bg-white font-semibold"
                        >
                          <option value="ON_DEMAND">On-Demand</option>
                          <option value="SAVINGS_PLAN">Savings Plan (-28%)</option>
                          <option value="RESERVED_1YR">Reserved (-40%)</option>
                        </select>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono text-[#5C6B80]">
                          NODES &amp; TIER
                        </span>
                        <div className="flex gap-1">
                          <input
                            type="number"
                            min={1}
                            max={64}
                            value={cfg.instances}
                            onChange={(e) =>
                              updateCloudConfigRow(idx, {
                                instances: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-12 px-1.5 py-1 border rounded font-mono"
                          />
                          <select
                            value={cfg.instanceTier}
                            onChange={(e) =>
                              updateCloudConfigRow(idx, {
                                instanceTier: e.target.value as 'small' | 'medium' | 'large',
                              })
                            }
                            className="flex-1 px-1 py-1 border rounded font-semibold"
                          >
                            <option value="small">S</option>
                            <option value="medium">M</option>
                            <option value="large">L</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-[11px]">
                      <label className="inline-flex items-center gap-1">
                        <input
                          type="checkbox"
                          checked={cfg.multiAz}
                          onChange={(e) => updateCloudConfigRow(idx, { multiAz: e.target.checked })}
                        />
                        Multi-AZ
                      </label>
                      <label className="inline-flex items-center gap-1">
                        <input
                          type="checkbox"
                          checked={cfg.cacheEnabled}
                          onChange={(e) =>
                            updateCloudConfigRow(idx, { cacheEnabled: e.target.checked })
                          }
                        />
                        Cache
                      </label>
                      <label className="inline-flex items-center gap-1">
                        <input
                          type="checkbox"
                          checked={cfg.cdnEnabled}
                          onChange={(e) =>
                            updateCloudConfigRow(idx, { cdnEnabled: e.target.checked })
                          }
                        />
                        CDN
                      </label>
                    </div>

                    {evalRow && (
                      <div className="pt-2.5 border-t border-[#EEF2F7] space-y-1.5 text-xs">
                        <div className="flex items-baseline justify-between">
                          <span className="text-lg font-bold font-display text-[#0A2540]">
                            {formatINR(evalRow.monthlyCostINR)}
                            <span className="text-[11px] font-normal text-[#5C6B80]">/mo</span>
                          </span>
                          {!evalRow.isBaseline && (
                            <span
                              className={`text-[10.5px] font-mono font-semibold ${
                                evalRow.monthlyDeltaVsBaselineINR <= 0
                                  ? 'text-[#059669]'
                                  : 'text-amber-700'
                              }`}
                            >
                              {evalRow.monthlyDeltaVsBaselineINR <= 0 ? '' : '+'}
                              {formatINR(evalRow.monthlyDeltaVsBaselineINR)} (
                              {evalRow.pctChangeVsBaseline}%)
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-[11px] font-mono text-[#425466]">
                          <span>P95: {evalRow.p95LatencyMs}ms</span>
                          <span>Cap: {evalRow.maxSustainableRps} RPS</span>
                          <span>CPU: {evalRow.cpuUtilizationPct}%</span>
                          <span>3Y TCO: ₹{Math.round(evalRow.threeYearTcoINR / 1000)}k</span>
                        </div>
                        <p className="text-[10.5px] text-[#5C6B80] leading-snug">
                          {evalRow.tradeoffExplanation}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Comparison Bar Chart */}
            {comparisonMatrix && (
              <div className="h-56 pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonMatrix.configurations}>
                    <CartesianGrid {...CHART_GRID_PROPS} />
                    <XAxis dataKey="name" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={CHART_AXIS_TICK}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    />
                    <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => formatINR(v)} />} />
                    <Bar dataKey="monthlyCostINR" name="Monthly Spend (INR)" fill="#2459C9" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 12-Preset Infrastructure What-If Simulator */}
          <div className="cw-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                  12-Scenario Infrastructure &amp; Chaos What-If Engine
                </h3>
                <p className="text-xs text-[#5C6B80]">
                  Test flash traffic surges, cache/autoscaling loss, DB throttling, and AZ outages instantly against your Canonical IRM.
                </p>
              </div>
              <EpistemicBadge source="simulated" />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {WHAT_IF_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`whatif-btn-${p.id}`}
                  disabled={whatIfBusy}
                  onClick={() => handleRunWhatIf(p.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                    activeWhatIfPreset === p.id
                      ? 'bg-[#0A2540] text-white border-[#0A2540]'
                      : 'bg-white text-[#425466] border-[#E3E8EE] hover:border-[#2459C9]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {whatIfResult && (
              <div className="cw-surface-subtle p-4 rounded-xl space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#0A2540]">
                    Scenario: {whatIfResult.infrastructureChanges}
                  </span>
                  <StatusPill
                    status={`Status: ${whatIfResult.simulation.performanceStatus}`}
                    tone={statusTone(whatIfResult.simulation.performanceStatus)}
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono">
                  <div>
                    <span className="text-[10px] text-[#5C6B80] block">P95 LATENCY</span>
                    <strong>{whatIfResult.simulation.p95LatencyMs} ms</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5C6B80] block">CPU / DB UTIL</span>
                    <strong>
                      {whatIfResult.simulation.cpuUtilizationPct}% /{' '}
                      {whatIfResult.simulation.dbUtilizationPct}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5C6B80] block">ERROR PROB.</span>
                    <strong>{whatIfResult.simulation.errorRatePct}%</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5C6B80] block">MAX CAP RPS</span>
                    <strong>{whatIfResult.simulation.maxSustainableRps} RPS</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5C6B80] block">MONTHLY COST</span>
                    <strong className="text-[#2459C9]">
                      {formatINR(whatIfResult.simulation.estimatedMonthlyCostINR)}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-VIEW 4: QWEN3-4B AI OPTIMIZATION ADVISOR & PERSISTED JOB HISTORY
         ===================================================================== */}
      {subView === 'ai' && (
        <div className="space-y-5">
          <div className="cw-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold font-display text-[#0A2540]">
                    Qwen AI Simulation &amp; FinOps Optimization Advisor
                  </h3>
                  <EpistemicBadge source="ai-advisory" />
                </div>
                <p className="text-xs text-[#5C6B80] mt-0.5">
                  Interprets verified simulation telemetry and deterministic bottlenecks using local Qwen3-4B (Profile B) or Qwen3.6-35B-A3B (Profile A) without fabricating cloud prices.
                </p>
              </div>
              <button
                type="button"
                data-testid="run-qwen-sim-ai-btn"
                disabled={aiBusy || !activeJob}
                onClick={handleRunQwenAnalysis}
                className="cw-btn-cobalt px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className={`w-3.5 h-3.5 ${aiBusy ? 'animate-spin' : ''}`} />
                <span>
                  {aiBusy
                    ? 'Running Local Qwen Inference...'
                    : 'Analyze Simulation with Qwen AI'}
                </span>
              </button>
            </div>

            {activeJob?.aiAnalysis ? (
              <div className="space-y-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#EEEAFF]/60 border border-[#D8CEFF]">
                  <span className="font-mono font-semibold text-[#4C35B5]">
                    Model: {activeJob.aiAnalysis.modelId} ({activeJob.aiAnalysis.modelProfile}) ·
                    Schema: {activeJob.aiAnalysis.validationStatus}
                  </span>
                  <span className="font-mono text-[#5C6B80]">
                    Latency: {activeJob.aiAnalysis.latencyMs}ms · Confidence:{' '}
                    {activeJob.aiAnalysis.structuredOutput?.confidence || 'VERIFIED'}
                  </span>
                </div>

                {activeJob.aiAnalysis.errorMessage && (
                  <NoticeBanner title="AI Runtime Fallback Notice" tone="warning">
                    {activeJob.aiAnalysis.errorMessage}
                  </NoticeBanner>
                )}

                {activeJob.aiAnalysis.structuredOutput?.summary && (
                  <div className="cw-surface-subtle p-4 rounded-xl space-y-3">
                    <p className="text-sm font-medium text-[#0A2540] leading-relaxed">
                      {activeJob.aiAnalysis.structuredOutput.summary}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="font-mono text-[10.5px] text-[#2459C9] font-semibold mb-1">
                          ACTIONABLE OPTIMIZATION RECOMMENDATIONS
                        </div>
                        <ul className="list-disc pl-4 space-y-1 text-[#425466]">
                          {(activeJob.aiAnalysis.structuredOutput.recommendations ?? []).map(
                            (r, i) => (
                              <li key={i}>{r}</li>
                            )
                          )}
                        </ul>
                      </div>
                      <div>
                        <div className="font-mono text-[10.5px] text-[#4C35B5] font-semibold mb-1">
                          PERFORMANCE &amp; COST TRADE-OFFS
                        </div>
                        <ul className="list-disc pl-4 space-y-1 text-[#425466]">
                          {(activeJob.aiAnalysis.structuredOutput.performance_tradeoffs ?? []).map(
                            (t, i) => (
                              <li key={i}>{t}</li>
                            )
                          )}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="cw-surface-subtle p-5 rounded-xl text-xs text-[#5C6B80]">
                Click <strong>Analyze Simulation with Qwen AI</strong> above to generate a schema-validated bottleneck &amp; cost optimization report grounded in job{' '}
                <code className="font-mono text-[#0A2540]">{activeJob?.jobId ?? 'N/A'}</code>.
              </div>
            )}
          </div>

          {/* Persisted Simulation Job History */}
          <div className="cw-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                Persisted Simulation &amp; Load-Test Job History ({jobHistory.length})
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleExportCombinedReport('json')}
                  disabled={exportBusy || !activeJob}
                  className="cw-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" /> Export Combined JSON
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E8EE] text-[10.5px] font-mono text-[#5C6B80]">
                    <th className="py-2 pr-3">JOB ID</th>
                    <th className="py-2 pr-3">MODE &amp; PROVENANCE</th>
                    <th className="py-2 pr-3">PROFILE</th>
                    <th className="py-2 pr-3">LOAD</th>
                    <th className="py-2 pr-3">STATUS</th>
                    <th className="py-2 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7]">
                  {jobHistory.slice(0, 12).map((j) => (
                    <tr key={j.jobId} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 pr-3 font-mono font-semibold text-[#0A2540]">
                        {j.jobId}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px]">
                        {j.simulationMode} · {j.provenance}
                      </td>
                      <td className="py-2.5 pr-3">{j.profileCode}</td>
                      <td className="py-2.5 pr-3 font-mono">
                        {j.virtualUsers} VUs · {j.targetRps} RPS
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusPill status={j.status} tone={statusTone(j.status)} />
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleLoadHistoricalJob(j.jobId)}
                          className="text-[#2459C9] font-semibold hover:underline"
                        >
                          Load Run
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
