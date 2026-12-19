import { getConfiguredApiBaseUrl, requestJson } from '@/services/api/cloudwiseApi';
import { getOrCreateAnonymousOwnerKey } from '@/services/auth/meghastraAuthApi';

export type SimulationModeType = 'THEORETICAL' | 'REAL_HTTP_K6';
export type K6ExecutorType =
  | 'analytical'
  | 'constant-vus'
  | 'constant-arrival-rate'
  | 'ramping-vus'
  | 'ramping-arrival-rate'
  | 'spike'
  | 'stress'
  | 'soak'
  | 'smoke'
  | 'breakpoint';

export interface EngineCapabilitiesDto {
  k6Installed: boolean;
  k6BinaryPath: string;
  prometheusAvailable: boolean;
  prometheusEndpoint: string;
  openTelemetryBridge: string;
  activeWorkers: number;
  maxConcurrentJobs: number;
  controlledSandboxTargetUrl: string;
  governanceLimits: {
    publicMaxVus: number;
    publicMaxRps: number;
    publicMaxDurationSec: number;
    orgMaxVus: number;
    orgMaxRps: number;
    orgMaxDurationSec: number;
  };
}

export interface ProfileEndpointDto {
  method: 'GET' | 'POST';
  path: string;
  weightPct: number;
  operation: string;
  body?: string;
}

export interface SimulationProfileDto {
  id: string;
  profileCode: string;
  displayName: string;
  category: string;
  isBuiltin: boolean;
  parameterSource: 'PLATFORM_DEFAULT' | 'USER_CUSTOMIZED';
  defaultEndpoints: ProfileEndpointDto[];
  arrivalDistribution: string;
  readWriteRatio: string;
  avgReqPayloadKb: number;
  avgResPayloadKb: number;
  requestComplexity: string;
  cacheHitRatioPct: number;
  burstMultiplier: number;
  dependencies: string[];
  expectedIrmComponents: string[];
  sloThresholds: {
    healthyP95Ms: number;
    degradedP95Ms: number;
    maxErrorRatePct: number;
    maxCpuPct: number;
    maxDbConnPct: number;
  };
  disclaimer: string;
}

export interface LoadTestAuthorizationDto {
  authorizationId: string;
  targetOrigin: string;
  verificationMethod: string;
  verificationToken: string;
  status: 'PENDING' | 'VERIFIED' | 'EXPIRED';
  maxVusAllowed: number;
  maxRpsAllowed: number;
  maxDurationSec: number;
  expiresAt: string;
  instructions: string;
}

export interface SimulationTimeSeriesPoint {
  seq?: number;
  second: number;
  label: string;
  provenance?: string;
  vus: number;
  rps: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  errorRatePct: number;
  throughputMbps?: number;
  cpuUtilPct?: number | null;
  memoryUtilPct?: number | null;
  dbConnUtilPct?: number | null;
  instances?: number;
}

export interface DetailedCostBreakdownDto {
  pricingSource: string;
  pricingVersion: string;
  effectiveDate: string;
  currency: string;
  provider: string;
  serviceModel: string;
  deploymentModel: string;
  pricingModel: string;
  computeCostINR: number;
  licensingCostINR: number;
  onPremAmortizationINR: number;
  onPremMaintenanceINR: number;
  storageCostINR: number;
  networkEgressCostINR: number;
  databaseCostINR: number;
  cacheCostINR: number;
  cdnCostINR: number;
  loadBalancerCostINR: number;
  monitoringCostINR: number;
  totalMonthlyINR: number;
  annualCostINR: number;
  threeYearTcoINR: number;
  fiveYearTcoINR: number;
  costPerUserINR: number;
  costPerMillionRequestsINR: number;
  costPerRequestINR: number;
}

export interface SimulationResultDto {
  provenance: 'SIMULATED_THEORETICAL_ESTIMATE' | 'ACTUAL_MEASURED';
  performanceStatus: 'HEALTHY' | 'DEGRADED' | 'NEAR_CAPACITY' | 'SATURATED' | 'FAILED';
  avgLatencyMs: number;
  minLatencyMs: number;
  maxLatencyMs: number;
  p50LatencyMs: number;
  p90LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  achievedRps: number;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  http2xx: number;
  http3xx: number;
  http4xx: number;
  http5xx: number;
  timeoutCount: number;
  connectionFailures: number;
  droppedIterations: number;
  checksPassed: number;
  checksFailed: number;
  networkThroughputMbps: number;
  cpuUtilizationPct: number | null;
  memoryUtilizationPct: number | null;
  dbUtilizationPct: number | null;
  dbConnUtilizationPct: number | null;
  cacheHitRatioPct: number | null;
  queueDepth: number | null;
  errorRatePct: number;
  capacityHeadroomPct: number;
  maxSustainableRps: number;
  estimatedMonthlyCostINR: number;
  internalTelemetryAvailable: boolean;
  telemetryNotice: string;
  timeSeries: SimulationTimeSeriesPoint[];
  costBreakdown: DetailedCostBreakdownDto;
  limitations: string[];
}

