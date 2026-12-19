import React, { useState } from 'react';
import { AlertTriangle, Sparkles, Terminal, Wrench } from 'lucide-react';
import { NoticeBanner, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

export function FailureAnalysisPage() {
  const { pipelines, queueRecommendationForApproval } = useCloudWiseStore();
  const failedPipelines = pipelines.filter((p) => p.buildStatus === 'failed');
  const [selectedId, setSelectedId] = useState(failedPipelines[0]?.id ?? '');

  const current =
    failedPipelines.find((p) => p.id === selectedId) ?? failedPipelines[0];

  return (
    <div className="space-y-6">
      <PageHeader
        section="DevOps Intelligence · AI-Assisted Root Cause Analysis"
        title="CI/CD Build &amp; Deployment Failure Analysis"
        description="Inspect failed pipeline logs, error signatures, probable root causes, and suggested configuration remediations."
        epistemic="ai-advisory"
      />

      <NoticeBanner
        title="Read-Only Advisory Guardrail: Zero Silent Production Mutation"
        tone="info"
      >
        AI-assisted log diagnostics surface root-cause hypotheses and suggested diffs for developer review. CloudWise never auto-commits code or silently mutates live production configurations.
      </NoticeBanner>

      {current && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {failedPipelines.map((fp) => (
              <button
                key={fp.id}
                onClick={() => setSelectedId(fp.id)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                  fp.id === current.id
                    ? 'border-[#2459C9] bg-[#EAF4FF] text-[#0A2540]'
                    : 'border-[#E3E8EE] bg-white text-[#425466]'
                }`}
              >
                {fp.name} ({fp.failedStage})
              </button>
            ))}
          </div>

          <div className="cw-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0A2540] flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-rose-600" />
                  {current.name} · Stage: <code>{current.failedStage}</code>
                </h2>
                <p className="text-xs text-[#5C6B80] font-mono mt-0.5">
                  {current.provider} · {current.repository} ({current.branch})
                </p>
              </div>
              <StatusPill
                status={`Diagnostic Confidence: ${current.aiConfidencePct ?? 92}%`}
                tone="indigo"
              />
            </div>

            <div>
              <div className="text-xs font-bold text-[#425466] mb-1.5">Captured Error Log Excerpt</div>
              <pre className="bg-[#0B0C14] text-rose-200 p-4 rounded-xl text-[11px] font-mono overflow-x-auto">
                {current.errorSnippet}
              </pre>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="cw-surface-subtle p-4">
                <div className="font-bold text-[#2459C9] flex items-center gap-1.5 mb-1">
                  <Sparkles className="w-3.5 h-3.5" /> Probable Root Cause
                </div>
                <p className="text-[#0A2540] leading-relaxed">{current.rootCauseHypothesis}</p>
              </div>

              <div className="cw-surface-subtle p-4">
                <div className="font-bold text-emerald-800 flex items-center gap-1.5 mb-1">
                  <Wrench className="w-3.5 h-3.5" /> Suggested Remediation
                </div>
                <p className="text-[#0A2540] leading-relaxed">{current.suggestedFix}</p>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                <div className="font-bold text-amber-900 flex items-center gap-1.5 mb-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Production Safety Warning
                </div>
                <p className="text-amber-900/90 leading-relaxed">{current.configWarning}</p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => queueRecommendationForApproval('rec-04')}
                className="cw-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold"
              >
                Queue Rollback / Remediation in Approval Center
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
