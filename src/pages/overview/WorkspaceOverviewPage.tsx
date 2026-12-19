import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Boxes,
  FolderKanban,
  Lock,
  Plus,
  Server,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  MetricCard,
  NoticeBanner,
  PageHeader,
  StatusPill,
} from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { formatINR } from '@/utils/calculations';

export function WorkspaceOverviewPage() {
  const navigate = useNavigate();
  const {
    workspaces,
    projects,
    scenarios,
    teamMembers,
    budgets,
    activeWorkspaceId,
    activeProjectId,
    selectProject,
    createProject,
  } = useCloudWiseStore();

  const [newProjName, setNewProjName] = useState('');
  const [newProjRegion, setNewProjRegion] = useState('ap-south-1 (Mumbai)');
  const [newProjBudget, setNewProjBudget] = useState(50000);
  const [showModal, setShowModal] = useState(false);

  const ws = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];
  const wsProjects = projects.filter((p) => p.workspaceId === activeWorkspaceId);
  const wsScenarios = scenarios.filter((s) => s.workspaceId === activeWorkspaceId);
  const wsMembers = teamMembers.filter((m) => m.workspaceId === activeWorkspaceId);
  const wsBudgets = budgets.filter((b) => b.workspaceId === activeWorkspaceId);

  const totalSpend = wsProjects.reduce((acc, p) => acc + p.monthlySpendINR, 0);
  const totalBudget = wsProjects.reduce((acc, p) => acc + p.monthlyBudgetINR, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        section="Overview · Multi-Tenant Workspace"
        title={`${ws.name} — Workspace Portfolio`}
        description={`Plan: ${ws.plan} · Tenant Isolation: ${ws.tenantIsolationMode}. Manage cross-project cloud expenditure, saved architecture scenarios, and RBAC governance.`}
        actions={
          <>
            <button
              onClick={() => navigate('/platform/workspace/scenarios')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E3E8EE] bg-white hover:bg-[#EEF2F7] text-[#0A2540]"
            >
              Saved Scenarios ({wsScenarios.length})
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="cw-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> New Project
            </button>
          </>
        }
      />

      <NoticeBanner title="Multi-Tenant Governance & Isolation Boundary" tone="info">
        All projects, budgets, saved scenarios, and RBAC memberships displayed below are scoped to workspace{' '}
        <code className="font-mono font-semibold">{ws.slug}</code>. Production deployments enforce tenant isolation at the Spring Boot JWT &amp; PostgreSQL Row-Level Security (RLS) layer rather than relying on client filtering alone.
      </NoticeBanner>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Workspace Projects"
          value={`${wsProjects.length} Projects`}
          subtext="Scoped to active tenant"
          icon={<FolderKanban className="w-4 h-4" />}
        />
        <MetricCard
          label="Aggregate Monthly Spend"
          value={formatINR(totalSpend)}
          subtext={`Total Envelope: ${formatINR(totalBudget)}/mo`}
          trend={`${Math.round((totalSpend / Math.max(1, totalBudget)) * 100)}% Utilized`}
          trendTone="positive"
          icon={<Server className="w-4 h-4" />}
        />
        <MetricCard
          label="Saved Architecture Scenarios"
          value={`${wsScenarios.length} Snapshots`}
          subtext={`${wsScenarios.filter((s) => s.visibility === 'public').length} shareable via URL`}
          icon={<Boxes className="w-4 h-4" />}
        />
        <MetricCard
          label="Workspace Members"
          value={`${wsMembers.length} Operators`}
          subtext={`${wsBudgets.length} active budget policies`}
          icon={<Users className="w-4 h-4" />}
        />
      </div>

      {/* Projects Portfolio Grid */}
      <div className="cw-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[#0A2540]">Projects in {ws.name}</h2>
          <button
            onClick={() => navigate('/platform/workspace/projects')}
            className="text-xs font-semibold text-[#2459C9] hover:underline"
          >
            Manage All Projects →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {wsProjects.map((proj) => {
            const isSelected = proj.id === activeProjectId;
            const pct = Math.min(100, Math.round((proj.monthlySpendINR / Math.max(1, proj.monthlyBudgetINR)) * 100));
            return (
              <div
                key={proj.id}
                className={`rounded-xl border p-4 transition-all ${
                  isSelected
                    ? 'border-[#3B82F6] bg-[#F6F9FC] shadow-sm'
                    : 'border-[#E3E8EE] bg-white hover:border-[#9CC5FF]'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0A2540]">{proj.name}</h3>
                    <span className="text-[11px] text-[#5C6B80] font-mono">{proj.region}</span>
                  </div>
                  <StatusPill
                    status={isSelected ? 'Active Context' : proj.environment}
                    tone={isSelected ? 'indigo' : 'slate'}
                  />
                </div>
                <p className="text-xs text-[#425466] line-clamp-2 mb-3">{proj.description}</p>
                <div className="space-y-1.5 mb-3">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#5C6B80]">Spend vs Budget</span>
                    <span className="font-semibold text-[#0A2540]">
                      {formatINR(proj.monthlySpendINR)} / {formatINR(proj.monthlyBudgetINR)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#E3E8EE] overflow-hidden">
                    <div
                      className="h-full bg-[#2459C9] rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#E3E8EE]">
                  <span className="text-[11px] text-[#5C6B80]">{proj.resourceCount} modeled nodes</span>
                  <button
                    onClick={() => {
                      selectProject(proj.id);
                      navigate('/platform/design/workload');
                    }}
                    className="text-xs font-semibold text-[#2459C9] hover:underline"
                  >
                    {isSelected ? 'Open Designer →' : 'Switch & Configure →'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Team & Security Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="cw-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2459C9]" /> Role-Based Access Control (RBAC)
            </h2>
            <button
              onClick={() => navigate('/platform/workspace/team')}
              className="text-xs font-semibold text-[#2459C9] hover:underline"
            >
              Manage Team
            </button>
          </div>
          <div className="divide-y divide-[#EEF2F7]">
            {wsMembers.map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-[#0A2540]">{m.name}</div>
                  <div className="text-[11px] text-[#5C6B80]">{m.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill status={m.role} tone="indigo" />
                  <StatusPill status={m.status} tone={m.status === 'Active' ? 'emerald' : 'amber'} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="cw-card p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0A2540] flex items-center gap-2 mb-2">
              <Lock className="w-4 h-4 text-[#2459C9]" /> Infrastructure Safety Guardrails
            </h2>
            <ul className="space-y-2 text-xs text-[#425466] mt-3">
              <li className="cw-surface-subtle p-2.5">
                <strong>Human Approval Gate:</strong> Enabled for all destructive deletions, production autoscaling overrides, and reserved commitments.
              </li>
              <li className="cw-surface-subtle p-2.5">
                <strong>AI Advisory Boundary:</strong> AI Operations Assistant cannot mutate live cloud configurations or bypass deterministic ABES pricing formulas.
              </li>
            </ul>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => navigate('/platform/workspace/settings')}
              className="text-xs font-semibold text-[#2459C9] hover:underline"
            >
              Configure Workspace Governance →
            </button>
          </div>
        </div>
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2540]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div className="cw-card max-w-md w-full p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[#0A2540] mb-3">Create Project in {ws.name}</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#0A2540] mb-1">Project Name</label>
                <input
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  placeholder="e.g., Sovereign Exam Analytics"
                  className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg outline-none focus:border-[#3B82F6]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0A2540] mb-1">Primary Region</label>
                <select
                  value={newProjRegion}
                  onChange={(e) => setNewProjRegion(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg outline-none"
                >
                  <option>ap-south-1 (Mumbai)</option>
                  <option>ap-south-2 (Hyderabad)</option>
                  <option>us-east-1 (N. Virginia)</option>
                  <option>eu-central-1 (Frankfurt)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#0A2540] mb-1">Monthly Budget (INR)</label>
                <input
                  type="number"
                  min={5000}
                  step={1000}
                  value={newProjBudget}
                  onChange={(e) => setNewProjBudget(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg outline-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setShowModal(false)}
                className="px-3 py-1.5 rounded-lg text-xs border border-[#E3E8EE] text-[#425466]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!newProjName.trim()) return;
                  createProject(
                    newProjName.trim(),
                    newProjRegion,
                    newProjBudget,
                    'Custom MEGHASTRA project initialized from Workspace Overview.'
                  );
                  setNewProjName('');
                  setShowModal(false);
                }}
                className="cw-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold"
              >
                Create &amp; Select
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