export interface SimulationBottleneckDto {
  id: string;
  jobId: string;
  category: 'COMPUTE' | 'DATABASE' | 'CACHE' | 'NETWORK' | 'APPLICATION';
  componentAffected: string;
  observedEvidence: string;
  triggerMetric: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  rootCauseHypothesis: string;
  recommendedRemediation: string;
  expectedTradeoffs: string;
  estimatedCostImpactInr: number;
  createdAt: string;
}

export interface SimulationAiAnalysisDto {
  id: string;
  modelProfile: string;
  modelId: string;
  validationStatus: string;
  structuredOutput: {
    summary?: string;
    detected_bottlenecks?: string[];
    evidence?: string[];
    recommendations?: string[];
    cost_impact?: { baselineMonthlyINR?: number; optimizationNote?: string } | string;
    performance_tradeoffs?: string[];
    confidence?: string;
    limitations?: string[];
  };
  latencyMs: number;
  errorMessage?: string | null;
  createdAt: string;
}

export interface SimulationJobSummaryDto {
  jobId: string;
  simulationMode: SimulationModeType;
  profileCode: string;
  executorType: string;
  status: string;
  currentStage: string;
  targetUrl?: string | null;
  workerId?: string | null;
  virtualUsers: number;
  targetRps: number;
  durationSec: number;
  elapsedSec: number;
  remainingSec: number;
  progressPct: number;
  irmVersion: string;
  pricingVersion: string;
  provenance: string;
  failureReason?: string | null;
  createdAt: string;
  completedAt?: string | null;
}

export interface FullSimulationJobDto extends SimulationJobSummaryDto {
  trafficParams: Record<string, unknown>;
  appParams: Record<string, unknown>;
  irmConfig: Record<string, unknown>;
  results?: SimulationResultDto;
  bottlenecks: SimulationBottleneckDto[];
  aiAnalysis?: SimulationAiAnalysisDto;
  auditEvents: Array<{
    id: string;
    eventType: string;
    detail: string;
    actor: string;
    createdAt: string;
  }>;
}

export interface CloudComparisonConfigInput {
  configId: string;
  name: string;
  provider: string;
  serviceModel: string;
  deploymentModel: string;
  pricingModel: 'ON_DEMAND' | 'RESERVED_1YR' | 'SAVINGS_PLAN';
  instanceTier: 'small' | 'medium' | 'large';
  instances: number;
  multiAz: boolean;
  cacheEnabled: boolean;
  cdnEnabled: boolean;
  storageGB: number;
}

export interface MultiCloudEvaluatedRow {
  configId: string;
  name: string;
  isBaseline: boolean;
  provenance: string;
  configuration: CloudComparisonConfigInput;
  monthlyCostINR: number;
  annualCostINR: number;
  threeYearTcoINR: number;
  fiveYearTcoINR: number;
  costBreakdown: DetailedCostBreakdownDto;
  monthlyDeltaVsBaselineINR: number;
  annualSavingsVsBaselineINR: number;
  pctChangeVsBaseline: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  maxSustainableRps: number;
  cpuUtilizationPct: number;
  memoryUtilizationPct: number;
  dbUtilizationPct: number;
  errorRatePct: number;
  autoscalingMaxRps: number;
  availabilityCharacteristics: string;
  costPerUserINR: number;
  costPerMillionRequestsINR: number;
  costPerRequestINR: number;
  performanceStatus: string;
  tradeoffExplanation: string;
}

export interface MultiCloudComparisonDto {
  comparisonId?: string;
  profileCode: string;
  pricingVersion: string;
  identicalWorkloadGuaranteed: boolean;
  workloadInputs: Record<string, unknown>;
  comparisonDisclaimer: string;
  configurations: MultiCloudEvaluatedRow[];
}

export interface WhatIfResultDto {
  preset: string;
  provenance: string;
  infrastructureChanges: string;
  simulation: SimulationResultDto & Record<string, unknown>;
  bottlenecks: SimulationBottleneckDto[];
}

function getPublicHeaders(): Record<string, string> {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Anonymous-Owner-Key': getOrCreateAnonymousOwnerKey(),
  };
}

