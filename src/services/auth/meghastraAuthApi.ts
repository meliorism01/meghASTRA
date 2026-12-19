import { EnterpriseRole, WorkloadConfig } from '@/types/infrastructure';
import { getConfiguredApiBaseUrl } from '@/services/api/cloudwiseApi';

const ANON_OWNER_KEY_STORAGE = 'meghastra_anon_owner_key';

export function getOrCreateAnonymousOwnerKey(): string {
  try {
    const existing = localStorage.getItem(ANON_OWNER_KEY_STORAGE);
    if (existing && existing.length >= 20) {
      return existing;
    }
    const bytes = new Uint8Array(24);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const key = `mgh_anon_${hex}`;
    localStorage.setItem(ANON_OWNER_KEY_STORAGE, key);
    return key;
  } catch {
    return 'mgh_anon_ssr_fallback_key_00000000';
  }
}

export interface AuthUserProfile {
  id: string;
  email: string;
  fullName: string;
  role: EnterpriseRole;
  departmentName?: string;
  organizationId: string;
  defaultWorkspaceId: string;
  permissions: {
    canManageOrganization: boolean;
    canExecuteOperations: boolean;
    canManageFinOps: boolean;
  };
}

export interface AuthOrganizationRecord {
  id: string;
  name: string;
  slug: string;
  plan: string;
  demo: boolean;
  createdAt?: string;
}

export interface AuthWorkspaceRecord {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  environment: string;
  isolationMode: string;
}

export interface DepartmentRecord {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  headName: string;
  monthlyBudgetInr: number;
  currentSpendInr: number;
  activeProjectsCount: number;
}

export interface SessionPayload {
  user: AuthUserProfile;
  organization: AuthOrganizationRecord;
  workspaces: AuthWorkspaceRecord[];
  accessToken: string;
  accessTokenExpiresAt: number;
  refreshToken: string;
  transferredScenariosCount: number;
}

export interface PublicScenarioRecord {
  id: string;
  name: string;
  description: string;
  visibility: string;
  shareToken: string | null;
  shareRevoked: boolean;
  recommendedModel: string;
  deploymentModel: string;
  estimatedMonthlyInr: number;
  workloadJson: string;
  architectureJson?: string | null;
  costSummaryJson?: string | null;
  simulationSummaryJson?: string | null;
  createdAt: string;
  updatedAt: string;
}

async function apiJson<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    accessToken?: string | null;
    includeAnonKey?: boolean;
  } = {}
): Promise<T> {
  const base = getConfiguredApiBaseUrl();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }
  if (options.includeAnonKey !== false) {
    headers['X-Anonymous-Owner-Key'] = getOrCreateAnonymousOwnerKey();
  }

  const res = await fetch(`${base}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = { raw: text };
    }
  }

  if (!res.ok) {
    const errMsg =
      typeof parsed.error === 'string'
        ? parsed.error
        : `Request failed with HTTP ${res.status}`;
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  return parsed as unknown as T;
}

export const meghastraAuthApi = {
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    organizationName: string;
    role?: EnterpriseRole;
    draftScenario?: Record<string, unknown> | null;
  }) =>
    apiJson<SessionPayload>('/api/v1/auth/register', {
      method: 'POST',
      body: {
        ...payload,
        anonymousOwnerKey: getOrCreateAnonymousOwnerKey(),
      },
    }),

  login: (payload: {
    email: string;
    password: string;
    draftScenario?: Record<string, unknown> | null;
  }) =>
    apiJson<SessionPayload>('/api/v1/auth/login', {
      method: 'POST',
      body: {
        ...payload,
        anonymousOwnerKey: getOrCreateAnonymousOwnerKey(),
      },
    }),

  refresh: (refreshToken: string) =>
    apiJson<SessionPayload>('/api/v1/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      includeAnonKey: false,
    }),

  logout: (refreshToken: string) =>
    apiJson<{ status: string }>('/api/v1/auth/logout', {
      method: 'POST',
      body: { refreshToken },
      includeAnonKey: false,
    }),

  forgotPassword: (email: string) =>
    apiJson<{ message: string; demoResetToken?: string; deliveryMode?: string }>(
      '/api/v1/auth/forgot-password',
      {
        method: 'POST',
        body: { email },
        includeAnonKey: false,
      }
    ),

  resetPassword: (resetToken: string, newPassword: string) =>
    apiJson<{ status: string; email: string }>('/api/v1/auth/reset-password', {
      method: 'POST',
      body: { resetToken, newPassword },
      includeAnonKey: false,
    }),

  me: (accessToken: string) =>
    apiJson<{
      user: AuthUserProfile;
      organization: AuthOrganizationRecord;
      workspaces: AuthWorkspaceRecord[];
      accessTokenExpiresAt: number;
    }>('/api/v1/auth/me', {
      accessToken,
      includeAnonKey: false,
    }),

  claimAnonymous: (accessToken: string, draftScenario?: Record<string, unknown> | null) =>
    apiJson<{ transferredScenariosCount: number }>('/api/v1/auth/claim-anonymous', {
      method: 'POST',
      accessToken,
      body: {
        anonymousOwnerKey: getOrCreateAnonymousOwnerKey(),
        draftScenario,
      },
    }),
};

export const publicCalculatorApi = {
  listScenarios: () => apiJson<PublicScenarioRecord[]>('/api/public/scenarios'),

  saveScenario: (payload: {
    name: string;
    description: string;
    recommendedModel: string;
    deploymentModel: string;
    estimatedMonthlyInr: number;
    workload: WorkloadConfig;
    architectureJson?: string;
    costSummaryJson?: string;
    simulationSummaryJson?: string;
  }) =>
    apiJson<PublicScenarioRecord>('/api/public/scenarios', {
      method: 'POST',
      body: {
        ...payload,
        workloadJson: JSON.stringify(payload.workload),
      },
    }),

  deleteScenario: (id: string) =>
    apiJson<{ deleted: boolean; id: string }>(
      `/api/public/scenarios/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),

  createShareLink: (id: string) =>
    apiJson<{ id: string; shareToken: string; shareRevoked: boolean }>(
      `/api/public/scenarios/${encodeURIComponent(id)}/share`,
      { method: 'POST' }
    ),

  revokeShareLink: (id: string) =>
    apiJson<{ id: string; shareRevoked: boolean }>(
      `/api/public/scenarios/${encodeURIComponent(id)}/revoke`,
      { method: 'POST' }
    ),

  resolveSharedToken: (shareToken: string) =>
    apiJson<PublicScenarioRecord>(
      `/api/public/shared/${encodeURIComponent(shareToken)}`,
      { includeAnonKey: false }
    ),

  exportReport: (workload: WorkloadConfig) =>
    apiJson<{
      reportId: string;
      generatedAt: string;
      markdownReport: string;
      calculation: Record<string, unknown>;
    }>('/api/public/reports/export', {
      method: 'POST',
      body: {
        applicationName: workload.appName,
        expectedUsers: workload.expectedUsers,
        peakRps: workload.peakRps,
        storageGB: workload.storageGB,
        monthlyDataTransferGB: workload.monthlyDataTransferGB,
        osControlRequired: workload.osControlRequired,
        strictDataResidency: workload.strictDataResidency,
      },
    }),
};

