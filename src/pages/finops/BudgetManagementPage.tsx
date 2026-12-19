import React, { useState } from 'react';
import { BellRing, PiggyBank, Plus } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { formatINR } from '@/utils/calculations';

export function BudgetManagementPage() {
  const { budgets, projects, activeWorkspaceId, activeProjectId, upsertBudget } = useCloudWiseStore();

  const wsBudgets = budgets.filter((b) => b.workspaceId === activeWorkspaceId);
  const wsProjects = projects.filter((p) => p.workspaceId === activeWorkspaceId);

  const [name, setName] = useState('');
  const [limitINR, setLimitINR] = useState(60000);
  const [warnPct, setWarnPct] = useState(75);
  const [critPct, setCritPct] = useState(90);
  const [email, setEmail] = useState('finops-alerts@cloudwise.dev');
  const [projectId, setProjectId] = useState(activeProjectId);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    upsertBudget({
      workspaceId: activeWorkspaceId,
      projectId,
      name: name.trim(),
      monthlyLimitINR: limitINR,
      currentSpendINR: Math.round(limitINR * 0.48),
      projectedSpendINR: Math.round(limitINR * 0.76),
      warningThresholdPct: warnPct,
      criticalThresholdPct: critPct,
      alertEmail: email,
      slackWebhookConfigured: true,
    });
    setName('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA FinOps · Governance"
        title="Cloud Budget &amp; Spend Guardrail Management"
        description="Configure monthly spending limits, warning thresholds, forecasted overrun alerts, and FinOps notification channels."
        epistemic="deterministic"
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 space-y-4">
          {wsBudgets.map((b) => {
            const consumedPct = Math.min(
              100,
              Math.round((b.currentSpendINR / Math.max(1, b.monthlyLimitINR)) * 100)
            );
            const projPct = Math.round(
              (b.projectedSpendINR / Math.max(1, b.monthlyLimitINR)) * 100
            );
            const barColor =
              projPct >= b.criticalThresholdPct
                ? 'bg-rose-500'
                : projPct >= b.warningThresholdPct
                ? 'bg-amber-500'
                : 'bg-[#2459C9]';

            return (
              <div key={b.id} className="cw-card p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
                      <PiggyBank className="w-4 h-4 text-[#2459C9]" /> {b.name}
                    </h3>
                    <p className="text-[11px] text-[#5C6B80] mt-0.5">
                      Alert recipient: <span className="font-mono">{b.alertEmail}</span> · Warn at {b.warningThresholdPct}% · Critical at {b.criticalThresholdPct}%
                    </p>
                  </div>
                  <StatusPill
                    status={
                      projPct >= b.criticalThresholdPct
                        ? 'Projected Critical'
                        : projPct >= b.warningThresholdPct
                        ? 'Approaching Threshold'
                        : 'On Track'
                    }
                    tone={
                      projPct >= b.criticalThresholdPct
                        ? 'rose'
                        : projPct >= b.warningThresholdPct
                        ? 'amber'
                        : 'emerald'
                    }
                  />
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs cw-surface-subtle p-3">
                  <div>
                    <span className="text-[#5C6B80] block text-[10px] uppercase">MTD Spend</span>
                    <strong className="font-mono text-sm text-[#0A2540]">
                      {formatINR(b.currentSpendINR)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#5C6B80] block text-[10px] uppercase">Projected EOM</span>
                    <strong className="font-mono text-sm text-[#0A2540]">
                      {formatINR(b.projectedSpendINR)} ({projPct}%)
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#5C6B80] block text-[10px] uppercase">Monthly Cap</span>
                    <strong className="font-mono text-sm text-[#0A2540]">
                      {formatINR(b.monthlyLimitINR)}
                    </strong>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-[#425466] mb-1">
                    <span>Current Consumption ({consumedPct}%)</span>
                    <span>Limit 100%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#E3E8EE] overflow-hidden">
                    <div className={`h-full ${barColor}`} style={{ width: `${consumedPct}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Create New Budget Form */}
        <form onSubmit={handleCreate} className="cw-card p-5 space-y-3.5 text-xs h-fit">
          <h2 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
            <BellRing className="w-4 h-4 text-[#2459C9]" /> Create Budget Policy
          </h2>

          <div>
            <label className="block font-semibold text-[#425466] mb-1">Budget Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Staging Sandbox Cap"
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#425466] mb-1">Target Project</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white"
            >
              {wsProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#425466] mb-1">
              Monthly Spending Limit (INR)
            </label>
            <input
              type="number"
              min={2000}
              step={1000}
              value={limitINR}
              onChange={(e) => setLimitINR(Number(e.target.value))}
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-[#425466] mb-1">Warning (%)</label>
              <input
                type="number"
                min={30}
                max={95}
                value={warnPct}
                onChange={(e) => setWarnPct(Number(e.target.value))}
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#425466] mb-1">Critical (%)</label>
              <input
                type="number"
                min={50}
                max={100}
                value={critPct}
                onChange={(e) => setCritPct(Number(e.target.value))}
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#425466] mb-1">Alert Notification Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
            />
          </div>

          <button
            type="submit"
            className="w-full cw-btn-primary py-2 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Save Budget Policy
          </button>
        </form>
      </div>
    </div>
  );
}
