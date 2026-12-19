import React from 'react';
import { ArrowRight, CheckCircle2, HeartPulse } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

export function ServiceHealthPage() {
  const { architecture, workload } = useCloudWiseStore();

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Monitor · Topology Observability"
        title="Service Dependency Map &amp; SLO Health"
        description="Live dependency graph derived from the Central Infrastructure Resource Model showing upstream/downstream health, availability, and latency budgets."
        epistemic="demo-telemetry"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {architecture.resources.map((res) => {
          const downstreamNames = res.dependencies
            .map((depId) => architecture.resources.find((x) => x.id === depId)?.name)
            .filter(Boolean);

          return (
            <div key={res.id} className="cw-card p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#2459C9]">
                    {res.category}
                  </span>
                  <StatusPill
                    status={`${workload.availabilityTargetPct}% SLO`}
                    tone="emerald"
                  />
                </div>
                <h3 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
                  <HeartPulse className="w-4 h-4 text-emerald-600 shrink-0" />
                  {res.name}
                </h3>
                <div className="text-[11px] font-mono text-[#5C6B80] mt-0.5">
                  {res.resourceId} · {res.replicas} replica(s)
                </div>

                <div className="mt-3 cw-surface-subtle p-2.5 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-[#5C6B80] block">Saturation</span>
                    <strong className="font-mono text-[#0A2540]">{res.utilizationPct}%</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5C6B80] block">Health Probe</span>
                    <strong className="text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Passing
                    </strong>
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#EEF2F7] text-[11px]">
                <span className="font-semibold text-[#425466]">Downstream Dependencies:</span>
                {downstreamNames.length === 0 ? (
                  <p className="text-[#5C6B80] mt-0.5">None (Leaf service)</p>
                ) : (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {downstreamNames.map((dn) => (
                      <span
                        key={dn}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EAF4FF] text-[#0A2540] text-[10px] font-semibold"
                      >
                        <ArrowRight className="w-2.5 h-2.5" /> {dn}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
