import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FolderKanban,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  MetricCard,
  NoticeBanner,
  PageHeader,
  StatusPill,
} from '@/components/common/UIPrimitives';
import {
  DepartmentRecord,
  enterpriseOrgApi,
  PublicScenarioRecord,
} from '@/services/auth/meghastraAuthApi';
import { ENTERPRISE_ROLE_LABELS, useAuthStore } from '@/store/useAuthStore';
import { EnterpriseRole } from '@/types/infrastructure';
import { formatINR } from '@/utils/calculations';

export function OrganizationErpPage() {
  const { accessToken, user, organization } = useAuthStore();
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [members, setMembers] = useState<
    Array<{
      id: string;
      email: string;
      fullName: string;
      role: EnterpriseRole;
      departmentName: string;
      active: boolean;
    }>
  >([]);
  const [orgScenarios, setOrgScenarios] = useState<PublicScenarioRecord[]>([]);
  const [totalBudget, setTotalBudget] = useState(0);
  const [totalSpend, setTotalSpend] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // New department form
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptHead, setDeptHead] = useState('');
  const [deptBudget, setDeptBudget] = useState(40000);

  const canManageOrg = Boolean(user?.permissions?.canManageOrganization);

  const loadOrgData = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const [orgRes, scnRes] = await Promise.all([
        enterpriseOrgApi.getCurrentOrg(accessToken),
        enterpriseOrgApi.listOrgScenarios(accessToken),
      ]);
      setDepartments(orgRes.departments);
      setMembers(orgRes.members);
      setTotalBudget(orgRes.totalDepartmentBudgetInr);
      setTotalSpend(orgRes.totalDepartmentSpendInr);
      setOrgScenarios(scnRes);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load organization workspace.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadOrgData();
  }, [loadOrgData]);

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !deptName.trim()) return;
    setError(null);
    try {
      await enterpriseOrgApi.createDepartment(accessToken, {
        name: deptName.trim(),
        code: deptCode.trim() || 'DEPT',
        headName: deptHead.trim() || user?.fullName || 'Department Lead',
        monthlyBudgetInr: deptBudget,
      });
      setDeptName('');
      setDeptCode('');
      setDeptHead('');
      setFeedback('Created new ERP Department with strict tenant budget allocation.');
      await loadOrgData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Department creation denied by RBAC.');
    }
  };

  const handleRoleChange = async (memberId: string, nextRole: EnterpriseRole) => {
    if (!accessToken) return;
    setError(null);
    try {
      await enterpriseOrgApi.updateMemberRole(accessToken, memberId, nextRole);
      setFeedback(`Updated member RBAC role to ${ENTERPRISE_ROLE_LABELS[nextRole].label}.`);
      await loadOrgData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Role update blocked by RBAC policy.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        section="Enterprise & Business Management · Multi-Tenant Governance"
        title={organization?.name || 'Organization & ERP Cloud Governance'}
        description="Manage ERP departments, departmental FinOps budgets, 7-role RBAC permissions, and organization-scoped scenario libraries enforced by Spring Security."
        epistemic="connected-api"
        actions={
          <button
            onClick={loadOrgData}
            className="cw-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Organization DB
          </button>
        }
      />

      {organization?.demo && (
        <NoticeBanner
          title="Fictional Demonstration Environment Disclosure (ABES Cloud & ERP Demo)"
          tone="info"
        >
          This organization contains strictly fictional departments, users, budgets, and ERP workload records for demonstrating multi-tenant isolation and 7-role RBAC—with no claim of official ABES affiliation.
        </NoticeBanner>
      )}

      {!canManageOrg && (
        <NoticeBanner title={`Read-Only Organization Governance (${user?.role})`} tone="warning">
          You are signed in as <strong>{user?.role ? ENTERPRISE_ROLE_LABELS[user.role].label : 'Member'}</strong>. Only <strong>Super Admin</strong>, <strong>Organization Owner</strong>, and <strong>Organization Admin</strong> roles can create departments or change member RBAC assignments.
        </NoticeBanner>
      )}

      {feedback && (
        <NoticeBanner title="Organization Updated" tone="success">
          {feedback}
        </NoticeBanner>
      )}
      {error && (
        <NoticeBanner title="RBAC / API Enforcement Notice" tone="warning">
          {error}
        </NoticeBanner>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="ERP Departments"
          value={String(departments.length)}
          subtext="Scoped to current organization"
          icon={<Building2 className="w-4 h-4" />}
        />
        <MetricCard
          label="Total Department Budget"
          value={formatINR(totalBudget)}
          subtext={`Current spend: ${formatINR(totalSpend)}/mo`}
          icon={<FolderKanban className="w-4 h-4" />}
        />
        <MetricCard
          label="Organization Members"
          value={String(members.length)}
          subtext="7-role RBAC enforced"
          icon={<Users className="w-4 h-4" />}
        />
        <MetricCard
          label="Organization Scenarios"
          value={String(orgScenarios.length)}
          subtext="Includes transferred calculator items"
          icon={<ShieldCheck className="w-4 h-4" />}
        />
      </div>

      {/* ERP Departments & Budget Allocation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 cw-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold font-display text-[#0A2540]">
              Organization Departments &amp; Cloud Cost Allocation
            </h2>
            <StatusPill status="Tenant Isolated" tone="emerald" />
          </div>

          <div className="space-y-3">
            {departments.map((d) => {
              const pct =
                d.monthlyBudgetInr > 0
                  ? Math.min(100, Math.round((d.currentSpendInr / d.monthlyBudgetInr) * 100))
                  : 0;
              return (
                <div key={d.id} className="cw-surface-subtle p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10.5px] text-[#2459C9] font-semibold mr-2">
                        [{d.code}]
                      </span>
                      <span className="font-semibold text-[#0A2540]">{d.name}</span>
                      <span className="text-[#5C6B80] ml-2">· Head: {d.headName}</span>
                    </div>
                    <span className="font-mono font-semibold text-[#0A2540]">
                      {formatINR(d.currentSpendInr)} / {formatINR(d.monthlyBudgetInr)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E3E8EE] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 85 ? 'bg-amber-500' : 'bg-[#2459C9]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Create ERP Department Form */}
        <div className="xl:col-span-4 cw-card p-6 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold font-display text-[#0A2540]">
              Add ERP Department
            </h3>
            {!canManageOrg && <Lock className="w-4 h-4 text-[#5C6B80]" />}
          </div>
          <form onSubmit={handleCreateDept} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Department Name</label>
              <input
                required
                disabled={!canManageOrg}
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="e.g., Robotics & IoT Telemetry Lab"
                className="w-full px-3 py-2 border rounded-xl disabled:opacity-60"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-[#0A2540] mb-1">Code</label>
                <input
                  required
                  disabled={!canManageOrg}
                  value={deptCode}
                  onChange={(e) => setDeptCode(e.target.value)}
                  placeholder="ROB-IOT"
                  className="w-full px-3 py-2 border rounded-xl font-mono disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0A2540] mb-1">Monthly Cap (₹)</label>
                <input
                  type="number"
                  min={5000}
                  disabled={!canManageOrg}
                  value={deptBudget}
                  onChange={(e) => setDeptBudget(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-xl font-mono disabled:opacity-60"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Department Head</label>
              <input
                disabled={!canManageOrg}
                value={deptHead}
                onChange={(e) => setDeptHead(e.target.value)}
                placeholder="Lead Architect / HOD"
                className="w-full px-3 py-2 border rounded-xl disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={!canManageOrg}
              className="w-full cw-btn-primary py-2.5 font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> Create Department
            </button>
          </form>
        </div>
      </div>

      {/* 7-Role Organization Member RBAC Table */}
      <div className="cw-card p-6 space-y-4">
        <h2 className="text-base font-semibold font-display text-[#0A2540]">
          Role-Based Access Control (7 Enterprise Roles)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E3E8EE] bg-[#F6F9FC] text-[10.5px] font-mono uppercase text-[#5C6B80]">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Assigned Role</th>
                <th className="py-3 px-4">Effective Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {members.map((m) => {
                const meta = ENTERPRISE_ROLE_LABELS[m.role] ?? ENTERPRISE_ROLE_LABELS.VIEWER;
                return (
                  <tr key={m.id} className="hover:bg-[#F9FBFE]">
                    <td className="py-3 px-4 font-semibold text-[#0A2540]">{m.fullName}</td>
                    <td className="py-3 px-4 font-mono text-[#425466]">{m.email}</td>
                    <td className="py-3 px-4 text-[#425466]">{m.departmentName || 'General'}</td>
                    <td className="py-3 px-4">
                      {canManageOrg && m.role !== 'SUPER_ADMIN' ? (
                        <select
                          value={m.role}
                          onChange={(e) =>
                            handleRoleChange(m.id, e.target.value as EnterpriseRole)
                          }
                          className="px-2.5 py-1 border rounded-full font-semibold text-xs"
                        >
                          {(
                            [
                              'ORG_OWNER',
                              'ORG_ADMIN',
                              'CLOUD_ARCHITECT',
                              'DEVELOPER',
                              'FINANCE_MANAGER',
                              'VIEWER',
                            ] as EnterpriseRole[]
                          ).map((r) => (
                            <option key={r} value={r}>
                              {ENTERPRISE_ROLE_LABELS[r].label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <StatusPill status={meta.label} tone={meta.badgeTone} />
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#5C6B80]">{meta.summary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Organization Persisted & Transferred Scenarios */}
      <div className="cw-card p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold font-display text-[#0A2540]">
            Database-Persisted &amp; Transferred Organization Scenarios ({orgScenarios.length})
          </h2>
          <span className="text-[11px] font-mono text-[#059669] inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> PostgreSQL-Compatible SQL Store
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {orgScenarios.map((sc) => (
            <div key={sc.id} className="cw-surface-subtle p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-[#0A2540]">{sc.name}</div>
                <div className="text-[11px] text-[#5C6B80] mt-0.5">
                  {sc.recommendedModel} · {sc.deploymentModel}
                </div>
              </div>
              <span className="font-mono font-semibold text-[#2459C9]">
                {formatINR(sc.estimatedMonthlyInr)}/mo
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
