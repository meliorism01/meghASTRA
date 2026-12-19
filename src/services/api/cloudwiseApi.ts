import {
  ApprovalOperationRequest,
  ArchitectureDefinition,
  AutoscalingSimulationSummary,
  BackendHealthResponse,
  BudgetItem,
  CiCdPipelineItem,
  CostOptionBreakdown,
  EstimateApiRequest,
  EstimateApiResponse,
  InfrastructureResource,
  PlatformRecommendationItem,
  SavedScenario,
  ScalingPolicyConfig,
  WorkloadConfig,
} from '@/types/infrastructure';

export type ApiErrorKind =
  | 'network'
  | 'validation'
  | 'auth'
  | 'server'
  | 'empty'
  | 'timeout';

export class ApiRequestError extends Error {
  status?: number;
  kind: ApiErrorKind;
  details?: unknown;

  constructor(
    message: string,
    kind: ApiErrorKind,
    status?: number,
    details?: unknown
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.kind = kind;
    this.status = status;
    this.details = details;
  }
}

const STORAGE_URL_KEY = 'cloudwise_api_base_url';
const STORAGE_TOKEN_KEY = 'cloudwise_auth_token';

export function getConfiguredApiBaseUrl(): string {
  try {
    const override = localStorage.getItem(STORAGE_URL_KEY);
    if (override !== null && override.trim() !== '') {
      return override.trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore storage errors in SSR/sandbox
  }
  const envUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
  return envUrl ? envUrl.trim().replace(/\/+$/, '') : 'http://localhost:8080';
}

export function getConfiguredAiServiceUrl(): string {
  const aiEnv = import.meta.env.VITE_AI_SERVICE_URL as string | undefined;
  return aiEnv ? aiEnv.trim().replace(/\/+$/, '') : getConfiguredApiBaseUrl();
}

export function setConfiguredApiBaseUrl(url: string): void {
  try {
    if (!url.trim()) {
      localStorage.removeItem(STORAGE_URL_KEY);
    } else {
      localStorage.setItem(STORAGE_URL_KEY, url.trim().replace(/\/+$/, ''));
    }
  } catch {
    // ignore
  }
}

function getAuthHeaders(workspaceId?: string, projectId?: string): Record<string, string> {
  const headers: Record<string, string> = {};
  try {
    const token =
      localStorage.getItem(STORAGE_TOKEN_KEY) ||
      (import.meta.env.VITE_API_AUTH_TOKEN as string | undefined);
    if (token && token.trim()) {
      headers.Authorization = `Bearer ${token.trim()}`;
    }
  } catch {
    // ignore
  }
  if (workspaceId) headers['X-Workspace-Id'] = workspaceId;
  if (projectId) headers['X-Project-Id'] = projectId;
  return headers;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 5000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiRequestError(
        `Request timed out after ${timeoutMs}ms (${url}). Verify that the MEGHASTRA backend is reachable.`,
        'timeout'
      );
    }
    throw new ApiRequestError(
      `Unable to reach MEGHASTRA backend at ${url}. Operating in local deterministic Simulation Mode.`,
      'network'
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function requestJson<TResponse>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    baseUrl?: string;
    workspaceId?: string;
    projectId?: string;
    timeoutMs?: number;
  } = {}
): Promise<{ data: TResponse; latencyMs: number; endpoint: string }> {
  const base = (options.baseUrl ?? getConfiguredApiBaseUrl()).replace(/\/+$/, '');
  const endpoint = `${base}${path.startsWith('/') ? path : `/${path}`}`;
  const start = performance.now();

  const res = await fetchWithTimeout(
    endpoint,
    {
      method: options.method ?? 'GET',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      headers: getAuthHeaders(options.workspaceId, options.projectId),
    },
    options.timeoutMs ?? 5500
  );
  const latencyMs = Math.round(performance.now() - start);
  const rawText = await res.text();

  if (res.status === 401 || res.status === 403) {
    throw new ApiRequestError(
      `Authentication / tenant authorization failed (HTTP ${res.status}) on ${path}.`,
      'auth',
      res.status,
      rawText
    );
  }

  if (res.status === 400 || res.status === 422) {
    let details: unknown = rawText;
    try {
      details = JSON.parse(rawText);
    } catch {
      // keep raw
    }
    throw new ApiRequestError(
      `Validation rejected by backend (HTTP ${res.status}) on ${path}.`,
      'validation',
      res.status,
      details
    );
  }

  if (!res.ok) {
    throw new ApiRequestError(
      `Backend error (HTTP ${res.status} ${res.statusText}) from ${path}.`,
      'server',
      res.status,
      rawText
    );
  }

  if (!rawText || !rawText.trim()) {
    throw new ApiRequestError(
      `Endpoint ${path} returned HTTP ${res.status} with an empty response body.`,
      'empty',
      res.status
    );
  }

  try {
    const data = JSON.parse(rawText) as TResponse;
    return { data, latencyMs, endpoint };
  } catch {
    throw new ApiRequestError(
      `Endpoint ${path} returned malformed JSON.`,
      'server',
      res.status,
      rawText
    );
  }
}

