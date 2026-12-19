import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lightbulb, ShieldAlert } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { formatINR } from '@/utils/calculations';

export function RecommendationsHubPage() {
  const navigate = useNavigate();
  const {
    recommendations,
    activeWorkspaceId,
    queueRecommendationForApproval,
    dismissRecommendation,
  } = useCloudWiseStore();

  const [catFilter, setCatFilter] = useState('all');

  const items = recommendations.filter((r) => {
    if (r.workspaceId !== activeWorkspaceId || r.status === 'dismissed') return false;
    if (catFilter !== 'all' && r.category !== catFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        section="Intelligence · Unified Advisory Feed"
        title="Cross-Platform MEGHASTRA Recommendations"
        description="Explainable recommendations spanning FinOps overprovisioning, autoscaling lag mitigation, idle cleanup, and canary deployment health."
        epistemic="deterministic"
        actions={
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#E3E8EE] bg-white text-xs font-semibold"
          >
            <option value="all">All Categories</option>
            <option value="Overprovisioning">Overprovisioning</option>
            <option value="Underutilized Resource">Underutilized Resource</option>
            <option value="Traffic Spike Risk">Traffic Spike Risk</option>
            <option value="Deployment Health">Deployment Health</option>
          </select>
        }
      />

      <div className="space-y-4">
        {items.map((rec) => (
          <div key={rec.id} className="cw-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-[#2459C9]" />
                <StatusPill status={rec.category} tone="indigo" />
                <span className="text-xs font-mono text-[#5C6B80]">{rec.confidencePct}% confidence</span>
              </div>
              {rec.estimatedSavingsMonthlyINR > 0 && (
                <span className="text-xs font-bold font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                  Est. Savings: {formatINR(rec.estimatedSavingsMonthlyINR)}/mo
                </span>
              )}
            </div>

            <h2 className="text-base font-bold text-[#0A2540]">{rec.title}</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs cw-surface-subtle p-3.5">
              <div>
                <div className="font-bold text-[#2459C9] mb-0.5">1. What Was Detected</div>
                <p className="text-[#425466]">{rec.detected}</p>
              </div>
              <div>
                <div className="font-bold text-[#2459C9] mb-0.5">2. Why It Matters</div>
                <p className="text-[#425466]">{rec.whyItMatters}</p>
              </div>
              <div>
                <div className="font-bold text-[#2459C9] mb-0.5">3. Expected Impact</div>
                <p className="text-[#425466]">{rec.expectedImpact}</p>
              </div>
              <div>
                <div className="font-bold text-[#2459C9] mb-0.5">4. Recommended Action</div>
                <p className="text-[#425466]">{rec.recommendedAction}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-[#425466] inline-flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#2459C9]" />
                5. Improvement: <strong>{rec.performanceImprovement}</strong> · 6. Approval Required:{' '}
                <strong>{rec.approvalRequired ? 'Yes' : 'No'}</strong>
              </span>

              {rec.status === 'open' ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => dismissRecommendation(rec.id)}
                    className="px-3 py-1.5 rounded-lg border border-[#E3E8EE] text-[#5C6B80]"
                  >
                    Dismiss
                  </button>
                  <button
                    onClick={() => {
                      queueRecommendationForApproval(rec.id);
                      navigate('/platform/operate/orchestration');
                    }}
                    className="cw-btn-primary px-3.5 py-1.5 rounded-lg font-semibold"
                  >
                    Queue for Approval →
                  </button>
                </div>
              ) : (
                <StatusPill status="Queued in Approval Center" tone="emerald" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
