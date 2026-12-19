import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GitBranch, Wrench } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

export function CiCdPipelinesPage() {
  const navigate = useNavigate();
  const { pipelines } = useCloudWiseStore();
  const [providerFilter, setProviderFilter] = useState('all');

  const filtered = pipelines.filter((p) =>
    providerFilter === 'all' ? true : p.provider === providerFilter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        section="DevOps Intelligence · Pipeline Integrations"
        title="CI/CD Pipeline Telemetry Overview"
        description="Integrates with GitHub Actions, GitLab CI/CD, and Jenkins to correlate build health, failed stages, and infrastructure rollouts."
        epistemic="demo-telemetry"
        actions={
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#E3E8EE] bg-white text-xs font-semibold"
          >
            <option value="all">All CI/CD Providers</option>
            <option value="GitHub Actions">GitHub Actions</option>
            <option value="GitLab CI/CD">GitLab CI/CD</option>
            <option value="Jenkins">Jenkins</option>
          </select>
        }
      />

      <div className="cw-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#EEF2F7] text-[#425466] uppercase text-[10px] font-bold">
              <tr>
                <th className="px-4 py-3">Pipeline &amp; Repository</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Build Status</th>
                <th className="px-4 py-3">Deployment</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Failed Stage</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAFBFD]">
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#0A2540]">{p.name}</div>
                    <div className="text-[11px] font-mono text-[#5C6B80]">{p.repository} · {p.lastExecution}</div>
                  </td>
                  <td className="px-4 py-3 font-semibold">{p.provider}</td>
                  <td className="px-4 py-3 font-mono inline-flex items-center gap-1 mt-2">
                    <GitBranch className="w-3 h-3 text-[#2459C9]" /> {p.branch}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      status={p.buildStatus}
                      tone={p.buildStatus === 'passing' ? 'emerald' : 'rose'}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      status={p.deploymentStatus}
                      tone={p.deploymentStatus === 'deployed' ? 'indigo' : 'amber'}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono">{p.durationSec}s</td>
                  <td className="px-4 py-3 font-mono text-rose-700">
                    {p.failedStage ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.failedStage ? (
                      <button
                        onClick={() => navigate('/platform/devops/failure-analysis')}
                        className="px-2.5 py-1 rounded-md bg-rose-50 border border-rose-200 text-rose-700 font-semibold inline-flex items-center gap-1"
                      >
                        <Wrench className="w-3 h-3" /> Analyze Failure
                      </button>
                    ) : (
                      <span className="text-[#5C6B80]">Verified</span>
                    )}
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