export const enterpriseOrgApi = {
  getCurrentOrg: (accessToken: string) =>
    apiJson<{
      organization: AuthOrganizationRecord;
      departments: DepartmentRecord[];
      workspaces: AuthWorkspaceRecord[];
      members: Array<{
        id: string;
        email: string;
        fullName: string;
        role: EnterpriseRole;
        departmentName: string;
        active: boolean;
      }>;
      scenarioCount: number;
      totalDepartmentBudgetInr: number;
      totalDepartmentSpendInr: number;
    }>('/api/v1/organizations/current', { accessToken, includeAnonKey: false }),

  createDepartment: (
    accessToken: string,
    payload: { name: string; code: string; headName: string; monthlyBudgetInr: number }
  ) =>
    apiJson<DepartmentRecord>('/api/v1/organizations/current/departments', {
      method: 'POST',
      accessToken,
      body: payload,
      includeAnonKey: false,
    }),

  updateMemberRole: (accessToken: string, userId: string, role: EnterpriseRole) =>
    apiJson<Record<string, unknown>>('/api/v1/organizations/current/members/role', {
      method: 'POST',
      accessToken,
      body: { userId, role },
      includeAnonKey: false,
    }),

  listOrgScenarios: (accessToken: string) =>
    apiJson<PublicScenarioRecord[]>('/api/v1/scenarios', {
      accessToken,
      includeAnonKey: false,
    }),

  saveOrgScenario: (
    accessToken: string,
    payload: {
      name: string;
      description: string;
      recommendedModel: string;
      deploymentModel: string;
      estimatedMonthlyInr: number;
      workloadJson: string;
    }
  ) =>
    apiJson<PublicScenarioRecord>('/api/v1/scenarios', {
      method: 'POST',
      accessToken,
      body: payload,
      includeAnonKey: false,
    }),

  shareOrgScenario: (accessToken: string, id: string) =>
    apiJson<{ id: string; shareToken: string; shareRevoked: boolean }>(
      `/api/v1/scenarios/${encodeURIComponent(id)}/share`,
      { method: 'POST', accessToken, includeAnonKey: false }
    ),

  revokeOrgScenario: (accessToken: string, id: string) =>
    apiJson<{ id: string; shareRevoked: boolean }>(
      `/api/v1/scenarios/${encodeURIComponent(id)}/revoke`,
      { method: 'POST', accessToken, includeAnonKey: false }
    ),

  executeOperation: (accessToken: string, title: string, target: string) =>
    apiJson<{ operationId: string; status: string; executedBy: string; role: string }>(
      '/api/v1/operations/execute',
      {
        method: 'POST',
        accessToken,
        body: { title, target },
        includeAnonKey: false,
      }
    ),
};
