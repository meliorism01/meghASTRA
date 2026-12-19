import {
  AiModelDeploymentItem,
  ApprovalOperationRequest,
  ArchitectureDefinition,
  AuditLogEntry,
  AutoscalingSimulationSummary,
  BackendHealthResponse,
  BudgetItem,
  CiCdPipelineItem,
  CloudIntegrationItem,
  CostOptionBreakdown,
  EstimateApiRequest,
  EstimateApiResponse,
  IncidentItem,
  InfrastructureResource,
  OptimizationHistoryEntry,
  PlatformRecommendationItem,
  ScalingPolicyConfig,
  TeamMemberItem,
  WorkloadConfig,
  WorkspaceEntity,
  WorkspaceProject,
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

function resolveAccessToken(): string | null {
  try {
    const direct = localStorage.getItem(STORAGE_TOKEN_KEY);
    if (direct && direct.trim()) return direct.trim();

    const persistedSession = localStorage.getItem('meghastra-auth-session-v2');
    if (persistedSession) {
      const parsed = JSON.parse(persistedSession) as {
        state?: { accessToken?: string | null };
      };
      if (parsed?.state?.accessToken) {
        return parsed.state.accessToken;
      }
    }
  } catch {
    // ignore
  }
  const envToken = import.meta.env.VITE_API_AUTH_TOKEN as string | undefined;
  return envToken ? envToken.trim() : null;
}

function getAuthHeaders(workspaceId?: string, projectId?: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const token = resolveAccessToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (workspaceId) headers['X-Workspace-Id'] = workspaceId;
  if (projectId) headers['X-Project-Id'] = projectId;
  return headers;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 6000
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
      `Unable to reach MEGHASTRA backend at ${url}.`,
      'network'
    );
  } finally {
    clearTimeout(timer);
  }
}

