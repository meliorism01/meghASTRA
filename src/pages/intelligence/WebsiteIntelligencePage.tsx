import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  FileText,
  Globe,
  HelpCircle,
  Layers,
  Lock,
  Play,
  RefreshCw,
  Search,
  Server,
  Shield,
} from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import {
  MetricCard,
  NoticeBanner,
  PageHeader,
  StatusPill,
  WaveformGlyph,
} from '@/components/common/UIPrimitives';
import { TemplateBackground } from '@/components/layout/TemplateBackground';
import {
  AdaptiveQuestionItem,
  FullWebsiteAuditDto,
  ModelRuntimeStatusDto,
  QuestionnaireResponseInput,
  WebsiteAuditStatusDto,
  websiteIntelligenceApi,
} from '@/services/api/websiteIntelligenceApi';
import { useAuthStore } from '@/store/useAuthStore';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

type ScreenStep = 1 | 2 | 3 | 4 | 5 | 6;

const PIPELINE_STAGES = [
  { key: 'URL_VALIDATION', label: '1. URL & SSRF Validation', timingKey: 'urlValidationMs' },
  { key: 'WEBSITE_CRAWLING', label: '2. Bounded Website Crawling', timingKey: 'crawlingMs' },
  { key: 'TECHNOLOGY_DETECTION', label: '3. Technology Fingerprinting', timingKey: 'technologyDetectionMs' },
  { key: 'HOSTING_INTELLIGENCE', label: '4. DNS, CDN & TLS Inspection', timingKey: 'hostingIntelligenceMs' },
  { key: 'PERFORMANCE_ANALYSIS', label: '5. Socket & Asset Performance', timingKey: 'performanceAnalysisMs' },
  { key: 'SECURITY_AUDIT', label: '6. Passive Security Header Audit', timingKey: 'securityAuditMs' },
  { key: 'EVIDENCE_NORMALIZATION', label: '7. Evidence Normalization', timingKey: 'evidenceNormalizationMs' },
  { key: 'AI_INTERPRETATION', label: '8. Qwen AI Interpretation', timingKey: 'initialAiMs' },
] as const;

const SCREEN_TABS: Array<{ step: ScreenStep; label: string }> = [
  { step: 1, label: '1. URL Submission' },
  { step: 2, label: '2. Live Audit Progress' },
  { step: 3, label: '3. Initial Findings' },
  { step: 4, label: '4. Adaptive Questionnaire' },
  { step: 5, label: '5. Final AI Analysis' },
  { step: 6, label: '6. Intelligence Report & PDF' },
];