async function publicRequest<T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' = 'GET',
  body?: unknown
): Promise<T> {
  const base = getConfiguredApiBaseUrl().replace(/\/+$/, '');
  const res = await fetch(`${base}${path}`, {
    method,
    headers: getPublicHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(text) as { message?: string; error?: string };
      msg = parsed.message || parsed.error || msg;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return JSON.parse(text) as T;
}

export const simulationEngineApi = {
  getCapabilities: async (useOrgAuth = false): Promise<EngineCapabilitiesDto> => {
    if (useOrgAuth) {
      const { data } = await requestJson<EngineCapabilitiesDto>('/api/v1/simulations/capabilities');
      return data;
    }
    return publicRequest<EngineCapabilitiesDto>('/api/v1/public/simulations/capabilities');
  },

  listProfiles: async (useOrgAuth = false): Promise<SimulationProfileDto[]> => {
    if (useOrgAuth) {
      const { data } = await requestJson<SimulationProfileDto[]>('/api/v1/simulations/profiles');
      return data;
    }
    return publicRequest<SimulationProfileDto[]>('/api/v1/public/simulations/profiles');
  },

  customizeProfile: async (
    code: string,
    overrides: Record<string, unknown>,
    useOrgAuth = false
  ): Promise<SimulationProfileDto> => {
    if (useOrgAuth) {
      const { data } = await requestJson<SimulationProfileDto>(
        `/api/v1/simulations/profiles/${encodeURIComponent(code)}`,
        { method: 'PUT', body: overrides }
      );
      return data;
    }
    return publicRequest<SimulationProfileDto>(
      `/api/v1/public/simulations/profiles/${encodeURIComponent(code)}`,
      'PUT',
      overrides
    );
  },

  authorizeLoadTestTarget: async (
    targetUrl: string,
    verificationMethod: 'LOCAL_CONTROLLED_SANDBOX' | 'DNS_TXT' | 'WELL_KNOWN_HTTP' | 'ADMIN_SANDBOX_APPROVAL',
    useOrgAuth = false
  ): Promise<LoadTestAuthorizationDto> => {
    const body = { targetUrl, verificationMethod };
    if (useOrgAuth) {
      const { data } = await requestJson<LoadTestAuthorizationDto>(
        '/api/v1/simulations/load-tests/authorizations',
        { method: 'POST', body }
      );
      return data;
    }
    return publicRequest<LoadTestAuthorizationDto>(
      '/api/v1/public/simulations/load-tests/authorizations',
      'POST',
      body
    );
  },

  verifyPendingAuthorization: async (authId: string): Promise<LoadTestAuthorizationDto> => {
    const { data } = await requestJson<LoadTestAuthorizationDto>(
      `/api/v1/simulations/load-tests/authorizations/${encodeURIComponent(authId)}/verify`,
      { method: 'POST' }
    );
    return data;
  },

  createSimulationJob: async (
    payload: Record<string, unknown>,
    useOrgAuth = false
  ): Promise<FullSimulationJobDto> => {
    if (useOrgAuth) {
      const { data } = await requestJson<FullSimulationJobDto>('/api/v1/simulations/jobs', {
        method: 'POST',
        body: payload,
        timeoutMs: 60000,
      });
      return data;
    }
    return publicRequest<FullSimulationJobDto>('/api/v1/public/simulations/jobs', 'POST', payload);
  },

  listSimulationJobs: async (useOrgAuth = false): Promise<SimulationJobSummaryDto[]> => {
    if (useOrgAuth) {
      const { data } = await requestJson<SimulationJobSummaryDto[]>('/api/v1/simulations/jobs');
      return data;
    }
    return publicRequest<SimulationJobSummaryDto[]>('/api/v1/public/simulations/jobs');
  },

  getSimulationJob: async (jobId: string, useOrgAuth = false): Promise<FullSimulationJobDto> => {
    if (useOrgAuth) {
      const { data } = await requestJson<FullSimulationJobDto>(
        `/api/v1/simulations/jobs/${encodeURIComponent(jobId)}`
      );
      return data;
    }
    return publicRequest<FullSimulationJobDto>(
      `/api/v1/public/simulations/jobs/${encodeURIComponent(jobId)}`
    );
  },

  stopSimulationJob: async (jobId: string, useOrgAuth = false): Promise<FullSimulationJobDto> => {
    if (useOrgAuth) {
      const { data } = await requestJson<FullSimulationJobDto>(
        `/api/v1/simulations/jobs/${encodeURIComponent(jobId)}/stop`,
        { method: 'POST' }
      );
      return data;
    }
    return publicRequest<FullSimulationJobDto>(
      `/api/v1/public/simulations/jobs/${encodeURIComponent(jobId)}/stop`,
      'POST'
    );
  },

  subscribePublicJobStream: (
    jobId: string,
    handlers: {
      onStatus?: (summary: SimulationJobSummaryDto) => void;
      onHistory?: (points: SimulationTimeSeriesPoint[]) => void;
      onTick?: (point: SimulationTimeSeriesPoint) => void;
      onComplete?: (full: FullSimulationJobDto) => void;
      onError?: () => void;
    }
  ): EventSource => {
    const base = getConfiguredApiBaseUrl().replace(/\/+$/, '');
    const ownerKey = encodeURIComponent(getOrCreateAnonymousOwnerKey());
    const url = `${base}/api/v1/public/simulations/jobs/${encodeURIComponent(jobId)}/stream?ownerKey=${ownerKey}`;
    const es = new EventSource(url);

    es.addEventListener('status', (ev) => {
      try {
        handlers.onStatus?.(JSON.parse((ev as MessageEvent).data));
      } catch {
        // ignore
      }
    });
    es.addEventListener('history', (ev) => {
      try {
        handlers.onHistory?.(JSON.parse((ev as MessageEvent).data));
      } catch {
        // ignore
      }
    });
    es.addEventListener('tick', (ev) => {
      try {
        handlers.onTick?.(JSON.parse((ev as MessageEvent).data));
      } catch {
        // ignore
      }
    });
    es.addEventListener('complete', (ev) => {
      try {
        handlers.onComplete?.(JSON.parse((ev as MessageEvent).data));
      } catch {
        // ignore
      }
      es.close();
    });
    es.onerror = () => {
      handlers.onError?.();
    };
    return es;
  },

  compareMultiCloud: async (
    payload: Record<string, unknown>,
    useOrgAuth = false
  ): Promise<MultiCloudComparisonDto> => {
    if (useOrgAuth) {
      const { data } = await requestJson<MultiCloudComparisonDto>(
        '/api/v1/simulations/comparisons',
        { method: 'POST', body: payload }
      );
      return data;
    }
    return publicRequest<MultiCloudComparisonDto>(
      '/api/v1/public/simulations/comparisons',
      'POST',
      payload
    );
  },

  recalculateCost: async (payload: Record<string, unknown>): Promise<DetailedCostBreakdownDto> => {
    return publicRequest<DetailedCostBreakdownDto>(
      '/api/v1/public/simulations/cost-recalculate',
      'POST',
      payload
    );
  },

  evaluateWhatIf: async (payload: Record<string, unknown>): Promise<WhatIfResultDto> => {
    return publicRequest<WhatIfResultDto>('/api/v1/public/simulations/what-if', 'POST', payload);
  },

  runQwenAiAnalysis: async (
    jobId: string,
    useOrgAuth = false
  ): Promise<SimulationAiAnalysisDto> => {
    if (useOrgAuth) {
      const { data } = await requestJson<SimulationAiAnalysisDto>(
        `/api/v1/simulations/jobs/${encodeURIComponent(jobId)}/ai-analysis`,
        { method: 'POST', timeoutMs: 75000 }
      );
      return data;
    }
    return publicRequest<SimulationAiAnalysisDto>(
      `/api/v1/public/simulations/jobs/${encodeURIComponent(jobId)}/ai-analysis`,
      'POST'
    );
  },

  downloadCombinedPdf: async (
    payload: Record<string, unknown>,
    useOrgAuth = false
  ): Promise<void> => {
    const base = getConfiguredApiBaseUrl().replace(/\/+$/, '');
    const path = useOrgAuth
      ? '/api/v1/simulations/reports/combined-pdf'
      : '/api/v1/public/simulations/reports/combined-pdf';

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (useOrgAuth) {
      const tok = localStorage.getItem('cloudwise_auth_token');
      if (tok) headers.Authorization = `Bearer ${tok}`;
    } else {
      headers['X-Anonymous-Owner-Key'] = getOrCreateAnonymousOwnerKey();
    }

    const res = await fetch(`${base}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Combined PDF export failed (HTTP ${res.status})`);
    }
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    const jobId = typeof payload.jobId === 'string' && payload.jobId ? payload.jobId : 'latest';
    a.download = `meghastra-combined-simulation-report-${jobId}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
  },

  downloadCombinedJson: async (
    payload: Record<string, unknown>,
    useOrgAuth = false
  ): Promise<void> => {
    const path = useOrgAuth
      ? '/api/v1/simulations/reports/combined-json'
      : '/api/v1/public/simulations/reports/combined-json';
    const data = useOrgAuth
      ? (await requestJson<Record<string, unknown>>(path, { method: 'POST', body: payload })).data
      : await publicRequest<Record<string, unknown>>(path, 'POST', payload);

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    const jobId = typeof payload.jobId === 'string' && payload.jobId ? payload.jobId : 'latest';
    a.download = `meghastra-combined-simulation-report-${jobId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
  },
};