function extractBackendMessage(rawText: string, fallback: string): string {
  if (!rawText) return fallback;
  try {
    const parsed = JSON.parse(rawText) as { message?: string; error?: string };
    return parsed.message || parsed.error || fallback;
  } catch {
    return fallback;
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
    options.timeoutMs ?? 6500
  );
  const latencyMs = Math.round(performance.now() - start);
  const rawText = await res.text();

  if (res.status === 401 || res.status === 403) {
    throw new ApiRequestError(
      extractBackendMessage(
        rawText,
        `Authorization failed (HTTP ${res.status}) on ${path}.`
      ),
      'auth',
      res.status,
      rawText
    );
  }

  if (res.status === 400 || res.status === 422 || res.status === 409) {
    throw new ApiRequestError(
      extractBackendMessage(
        rawText,
        `Request rejected by backend (HTTP ${res.status}) on ${path}.`
      ),
      'validation',
      res.status,
      rawText
    );
  }

  if (!res.ok) {
    throw new ApiRequestError(
      extractBackendMessage(
        rawText,
        `Backend error (HTTP ${res.status} ${res.statusText}) from ${path}.`
      ),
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

  if (!res.ok) {
    throw new ApiRequestError(
      `Health endpoint returned HTTP ${res.status}`,
      res.status >= 500 ? 'server' : 'validation',
      res.status
    );
  }

  const text = await res.text();
  if (!text || !text.trim()) {
    throw new ApiRequestError('Backend /health returned an empty response body.', 'empty', res.status);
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
 * Mandatory API: POST /api/estimate (and /api/v1/public/calculator/estimate)
 * Never substitutes fake data on failure — throws typed ApiRequestError.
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
    '/api/v1/public/calculator/estimate',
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
   Complete Modular Backend Domain API Service Clients (/api/v1/*)
   ============================================================================ */

export interface BackendScenarioRecord {
  id: string;
  name: string;
  description: string;
  workspaceId?: string;
  visibility: string;
  shareToken?: string | null;
  shareRevoked?: boolean;
  recommendedModel: string;
  deploymentModel: string;
  estimatedMonthlyInr: number;
  workloadJson: string;
  architectureJson?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MonitoringMetricPointRecord {
  id: string;
  projectId: string;
  metricTimeLabel: string;
  cpuPct: number;
  memoryPct: number;
  diskIops: number;
  networkMbps: number;
  requestRps: number;
  errorRatePct: number;
  p95LatencyMs: number;
  provenance: 'ACTUAL_INGESTED' | 'SIMULATED' | 'DEMO_SEEDED' | string;
}

export interface PlatformBootstrapPayload {
  workspaces: WorkspaceEntity[];
  projects: WorkspaceProject[];
  activeWorkspaceId: string;
  activeProjectId: string;
  workload: WorkloadConfig;
  architecture: ArchitectureDefinition;
  scenarios: BackendScenarioRecord[];
  recommendations: PlatformRecommendationItem[];
  approvals: ApprovalOperationRequest[];
  integrations: Array<CloudIntegrationItem & { providerKey?: string }>;
  pipelines: CiCdPipelineItem[];
  aiModels: AiModelDeploymentItem[];
  incidents: IncidentItem[];
  budgets: BudgetItem[];
  optimizationHistory: OptimizationHistoryEntry[];
  monitoring: {
    provenance: string;
    points: MonitoringMetricPointRecord[];
  };
  teamMembers: Array<TeamMemberItem & { enterpriseRole?: string }>;
  auditLogs: AuditLogEntry[];
}

export const platformBootstrapApi = {
  bootstrap: (projectId?: string) =>
    requestJson<PlatformBootstrapPayload>(
      projectId
        ? `/api/v1/platform/bootstrap?projectId=${encodeURIComponent(projectId)}`
        : '/api/v1/platform/bootstrap'
    ),
};

export const workspaceApi = {
  list: () => requestJson<WorkspaceEntity[]>('/api/v1/workspaces'),
  create: (name: string, environment = 'Production') =>
    requestJson<{ id: string; name: string; slug: string; environment: string }>(
      '/api/v1/workspaces',
      {
        method: 'POST',
        body: { name, environment },
      }
    ),
};

export const projectApi = {
  list: (workspaceId?: string) =>
    requestJson<WorkspaceProject[]>(
      workspaceId
        ? `/api/v1/projects?workspaceId=${encodeURIComponent(workspaceId)}`
        : '/api/v1/projects'
    ),
  create: (payload: {
    workspaceId: string;
    name: string;
    region: string;
    monthlyBudgetInr: number;
    description: string;
    environment?: string;
  }) =>
    requestJson<{
      id: string;
      workspaceId: string;
      name: string;
      slug: string;
      environment: string;
      region: string;
      monthlyBudgetInr: number;
      monthlySpendInr: number;
      resourceCount: number;
      description: string;
    }>('/api/v1/projects', {
      method: 'POST',
      body: payload,
    }),
};

export const workloadApi = {
  templates: () => requestJson<WorkloadConfig[]>('/api/v1/workloads/templates'),
  get: (projectId: string, workspaceId?: string) =>
    requestJson<WorkloadConfig>(`/api/v1/workloads/${encodeURIComponent(projectId)}`, {
      workspaceId,
      projectId,
    }),
  save: (
    projectId: string,
    workload: Partial<WorkloadConfig>,
    regenerateIrm = true,
    workspaceId?: string
  ) =>
    requestJson<WorkloadConfig>(
      `/api/v1/workloads/${encodeURIComponent(projectId)}?regenerateIrm=${regenerateIrm}`,
      {
        method: 'PUT',
        body: workload,
        workspaceId,
        projectId,
      }
    ),
};

export const architectureApi = {
  getBlueprint: (projectId: string, workspaceId?: string) =>
    requestJson<ArchitectureDefinition>(
      `/api/v1/architectures/${encodeURIComponent(projectId)}`,
      { workspaceId, projectId }
    ),
  saveBlueprint: (
    projectId: string,
    patch: Record<string, unknown>,
    workspaceId?: string
  ) =>
    requestJson<ArchitectureDefinition>(
      `/api/v1/architectures/${encodeURIComponent(projectId)}`,
      {
        method: 'PUT',
        body: patch,
        workspaceId,
        projectId,
      }
    ),
  upsertNode: (projectId: string, node: Partial<InfrastructureResource>, workspaceId?: string) =>
    requestJson<InfrastructureResource>(
      `/api/v1/architectures/${encodeURIComponent(projectId)}/resources`,
      {
        method: 'POST',
        body: node,
        workspaceId,
        projectId,
      }
    ),
  removeNode: (projectId: string, resourceId: string, workspaceId?: string) =>
    requestJson<{ deleted: boolean; id: string }>(
      `/api/v1/architectures/${encodeURIComponent(projectId)}/resources/${encodeURIComponent(resourceId)}`,
      {
        method: 'DELETE',
        workspaceId,
        projectId,
      }
    ),
  connectNodes: (
    projectId: string,
    sourceId: string,
    targetId: string,
    protocol = 'HTTPS/TLS',
    workspaceId?: string
  ) =>
    requestJson<ArchitectureDefinition>(
      `/api/v1/architectures/${encodeURIComponent(projectId)}/relationships`,
      {
        method: 'POST',
        body: { sourceId, targetId, protocol },
        workspaceId,
        projectId,
      }
    ),
  validate: (projectId: string) =>
    requestJson<{
      valid: boolean;
      score: number;
      checks: Array<{ code: string; title: string; passed: boolean; detail: string }>;
    }>(`/api/v1/architectures/${encodeURIComponent(projectId)}/validate`, {
      method: 'POST',
      projectId,
    }),
  getOpenTofuHcl: (projectId: string) =>
    requestJson<{ projectId: string; engine: string; hcl: string }>(
      `/api/v1/architectures/${encodeURIComponent(projectId)}/iac`,
      { projectId }
    ),
};

export const recommendationApi = {
  list: (workspaceId?: string, projectId?: string) =>
    requestJson<PlatformRecommendationItem[]>(
      projectId
        ? `/api/v1/recommendations?projectId=${encodeURIComponent(projectId)}`
        : '/api/v1/recommendations',
      { workspaceId }
    ),
  updateStatus: (recId: string, status: string, workspaceId?: string) =>
    requestJson<PlatformRecommendationItem>(
      `/api/v1/recommendations/${encodeURIComponent(recId)}/status`,
      {
        method: 'POST',
        body: { status },
        workspaceId,
      }
    ),
  evaluateWorkload: (workload: WorkloadConfig, workspaceId?: string) =>
    requestJson<Record<string, unknown>>('/api/v1/recommendations/evaluate', {
      method: 'POST',
      body: workload,
      workspaceId,
    }),
};

export const costEstimateApi = {
  estimate: submitBackendEstimate,
  compareModels: (workload: WorkloadConfig, workspaceId?: string) =>
    requestJson<{ options: CostOptionBreakdown[] }>('/api/v1/cost/compare', {
      method: 'POST',
      body: workload,
      workspaceId,
    }),
};

export const autoscalingApi = {
  simulate: (
    hourlyTrafficRps: number[],
    policy: ScalingPolicyConfig,
    workspaceId?: string,
    projectId?: string
  ) =>
    requestJson<{ results: AutoscalingSimulationSummary }>('/api/v1/simulations/autoscaling', {
      method: 'POST',
      body: { hourlyTrafficRps, ...policy, projectId },
      workspaceId,
    }),
  runSimulation: (
    type: 'workload' | 'autoscaling' | 'performance' | 'failure' | 'capacity' | 'compare',
    params: Record<string, unknown>,
    isPublic = false
  ) =>
    requestJson<Record<string, unknown>>(
      isPublic
        ? `/api/v1/public/calculator/simulate/${encodeURIComponent(type)}`
        : `/api/v1/simulations/${encodeURIComponent(type)}`,
      {
        method: 'POST',
        body: params,
      }
    ),
};

export const scenarioApi = {
  list: (workspaceId?: string) =>
    requestJson<BackendScenarioRecord[]>('/api/v1/scenarios', { workspaceId }),
  create: (
    payload: {
      name: string;
      description: string;
      workspaceId: string;
      recommendedModel: string;
      deploymentModel: string;
      estimatedMonthlyInr: number;
      workloadJson: string;
      architectureJson: string;
    },
    workspaceId?: string
  ) =>
    requestJson<BackendScenarioRecord>('/api/v1/scenarios', {
      method: 'POST',
      body: payload,
      workspaceId,
    }),
  remove: (scenarioId: string, workspaceId?: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/v1/scenarios/${encodeURIComponent(scenarioId)}`,
      {
        method: 'DELETE',
        workspaceId,
      }
    ),
};

export const infrastructureApi = {
  listResources: (workspaceId?: string, projectId?: string) =>
    requestJson<InfrastructureResource[]>(
      projectId
        ? `/api/v1/infrastructure/resources?projectId=${encodeURIComponent(projectId)}`
        : '/api/v1/infrastructure/resources',
      { workspaceId, projectId }
    ),
  verifyCloudAccount: (accountId: string) =>
    requestJson<
      CloudIntegrationItem & {
        liveCredentialsPresent: boolean;
        missingEnvironmentVariables: string[];
      }
    >(`/api/v1/cloud/accounts/${encodeURIComponent(accountId)}/verify`, {
      method: 'POST',
    }),
};

export const monitoringApi = {
  getTelemetry: (projectId?: string, workspaceId?: string) =>
    requestJson<{
      provenance: string;
      telemetryNotice: string;
      points: MonitoringMetricPointRecord[];
    }>(
      projectId
        ? `/api/v1/monitoring/metrics?projectId=${encodeURIComponent(projectId)}`
        : '/api/v1/monitoring/metrics',
      { workspaceId, projectId }
    ),
  ingestMetric: (payload: {
    projectId: string;
    cpuPct: number;
    memoryPct: number;
    diskIops: number;
    networkMbps: number;
    requestRps: number;
    errorRatePct: number;
    p95LatencyMs: number;
  }) =>
    requestJson<{ provenance: string; triggeredAlerts: string[] }>(
      '/api/v1/monitoring/metrics/ingest',
      {
        method: 'POST',
        body: payload,
      }
    ),
  updateIncident: (incidentId: string, status: IncidentItem['status']) =>
    requestJson<IncidentItem>(`/api/v1/incidents/${encodeURIComponent(incidentId)}`, {
      method: 'PUT',
      body: { status },
    }),
};

export const budgetApi = {
  list: (workspaceId?: string) =>
    requestJson<BudgetItem[]>('/api/v1/finops/budgets', { workspaceId }),
  upsert: (budget: Partial<BudgetItem>, workspaceId?: string) =>
    requestJson<BudgetItem>('/api/v1/finops/budgets', {
      method: 'POST',
      body: budget,
      workspaceId,
    }),
};

export const pipelineApi = {
  list: (workspaceId?: string) =>
    requestJson<CiCdPipelineItem[]>('/api/v1/devops/pipelines', { workspaceId }),
  analyzeFailure: (pipelineId: string, workspaceId?: string) =>
    requestJson<{
      probableRootCause: string;
      suggestedFix: string;
      confidencePct: number;
    }>(`/api/v1/devops/pipelines/${encodeURIComponent(pipelineId)}/analyze-failure`, {
      method: 'POST',
      workspaceId,
    }),
};

export const approvalApi = {
  list: (workspaceId?: string) =>
    requestJson<ApprovalOperationRequest[]>('/api/v1/approvals', { workspaceId }),
  create: (payload: Record<string, unknown>, workspaceId?: string) =>
    requestJson<ApprovalOperationRequest>('/api/v1/approvals', {
      method: 'POST',
      body: payload,
      workspaceId,
    }),
  decide: (
    approvalId: string,
    decision: 'approved' | 'rejected' | 'executed',
    workspaceId?: string
  ) =>
    requestJson<ApprovalOperationRequest>(
      `/api/v1/approvals/${encodeURIComponent(approvalId)}/decide`,
      {
        method: 'POST',
        body: { decision },
        workspaceId,
      }
    ),
};

export interface ApiKeyRecordDto {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string;
  revoked: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  rawSecretOnce?: string;
}

export const identityApi = {
  inviteMember: (payload: { name: string; email: string; role: string; workspaceId: string }) =>
    requestJson<{ id: string; email: string; name: string; role: string; status: string }>(
      '/api/v1/users/invitations',
      {
        method: 'POST',
        body: payload,
      }
    ),
  updateMemberRole: (userId: string, role: string) =>
    requestJson<Record<string, unknown>>('/api/v1/organizations/current/members/role', {
      method: 'POST',
      body: { userId, role },
    }),
  listApiKeys: () => requestJson<ApiKeyRecordDto[]>('/api/v1/users/api-keys'),
  createApiKey: (name: string, scopes = 'read:irm,read:cost,write:simulations') =>
    requestJson<ApiKeyRecordDto>('/api/v1/users/api-keys', {
      method: 'POST',
      body: { name, scopes },
    }),
  revokeApiKey: (id: string) =>
    requestJson<{ revoked: boolean; id: string }>(
      `/api/v1/users/api-keys/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),
};

export interface AiChatResponsePayload {
  summary: string;
  providerMode?: string;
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
    workspaceId?: string
  ) =>
    requestJson<AiChatResponsePayload>('/api/v1/ai/chat', {
      method: 'POST',
      body: payload,
      baseUrl: getConfiguredAiServiceUrl(),
      workspaceId,
      timeoutMs: 8000,
    }),
};

export const cloudwiseServiceRegistry = {
  auth: { basePath: '/api/v1/auth', status: 'Live SQL + JWT + Refresh Rotation' },
  bootstrap: { basePath: '/api/v1/platform/bootstrap', status: 'Live Consolidated SQL Hydration' },
  workspaces: { basePath: '/api/v1/workspaces', status: 'Live Tenant-Isolated SQL CRUD' },
  projects: { basePath: '/api/v1/projects', status: 'Live Tenant-Isolated SQL CRUD' },
  workloads: { basePath: '/api/v1/workloads/{projectId}', status: 'Live Versioned SQL Persistence' },
  architectures: { basePath: '/api/v1/architectures/{projectId}', status: 'Canonical IRM + OpenTofu HCL' },
  recommendations: { basePath: '/api/v1/recommendations', status: 'Deterministic 8-Model Rule Engine' },
  cost: { basePath: '/api/v1/cost/estimate', status: 'Pricing Catalog + ABES Rate Card' },
  simulations: { basePath: '/api/v1/simulations/{type}', status: '6 Deterministic Simulators Active' },
  scenarios: { basePath: '/api/v1/scenarios', status: 'Live SQL + Revocable Share Links' },
  cloud: { basePath: '/api/v1/cloud/accounts', status: 'Provider SPI (AWS Priority + Sandbox)' },
  approvals: { basePath: '/api/v1/approvals', status: '9-Stage Guarded Human Approval Engine' },
  monitoring: { basePath: '/api/v1/monitoring/metrics', status: 'Provenance-Tagged Time-Series' },
  finops: { basePath: '/api/v1/finops/budgets', status: 'Live SQL Budgets & Optimization Ledger' },
  devops: { basePath: '/api/v1/devops/pipelines', status: 'CI/CD + HMAC-SHA256 Webhooks' },
  aiAssistant: { basePath: '/api/v1/ai/chat', status: 'SQL-Grounded Advisory + Token Audit' },
} as const;
