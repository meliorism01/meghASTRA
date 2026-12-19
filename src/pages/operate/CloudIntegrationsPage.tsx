import React, { useState } from 'react';
import { KeyRound, Plug, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { NoticeBanner, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { CloudIntegrationItem } from '@/types/infrastructure';

export function CloudIntegrationsPage() {
  const { integrations, verifyCloudIntegration } = useCloudWiseStore();
  const [configuring, setConfiguring] = useState<CloudIntegrationItem | null>(null);
  const [probing, setProbing] = useState(false);
  const [probeResult, setProbeResult] = useState<{
    liveCredentialsPresent: boolean;
    missingEnvironmentVariables: string[];
    status: string;
  } | null>(null);
  const [probeError, setProbeError] = useState<string | null>(null);

  const handleVerifyHandshake = async () => {
    if (!configuring) return;
    setProbing(true);
    setProbeError(null);
    try {
      const res = await verifyCloudIntegration(configuring.id);
      setProbeResult(res);
    } catch (err) {
      setProbeError(err instanceof Error ? err.message : 'Handshake probe failed.');
    } finally {
      setProbing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Operate · Provider & Toolchain Connectors"
        title="Cloud, Database, CI/CD &amp; IaC Integrations"
        description="Connect AWS, Azure, GCP, Supabase, GitHub, GitLab, Jenkins, and OpenTofu. Honest connection status never claims an unverified integration is live."
        epistemic="deterministic"
      />

      <NoticeBanner title="Connection Integrity Guarantee" tone="info">
        MEGHASTRA never marks an external cloud or CI/CD provider as <strong>Connected</strong> without verified API credentials and a successful backend handshake. Unconfigured providers remain clearly labeled <code>Not Connected (Blocked by External Credentials)</code> or <code>Sandbox Local</code>.
      </NoticeBanner>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {integrations.map((intg) => (
          <div
            key={intg.id}
            className="cw-card cw-card-interactive p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#2459C9]">
                  {intg.category}
                </span>
                <StatusPill
                  status={
                    intg.status === 'connected'
                      ? 'Connected'
                      : intg.status === 'sandbox-simulated'
                      ? 'Sandbox Local'
                      : 'Not Connected'
                  }
                  tone={
                    intg.status === 'connected'
                      ? 'emerald'
                      : intg.status === 'sandbox-simulated'
                      ? 'indigo'
                      : 'slate'
                  }
                />
              </div>

              <h2 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
                <Plug className="w-4 h-4 text-[#2459C9] shrink-0" />
                {intg.name}
              </h2>

              <div className="mt-2.5 text-[11px] text-[#5C6B80] space-y-1">
                <div>
                  <strong>Last Sync:</strong> {intg.lastSync ?? 'Never synced'}
                </div>
                <div>
                  <strong>Permissions:</strong> {intg.permissionsStatus}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#EEF2F7] flex flex-wrap gap-1.5">
                {intg.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="text-[10px] px-2 py-0.5 rounded bg-[#EEF2F7] text-[#425466] font-medium"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                setConfiguring(intg);
                setProbeResult(null);
                setProbeError(null);
              }}
              className="w-full py-2 rounded-lg border border-[#CFE8FF] bg-[#F6F9FC] hover:bg-[#EAF4FF] text-xs font-semibold text-[#0A2540]"
            >
              Configure &amp; Verify Connector
            </button>
          </div>
        ))}
      </div>

      {configuring && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2540]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setConfiguring(null)}
        >
          <div className="cw-card max-w-lg w-full p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#EEF2F7] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0A2540]">
                  Configure {configuring.name}
                </h3>
                <p className="text-xs text-[#5C6B80]">
                  Backend secret vault &amp; least-privilege OIDC/IAM setup
                </p>
              </div>
              <button onClick={() => setConfiguring(null)} className="p-1.5 rounded-lg hover:bg-[#EEF2F7]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="cw-surface-subtle p-3 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2459C9] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#0A2540]">Security Architecture Notice</div>
                  <p className="text-[#425466]">
                    Cloud provider credentials and webhook tokens are never stored in browser <code>localStorage</code>. Provide them via environment variables on the MEGHASTRA Spring Boot backend.
                  </p>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#425466] mb-1">
                  Expected Role ARN / Endpoint Contract
                </label>
                <div className="px-3 py-2 border border-[#E3E8EE] rounded-lg bg-[#F6F9FC] font-mono text-[11px] flex items-center gap-2">
                  <KeyRound className="w-3.5 h-3.5 text-[#2459C9]" />
                  {configuring.endpointHint}
                </div>
              </div>

              {probeResult && (
                <div
                  className={`p-3 rounded-lg border ${
                    probeResult.liveCredentialsPresent
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="font-bold">
                    Backend Verification Result: {probeResult.status.toUpperCase()}
                  </div>
                  {!probeResult.liveCredentialsPresent &&
                    probeResult.missingEnvironmentVariables.length > 0 && (
                      <div className="mt-1 font-mono text-[11px]">
                        Missing env vars: {probeResult.missingEnvironmentVariables.join(', ')}
                      </div>
                    )}
                </div>
              )}

              {probeError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                  {probeError}
                </div>
              )}
            </div>

            <div className="flex justify-between gap-2 pt-1">
              <button
                onClick={handleVerifyHandshake}
                disabled={probing}
                className="px-3.5 py-1.5 rounded-lg border border-[#2459C9] text-[#2459C9] hover:bg-[#EAF4FF] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} />
                {probing ? 'Verifying...' : 'Verify Backend Credentials'}
              </button>
              <button
                onClick={() => setConfiguring(null)}
                className="cw-btn-primary px-4 py-1.5 rounded-lg text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
