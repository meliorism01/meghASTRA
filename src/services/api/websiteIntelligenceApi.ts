import { getConfiguredApiBaseUrl, requestJson } from '@/services/api/cloudwiseApi';
import { getOrCreateAnonymousOwnerKey } from '@/services/auth/meghastraAuthApi';

export interface NormalizedEvidenceFinding {
  parameter: string;
  value: unknown;
  classification: 'OBSERVED' | 'INFERRED' | 'USER_PROVIDED' | 'UNKNOWN';
  confidence: number;
  collectionMethod: string;
  evidence: Array<{ source: string; detail: string }>;
  measuredAt: string;
}

export interface TechnologyFindingDto {
  id: string;
  name: string;
  category: string;
  classification: string;
  confidence: number;
  evidence: Array<{ source: string; detail: string }>;
}

export interface WebsiteAuditStatusDto {
  auditId: string;
  targetUrl: string;
  normalizedUrl?: string | null;
  finalUrl?: string | null;
  hostname?: string | null;
  status: string;
  currentStage: string;
  stageTimingsMs: Record<string, number>;
  retryCount: number;
  failureReason?: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
}

export interface AdaptiveQuestionItem {
  id: string;
  question: string;
  inputType: 'number' | 'select' | 'text';
  options: string[];
  whyAsked: string;
  category: string;
  placeholder?: string;
  allowUnknown: boolean;
}

export interface QuestionnaireResponseInput {
  id: string;
  value: string | number | null;
  unknown: boolean;
}

export interface WebsiteReportSectionDto {
  number: string;
  title: string;
  summary: string;
  bullets: string[];
}

export interface WebsiteReportDto {
  reportId: string;
  reportTitle: string;
  auditId: string;
  targetUrl: string;
  finalUrl?: string;
  hostname?: string;
  auditDate: string;
  generatedAt: string;
  auditStatus: string;
  reportStatus: string;
  modelSummary: string;
  deterministicCost: Record<string, unknown>;
  sections: WebsiteReportSectionDto[];
  findings: Record<string, unknown>;
  normalizedEvidence: NormalizedEvidenceFinding[];
  finalAiAnalysis?: {
    modelProfile: string;
    modelId: string;
    validationStatus: string;
    inferenceLatencyMs: number;
    promptTokens: number;
    completionTokens: number;
    structuredOutput: Record<string, unknown>;
  };
}

export interface FullWebsiteAuditDto extends WebsiteAuditStatusDto {
  findings?: {
    overview?: Record<string, unknown>;
    pages?: Array<Record<string, unknown>>;
    technologies?: TechnologyFindingDto[];
    hosting?: Record<string, unknown>;
    performance?: Record<string, unknown>;
    security?: Record<string, unknown>;
    normalizedEvidence?: NormalizedEvidenceFinding[];
  };
  initialAiAnalysis?: {
    modelProfile: string;
    modelId: string;
    validationStatus: string;
    inferenceLatencyMs: number;
    promptTokens: number;
    completionTokens: number;
    errorMessage?: string | null;
    structuredOutput: Record<string, unknown>;
  };
  finalAiAnalysis?: {
    modelProfile: string;
    modelId: string;
    validationStatus: string;
    inferenceLatencyMs: number;
    promptTokens: number;
    completionTokens: number;
    errorMessage?: string | null;
    structuredOutput: Record<string, unknown>;
  };
  questionnaire?: {
    questionnaireId: string;
    auditId: string;
    status: string;
    questions: AdaptiveQuestionItem[];
    savedResponses: QuestionnaireResponseInput[];
  };
  report?: WebsiteReportDto;
}

