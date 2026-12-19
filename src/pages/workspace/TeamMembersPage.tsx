import React, { useState } from 'react';
import { ShieldCheck, UserPlus } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { TeamMemberItem } from '@/types/infrastructure';

const RBAC_MATRIX = [
  { capability: 'View Dashboards, Cost Explorer & Simulations', owner: true, admin: true, dev: true, viewer: true },
  { capability: 'Edit Workload, Architecture & Save Scenarios', owner: true, admin: true, dev: true, viewer: false },
  { capability: 'Approve Destructive & Production Modifications', owner: true, admin: true, dev: false, viewer: false },
  { capability: 'Manage Billing, API Keys & Tenant Governance', owner: true, admin: false, dev: false, viewer: false },
];

export function TeamMembersPage() {
  const { teamMembers, activeWorkspaceId, inviteTeamMember, updateTeamMemberRole } =
    useCloudWiseStore();

  const wsMembers = teamMembers.filter((m) => m.workspaceId === activeWorkspaceId);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamMemberItem['role']>('Developer');

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    inviteTeamMember(name.trim(), email.trim(), role);
    setName('');
    setEmail('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        section="Workspace · Access & RBAC"
        title="Team Members &amp; Role-Based Access Control"
        description="Manage workspace invitations and enforce Owner, Admin, Developer, and Viewer privilege boundaries."
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 cw-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E3E8EE] text-sm font-bold text-[#0A2540]">
            Workspace Operators ({wsMembers.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#EEF2F7] text-[#425466] uppercase text-[10px] font-bold">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">MFA</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7]">
                {wsMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAFBFD]">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#0A2540]">{m.name}</div>
                      <div className="text-[11px] font-mono text-[#5C6B80]">{m.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={m.role}
                        onChange={(e) =>
                          updateTeamMemberRole(m.id, e.target.value as TeamMemberItem['role'])
                        }
                        className="px-2 py-1 border border-[#E3E8EE] rounded-md bg-white font-semibold text-xs"
                      >
                        <option value="Owner">Owner</option>
                        <option value="Admin">Admin</option>
                        <option value="Developer">Developer</option>
                        <option value="Viewer">Viewer</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill
                        status={m.mfaEnabled ? 'MFA Enforced' : 'Pending'}
                        tone={m.mfaEnabled ? 'emerald' : 'amber'}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill
                        status={m.status}
                        tone={m.status === 'Active' ? 'indigo' : 'slate'}
                      />
                    </td>
                    <td className="px-4 py-3 text-[#5C6B80]">{m.lastActive}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Invite Form */}
        <form onSubmit={handleInvite} className="cw-card p-5 space-y-3.5 text-xs h-fit">
          <h2 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#2459C9]" /> Invite Team Member
          </h2>
          <div>
            <label className="block font-semibold text-[#425466] mb-1">Full Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Neha Kapoor"
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#425466] mb-1">Work Email *</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="neha@organization.in"
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#425466] mb-1">Assigned Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as TeamMemberItem['role'])}
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white"
            >
              <option value="Admin">Admin</option>
              <option value="Developer">Developer</option>
              <option value="Viewer">Viewer</option>
              <option value="Owner">Owner</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full cw-btn-primary py-2 rounded-lg font-semibold"
          >
            Send Workspace Invitation
          </button>
        </form>
      </div>

      {/* RBAC Matrix */}
      <div className="cw-card p-5">
        <h3 className="text-sm font-bold text-[#0A2540] mb-3 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#2459C9]" /> RBAC Capability Matrix
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#EEF2F7] text-[#425466] uppercase text-[10px] font-bold">
              <tr>
                <th className="px-4 py-2.5">Platform Capability</th>
                <th className="px-4 py-2.5 text-center">Owner</th>
                <th className="px-4 py-2.5 text-center">Admin</th>
                <th className="px-4 py-2.5 text-center">Developer</th>
                <th className="px-4 py-2.5 text-center">Viewer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {RBAC_MATRIX.map((row) => (
                <tr key={row.capability}>
                  <td className="px-4 py-2.5 font-medium text-[#0A2540]">{row.capability}</td>
                  <td className="px-4 py-2.5 text-center">{row.owner ? '✓' : '—'}</td>
                  <td className="px-4 py-2.5 text-center">{row.admin ? '✓' : '—'}</td>
                  <td className="px-4 py-2.5 text-center">{row.dev ? '✓' : '—'}</td>
                  <td className="px-4 py-2.5 text-center">{row.viewer ? '✓' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
