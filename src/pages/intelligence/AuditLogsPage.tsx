import React, { useState } from 'react';
import { FileClock, Search } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

export function AuditLogsPage() {
  const { auditLogs, activeWorkspaceId } = useCloudWiseStore();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');

  const filtered = auditLogs.filter((l) => {
    if (l.workspaceId !== activeWorkspaceId) return false;
    if (cat !== 'all' && l.category !== cat) return false;
    if (
      query.trim() &&
      !l.action.toLowerCase().includes(query.toLowerCase()) &&
      !l.actor.toLowerCase().includes(query.toLowerCase()) &&
      !l.target.toLowerCase().includes(query.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        section="Intelligence · Governance & Traceability"
        title="Activity &amp; Immutable Audit Logs"
        description="Chronological audit trail of workload modifications, scenario snapshots, approval decisions, and RBAC updates."
        epistemic="deterministic"
      />

      <div className="cw-card p-4 flex flex-wrap items-center gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[#5C6B80] absolute left-2.5 top-2.5" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by action, actor, or target ID..."
            className="w-full pl-8 pr-3 py-2 border border-[#E3E8EE] rounded-lg"
          />
        </div>
        <select
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          className="px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white font-semibold"
        >
          <option value="all">All Event Categories</option>
          <option value="Architecture">Architecture</option>
          <option value="FinOps">FinOps</option>
          <option value="Simulation">Simulation</option>
          <option value="Orchestration">Orchestration</option>
          <option value="Security">Security</option>
          <option value="API">API</option>
        </select>
      </div>

      <div className="cw-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#EEF2F7] text-[#425466] uppercase text-[10px] font-bold">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor &amp; Role</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Operation / Event</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAFBFD]">
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#5C6B80]">
                    <span className="inline-flex items-center gap-1">
                      <FileClock className="w-3 h-3 text-[#2459C9]" />
                      {log.timestamp}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-semibold text-[#0A2540]">{log.actor}</span>{' '}
                    <span className="text-[#5C6B80]">({log.role})</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusPill status={log.category} tone="indigo" />
                  </td>
                  <td className="px-4 py-2.5 text-[#0A2540]">{log.action}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#2459C9]">{log.target}</td>
                  <td className="px-4 py-2.5">
                    <StatusPill
                      status={log.outcome}
                      tone={
                        log.outcome === 'Success'
                          ? 'emerald'
                          : log.outcome === 'Blocked'
                          ? 'rose'
                          : 'amber'
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