/**
 * Mandatory API: GET /health
 */
export async function checkBackendHealth(customBaseUrl?: string): Promise<{
  ok: boolean;
  latencyMs: number;
  endpoint: string;
  payload: BackendHealthResponse;
}> {
  const baseUrl = (customBaseUrl ?? getConfiguredApiBaseUrl()).replace(/\/+$/, '');
  const endpoint = `${baseUrl}/health`;
  const start = performance.now();

  const res = await fetchWithTimeout(endpoint, { method: 'GET' }, 4000);
  const latencyMs = Math.round(performance.now() - start);

  if (res.status === 401 || res.status === 403) {
    throw new ApiRequestError(
      `Health endpoint requires authentication (HTTP ${res.status}).`,
      'auth',
      res.status
    );
  }

  if (!res.ok) {
    throw new ApiRequestError(
      `Health endpoint returned HTTP ${res.status} (${res.statusText || 'Error'})`,
      res.status >= 500 ? 'server' : 'validation',
      res.status
    );
  }

  const text = await res.text();
  if (!text || !text.trim()) {
    throw new ApiRequestError(
      'Backend /health returned an empty response body.',
      'empty',
      res.status
    );
  }

  let parsed: BackendHealthResponse;
  try {
    parsed = JSON.parse(text) as BackendHealthResponse;
  } catch {
    parsed = { status: text.trim() };
  }

  return {
    ok: true,
    latencyMs,
    endpoint,
    payload: parsed,
  };
}

/**
 * Mandatory API: POST /api/estimate
 * Never substitutes fake data on failure — throws typed ApiRequestError so UI renders transparent error state.
 */
export async function submitBackendEstimate(
  workload: WorkloadConfig,
  customBaseUrl?: string
): Promise<{
  latencyMs: number;
  endpoint: string;
  requestPayload: EstimateApiRequest;
  response: EstimateApiResponse;
}> {
  if (!workload.appName.trim()) {
    throw new ApiRequestError(
      'Application name is required before requesting an estimate.',
      'validation',
      400
    );
  }
  if (workload.expectedUsers <= 0 || workload.peakRps <= 0) {
    throw new ApiRequestError(
      'Expected users and Peak RPS must be greater than zero.',
      'validation',
      400
    );
  }

  const requestPayload: EstimateApiRequest = {
    applicationName: workload.appName,
    applicationType: workload.appType,
    expectedUsers: workload.expectedUsers,
    concurrentUsers: workload.concurrentUsers,
    peakRps: Math.max(workload.peakRps, ...workload.hourlyTrafficRps),
    storageGB: workload.storageGB,
    monthlyDataTransferGB: workload.monthlyDataTransferGB,
    osControlRequired: workload.osControlRequired,
    strictDataResidency: workload.strictDataResidency,
    availabilityTargetPct: workload.availabilityTargetPct,
    monthlyBudgetINR: workload.monthlyBudgetINR,
    hourlyTrafficRps: workload.hourlyTrafficRps,
  };

  const { data, latencyMs, endpoint } = await requestJson<EstimateApiResponse>(
    '/api/estimate',
    {
      method: 'POST',
      body: requestPayload,
      baseUrl: customBaseUrl,
      timeoutMs: 6500,
    }
  );

  return {
    latencyMs,
    endpoint,
    requestPayload,
    response: data,
  };
}

