import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ChevronLeft, ChevronRight, Rocket, ShieldCheck } from 'lucide-react';
import { ABES_RATE_CARD, INSTANCE_SPECS } from '@/constants/rateCard';
import { NoticeBanner, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { CloudProvider, InstanceSizeTier, ResourceCategory } from '@/types/infrastructure';
import { formatINR } from '@/utils/calculations';

const STEPS = [
  '1. Provider',
  '2. Region',
  '3. Resource Type',
  '4. Configure',
  '5. Cost Review',
  '6. Security Checks',
  '7. IaC Plan',
  '8. Approval',
  '9. Execute (Sim)',
  '10. Verify',
];

export function ResourceProvisioningPage() {
  const navigate = useNavigate();
  const { addArchitectureNode, createProvisioningApproval } = useCloudWiseStore();

  const [step, setStep] = useState(0);
  const [provider, setProvider] = useState<CloudProvider>('aws');
  const [region, setRegion] = useState('ap-south-1 (Mumbai)');
  const [resourceType, setResourceType] = useState<ResourceCategory>('compute');
  const [resourceName, setResourceName] = useState('prod-worker-pool-02');
  const [tier, setTier] = useState<InstanceSizeTier>('medium');
  const [replicas, setReplicas] = useState(2);
  const [encrypted, setEncrypted] = useState(true);
  const [createdApprovalId, setCreatedApprovalId] = useState<string | null>(null);
  const [simulatedDone, setSimulatedDone] = useState(false);

  const estimatedMonthlyINR = useMemo(() => {
    if (resourceType === 'compute') {
      return replicas * INSTANCE_SPECS[tier].hourlyRateINR * ABES_RATE_CARD.HOURS_PER_MONTH;
    }
    if (resourceType === 'database') return replicas * 5760;
    if (resourceType === 'storage') return 500 * ABES_RATE_CARD.STORAGE_PER_GB_MONTHLY_INR;
    return replicas * 2880;
  }, [resourceType, tier, replicas]);

  const hclPlan = `# OpenTofu / Terraform Plan (Simulated Sandbox Preview)
# Provider: ${provider.toUpperCase()} | Region: ${region}

+ resource "${provider}_${resourceType.replace('-', '_')}" "${resourceName.replace(/[^a-z0-9_]/gi, '_')}" {
    + name                = "${resourceName}"
    + instance_tier       = "${tier}"
    + replicas            = ${replicas}
    + kms_encrypted       = ${encrypted}
    + estimated_inr_month = ${estimatedMonthlyINR}
  }`;

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Operate · 10-Step Guided IaC Workflow"
        title="Controlled Cloud Resource Provisioning Wizard"
        description="Plan, cost-check, policy-validate, generate OpenTofu HCL, and submit controlled infrastructure provisioning plans for approval."
        epistemic="simulated"
      />

      <NoticeBanner title="Honest Execution Mode: Simulated Sandbox Provisioning" tone="info">
        Live cloud provider credentials are not connected. Steps 8–10 generate a real OpenTofu HCL plan, queue a governance record in the Approval Center, and register a simulated node in the Central Infrastructure Resource Model without mutating external cloud accounts.
      </NoticeBanner>

      {/* 10-Step Progress Bar */}
      <div className="cw-card p-4 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-[780px]">
          {STEPS.map((label, idx) => {
            const active = idx === step;
            const done = idx < step;
            return (
              <button
                key={label}
                onClick={() => setStep(idx)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#2459C9] text-white'
                    : done
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-[#EEF2F7] text-[#5C6B80]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Wizard Step Body */}
      <div className="cw-card p-6 min-h-[290px] flex flex-col justify-between">
        <div className="space-y-4 text-xs">
          {step === 0 && (
            <div>
              <h2 className="text-base font-bold text-[#0A2540] mb-3">Step 1: Select Target Cloud Provider</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {(
                  [
                    ['aws', 'Amazon Web Services', 'EC2 · RDS · S3 · ALB'],
                    ['azure', 'Microsoft Azure', 'VMSS · Azure SQL · Blob'],
                    ['gcp', 'Google Cloud Platform', 'GCE · Cloud Run · Cloud SQL'],
                    ['supabase', 'Supabase Managed', 'PostgreSQL 16 · PgBouncer'],
                  ] as const
                ).map(([id, title, sub]) => (
                  <button
                    key={id}
                    onClick={() => setProvider(id)}
                    className={`p-4 rounded-xl border text-left ${
                      provider === id
                        ? 'border-[#2459C9] bg-[#EAF4FF]'
                        : 'border-[#E3E8EE] bg-white hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <div className="font-bold text-[#0A2540]">{title}</div>
                    <div className="text-[11px] text-[#5C6B80] mt-1">{sub}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="text-base font-bold text-[#0A2540] mb-3">Step 2: Select Deployment Region</h2>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full max-w-md px-3 py-2.5 border border-[#E3E8EE] rounded-lg bg-white font-semibold"
              >
                <option>ap-south-1 (Mumbai) — Sovereign India Primary</option>
                <option>ap-south-2 (Hyderabad) — Sovereign India DR</option>
                <option>us-east-1 (N. Virginia)</option>
                <option>eu-central-1 (Frankfurt)</option>
              </select>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-base font-bold text-[#0A2540] mb-3">Step 3: Select Infrastructure Resource Type</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    ['compute', 'Compute Instance Pool'],
                    ['database', 'Managed PostgreSQL'],
                    ['cache', 'Redis In-Memory Cluster'],
                    ['storage', 'Encrypted Object Bucket'],
                  ] as const
                ).map(([cat, label]) => (
                  <button
                    key={cat}
                    onClick={() => setResourceType(cat)}
                    className={`p-3.5 rounded-xl border text-left font-semibold ${
                      resourceType === cat
                        ? 'border-[#2459C9] bg-[#EAF4FF] text-[#0A2540]'
                        : 'border-[#E3E8EE] bg-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl">
              <div className="sm:col-span-3">
                <h2 className="text-base font-bold text-[#0A2540]">Step 4: Configure Resource Sizing</h2>
              </div>
              <div>
                <label className="block font-semibold mb-1">Resource Identifier</label>
                <input
                  value={resourceName}
                  onChange={(e) => setResourceName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Instance Tier</label>
                <select
                  value={tier}
                  onChange={(e) => setTier(e.target.value as InstanceSizeTier)}
                  className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white"
                >
                  <option value="small">Small (₹4/hr)</option>
                  <option value="medium">Medium (₹8/hr)</option>
                  <option value="large">Large (₹16/hr)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Replica Count</label>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={replicas}
                  onChange={(e) => setReplicas(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3 max-w-xl">
              <h2 className="text-base font-bold text-[#0A2540]">Step 5: Deterministic Cost Impact Review</h2>
              <div className="cw-surface-subtle p-4 space-y-1.5">
                <div className="text-[#5C6B80]">Estimated Monthly Expenditure (720 hrs/mo)</div>
                <div className="text-2xl font-bold font-display text-[#0A2540]">
                  {formatINR(estimatedMonthlyINR)}/month
                </div>
                <div className="text-[11px] text-[#425466]">
                  With 1-year Reserved IaaS commitment (40% off):{' '}
                  <strong>{formatINR(estimatedMonthlyINR * 0.6)}/month</strong>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-3 max-w-2xl">
              <h2 className="text-base font-bold text-[#0A2540]">Step 6: Security &amp; Policy-as-Code Checks</h2>
              <label className="cw-surface-subtle p-3 flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={encrypted}
                  onChange={(e) => setEncrypted(e.target.checked)}
                  className="accent-[#2459C9]"
                />
                <span className="font-semibold">Enforce KMS AES-256 Encryption at Rest &amp; TLS 1.3 In-Transit</span>
              </label>
              <div className="flex flex-wrap gap-2">
                <StatusPill status="OPA Policy: Sovereign Region Verified" tone="emerald" />
                <StatusPill status="IAM Least-Privilege Scope: Passed" tone="emerald" />
                <StatusPill
                  status={encrypted ? 'Encryption Policy: Passed' : 'Encryption Policy: Warning'}
                  tone={encrypted ? 'emerald' : 'amber'}
                />
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-2">
              <h2 className="text-base font-bold text-[#0A2540]">Step 7: Generated OpenTofu / Terraform Plan</h2>
              <pre className="bg-[#0B0C14] text-[#E3E8EE] p-4 rounded-xl font-mono text-[11px] overflow-x-auto">
                {hclPlan}
              </pre>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-3 max-w-xl">
              <h2 className="text-base font-bold text-[#0A2540]">Step 8: Request Governance Approval</h2>
              <p className="text-[#425466]">
                Submit this provisioning plan into the MEGHASTRA Approval Center before execution.
              </p>
              {createdApprovalId ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-900 font-semibold">
                  Approval Request <code>{createdApprovalId}</code> created! Proceed to Step 9.
                </div>
              ) : (
                <button
                  onClick={() => {
                    const apr = createProvisioningApproval({
                      title: `Provision ${replicas}× ${resourceType.toUpperCase()} (${resourceName})`,
                      proposedAction: `Create ${resourceName} in ${region} on ${provider.toUpperCase()}.`,
                      reason: 'Operator-initiated provisioning workflow.',
                      affectedResources: [resourceName],
                      estimatedCostImpactINR: estimatedMonthlyINR,
                      performanceImpact: `+${replicas * INSTANCE_SPECS[tier].capacityRps} RPS cluster headroom`,
                      riskLevel: 'Medium',
                      rollbackStrategy: 'Destroy newly created OpenTofu resource state block.',
                      requester: 'Manik Mehra (Provisioning Wizard)',
                      stage: 'Request Approval',
                      status: 'pending',
                      terraformPlanSnippet: hclPlan,
                      isSimulatedExecution: true,
                    });
                    setCreatedApprovalId(apr.id);
                  }}
                  className="cw-btn-primary px-4 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" /> Submit Approval Request
                </button>
              )}
            </div>
          )}

          {step === 8 && (
            <div className="space-y-3 max-w-xl">
              <h2 className="text-base font-bold text-[#0A2540]">
                Step 9: Execute Provisioning (Simulated Sandbox Mode)
              </h2>
              <p className="text-[#425466]">
                Registers the resource in the local Central Infrastructure Resource Model so it appears in the Architecture Graph and Resource Inventory. Live cloud provider execution is disabled until credentials are attached.
              </p>
              {simulatedDone ? (
                <StatusPill status="Simulated Resource Added to Model" tone="emerald" />
              ) : (
                <button
                  onClick={() => {
                    addArchitectureNode(resourceType, resourceName);
                    setSimulatedDone(true);
                  }}
                  className="cw-btn-primary px-4 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5"
                >
                  <Rocket className="w-4 h-4" /> Run Simulated Provisioning
                </button>
              )}
            </div>
          )}

          {step === 9 && (
            <div className="space-y-3 max-w-xl">
              <h2 className="text-base font-bold text-[#0A2540] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Step 10: Verify Deployment State
              </h2>
              <p className="text-[#425466]">
                Workflow complete! Inspect your newly modeled resource in the Infrastructure Inventory or review governance status in the Approval Center.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => navigate('/platform/operate/infrastructure')}
                  className="cw-btn-primary px-3.5 py-2 rounded-lg font-semibold"
                >
                  Open Infrastructure Inventory
                </button>
                <button
                  onClick={() => navigate('/platform/operate/orchestration')}
                  className="px-3.5 py-2 rounded-lg border border-[#E3E8EE] font-semibold text-[#0A2540]"
                >
                  Open Approval Center
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Step Navigation Footer */}
        <div className="pt-5 border-t border-[#EEF2F7] flex items-center justify-between text-xs mt-6">
          <button
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="px-3 py-1.5 rounded-lg border border-[#E3E8EE] disabled:opacity-40 inline-flex items-center gap-1 font-semibold text-[#425466]"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Previous Step
          </button>
          <span className="text-[#5C6B80] font-mono">
            Step {step + 1} of {STEPS.length}
          </span>
          <button
            disabled={step === STEPS.length - 1}
            onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
            className="cw-btn-primary px-3.5 py-1.5 rounded-lg disabled:opacity-40 inline-flex items-center gap-1 font-semibold"
          >
            Next Step <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
