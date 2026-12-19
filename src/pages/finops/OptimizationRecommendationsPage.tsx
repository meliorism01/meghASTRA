import React, { useState } from 'react';
import { CheckCircle2, History, PiggyBank, ShieldAlert } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { formatINR } from '@/utils/calculations';

export function OptimizationRecommendationsPage() {
  const {
    recommendations,
    optimizationHistory,
    activeWorkspaceId,
    queueRecommendationForApproval,
    dismissRecommendation,
  } = useCloudWiseStore();

  const [tab, setTab] = useState<'active' | 'history'>('active');

  const wsRecs = recommendations.filter(
    (r) => r.workspaceId === activeWorkspaceId && r.status !== 'dismissed'
  );
  const totalEstimatedSavings = wsRecs.reduce((s, r) => s + r.estimatedSavingsMonthlyINR, 0);
  const totalRealizedSavings = optimizationHistory.reduce(
    (s, h) => s + h.realizedMonthlySavingsINR,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA FinOps · Continuous Optimization"
        title="FinOps Optimization Recommendations &amp; Realized History"
        description="Actionable waste elimination, reserved capacity commitments, and historical verification of realized savings vs expected savings."
        epistemic="deterministic"
        actions={
          <div className="inline-flex rounded-lg border border-[#E3E8EE] bg-white p-0.5 text-xs">
            <button
              onClick={() => setTab('active')}
              className={`px-3 py-1.5 rounded-md font-semibold ${
                tab === 'active' ? 'bg-[#EAF4FF] text-[#0A2540]' : 'text-[#5C6B80]'
              }`}
            >
              Active Opportunities ({wsRecs.length})
            </button>
            <button
              onClick={() => setTab('history')}
              className={`px-3 py-1.5 rounded-md font-semibold inline-flex items-center gap-1 ${
                tab === 'history' ? 'bg-[#EAF4FF] text-[#0A2540]' : 'text-[#5C6B80]'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Optimization History ({optimizationHistory.length})
            </button>
          </div>
        }
      />

      {tab === 'active' ? (
        <div className="space-y-4">
          <div className="cw-card p-4 flex flex-wrap items-center justify-between gap-3 bg-[#F6F9FC]">
            <div className="flex items-center gap-2 text-xs text-[#0A2540]">
              <PiggyBank className="w-4 h-4 text-[#2459C9]" />
              <span>
                Total Identifiable Monthly Savings:{' '}
                <strong className="font-mono text-sm">{formatINR(totalEstimatedSavings)}/mo</strong>
              </span>
            </div>
            <span className="text-[11px] text-[#425466]">
              Every modification routes through the Human Approval Center prior to execution
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {wsRecs.map((rec) => (
              <div key={rec.id} className="cw-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusPill status={rec.category} tone="indigo" />
                    <StatusPill
                      status={`${rec.riskLevel} Risk`}
                      tone={rec.riskLevel === 'Low' ? 'emerald' : 'amber'}
                    />
                    <span className="text-xs font-mono text-[#5C6B80]">
                      Confidence: {rec.confidencePct}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono">
                    {rec.currentCostINR !== undefined && (
                      <span className="text-[#5C6B80]">
                        Current: {formatINR(rec.currentCostINR)}/mo → Optimized:{' '}
                        <strong className="text-[#0A2540]">
                          {formatINR(rec.optimizedCostINR ?? 0)}/mo
                        </strong>
                      </span>
                    )}
                    {rec.estimatedSavingsMonthlyINR > 0 && (
                      <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold">
                        Save {formatINR(rec.estimatedSavingsMonthlyINR)}/mo
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="text-base font-bold text-[#0A2540]">{rec.title}</h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs cw-surface-subtle p-3.5">
                  <div>
                    <div className="font-bold text-[#2459C9] mb-0.5">Detected Condition</div>
                    <p className="text-[#425466]">{rec.detected}</p>
                  </div>
                  <div>
                    <div className="font-bold text-[#2459C9] mb-0.5">Recommended Change</div>
                    <p className="text-[#425466]">{rec.recommendedAction}</p>
                  </div>
                  <div>
                    <div className="font-bold text-[#2459C9] mb-0.5">Potential Risks &amp; Guardrails</div>
                    <p className="text-[#425466]">
                      Risk: {rec.riskLevel}. {rec.expectedImpact}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <span className="text-[#5C6B80] inline-flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#2459C9]" />
                    Performance Impact: {rec.performanceImprovement}
                  </span>
                  <div className="flex items-center gap-2">
                    {rec.status === 'open' ? (
                      <>
                        <button
                          onClick={() => dismissRecommendation(rec.id)}
                          className="px-3 py-1.5 rounded-lg border border-[#E3E8EE] text-[#5C6B80] hover:bg-[#EEF2F7]"
                        >
                          Dismiss
                        </button>
                        <button
                          onClick={() => queueRecommendationForApproval(rec.id)}
                          className="cw-btn-primary px-3.5 py-1.5 rounded-lg font-semibold"
                        >
                          Queue for Approval
                        </button>
                      </>
                    ) : (
                      <StatusPill status="Queued in Approval Center" tone="emerald" />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Optimization Realization History Tab */
        <div className="cw-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E3E8EE] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0A2540]">
                Historical Optimization Outcome Ledger
              </h2>
              <p className="text-xs text-[#5C6B80]">
                Tracks whether previously executed FinOps actions delivered expected monthly savings
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
              Total Realized Savings: {formatINR(totalRealizedSavings)}/mo
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#EEF2F7] text-[#425466] uppercase text-[10px] font-bold">
                <tr>
                  <th className="px-4 py-3">Applied Date</th>
                  <th className="px-4 py-3">Optimization Action</th>
                  <th className="px-4 py-3">Target Resource</th>
                  <th className="px-4 py-3 text-right">Expected Savings</th>
                  <th className="px-4 py-3 text-right">Realized Savings</th>
                  <th className="px-4 py-3">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7]">
                {optimizationHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAFBFD]">
                    <td className="px-4 py-3 font-mono text-[#5C6B80]">{item.appliedDate}</td>
                    <td className="px-4 py-3 font-semibold text-[#0A2540]">{item.actionTitle}</td>
                    <td className="px-4 py-3 font-mono text-[#2459C9]">{item.resourceTarget}</td>
                    <td className="px-4 py-3 text-right font-mono">
                      {formatINR(item.expectedMonthlySavingsINR)}/mo
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-700">
                      {formatINR(item.realizedMonthlySavingsINR)}/mo
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {item.verificationStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
