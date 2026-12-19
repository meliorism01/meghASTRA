import React, { useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Play,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { NoticeBanner, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { enterpriseOrgApi } from '@/services/auth/meghastraAuthApi';
import { useAuthStore } from '@/store/useAuthStore';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { OrchestrationStage } from '@/types/infrastructure';
import { formatINR } from '@/utils/calculations';

const PIPELINE_STAGES: OrchestrationStage[] = [
  'Monitor',
  'Detect',
  'Recommend',
  'Simulate',
  'Validate Policy',
  'Request Approval',
  'Execute',
  'Verify',
  'Audit/Rollback',
];

export function DeploymentOrchestrationPage() {
  const { approvals, activeWorkspaceId, decideApproval } = useCloudWiseStore();
  const { user, accessToken } = useAuthStore();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'completed' | 'rejected'>(
    'all'
  );
  const [rbacMessage, setRbacMessage] = useState<string | null>(null);
  const canExecute = user ? Boolean(user.permissions?.canExecuteOperations) : true;

  const handleBackendExecute = async (aprId: string, title: string, target: string) => {
    setRbacMessage(null);
    if (accessToken) {
      try {
        const res = await enterpriseOrgApi.executeOperation(accessToken, title, target);
        decideApproval(aprId, 'executed');
        setRbacMessage(`Operation ${res.operationId} verified & audited by ${res.executedBy} (${res.role}).`);
        return;
      } catch (err: unknown) {
        setRbacMessage(err instanceof Error ? err.message : 'Execution blocked by RBAC policy.');
        return;
      }
    }
    decideApproval(aprId, 'executed');
  };

  const wsApprovals = approvals.filter((a) => a.workspaceId === activeWorkspaceId);
  const filtered = wsApprovals.filter((a) => (filter === 'all' ? true : a.status === filter));

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Operate · Closed-Loop Control & Approval Center"
        title="Deployment Orchestration &amp; Human Approval Center"
        description="Enforces deterministic policy validation and explicit operator sign-off before executing scaling, cost, or destructive modifications."
        epistemic="simulated"
      />

      {/* Closed-Loop 9-Stage Workflow Representation */}
      <div className="cw-card p-5 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-[#2459C9]">
          MEGHASTRA Closed-Loop Control Pipeline
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {PIPELINE_STAGES.map((stage, idx) => (
            <React.Fragment key={stage}>
              <div
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  stage === 'Request Approval'
                    ? 'bg-[#EAF4FF] border-[#3B82F6] text-[#0A2540]'
                    : 'bg-[#FAFBFD] border-[#E3E8EE] text-[#425466]'
                }`}
              >
                {idx + 1}. {stage}
              </div>
              {idx < PIPELINE_STAGES.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-[#7DB8FF] shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      <NoticeBanner
        title="Safety Policy: Destructive Operations Never Auto-Approved"
        tone="warning"
      >
        Operations marked <strong>Destructive</strong> (such as volume deletion or instance termination) require explicit operator approval and include an immutable snapshot rollback plan. Execution runs in simulated sandbox mode until cloud provider credentials are verified.
      </NoticeBanner>

      {rbacMessage && (
        <NoticeBanner title="RBAC & Orchestration Audit Status" tone={canExecute ? 'success' : 'warning'}>
          {rbacMessage}
        </NoticeBanner>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        {(['all', 'pending', 'approved', 'completed', 'rejected'] as const).map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-lg font-semibold capitalize border ${
              filter === st
                ? 'bg-[#2459C9] text-white border-[#2459C9]'
                : 'bg-white text-[#425466] border-[#E3E8EE]'
            }`}
          >
            {st} (
            {st === 'all'
              ? wsApprovals.length
              : wsApprovals.filter((a) => a.status === st).length}
            )
          </button>
        ))}
      </div>

      {/* Approval Cards */}
      <div className="space-y-4">
        {filtered.map((apr) => (
          <div key={apr.id} className="cw-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-mono text-xs text-[#2459C9] font-bold">{apr.id}</span>
                  <StatusPill
                    status={`Stage: ${apr.stage}`}
                    tone="indigo"
                  />
                  <StatusPill
                    status={`Risk: ${apr.riskLevel}`}
                    tone={
                      apr.riskLevel === 'Destructive' || apr.riskLevel === 'High'
                        ? 'rose'
                        : apr.riskLevel === 'Medium'
                        ? 'amber'
                        : 'emerald'
                    }
                  />
                  <StatusPill
                    status={apr.status.toUpperCase()}
                    tone={
                      apr.status === 'completed' || apr.status === 'approved'
                        ? 'emerald'
                        : apr.status === 'rejected'
                        ? 'rose'
                        : 'amber'
                    }
                  />
                </div>
                <h3 className="text-base font-bold text-[#0A2540]">{apr.title}</h3>
                <p className="text-xs text-[#5C6B80] mt-0.5">
                  Requested by <strong>{apr.requester}</strong> · Affected:{' '}
                  <code className="font-mono">{apr.affectedResources.join(', ')}</code>
                </p>
              </div>

              <div className="text-right font-mono text-xs">
                <div className="text-[10px] uppercase text-[#5C6B80]">Monthly Cost Impact</div>
                <div
                  className={`text-sm font-bold ${
                    apr.estimatedCostImpactINR <= 0 ? 'text-emerald-700' : 'text-[#0A2540]'
                  }`}
                >
                  {apr.estimatedCostImpactINR <= 0
                    ? `${formatINR(apr.estimatedCostImpactINR)}/mo (Savings)`
                    : `+${formatINR(apr.estimatedCostImpactINR)}/mo`}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs cw-surface-subtle p-3.5">
              <div>
                <div className="font-bold text-[#2459C9] mb-0.5">Proposed Action &amp; Reason</div>
                <p className="text-[#0A2540]">{apr.proposedAction}</p>
                <p className="text-[#5C6B80] mt-1">{apr.reason}</p>
              </div>
              <div>
                <div className="font-bold text-[#2459C9] mb-0.5">Expected Performance Impact</div>
                <p className="text-[#0A2540]">{apr.performanceImpact}</p>
              </div>
              <div>
                <div className="font-bold text-[#2459C9] mb-0.5">Rollback Strategy</div>
                <p className="text-[#0A2540]">{apr.rollbackStrategy}</p>
              </div>
            </div>

            {apr.terraformPlanSnippet && (
              <pre className="bg-[#0B0C14] text-[#E3E8EE] p-3.5 rounded-xl text-[11px] font-mono overflow-x-auto">
                {apr.terraformPlanSnippet}
              </pre>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF2F7] text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#5C6B80]">
                {apr.riskLevel === 'Destructive' ? (
                  <AlertOctagon className="w-3.5 h-3.5 text-rose-600" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 text-[#2459C9]" />
                )}
                Execution target: Simulated OpenTofu State
              </span>

              <div className="flex items-center gap-2">
                {apr.status === 'pending' && (
                  <>
                    <button
                      disabled={!canExecute}
                      onClick={() => decideApproval(apr.id, 'rejected')}
                      className="px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700 font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                    <button
                      disabled={!canExecute}
                      onClick={() => decideApproval(apr.id, 'approved')}
                      className="cw-btn-primary px-3.5 py-1.5 font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve Plan
                    </button>
                  </>
                )}
                {apr.status === 'approved' && (
                  <button
                    onClick={() =>
                      handleBackendExecute(
                        apr.id,
                        apr.title,
                        apr.affectedResources[0] || 'cluster'
                      )
                    }
                    className="px-4 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" /> Execute Plan (RBAC Verified)
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
