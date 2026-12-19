import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, GitCommit } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

export function IncidentManagementPage() {
  const { incidents, updateIncidentStatus } = useCloudWiseStore();
  const [sevFilter, setSevFilter] = useState<'ALL' | 'SEV-1' | 'SEV-2' | 'SEV-3'>('ALL');

  const filtered = incidents.filter((i) =>
    sevFilter === 'ALL' ? true : i.severity === sevFilter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Monitor · Incident Response"
        title="Incident Management &amp; Root-Cause Correlation"
        description="Correlate alert timelines with deployment events, inspect root-cause hypotheses, and transition incident resolution states."
        epistemic="demo-telemetry"
        actions={
          <div className="inline-flex rounded-lg border border-[#E3E8EE] bg-white p-0.5 text-xs">
            {(['ALL', 'SEV-1', 'SEV-2', 'SEV-3'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSevFilter(s)}
                className={`px-2.5 py-1 rounded-md font-semibold ${
                  sevFilter === s ? 'bg-[#EAF4FF] text-[#0A2540]' : 'text-[#5C6B80]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        }
      />

      <div className="space-y-4">
        {filtered.map((inc) => (
          <div key={inc.id} className="cw-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-[#0A2540]">{inc.id}</span>
                  <StatusPill
                    status={inc.severity}
                    tone={inc.severity === 'SEV-1' ? 'rose' : 'amber'}
                  />
                  <StatusPill
                    status={inc.status}
                    tone={inc.status === 'Resolved' ? 'emerald' : 'indigo'}
                  />
                  <span className="text-[11px] text-[#5C6B80] inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {inc.startedAt}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#0A2540]">{inc.title}</h2>
                <div className="text-xs text-[#5C6B80] mt-1 flex flex-wrap items-center gap-3">
                  <span>
                    Affected: <code className="font-mono text-[#0A2540]">{inc.affectedServices.join(', ')}</code>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitCommit className="w-3.5 h-3.5 text-[#2459C9]" /> Linked Deploy: {inc.relatedDeployment}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                {inc.status !== 'Mitigated' && inc.status !== 'Resolved' && (
                  <button
                    onClick={() => updateIncidentStatus(inc.id, 'Mitigated')}
                    className="px-3 py-1.5 rounded-lg border border-[#CFE8FF] bg-[#EAF4FF] font-semibold text-[#0A2540]"
                  >
                    Mark Mitigated
                  </button>
                )}
                {inc.status !== 'Resolved' && (
                  <button
                    onClick={() => updateIncidentStatus(inc.id, 'Resolved')}
                    className="cw-btn-primary px-3.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resolve Incident
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs cw-surface-subtle p-4">
              <div>
                <div className="font-bold text-[#2459C9] mb-1 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Probable Root-Cause Hypothesis
                </div>
                <p className="text-[#0A2540] leading-relaxed">{inc.rootCauseHypothesis}</p>
                <div className="font-bold text-[#2459C9] mt-3 mb-1">Recommended Remediation</div>
                <ul className="list-disc pl-4 space-y-1 text-[#425466]">
                  {inc.recommendedActions.map((act, idx) => (
                    <li key={idx}>{act}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="font-bold text-[#2459C9] mb-2">Chronological Incident Timeline</div>
                <div className="space-y-2 border-l-2 border-[#CFE8FF] pl-3">
                  {inc.timeline.map((ev, idx) => (
                    <div key={idx}>
                      <span className="font-mono text-[10px] font-bold text-[#2459C9]">{ev.time}</span>
                      <p className="text-[#0A2540]">{ev.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
