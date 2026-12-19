import React, { useState } from 'react';
import { AlertOctagon, CheckCircle2, Flame, ShieldAlert, Wrench } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

interface FaultScenarioSpec {
  id: string;
  title: string;
  severity: 'High' | 'Critical' | 'Moderate';
  impactSummary: string;
  affectedCategories: string[];
  availabilityWithoutHa: string;
  availabilityWithHa: string;
  capacityReductionPct: number;
  recoveryRecommendations: string[];
}

const FAULT_SCENARIOS: FaultScenarioSpec[] = [
  {
    id: 'compute-node-crash',
    title: 'Compute Instance Failure',
    severity: 'Moderate',
    impactSummary: 'Sudden termination of 1 primary compute VM/container host during peak hours.',
    affectedCategories: ['compute', 'app-server', 'load-balancer'],
    availabilityWithoutHa: '0% (Complete outage on single-node deployment; ~8 min reboot)',
    availabilityWithHa: '99.98% (ALB drains unhealthy target in 10s; ASG replaces instance)',
    capacityReductionPct: 33,
    recoveryRecommendations: [
      'Maintain minimum 2 instances across distinct availability zones.',
      'Configure ALB `/health` probe interval ≤ 10s with connection draining.',
      'Keep stateless session tokens in Redis rather than local instance disk.',
    ],
  },
  {
    id: 'db-overload',
    title: 'Database Connection & IOPS Overload',
    severity: 'Critical',
    impactSummary: 'Unindexed burst queries exhaust PostgreSQL `max_connections` and saturate disk IOPS.',
    affectedCategories: ['database', 'compute', 'app-server'],
    availabilityWithoutHa: '84.5% (Cascading HTTP 504 gateway timeouts across write & read APIs)',
    availabilityWithHa: '99.4% (PgBouncer queues spikes + Redis serves cached reads)',
    capacityReductionPct: 68,
    recoveryRecommendations: [
      'Deploy PgBouncer transaction-mode connection pooling ahead of PostgreSQL.',
      'Offload read-heavy catalog/scorecard endpoints to Redis & Read Replica.',
      'Set statement_timeout=5000ms to prevent runaway lock accumulation.',
    ],
  },
  {
    id: 'network-partition',
    title: 'Upstream Network Interruption',
    severity: 'High',
    impactSummary: 'Packet loss and 280ms elevated RTT between ingress PoP and origin VPC subnet.',
    affectedCategories: ['dns', 'cdn', 'load-balancer'],
    availabilityWithoutHa: '91.0% (Origin API timeouts for mobile clients on high-RTT links)',
    availabilityWithHa: '99.85% (Edge CDN serves stale-while-revalidate cached responses)',
    capacityReductionPct: 45,
    recoveryRecommendations: [
      'Enable CDN `stale-while-revalidate` and `stale-if-error` edge caching headers.',
      'Implement idempotent retry with exponential backoff + jitter in API clients.',
    ],
  },
  {
    id: 'traffic-spike-300',
    title: 'Sudden 300% Flash Traffic Spike',
    severity: 'High',
    impactSummary: 'Instantaneous 3× RPS surge outpaces the 1-hour VM autoscaling provisioning lag.',
    affectedCategories: ['cdn', 'security', 'load-balancer', 'compute'],
    availabilityWithoutHa: '76.0% (Severe CPU thrashing & dropped requests during 1h boot delay)',
    availabilityWithHa: '99.6% (WAF rate-limiting + pre-warmed headroom + queue buffering)',
    capacityReductionPct: 55,
    recoveryRecommendations: [
      'Enable scheduled pre-warming 60 minutes prior to known academic/marketing events.',
      'Configure WAF token-bucket rate limiting per IP to protect core checkout/auth paths.',
      'Queue non-critical PDF/email exports asynchronously.',
    ],
  },
  {
    id: 'storage-exhaustion',
    title: 'Block Storage & WAL Disk Exhaustion',
    severity: 'Critical',
    impactSummary: 'Unrotated application logs and WAL segments fill 98% of primary storage volume.',
    affectedCategories: ['storage', 'database', 'backup'],
    availabilityWithoutHa: '0% (Database enters read-only panic mode upon 100% disk full)',
    availabilityWithHa: '99.95% (Storage autoscaling + S3 log shipping prevents disk panic)',
    capacityReductionPct: 80,
    recoveryRecommendations: [
      'Enable storage auto-expansion (+20% increment when disk > 80% utilized).',
      'Stream container stdout logs to OpenTelemetry collector instead of local disk.',
      'Alert FinOps & SRE channels at 75% and 85% disk thresholds.',
    ],
  },
  {
    id: 'regional-outage',
    title: 'Regional Cloud Service Disruption',
    severity: 'Critical',
    impactSummary: 'Control-plane and single-AZ power/cooling incident in primary deployment zone.',
    affectedCategories: ['load-balancer', 'compute', 'database', 'storage'],
    availabilityWithoutHa: '0% (Prolonged downtime until cloud provider restores zone)',
    availabilityWithHa: '99.95% (Multi-AZ synchronous standby promotes in < 60s; cross-region PITR ready)',
    capacityReductionPct: 50,
    recoveryRecommendations: [
      'Enable Multi-AZ deployment for Application Load Balancer, Compute ASG, and PostgreSQL.',
      'Replicate encrypted backup snapshots asynchronously to secondary sovereign region (`ap-south-2`).',
    ],
  },
];