/* ============================================================================
   12 Modular Domain API Service Clients (Spring Boot + FastAPI Contracts)
   ============================================================================ */

export const workloadApi = {
  list: (workspaceId: string) =>
    requestJson<WorkloadConfig[]>('/api/v1/workloads', { workspaceId }),
  get: (workloadId: string, workspaceId: string) =>
    requestJson<WorkloadConfig>(`/api/v1/workloads/${encodeURIComponent(workloadId)}`, {
      workspaceId,
    }),
  save: (workload: WorkloadConfig, workspaceId: string, projectId: string) =>
    requestJson<WorkloadConfig>('/api/v1/workloads', {
      method: 'POST',
      body: workload,
      workspaceId,
      projectId,
    }),
};

export const architectureApi = {
  getBlueprint: (projectId: string, workspaceId: string) =>
    requestJson<ArchitectureDefinition>(
      `/api/v1/architectures/${encodeURIComponent(projectId)}`,
      { workspaceId, projectId }
    ),
  saveBlueprint: (
    projectId: string,
    architecture: ArchitectureDefinition,
    workspaceId: string
  ) =>
    requestJson<ArchitectureDefinition>(
      `/api/v1/architectures/${encodeURIComponent(projectId)}`,
      {
        method: 'PUT',
        body: architecture,
        workspaceId,
        projectId,
      }
    ),
};

export const recommendationApi = {
  list: (workspaceId: string) =>
    requestJson<PlatformRecommendationItem[]>('/api/v1/recommendations', { workspaceId }),
  evaluateWorkload: (workload: WorkloadConfig, workspaceId: string) =>
    requestJson<PlatformRecommendationItem[]>('/api/v1/recommendations/evaluate', {
      method: 'POST',
      body: workload,
      workspaceId,
    }),
};

export const costEstimateApi = {
  estimate: submitBackendEstimate,
  compareModels: (workload: WorkloadConfig, workspaceId: string) =>
    requestJson<CostOptionBreakdown[]>('/api/v1/costs/compare', {
      method: 'POST',
      body: workload,
      workspaceId,
    }),
};

export const autoscalingApi = {
  simulate: (
    hourlyTrafficRps: number[],
    policy: ScalingPolicyConfig,
    workspaceId?: string
  ) =>
    requestJson<AutoscalingSimulationSummary>('/api/v1/simulations/autoscaling', {
      method: 'POST',
      body: { hourlyTrafficRps, policy },
      workspaceId,
    }),
};