export interface ModelRuntimeStatusDto {
  activeProfile: string;
  activeModelId: string;
  activeEndpoint: string;
  available: boolean;
  probeLatencyMs: number;
  diagnosticMessage: string;
  configuration: Record<string, unknown>;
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
  method: 'GET' | 'POST' = 'GET',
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

export const websiteIntelligenceApi = {
  getModelStatus: async (isAuthenticated: boolean): Promise<ModelRuntimeStatusDto> => {
    if (isAuthenticated) {
      const { data } = await requestJson<ModelRuntimeStatusDto>(
        '/api/v1/website-intelligence/model-status'
      );
      return data;
    }
    return publicRequest<ModelRuntimeStatusDto>(
      '/api/v1/public/website-intelligence/model-status'
    );
  },

  startAudit: async (
    url: string,
    maxPages: number,
    isAuthenticated: boolean,
    projectId?: string
  ): Promise<WebsiteAuditStatusDto> => {
    if (isAuthenticated) {
      const { data } = await requestJson<WebsiteAuditStatusDto>(
        '/api/v1/website-intelligence/audits',
        {
          method: 'POST',
          body: { url, maxPages, projectId, async: true },
          timeoutMs: 12000,
        }
      );
      return data;
    }
    return publicRequest<WebsiteAuditStatusDto>(
      '/api/v1/public/website-intelligence/audits',
      'POST',
      { url, maxPages, async: true }
    );
  },

  listAudits: async (isAuthenticated: boolean): Promise<WebsiteAuditStatusDto[]> => {
    if (isAuthenticated) {
      const { data } = await requestJson<WebsiteAuditStatusDto[]>(
        '/api/v1/website-intelligence/audits'
      );
      return data;
    }
    return publicRequest<WebsiteAuditStatusDto[]>(
      '/api/v1/public/website-intelligence/audits'
    );
  },

  getAudit: async (auditId: string, isAuthenticated: boolean): Promise<FullWebsiteAuditDto> => {
    if (isAuthenticated) {
      const { data } = await requestJson<FullWebsiteAuditDto>(
        `/api/v1/website-intelligence/audits/${encodeURIComponent(auditId)}`,
        { timeoutMs: 15000 }
      );
      return data;
    }
    return publicRequest<FullWebsiteAuditDto>(
      `/api/v1/public/website-intelligence/audits/${encodeURIComponent(auditId)}`
    );
  },

  submitQuestionnaire: async (
    auditId: string,
    responses: QuestionnaireResponseInput[],
    isAuthenticated: boolean
  ): Promise<WebsiteReportDto> => {
    if (isAuthenticated) {
      const { data } = await requestJson<WebsiteReportDto>(
        `/api/v1/website-intelligence/audits/${encodeURIComponent(
          auditId
        )}/questionnaire/responses`,
        {
          method: 'POST',
          body: { responses },
          timeoutMs: 65000,
        }
      );
      return data;
    }
    return publicRequest<WebsiteReportDto>(
      `/api/v1/public/website-intelligence/audits/${encodeURIComponent(
        auditId
      )}/questionnaire/responses`,
      'POST',
      { responses }
    );
  },

  retryAiAnalysis: async (auditId: string): Promise<FullWebsiteAuditDto> => {
    const { data } = await requestJson<FullWebsiteAuditDto>(
      `/api/v1/website-intelligence/audits/${encodeURIComponent(auditId)}/analysis`,
      {
        method: 'POST',
        body: {},
        timeoutMs: 60000,
      }
    );
    return data;
  },

  downloadReportPdf: async (auditId: string, isAuthenticated: boolean): Promise<void> => {
    const base = getConfiguredApiBaseUrl().replace(/\/+$/, '');
    const path = isAuthenticated
      ? `/api/v1/website-intelligence/audits/${encodeURIComponent(auditId)}/report/pdf`
      : `/api/v1/public/website-intelligence/audits/${encodeURIComponent(auditId)}/report/pdf`;

    const headers: Record<string, string> = {};
    if (isAuthenticated) {
      const tok = localStorage.getItem('cloudwise_auth_token');
      if (tok) headers.Authorization = `Bearer ${tok}`;
    } else {
      headers['X-Anonymous-Owner-Key'] = getOrCreateAnonymousOwnerKey();
    }

    const res = await fetch(`${base}${path}`, { headers });
    if (!res.ok) {
      throw new Error(`PDF export failed (HTTP ${res.status})`);
    }
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `meghastra-website-intelligence-${auditId}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
  },
};