export function FailureSimulatorPage() {
  const { architecture } = useCloudWiseStore();
  const [selectedId, setSelectedId] = useState<string>(FAULT_SCENARIOS[0].id);

  const activeFault = FAULT_SCENARIOS.find((f) => f.id === selectedId) ?? FAULT_SCENARIOS[0];
  const affectedResources = architecture.resources.filter((r) =>
    activeFault.affectedCategories.includes(r.category)
  );

  const isMitigatedByCurrentArch =
    architecture.multiAz && architecture.wafEnabled && architecture.automatedBackups;

  return (
    <div className="space-y-6">
      <PageHeader
        section="CloudWise Simulate · Chaos & Resilience Lab"
        title="Infrastructure Failure &amp; Blast-Radius Simulator"
        description="Inject deterministic fault scenarios against your active Central Infrastructure Resource Model to inspect blast radius, SLA impact, and recovery runbooks."
        epistemic="simulated"
      />

      {/* 6 Fault Scenario Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {FAULT_SCENARIOS.map((fault) => {
          const isSelected = fault.id === selectedId;
          return (
            <button
              key={fault.id}
              onClick={() => setSelectedId(fault.id)}
              className={`text-left p-4 rounded-xl border transition-all ${
                isSelected
                  ? 'border-[#2459C9] bg-[#EAF4FF]/70 shadow-xs'
                  : 'border-[#E3E8EE] bg-white hover:border-[#9CC5FF]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <Flame
                  className={`w-4 h-4 ${
                    fault.severity === 'Critical' ? 'text-rose-600' : 'text-[#FF8A6B]'
                  }`}
                />
                <StatusPill
                  status={`${fault.severity} Severity`}
                  tone={fault.severity === 'Critical' ? 'rose' : 'amber'}
                />
              </div>
              <div className="text-xs font-bold text-[#0A2540]">{fault.title}</div>
              <p className="text-[11px] text-[#5C6B80] mt-1 line-clamp-2">{fault.impactSummary}</p>
            </button>
          );
        })}
      </div>

      {/* Detailed Blast Radius & Recovery Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="cw-card p-5 lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F7] pb-3">
            <div>
              <h2 className="text-base font-bold text-[#0A2540]">
                Blast-Radius Analysis: {activeFault.title}
              </h2>
              <p className="text-xs text-[#425466] mt-0.5">{activeFault.impactSummary}</p>
            </div>
            <StatusPill
              status={
                isMitigatedByCurrentArch
                  ? 'Mitigated by Active HA Topology'
                  : 'Single-Point Exposure Detected'
              }
              tone={isMitigatedByCurrentArch ? 'emerald' : 'amber'}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
              <div className="font-bold text-rose-900 flex items-center gap-1.5 mb-1">
                <AlertOctagon className="w-3.5 h-3.5" /> Unprotected / Single-AZ Consequence
              </div>
              <p className="text-rose-900/90">{activeFault.availabilityWithoutHa}</p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
              <div className="font-bold text-emerald-900 flex items-center gap-1.5 mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Resilient Multi-AZ Outcome
              </div>
              <p className="text-emerald-900/90">{activeFault.availabilityWithHa}</p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#2459C9] mb-2">
              Affected Services in Active Architecture ({affectedResources.length} Nodes)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {affectedResources.map((r) => (
                <div
                  key={r.id}
                  className="cw-surface-subtle p-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#0A2540]">{r.name}</div>
                    <div className="text-[10px] font-mono text-[#5C6B80]">{r.resourceId}</div>
                  </div>
                  <StatusPill status={`-${activeFault.capacityReductionPct}% cap`} tone="amber" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="cw-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#2459C9]" /> Deterministic Recovery Runbook
          </h2>
          <ul className="space-y-2.5 text-xs text-[#0A2540]">
            {activeFault.recoveryRecommendations.map((step, i) => (
              <li key={i} className="cw-surface-subtle p-3 flex items-start gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-[#2459C9] shrink-0 mt-0.5" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
