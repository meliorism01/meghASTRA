import React, { useMemo, useState } from 'react';
import { RefreshCw, Send, ShieldCheck, Sparkles } from 'lucide-react';
import {
  EpistemicBadge,
  EpistemicSource,
  NoticeBanner,
  PageHeader,
  WaveformGlyph,
} from '@/components/common/UIPrimitives';
import { aiAssistantApi, ApiRequestError } from '@/services/api/cloudwiseApi';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import {
  buildArchitectureRecommendation,
  calculateCostComparison,
  formatINR,
  runAutoscalingSimulation,
} from '@/utils/calculations';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  blocks?: Array<{
    source: EpistemicSource;
    heading: string;
    body: string;
  }>;
}

const SUGGESTED_PROMPTS = [
  'What cloud architecture should I use for my application?',
  'Which infrastructure configuration is more economical?',
  'How should I configure autoscaling?',
  'What will happen if traffic increases by 300%?',
  'What caused the latest deployment failure?',
  'Which resources are underutilized and how can I reduce expenditure?',
];

export function AiOperationsAssistantPage() {
  const {
    workload,
    architecture,
    projects,
    activeWorkspaceId,
    activeProjectId,
    selectProject,
    pipelines,
    recommendations,
  } = useCloudWiseStore();

  const wsProjects = projects.filter((p) => p.workspaceId === activeWorkspaceId);

  const costs = useMemo(() => calculateCostComparison(workload), [workload]);
  const autoscalingSim = useMemo(
    () => runAutoscalingSimulation(workload.hourlyTrafficRps, architecture.autoscaling),
    [workload.hourlyTrafficRps, architecture.autoscaling]
  );
  const archRec = useMemo(
    () => buildArchitectureRecommendation(workload, costs, autoscalingSim),
    [workload, costs, autoscalingSim]
  );

  const [input, setInput] = useState('');
  const [liveApiBusy, setLiveApiBusy] = useState(false);
  const [liveApiError, setLiveApiError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `CloudWise AI Operations Advisor initialized for "${workload.appName}". Every response separates deterministic ABES rate-card math, simulated workload projections, sandbox telemetry, and advisory synthesis.`,
      blocks: [
        {
          source: 'deterministic',
          heading: 'Active Baseline Snapshot',
          body: `Recommended Model: ${archRec.recommendedServiceModel} (${archRec.recommendedDeploymentModel}) · Monthly Cost: ${formatINR(archRec.estimatedMonthlyCostINR)}/mo · Peak Demand: ${workload.peakRps} RPS.`,
        },
      ],
    },
  ]);

  const answerQuestion = (promptText: string) => {
    const q = promptText.toLowerCase();
    const recOption = costs.find((c) => c.recommended) ?? costs[0];
    const cheapest = [...costs].sort((a, b) => a.totalMonthlyINR - b.totalMonthlyINR)[0];

    let blocks: ChatMessage['blocks'] = [];
    let summary = '';

    if (q.includes('300%') || q.includes('traffic increases')) {
      const surgeCurve = workload.hourlyTrafficRps.map((v) => v * 4);
      const surgeSim = runAutoscalingSimulation(surgeCurve, architecture.autoscaling);
      summary = `Analyzed a +300% (4×) traffic surge for ${workload.appName} (Peak ${workload.peakRps * 4} RPS):`;
      blocks = [
        {
          source: 'simulated',
          heading: 'Simulated 4× Traffic Surge Outcome',
          body: `Peak required instances rise to ${surgeSim.fixedPeakInstances} (clamped at policy max=${architecture.autoscaling.maxInstances}). With the ${architecture.autoscaling.scaleUpDelayHours}-hour boot delay, ${surgeSim.slaBreachHours} hour(s) experience SLA saturation unless maxInstances is raised and pre-warming is enabled.`,
        },
        {
          source: 'deterministic',
          heading: 'Deterministic Cost Impact (ABES Rate Card)',
          body: `Dynamic autoscaled compute increases from ${formatINR(autoscalingSim.monthlyDynamicCostINR)}/mo to ${formatINR(surgeSim.monthlyDynamicCostINR)}/mo (@ ₹${surgeSim.hourlyUnitRateINR}/hr).`,
        },
        {
          source: 'ai-advisory',
          heading: 'Recommended Operational Action',
          body: 'Raise maxInstances headroom, enable Edge CDN caching to absorb static RPS, and submit a pre-warm schedule in the Approval Center.',
        },
      ];
    } else if (q.includes('deployment failure') || q.includes('caused')) {
      const failed = pipelines.find((p) => p.buildStatus === 'failed');
      summary = failed
        ? `Inspected latest failed pipeline "${failed.name}" on branch "${failed.branch}":`
        : 'All monitored pipelines are currently passing.';
      blocks = failed
        ? [
            {
              source: 'demo-telemetry',
              heading: `Observed Pipeline Stage Failure (${failed.provider})`,
              body: `Stage "${failed.failedStage}" failed after ${failed.durationSec}s. Snippet: ${failed.errorSnippet?.split('\n')[0]}`,
            },
            {
              source: 'ai-advisory',
              heading: `Root-Cause Explanation (${failed.aiConfidencePct}% Confidence)`,
              body: `${failed.rootCauseHypothesis} Suggested fix: ${failed.suggestedFix}`,
            },
          ]
        : [];
    } else if (q.includes('autoscaling') || q.includes('scaled')) {
      summary = `Autoscaling configuration analysis for ${workload.appName}:`;
      blocks = [
        {
          source: 'deterministic',
          heading: 'Official Autoscaling Formula & Savings',
          body: `Using ceil(RPS / (${autoscalingSim.instanceCapacityRps} × ${(architecture.autoscaling.targetUtilizationPct / 100).toFixed(2)})), dynamic autoscaling costs ${formatINR(autoscalingSim.monthlyDynamicCostINR)}/mo vs ${formatINR(autoscalingSim.monthlyFixedCostINR)}/mo fixed peak — saving ${formatINR(autoscalingSim.monthlySavingsINR)}/mo (${autoscalingSim.savingsPct}%).`,
        },
        {
          source: 'simulated',
          heading: '1-Hour Boot Lag Exposure',
          body: `Current ${architecture.autoscaling.scaleUpDelayHours}-hour provisioning delay produces ${autoscalingSim.slaBreachHours} SLA breach hour(s) and ${autoscalingSim.overprovisionedInstanceHours} overprovisioned instance-hours/day.`,
        },
      ];
    } else if (
      q.includes('economical') ||
      q.includes('reduce') ||
      q.includes('underutilized') ||
      q.includes('expenditure')
    ) {
      const openSavings = recommendations
        .filter((r) => r.workspaceId === activeWorkspaceId && r.status === 'open')
        .reduce((s, r) => s + r.estimatedSavingsMonthlyINR, 0);
      summary = `FinOps cost efficiency & waste breakdown for ${workload.appName}:`;
      blocks = [
        {
          source: 'deterministic',
          heading: '5-Model Rate Card Comparison',
          body: `Recommended: ${recOption.label} at ${formatINR(recOption.totalMonthlyINR)}/mo. Lowest raw monthly spend: ${cheapest.label} at ${formatINR(cheapest.totalMonthlyINR)}/mo. Reserved IaaS saves 40% vs On-Demand compute.`,
        },
        {
          source: 'ai-advisory',
          heading: 'Actionable Waste & Optimization Queue',
          body: `${formatINR(openSavings)}/mo in immediate savings identified across Reserved baseline conversion and orphaned staging volume cleanup (requires Approval Center sign-off).`,
        },
      ];
    } else {
      summary = `Architecture recommendation for ${workload.appName} (${workload.expectedUsers.toLocaleString('en-IN')} users, ${workload.peakRps} peak RPS):`;
      blocks = [
        {
          source: 'deterministic',
          heading: `Recommended: ${archRec.recommendedServiceModel} on ${archRec.recommendedDeploymentModel}`,
          body: `${archRec.recommendedComputeSummary} + ${archRec.recommendedDatabase}. Estimated Monthly Cost: ${formatINR(archRec.estimatedMonthlyCostINR)}/mo.`,
        },
        {
          source: 'ai-advisory',
          heading: 'Architectural Rationale',
          body:
            archRec.serviceModelRationale.join(' ') +
            ' ' +
            archRec.deploymentModelRationale.join(' '),
        },
      ];
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: promptText,
    };
    const botMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      text: summary,
      blocks,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  const queryLiveFastApi = async () => {
    const promptText =
      input.trim() || `Summarize optimal architecture and cost savings for ${workload.appName}`;
    setLiveApiBusy(true);
    setLiveApiError(null);
    try {
      const { data, latencyMs } = await aiAssistantApi.chat(
        {
          prompt: promptText,
          projectId: activeProjectId,
          workload,
        },
        activeWorkspaceId
      );
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: 'user', text: promptText },
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          text: `${data.summary} (${latencyMs}ms via /ai/v1/chat)`,
          blocks: data.blocks ?? [
            {
              source: 'connected-api',
              heading: 'Verified FastAPI /ai/v1/chat Synthesis',
              body: data.summary,
            },
          ],
        },
      ]);
      setInput('');
    } catch (err: unknown) {
      const msg =
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to reach /ai/v1/chat backend.';
      setLiveApiError(msg);
    } finally {
      setLiveApiBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        section="Intelligence · Context-Aware Cloud Copilot"
        title="CloudWise AI Operations Assistant"
        description="Grounded in deterministic ABES pricing formulas, autoscaling simulations, and project topology. Never overrides security policies or approval gates."
        epistemic="ai-advisory"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeProjectId}
              onChange={(e) => selectProject(e.target.value)}
              className="px-3.5 py-1.5 rounded-full !bg-white/10 !text-white !border-white/25 text-xs font-semibold"
            >
              {wsProjects.map((p) => (
                <option key={p.id} value={p.id} className="text-[#0A2540]">
                  Context: {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={queryLiveFastApi}
              disabled={liveApiBusy}
              className="cw-btn-secondary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${liveApiBusy ? 'animate-spin' : ''}`} />
              {liveApiBusy ? 'Querying /ai/v1/chat...' : 'Query Live /ai/v1/chat'}
            </button>
          </div>
        }
      />

      {liveApiError && (
        <NoticeBanner title="Live AI Service Endpoint Offline (POST /ai/v1/chat)" tone="warning">
          {liveApiError} Local deterministic ABES rate-card &amp; simulation reasoning remains active below without substituting fake API responses.
        </NoticeBanner>
      )}

      <NoticeBanner title="Epistemic Separation & Non-Override Guarantee" tone="info">
        Every assistant response explicitly labels <strong>Deterministic Calculations</strong>,{' '}
        <strong>Simulated Outcomes</strong>, <strong>Sandbox Telemetry</strong>, and{' '}
        <strong>AI Advisory Explanations</strong>. Assistant recommendations cannot bypass the Human Approval Center.
      </NoticeBanner>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Chat Stream */}
        <div className="xl:col-span-8 2xl:col-span-9 cw-card flex flex-col h-[580px] relative overflow-hidden">
          <div className="relative z-10 flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3.5 text-xs space-y-2.5 ${
                    m.role === 'user'
                      ? 'bg-[#0B0C14] text-white shadow-sm'
                      : 'bg-[#F6F9FC] border border-[#E3E8EE] text-[#0A2540]'
                  }`}
                >
                  {m.role === 'assistant' && (
                    <div className="flex items-center gap-2 font-semibold font-display text-[#2459C9]">
                      <WaveformGlyph size="sm" colorClass="bg-[#2459C9]" />
                      CloudWise Operations Advisor
                    </div>
                  )}
                  <p className="leading-relaxed">{m.text}</p>
                  {m.blocks && (
                    <div className="space-y-2 pt-1">
                      {m.blocks.map((b, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-[#F6F9FC] border border-[#E3E8EE] p-3 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-[#0A2540]">{b.heading}</span>
                            <EpistemicBadge source={b.source} />
                          </div>
                          <p className="text-[#425466] leading-relaxed">{b.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim()) return;
              answerQuestion(input.trim());
              setInput('');
            }}
            className="relative z-10 p-3.5 border-t border-[#E3E8EE] bg-white/90 backdrop-blur flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-[#3B82F6] ml-1 shrink-0" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${workload.appName} architecture, costs, 300% spikes, or CI failures...`}
              className="flex-1 px-3.5 py-2 text-xs border rounded-xl"
            />
            <button
              type="submit"
              className="cw-btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Ask
            </button>
          </form>
        </div>

        {/* Suggested Prompts Sidebar */}
        <div className="xl:col-span-4 2xl:col-span-3 cw-card p-5 space-y-3.5 h-fit">
          <div className="text-sm font-bold font-display text-[#0A2540] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#2459C9]" /> Suggested Engineering Prompts
          </div>
          <p className="text-[11px] text-[#5C6B80]">
            Click any prompt to query live deterministic workload &amp; FinOps models:
          </p>
          <div className="space-y-2">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => answerQuestion(prompt)}
                className="w-full text-left p-3 rounded-xl border border-[#E3E8EE] bg-white/85 hover:bg-[#EAF4FF] hover:border-[#9CC5FF] text-xs font-medium text-[#0A2540] transition-all"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