export const scenarioApi = {
  list: (workspaceId: string) =>
    requestJson<SavedScenario[]>('/api/v1/scenarios', { workspaceId }),
  create: (scenario: SavedScenario, workspaceId: string) =>
    requestJson<SavedScenario>('/api/v1/scenarios', {
      method: 'POST',
      body: scenario,
      workspaceId,
    }),
  remove: (scenarioId: string, workspaceId: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/v1/scenarios/${encodeURIComponent(scenarioId)}`,
      {
        method: 'DELETE',
        workspaceId,
      }
    ),
};

export const infrastructureApi = {
  listResources: (workspaceId: string, projectId?: string) =>
    requestJson<InfrastructureResource[]>('/api/v1/infrastructure/resources', {
      workspaceId,
      projectId,
    }),
  generateOpenTofuPlan: (
    payload: {
      provider: string;
      region: string;
      resourceType: string;
      name: string;
      replicas: number;
    },
    workspaceId: string
  ) =>
    requestJson<{ planId: string; hcl: string; requiresApproval: boolean }>(
      '/api/v1/provisioning/plan',
      {
        method: 'POST',
        body: payload,
        workspaceId,
      }
    ),
};

export interface LiveMonitoringSnapshot {
  source: 'live' | 'last-known';
  collectedAt: string;
  points: Array<{
    time: string;
    cpu: number;
    memory: number;
    diskIops: number;
    netMbps: number;
  }>;
}

export const monitoringApi = {
  getTelemetry: (projectId: string, window: '1h' | '6h' | '24h', workspaceId: string) =>
    requestJson<LiveMonitoringSnapshot>(
      `/api/v1/monitoring/telemetry?window=${encodeURIComponent(window)}`,
      { workspaceId, projectId }
    ),
};

export const budgetApi = {
  list: (workspaceId: string) =>
    requestJson<BudgetItem[]>('/api/v1/budgets', { workspaceId }),
  upsert: (budget: BudgetItem, workspaceId: string) =>
    requestJson<BudgetItem>('/api/v1/budgets', {
      method: 'POST',
      body: budget,
      workspaceId,
    }),
};

export const pipelineApi = {
  list: (workspaceId: string) =>
    requestJson<CiCdPipelineItem[]>('/api/v1/pipelines', { workspaceId }),
  analyzeFailure: (pipelineId: string, workspaceId: string) =>
    requestJson<{
      rootCauseHypothesis: string;
      suggestedFix: string;
      confidencePct: number;
    }>(`/api/v1/pipelines/${encodeURIComponent(pipelineId)}/analyze`, {
      method: 'POST',
      workspaceId,
    }),
};

export const approvalApi = {
  list: (workspaceId: string) =>
    requestJson<ApprovalOperationRequest[]>('/api/v1/approvals', { workspaceId }),
  decide: (
    approvalId: string,
    decision: 'approved' | 'rejected',
    workspaceId: string,
    note?: string
  ) =>
    requestJson<ApprovalOperationRequest>(
      `/api/v1/approvals/${encodeURIComponent(approvalId)}/decision`,
      {
        method: 'POST',
        body: { decision, note },
        workspaceId,
      }
    ),
};

export interface AiChatResponsePayload {
  summary: string;
  blocks?: Array<{
    source: 'deterministic' | 'simulated' | 'demo-telemetry' | 'ai-advisory' | 'connected-api';
    heading: string;
    body: string;
  }>;
}

export const aiAssistantApi = {
  chat: (
    payload: {
      prompt: string;
      projectId: string;
      workload: WorkloadConfig;
    },
    workspaceId: string
  ) =>
    requestJson<AiChatResponsePayload>('/ai/v1/chat', {
      method: 'POST',
      body: payload,
      baseUrl: getConfiguredAiServiceUrl(),
      workspaceId,
      timeoutMs: 8000,
    }),
};

/**
 * Modular MEGHASTRA Backend Domain Service Registry
 * Prepared for Java 21 + Spring Boot + PostgreSQL/Supabase + FastAPI AI Microservice
 */
export const cloudwiseServiceRegistry = {
  auth: { basePath: '/api/v1/auth', status: 'Bearer Token + Tenant Headers Ready' },
  workspaces: { basePath: '/api/v1/workspaces', status: 'Multi-tenant Workspace Scope Ready' },
  projects: { basePath: '/api/v1/projects', status: 'Project Context Headers Ready' },
  workloads: { basePath: '/api/v1/workloads', status: 'Typed Client Active (workloadApi)' },
  estimate: { basePath: '/api/estimate', status: 'Integrated (Live Fetch — Mandatory)' },
  health: { basePath: '/health', status: 'Integrated (Live Probe — Mandatory)' },
  recommendations: {
    basePath: '/api/v1/recommendations',
    status: 'Typed Client Active (recommendationApi)',
  },
  architectures: {
    basePath: '/api/v1/architectures',
    status: 'Typed Client Active (architectureApi)',
  },
  simulations: {
    basePath: '/api/v1/simulations/autoscaling',
    status: 'Typed Client Active (autoscalingApi)',
  },
  scenarios: { basePath: '/api/v1/scenarios', status: 'Typed Client Active (scenarioApi)' },
  monitoring: {
    basePath: '/api/v1/monitoring/telemetry',
    status: 'Typed Client Active (monitoringApi)',
  },
  budgets: { basePath: '/api/v1/budgets', status: 'Typed Client Active (budgetApi)' },
  pipelines: { basePath: '/api/v1/pipelines', status: 'Typed Client Active (pipelineApi)' },
  provisioning: {
    basePath: '/api/v1/provisioning/plan',
    status: 'Typed Client Active (infrastructureApi)',
  },
  approvals: { basePath: '/api/v1/approvals', status: 'Typed Client Active (approvalApi)' },
  aiAssistant: { basePath: '/ai/v1/chat', status: 'Typed Client Active (aiAssistantApi)' },
} as const;