export function WebsiteIntelligencePage({ standalonePublic = false }: { standalonePublic?: boolean }) {
  const { auditId: routeAuditId } = useParams<{ auditId?: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { activeProjectId } = useCloudWiseStore();

  const useAuthEndpoints = isAuthenticated && !standalonePublic;

  const [activeStep, setActiveStep] = useState<ScreenStep>(routeAuditId ? 2 : 1);
  const [urlInput, setUrlInput] = useState('https://example.com');
  const [maxPages, setMaxPages] = useState(4);
  const [submittingUrl, setSubmittingUrl] = useState(false);
  const [submittingAnswers, setSubmittingAnswers] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [retryingAi, setRetryingAi] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [modelStatus, setModelStatus] = useState<ModelRuntimeStatusDto | null>(null);
  const [auditHistory, setAuditHistory] = useState<WebsiteAuditStatusDto[]>([]);
  const [currentAudit, setCurrentAudit] = useState<FullWebsiteAuditDto | null>(null);
  const [answerState, setAnswerState] = useState<
    Record<string, { value: string; unknown: boolean }>
  >({});
  const [evidenceFilter, setEvidenceFilter] = useState<string>('ALL');

  const refreshMeta = useCallback(async () => {
    try {
      const [mStatus, history] = await Promise.all([
        websiteIntelligenceApi.getModelStatus(useAuthEndpoints),
        websiteIntelligenceApi.listAudits(useAuthEndpoints),
      ]);
      setModelStatus(mStatus);
      setAuditHistory(history);
    } catch {
      // ignore initial list failure if uninitialized
    }
  }, [useAuthEndpoints]);

  useEffect(() => {
    void refreshMeta();
  }, [refreshMeta]);

  const hydrateQuestionnaireDraft = useCallback((audit: FullWebsiteAuditDto) => {
    const qs = audit.questionnaire?.questions || [];
    const saved = audit.questionnaire?.savedResponses || [];
    const savedMap = new Map(saved.map((r) => [r.id, r]));
    const next: Record<string, { value: string; unknown: boolean }> = {};
    for (const q of qs) {
      const prev = savedMap.get(q.id);
      if (prev) {
        next[q.id] = {
          value: prev.value !== null && prev.value !== undefined ? String(prev.value) : '',
          unknown: Boolean(prev.unknown),
        };
      } else {
        next[q.id] = {
          value: q.options.length > 0 ? q.options[0] : q.placeholder || '',
          unknown: false,
        };
      }
    }
    setAnswerState(next);
  }, []);

  const loadAuditById = useCallback(
    async (id: string, autoAdvance = true) => {
      try {
        const full = await websiteIntelligenceApi.getAudit(id, useAuthEndpoints);
        setCurrentAudit(full);
        if (full.questionnaire) {
          hydrateQuestionnaireDraft(full);
        }
        if (autoAdvance) {
          if (full.status === 'REPORT_READY' && full.report) {
            setActiveStep(6);
          } else if (full.status === 'AWAITING_QUESTIONNAIRE') {
            setActiveStep(3);
          } else if (full.status === 'FAILED_AI' && full.findings?.overview) {
            setActiveStep(3);
          }
        }
        return full;
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : 'Failed to load website audit.');
        return null;
      }
    },
    [useAuthEndpoints, hydrateQuestionnaireDraft]
  );

  useEffect(() => {
    if (routeAuditId) {
      void loadAuditById(routeAuditId, true);
    }
  }, [routeAuditId, loadAuditById]);

  // Live polling while audit is in an active in-progress state (never simulates fake completion!)
  useEffect(() => {
    if (!currentAudit) return;
    const terminalStates = new Set([
      'AWAITING_QUESTIONNAIRE',
      'REPORT_READY',
      'FAILED_CRAWL',
      'FAILED_AI',
    ]);
    if (terminalStates.has(currentAudit.status)) {
      return;
    }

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
        if (updated.status === 'AWAITING_QUESTIONNAIRE') {
          setActiveStep(3);
          void refreshMeta();
        } else if (updated.status === 'REPORT_READY') {
          setActiveStep(6);
          void refreshMeta();
        }
      } catch {
        // retry on next tick
      }
    }, 1250);

    return () => clearInterval(timer);
  }, [currentAudit, useAuthEndpoints, answerState, hydrateQuestionnaireDraft, refreshMeta]);

  const handleStartAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setErrorBanner(null);
    setSubmittingUrl(true);
    try {
      const created = await websiteIntelligenceApi.startAudit(
        urlInput.trim(),
        maxPages,
        useAuthEndpoints,
        activeProjectId || undefined
      );
      setActiveStep(2);
      await loadAuditById(created.auditId, false);
      if (useAuthEndpoints) {
        navigate(`/platform/intelligence/website-audit/${created.auditId}`, { replace: true });
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'URL validation or audit initiation failed.'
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
      if (refreshed.questionnaire) hydrateQuestionnaireDraft(refreshed);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'AI stage retry failed.');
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
      const payload: QuestionnaireResponseInput[] = currentAudit.questionnaire.questions.map(
        (q) => {
          const entry = answerState[q.id] || { value: '', unknown: true };
          const isUnk = entry.unknown || !String(entry.value).trim();
          return {
            id: q.id,
            value: isUnk
              ? null
              : q.inputType === 'number'
              ? Number(entry.value)
              : entry.value.trim(),
            unknown: isUnk,
          };
        }
      );
      await websiteIntelligenceApi.submitQuestionnaire(
        currentAudit.auditId,
        payload,
        useAuthEndpoints
      );
      const updated = await websiteIntelligenceApi.getAudit(
        currentAudit.auditId,
        useAuthEndpoints
      );
      setCurrentAudit(updated);
      setActiveStep(5);
      void refreshMeta();
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Failed to submit questionnaire and generate final assessment.'
      );
    } finally {
      setSubmittingAnswers(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!currentAudit) return;
    setDownloadingPdf(true);
    setErrorBanner(null);
    try {
      await websiteIntelligenceApi.downloadReportPdf(currentAudit.auditId, useAuthEndpoints);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Derived real data for charts (strictly from actual collected metrics — zero fabricated values!)
  const perfChartData = useMemo(() => {
    const p = currentAudit?.findings?.performance as Record<string, unknown> | undefined;
    if (!p) return [];
    const rows = [
      { stage: 'DNS Lookup', ms: Number(p.dnsLookupMs || 0) },
      { stage: 'TCP Connect', ms: Number(p.tcpConnectMs || 0) },
    ];
    if (p.tlsHandshakeMs !== null && p.tlsHandshakeMs !== undefined) {
      rows.push({ stage: 'TLS Handshake', ms: Number(p.tlsHandshakeMs) });
    }
    rows.push({ stage: 'TTFB', ms: Number(p.ttfbMs || 0) });
    rows.push({ stage: 'Total Download', ms: Number(p.totalResponseMs || 0) });
    return rows;
  }, [currentAudit]);

  const evidenceDistData = useMemo(() => {
    const list =
      currentAudit?.report?.normalizedEvidence ||
      currentAudit?.findings?.normalizedEvidence ||
      [];
    const counts = { OBSERVED: 0, INFERRED: 0, USER_PROVIDED: 0, UNKNOWN: 0 };
    for (const item of list) {
      if (item.classification in counts) {
        counts[item.classification as keyof typeof counts] += 1;
      }
    }
    return [
      { name: 'OBSERVED', count: counts.OBSERVED, color: '#059669' },
      { name: 'INFERRED', count: counts.INFERRED, color: '#2459C9' },
      { name: 'USER_PROVIDED', count: counts.USER_PROVIDED, color: '#7C3AED' },
      { name: 'UNKNOWN', count: counts.UNKNOWN, color: '#64748B' },
    ].filter((d) => d.count > 0);
  }, [currentAudit]);

  const overview = (currentAudit?.findings?.overview || {}) as Record<string, unknown>;
  const hosting = (currentAudit?.findings?.hosting || {}) as Record<string, unknown>;
  const perf = (currentAudit?.findings?.performance || {}) as Record<string, unknown>;
  const sec = (currentAudit?.findings?.security || {}) as Record<string, unknown>;
  const techs = currentAudit?.findings?.technologies || [];
  const initialAiOut = (currentAudit?.initialAiAnalysis?.structuredOutput || {}) as Record<
    string,
    unknown
  >;
  const finalAiOut = (currentAudit?.finalAiAnalysis?.structuredOutput ||
    currentAudit?.report?.finalAiAnalysis?.structuredOutput ||
    {}) as Record<string, unknown>;

  const allEvidence =
    currentAudit?.report?.normalizedEvidence ||
    currentAudit?.findings?.normalizedEvidence ||
    [];
  const filteredEvidence =
    evidenceFilter === 'ALL'
      ? allEvidence
      : allEvidence.filter((e) => e.classification === evidenceFilter);

  const coreContent = (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Intelligence · Live Website Crawler + Qwen Open-Weight AI"
        title="Website Intelligence &amp; Infrastructure Assessment Engine"
        description="Enter any public HTTP/HTTPS website URL to execute an SSRF-guarded technical crawl, normalize evidence, answer an adaptive questionnaire, run local Qwen AI analysis, and export a 20-section PDF Infrastructure Report."
        epistemic="connected-api"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {modelStatus && (
              <StatusPill
                status={`${modelStatus.activeProfile}: ${modelStatus.activeModelId} (${
                  modelStatus.available ? 'ONLINE' : 'OFFLINE'
                })`}
                tone={modelStatus.available ? 'emerald' : 'amber'}
              />
            )}
            {currentAudit?.report && (
              <button
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="cw-btn-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingPdf ? 'Generating PDF...' : 'Export PDF Report'}
              </button>
            )}
          </div>
        }
      />

      {/* 6-Screen Pipeline Stepper */}
      <div className="cw-card p-2.5 flex flex-wrap items-center gap-1.5 text-xs">
        {SCREEN_TABS.map((t) => {
          const disabled =
            (t.step >= 2 && !currentAudit) ||
            (t.step >= 3 && !currentAudit?.findings?.overview) ||
            (t.step === 4 && !currentAudit?.questionnaire) ||
            (t.step >= 5 && !currentAudit?.report);
          return (
            <button
              key={t.step}
              disabled={disabled}
              onClick={() => setActiveStep(t.step)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                activeStep === t.step
                  ? 'bg-[#0A2540] text-white shadow-xs'
                  : disabled
                  ? 'text-[#94A3B8] cursor-not-allowed'
                  : 'text-[#425466] hover:bg-[#EEF2F7]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {errorBanner && (
        <NoticeBanner title="Website Intelligence Pipeline Notice" tone="warning">
          {errorBanner}
        </NoticeBanner>
      )}

      {/* =====================================================================
          SCREEN 1: WEBSITE URL SUBMISSION & AUDIT HISTORY
         ===================================================================== */}
      {activeStep === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form onSubmit={handleStartAudit} className="lg:col-span-2 cw-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0A2540] flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#2459C9]" /> Submit Website URL for Technical Audit
              </h2>
              <StatusPill status="SSRF & Redirect Guard Active" tone="emerald" />
            </div>

            <p className="text-xs text-[#425466] leading-relaxed">
              MEGHASTRA performs a strictly <strong>passive, non-intrusive</strong> HTTP, DNS, TLS, and DOM inspection (bounded crawl depth &amp; byte caps), normalizes every parameter as <code>OBSERVED</code>, <code>INFERRED</code>, <code>USER_PROVIDED</code>, or <code>UNKNOWN</code>, and analyzes infrastructure requirements with Apache-2.0 <strong>Qwen</strong>.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-[#0A2540] mb-1">
                  Public Website URL (http:// or https://)
                </label>
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E3E8EE] rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0A2540] mb-1">
                  Max Pages (1–8)
                </label>
                <select
                  value={maxPages}
                  onChange={(e) => setMaxPages(Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm border border-[#E3E8EE] rounded-xl"
                >
                  {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} page{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="cw-surface-subtle p-3.5 text-xs text-[#425466] flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-[#2459C9] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#0A2540]">Authorization &amp; Passive Safety Notice:</strong>{' '}
                Only submit public websites you own or are authorized to evaluate. Private RFC1918 networks, loopback interfaces, and cloud metadata endpoints (<code>169.254.169.254</code>) are strictly blocked before and after redirects.
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="text-[#5C6B80] font-medium">Quick test presets:</span>
                {['https://example.com', 'https://www.python.org', 'https://spring.io'].map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUrlInput(u)}
                    className="px-2 py-0.5 rounded bg-[#EEF2F7] hover:bg-[#DCE9FF] text-[#0A2540] font-mono"
                  >
                    {u.replace('https://', '')}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={submittingUrl}
                className="cw-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-2"
              >
                <Play className="w-3.5 h-3.5" />
                {submittingUrl ? 'Validating & Queuing...' : 'Start Website Audit'}
              </button>
            </div>
          </form>

          {/* Model Runtime Preflight Card */}
          <div className="cw-card p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#2459C9]" /> Qwen Open-Weight Model Runtime
            </h3>
            {modelStatus ? (
              <div className="space-y-2.5">
                <div className="cw-surface-subtle p-3 space-y-1 font-mono text-[11px]">
                  <div>
                    <strong>Active Profile:</strong> {modelStatus.activeProfile}
                  </div>
                  <div>
                    <strong>Model ID:</strong> {modelStatus.activeModelId}
                  </div>
                  <div>
                    <strong>Endpoint:</strong> {modelStatus.activeEndpoint}
                  </div>
                  <div>
                    <strong>Health:</strong>{' '}
                    <span className={modelStatus.available ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                      {modelStatus.available ? `ONLINE (${modelStatus.probeLatencyMs}ms)` : 'OFFLINE'}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-[#5C6B80] leading-relaxed">
                  <strong>Profile A (Production):</strong> <code>Qwen/Qwen3.6-35B-A3B</code> (Apache-2.0, ~20.5 GB Q4_K_M, &gt;=24 GB VRAM).
                  <br />
                  <strong>Profile B (Local Dev):</strong> <code>Qwen/Qwen3-4B-Q4_K_M</code> (Apache-2.0, ~2.4 GB GGUF) running locally on RTX 4050 GPU with identical JSON schema contracts.
                </p>
              </div>
            ) : (
              <div className="text-[#5C6B80]">Probing Qwen inference runtime...</div>
            )}
          </div>

          {/* Saved Audit History */}
          {auditHistory.length > 0 && (
            <div className="lg:col-span-3 cw-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0A2540]">
                Recent Persisted Website Audits &amp; Reports
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EEF2F7] text-[#5C6B80]">
                      <th className="py-2 pr-3">Audit ID</th>
                      <th className="py-2 pr-3">Target URL</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Created At</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F7]">
                    {auditHistory.map((item) => (
                      <tr key={item.auditId}>
                        <td className="py-2.5 pr-3 font-mono text-[11px]">{item.auditId}</td>
                        <td className="py-2.5 pr-3 font-semibold text-[#0A2540]">{item.targetUrl}</td>
                        <td className="py-2.5 pr-3">
                          <StatusPill
                            status={item.status}
                            tone={
                              item.status === 'REPORT_READY'
                                ? 'emerald'
                                : item.status.startsWith('FAILED')
                                ? 'rose'
                                : 'indigo'
                            }
                          />
                        </td>
                        <td className="py-2.5 pr-3 text-[#5C6B80]">
                          {new Date(item.createdAt).toLocaleString()}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            onClick={() => void loadAuditById(item.auditId, true)}
                            className="px-3 py-1 rounded-lg border border-[#CFE8FF] bg-[#F6F9FC] hover:bg-[#EAF4FF] font-semibold text-[#2459C9]"
                          >
                            Open Audit →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          SCREEN 2: LIVE BACKEND PIPELINE PROGRESS
         ===================================================================== */}
      {activeStep === 2 && currentAudit && (
        <div className="cw-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F7] pb-4">
            <div>
              <div className="text-xs font-mono text-[#2459C9]">{currentAudit.auditId}</div>
              <h2 className="text-base font-bold text-[#0A2540]">
                Auditing {currentAudit.targetUrl}
              </h2>
            </div>
            <StatusPill
              status={`Backend State: ${currentAudit.status}`}
              tone={
                currentAudit.status.startsWith('FAILED')
                  ? 'rose'
                  : currentAudit.status === 'AWAITING_QUESTIONNAIRE' ||
                    currentAudit.status === 'REPORT_READY'
                  ? 'emerald'
                  : 'indigo'
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {PIPELINE_STAGES.map((stg) => {
              const measuredMs = currentAudit.stageTimingsMs?.[stg.timingKey];
              const isDone =
                measuredMs !== undefined ||
                currentAudit.status === 'AWAITING_QUESTIONNAIRE' ||
                currentAudit.status === 'REPORT_READY';
              const isCurrent = currentAudit.currentStage === stg.key && !isDone;
              return (
                <div
                  key={stg.key}
                  className={`p-3.5 rounded-xl border ${
                    isDone
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : isCurrent
                      ? 'bg-[#EAF4FF] border-[#2459C9]'
                      : 'bg-[#F6F9FC] border-[#E3E8EE]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-bold text-[#0A2540]">
                    <span>{stg.label}</span>
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : isCurrent ? (
                      <RefreshCw className="w-4 h-4 text-[#2459C9] animate-spin shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-[#94A3B8] shrink-0" />
                    )}
                  </div>
                  <div className="mt-1.5 font-mono text-[11px] text-[#5C6B80]">
                    {measuredMs !== undefined
                      ? `Measured: ${measuredMs} ms`
                      : isCurrent
                      ? 'Executing on backend...'
                      : 'Pending'}
                  </div>
                </div>
              );
            })}
          </div>

          {currentAudit.failureReason && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Pipeline Diagnostic
              </div>
              <p className="font-mono text-[11px]">{currentAudit.failureReason}</p>
              {currentAudit.status === 'FAILED_AI' && useAuthEndpoints && (
                <button
                  onClick={handleRetryAi}
                  disabled={retryingAi}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0A2540] text-white font-semibold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${retryingAi ? 'animate-spin' : ''}`} />
                  Retry AI Stage Independently (Preserves Crawl Evidence)
                </button>
              )}
            </div>
          )}

          {currentAudit.findings?.overview && (
            <div className="flex justify-end">
              <button
                onClick={() => setActiveStep(3)}
                className="cw-btn-primary px-5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
              >
                Inspect Collected Technical Evidence <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          SCREEN 3: INITIAL WEBSITE INTELLIGENCE & NORMALIZED EVIDENCE
         ===================================================================== */}
      {activeStep === 3 && currentAudit && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Pages Crawled"
              value={String(overview.pagesCrawled ?? 1)}
              subtext={`HTTP ${overview.entryStatusCode ?? 200} · ${overview.httpVersion ?? 'HTTP/1.1'}`}
              icon={<Globe className="w-4 h-4" />}
            />
            <MetricCard
              label="Detected Technologies"
              value={String(techs.length)}
              subtext="Evidence-backed fingerprints"
              icon={<Layers className="w-4 h-4" />}
            />
            <MetricCard
              label="Measured Entry TTFB"
              value={`${perf.ttfbMs ?? 0} ms`}
              subtext={`Total HTML: ${perf.totalResponseMs ?? 0} ms`}
              icon={<Clock className="w-4 h-4" />}
            />
            <MetricCard
              label="Passive Header Hygiene"
              value={`${sec.passiveHeaderHygienePct ?? 0}%`}
              subtext={sec.httpsAvailable ? 'HTTPS Active' : 'Unencrypted HTTP'}
              icon={<Lock className="w-4 h-4" />}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Technology Stack Cards */}
            <div className="cw-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0A2540]">
                Detected Technology Stack (With Concrete Evidence)
              </h3>
              {techs.length === 0 ? (
                <p className="text-xs text-[#5C6B80]">
                  No exposed SPA, CMS, or backend framework signatures observed in public HTML/headers (static or clean server-rendered HTML). Backend runtime remains classified as <code>UNKNOWN</code>.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {techs.map((t) => (
                    <div key={t.id} className="cw-surface-subtle p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0A2540]">
                          {t.name}{' '}
                          <span className="text-[11px] font-normal text-[#5C6B80]">
                            ({t.category})
                          </span>
                        </span>
                        <StatusPill
                          status={`${t.classification} · ${Math.round(t.confidence * 100)}%`}
                          tone={t.classification === 'OBSERVED' ? 'emerald' : 'indigo'}
                        />
                      </div>
                      {t.evidence.map((ev, idx) => (
                        <div key={idx} className="font-mono text-[11px] text-[#5C6B80]">
                          [{ev.source}] {ev.detail}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Real Measured Socket Timing Chart */}
            <div className="cw-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0A2540]">
                Measured Network &amp; Response Timings (ms)
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={perfChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid {...CHART_GRID_PROPS} />
                    <XAxis dataKey="stage" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} unit="ms" />
                    <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => `${v} ms`} />} />
                    <Bar dataKey="ms" name="Duration (ms)" fill="#2459C9" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-[#5C6B80]">
                Core Web Vitals (LCP/CLS) are kept <code>UNKNOWN</code> unless a full browser Lighthouse run is enabled — never fabricated.
              </p>
            </div>
          </div>

          {/* Hosting, Security & Initial Qwen Interpretation */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
            <div className="cw-card p-5 space-y-2">
              <h3 className="text-sm font-bold text-[#0A2540]">Hosting &amp; DNS Evidence</h3>
              <div><strong>Hostname:</strong> <code>{String(hosting.hostname || overview.hostname || '—')}</code></div>
              <div><strong>Resolved IPs:</strong> <code>{JSON.stringify(hosting.resolvedIps || [])}</code></div>
              <div><strong>CDN Detected:</strong> {hosting.cdnDetected ? String(hosting.cdnProvider) : 'None observed'}</div>
              <div><strong>Server / Proxy:</strong> {String(hosting.serverHeader || hosting.reverseProxy || 'Undisclosed')}</div>
              <div><strong>Compression:</strong> <code>{String(hosting.compression || 'none')}</code></div>
            </div>

            <div className="cw-card p-5 space-y-2">
              <h3 className="text-sm font-bold text-[#0A2540]">Passive Security Observations</h3>
              <div><strong>HTTPS + Valid Cert:</strong> {sec.httpsAvailable && sec.tlsCertificateValid ? 'Yes' : 'Incomplete / HTTP'}</div>
              <div><strong>HSTS:</strong> {sec.hstsPresent ? 'Present' : 'Missing'} · <strong>CSP:</strong> {sec.cspPresent ? 'Present' : 'Missing'}</div>
              <div><strong>X-Content-Type-Options:</strong> {sec.xContentTypeOptionsNosniff ? 'nosniff' : 'Missing'}</div>
              <div><strong>Missing Headers:</strong> {(sec.missingHeaders as string[] | undefined)?.join(', ') || 'None'}</div>
            </div>

            <div className="cw-card p-5 space-y-2">
              <h3 className="text-sm font-bold text-[#0A2540] flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-[#2459C9]" /> Qwen Initial Interpretation
              </h3>
              {currentAudit.initialAiAnalysis ? (
                <>
                  <div className="font-mono text-[11px] text-[#2459C9]">
                    {currentAudit.initialAiAnalysis.modelId} · {currentAudit.initialAiAnalysis.validationStatus} ({currentAudit.initialAiAnalysis.inferenceLatencyMs}ms)
                  </div>
                  <p className="text-[#425466] leading-relaxed">
                    {String(initialAiOut.technologyInterpretation || initialAiOut.hostingInterpretation || 'Structured interpretation ready.')}
                  </p>
                </>
              ) : (
                <p className="text-[#5C6B80]">AI analysis pending or unavailable.</p>
              )}
            </div>
          </div>

          {/* Unobservable UNKNOWN Parameters Callout */}
          <div className="cw-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 text-xs max-w-3xl">
              <div className="font-bold text-[#0A2540] flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-[#2459C9]" /> Parameters Classified as UNKNOWN (Cannot Be Observed Publicly)
              </div>
              <p className="text-[#425466]">
                Daily active users, peak RPS, primary database engine, storage volume, SLA requirements, and monthly budget remain strictly <code>UNKNOWN</code> until answered in the Adaptive Questionnaire.
              </p>
            </div>
            <button
              onClick={() => setActiveStep(4)}
              className="cw-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
            >
              Proceed to Adaptive Questionnaire <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          SCREEN 4: ADAPTIVE CONDITIONAL QUESTIONNAIRE
         ===================================================================== */}
      {activeStep === 4 && currentAudit?.questionnaire && (
        <form onSubmit={handleSubmitQuestionnaire} className="cw-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F7] pb-4">
            <div>
              <h2 className="text-base font-bold text-[#0A2540]">
                Adaptive Infrastructure Questionnaire ({currentAudit.questionnaire.questions.length} Tailored Questions)
              </h2>
              <p className="text-xs text-[#5C6B80]">
                Generated dynamically from your website&apos;s audit findings and <code>UNKNOWN</code> infrastructure parameters. Toggle <strong>Mark Unknown</strong> for any metric you do not know yet.
              </p>
            </div>
            <StatusPill status="Conditional Domain Rules + Qwen Planning" tone="indigo" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentAudit.questionnaire.questions.map((q: AdaptiveQuestionItem) => {
              const st = answerState[q.id] || { value: '', unknown: false };
              return (
                <div key={q.id} className="cw-surface-subtle p-4 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#2459C9]">
                      {q.category}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[#5C6B80] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={st.unknown}
                        onChange={(e) =>
                          setAnswerState((prev) => ({
                            ...prev,
                            [q.id]: { ...st, unknown: e.target.checked },
                          }))
                        }
                        className="accent-[#0A2540]"
                      />
                      Mark Unknown
                    </label>
                  </div>

                  <label className="block font-bold text-[#0A2540]">{q.question}</label>

                  {!st.unknown ? (
                    q.inputType === 'select' && q.options.length > 0 ? (
                      <select
                        value={st.value}
                        onChange={(e) =>
                          setAnswerState((prev) => ({
                            ...prev,
                            [q.id]: { value: e.target.value, unknown: false },
                          }))
                        }
                        className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white"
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
                        value={st.value}
                        placeholder={q.placeholder || ''}
                        onChange={(e) =>
                          setAnswerState((prev) => ({
                            ...prev,
                            [q.id]: { value: e.target.value, unknown: false },
                          }))
                        }
                        className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white"
                      />
                    )
                  ) : (
                    <div className="px-3 py-2 rounded-lg bg-slate-100 text-slate-600 font-mono text-[11px]">
                      Marked UNKNOWN — AI &amp; Cost Engine will not fabricate this parameter.
                    </div>
                  )}

                  <p className="text-[11px] text-[#5C6B80] leading-snug">
                    <strong>Why asked:</strong> {q.whyAsked}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EEF2F7]">
            <button
              type="button"
              onClick={() => setActiveStep(3)}
              className="cw-btn-secondary px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Findings
            </button>
            <button
              type="submit"
              disabled={submittingAnswers}
              className="cw-btn-primary px-6 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-2"
            >
              <Cpu className={`w-3.5 h-3.5 ${submittingAnswers ? 'animate-spin' : ''}`} />
              {submittingAnswers
                ? 'Running Qwen Final Analysis & Building 20-Section Report...'
                : 'Submit Responses & Generate Final Intelligence Report'}
            </button>
          </div>
        </form>
      )}

      {/* =====================================================================
          SCREEN 5: FINAL AI INFRASTRUCTURE ANALYSIS
         ===================================================================== */}
      {activeStep === 5 && currentAudit?.report && (
        <div className="space-y-5">
          <div className="cw-card p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0A2540] flex items-center gap-2">
                <Server className="w-4 h-4 text-[#2459C9]" /> Final Infrastructure Intelligence Synthesis
              </h2>
              <StatusPill status={currentAudit.report.modelSummary} tone="emerald" />
            </div>
            <p className="text-xs text-[#425466] leading-relaxed">
              {String(
                finalAiOut.executiveSummary ||
                  currentAudit.report.sections[0]?.summary ||
                  'Comprehensive infrastructure assessment synthesized.'
              )}
            </p>
          </div>

          {/* Deterministic Cost Integration Card */}
          <div className="cw-card p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-[#0A2540]">
              MEGHASTRA Deterministic Cost Engine Integration
            </h3>
            {currentAudit.report.deterministicCost?.sufficientEvidence ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="cw-surface-subtle p-3.5">
                  <div className="text-[#5C6B80]">Recommended Service Model</div>
                  <div className="text-base font-bold text-[#0A2540]">
                    {String(currentAudit.report.deterministicCost.recommendedServiceModel)}
                  </div>
                </div>
                <div className="cw-surface-subtle p-3.5">
                  <div className="text-[#5C6B80]">Recommended Deployment</div>
                  <div className="text-base font-bold text-[#0A2540]">
                    {String(currentAudit.report.deterministicCost.recommendedDeploymentModel)}
                  </div>
                </div>
                <div className="cw-surface-subtle p-3.5">
                  <div className="text-[#5C6B80]">Deterministic Monthly TCO (ABES Rate Card)</div>
                  <div className="text-base font-bold text-[#2459C9]">
                    ₹{Number(currentAudit.report.deterministicCost.estimatedMonthlyCostINR || 0).toLocaleString('en-IN')}/mo
                  </div>
                </div>
              </div>
            ) : (
              <NoticeBanner title="Authoritative Cost Not Fabricated (Traffic Marked UNKNOWN)" tone="info">
                {String(currentAudit.report.deterministicCost?.reason || 'Provide user/RPS figures in the questionnaire to unlock deterministic TCO calculation.')}
              </NoticeBanner>
            )}
          </div>

          {/* Structured Recommendations */}
          {Array.isArray(finalAiOut.infrastructureRecommendations) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {(finalAiOut.infrastructureRecommendations as Array<Record<string, unknown>>).map(
                (rec, idx) => (
                  <div key={idx} className="cw-card p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#0A2540]">
                        {String(rec.domain || `Recommendation #${idx + 1}`)}
                      </span>
                      {rec.confidence !== undefined && (
                        <StatusPill status={`Conf: ${rec.confidence}`} tone="indigo" />
                      )}
                    </div>
                    <p className="font-semibold text-[#2459C9]">{String(rec.recommendation || '')}</p>
                    <p className="text-[#425466]">{String(rec.reasoning || '')}</p>
                    {Boolean(rec.supportingEvidence) && (
                      <div className="text-[11px] text-[#5C6B80]">
                        <strong>Evidence:</strong> {String(rec.supportingEvidence)}
                      </div>
                    )}
                    {Boolean(rec.tradeOffs) && (
                      <div className="text-[11px] text-[#5C6B80]">
                        <strong>Trade-offs:</strong> {String(rec.tradeOffs)}
                      </div>
                    )}
                  </div>
                )
              )}
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={() => setActiveStep(6)}
              className="cw-btn-primary px-6 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-2"
            >
              <FileText className="w-3.5 h-3.5" /> Open Full 20-Section Website Intelligence Report
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          SCREEN 6: COMPLETE 20-SECTION WEBSITE INTELLIGENCE REPORT & PDF EXPORT
         ===================================================================== */}
      {activeStep === 6 && currentAudit?.report && (
        <div className="space-y-6">
          {/* Formal Report Masthead */}
          <div className="cw-card p-6 bg-[#0A2540] text-white space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] font-mono uppercase tracking-widest text-[#7CC4FF]">
                  MEGHASTRA OFFICIAL INFRASTRUCTURE ASSESSMENT
                </div>
                <h2 className="text-xl font-bold font-display">
                  MEGHASTRA — WEBSITE INTELLIGENCE REPORT
                </h2>
                <div className="text-xs text-[#DCE9FF] font-mono">
                  Target: {currentAudit.report.targetUrl} · Audit ID: {currentAudit.report.auditId}
                </div>
              </div>
              <button
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="px-4 py-2 rounded-full bg-white text-[#0A2540] hover:bg-[#F6F9FC] text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingPdf ? 'Rendering PDF...' : 'Download Official PDF'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/15 text-[11px] font-mono">
              <div>
                <div className="text-white/60">Audit Date</div>
                <div>{new Date(currentAudit.report.auditDate).toLocaleString()}</div>
              </div>
              <div>
                <div className="text-white/60">Report Generated</div>
                <div>{new Date(currentAudit.report.generatedAt).toLocaleString()}</div>
              </div>
              <div>
                <div className="text-white/60">Status</div>
                <div>{currentAudit.report.reportStatus}</div>
              </div>
              <div>
                <div className="text-white/60">AI Engine</div>
                <div className="truncate">{currentAudit.report.modelSummary}</div>
              </div>
            </div>
          </div>

          {/* Data-Driven Report Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="cw-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0A2540]">
                Measured Connection &amp; TTFB Breakdown (ms)
              </h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={perfChartData}>
                    <CartesianGrid {...CHART_GRID_PROPS} />
                    <XAxis dataKey="stage" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} unit="ms" />
                    <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => `${v} ms`} />} />
                    <Bar dataKey="ms" name="Measured (ms)" fill="#0A2540" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="cw-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0A2540]">
                Normalized Evidence Classification Distribution
              </h3>
              <div className="h-52 flex items-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={evidenceDistData}
                      dataKey="count"
                      nameKey="name"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {evidenceDistData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 text-xs pr-4">
                  {evidenceDistData.map((d) => (
                    <div key={d.name} className="flex items-center gap-2 font-mono text-[11px]">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: d.color }}
                      />
                      <span>
                        {d.name}: <strong>{d.count}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* All 20 Mandatory Numbered Sections */}
          <div className="space-y-3">
            {currentAudit.report.sections.map((s) => (
              <div key={s.number} className="cw-card p-5 space-y-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded bg-[#EAF4FF] text-[#2459C9] font-mono font-bold">
                    {s.number}
                  </span>
                  <h3 className="text-sm font-bold text-[#0A2540]">{s.title}</h3>
                </div>
                {s.summary && <p className="text-[#425466] leading-relaxed">{s.summary}</p>}
                {s.bullets && s.bullets.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1 text-[#0A2540]">
                    {s.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          {/* Interactive Normalized Evidence & Confidence Appendix Ledger */}
          <div className="cw-card p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0A2540] flex items-center gap-1.5">
                <Search className="w-4 h-4 text-[#2459C9]" /> Normalized Evidence &amp; Confidence Ledger ({filteredEvidence.length})
              </h3>
              <div className="flex flex-wrap gap-1">
                {['ALL', 'OBSERVED', 'INFERRED', 'USER_PROVIDED', 'UNKNOWN'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setEvidenceFilter(f)}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold ${
                      evidenceFilter === f
                        ? 'bg-[#0A2540] text-white'
                        : 'bg-[#EEF2F7] text-[#425466]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EEF2F7] text-[#5C6B80]">
                    <th className="py-2 pr-3">Parameter</th>
                    <th className="py-2 pr-3">Value</th>
                    <th className="py-2 pr-3">Classification</th>
                    <th className="py-2 pr-3">Confidence</th>
                    <th className="py-2">Collection Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7]">
                  {filteredEvidence.map((ev, idx) => (
                    <tr key={`${ev.parameter}-${idx}`}>
                      <td className="py-2 pr-3 font-mono font-semibold text-[#0A2540]">
                        {ev.parameter}
                      </td>
                      <td className="py-2 pr-3 font-mono text-[11px] max-w-xs truncate">
                        {ev.value === null || ev.value === undefined
                          ? 'UNKNOWN'
                          : typeof ev.value === 'object'
                          ? JSON.stringify(ev.value)
                          : String(ev.value)}
                      </td>
                      <td className="py-2 pr-3">
                        <StatusPill
                          status={ev.classification}
                          tone={
                            ev.classification === 'OBSERVED'
                              ? 'emerald'
                              : ev.classification === 'USER_PROVIDED'
                              ? 'indigo'
                              : ev.classification === 'INFERRED'
                              ? 'amber'
                              : 'slate'
                          }
                        />
                      </td>
                      <td className="py-2 pr-3 font-mono">{ev.confidence.toFixed(2)}</td>
                      <td className="py-2 font-mono text-[11px] text-[#5C6B80]">
                        {ev.collectionMethod}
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

  if (!standalonePublic) {
    return coreContent;
  }

  return (
    <div className="relative min-h-screen text-[#0A2540]">
      <TemplateBackground />
      <header className="relative z-20 max-w-[1280px] mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <WaveformGlyph colorClass="bg-[#0A2540]" size="md" />
          <span className="font-display font-semibold text-lg tracking-tight text-[#0A2540]">
            meghastra
          </span>
        </Link>
        <div className="flex items-center gap-2 text-xs">
          <Link
            to="/calculator"
            className="px-3.5 py-1.5 rounded-full border border-[#E3E8EE] bg-white font-semibold"
          >
            Cost Calculator
          </Link>
          <Link to="/auth/login" className="cw-btn-primary px-4 py-1.5 rounded-full font-semibold">
            Platform Login
          </Link>
        </div>
      </header>
      <main className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 py-6">{coreContent}</main>
    </div>
  );
}
