import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, RefreshCw, ServerCog, Shield } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import {
  cloudwiseServiceRegistry,
  getConfiguredApiBaseUrl,
  setConfiguredApiBaseUrl,
} from '@/services/api/cloudwiseApi';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

const TABS = [
  'Application & API',
  'Profile & Workspace',
  'API Keys & Security',
  'Notifications & Governance',
] as const;

export function SettingsPage() {
  const navigate = useNavigate();
  const {
    workspaces,
    activeWorkspaceId,
    backendStatus,
    probeBackendHealth,
  } = useCloudWiseStore();

  const ws = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  const [tab, setTab] = useState<(typeof TABS)[number]>('Application & API');
  const [apiUrlInput, setApiUrlInput] = useState(getConfiguredApiBaseUrl());
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [notifAlerts, setNotifAlerts] = useState({
    budgetThreshold: true,
    slaLagBreach: true,
    approvalQueue: true,
    ciFailure: true,
  });

  const handleSaveApiUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfiguredApiBaseUrl(apiUrlInput);
    await probeBackendHealth(apiUrlInput);
    setSavedNotice(`Saved API base URL (${apiUrlInput || 'default'}) and probed GET /health.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        section="Workspace · Settings & Administration"
        title="Platform Settings, Backend API &amp; Security Governance"
        description="Manage profile, workspace isolation, Spring Boot API endpoints, API keys, notifications, budgets, security policies, and audit trails."
      />

      {/* Settings Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-2 rounded-xl font-semibold border ${
              tab === t
                ? 'bg-[#2459C9] text-white border-[#2459C9]'
                : 'bg-white text-[#425466] border-[#E3E8EE]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {savedNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{savedNotice}</span>
        </div>
      )}

      {tab === 'Application & API' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <form onSubmit={handleSaveApiUrl} className="cw-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
                <ServerCog className="w-4 h-4 text-[#2459C9]" /> MEGHASTRA Backend API Configuration
              </h2>
              <StatusPill
                status={backendStatus.mode === 'connected' ? 'Connected' : 'Simulation Mode'}
                tone={backendStatus.mode === 'connected' ? 'emerald' : 'indigo'}
              />
            </div>
            <p className="text-[#425466] leading-relaxed">
              Configure the Java 21 + Spring Boot API server URL used for mandatory <code>GET /health</code> and <code>POST /api/estimate</code> calls.
            </p>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                Backend Base URL (Overrides VITE_API_BASE_URL)
              </label>
              <input
                value={apiUrlInput}
                onChange={(e) => setApiUrlInput(e.target.value)}
                placeholder="http://localhost:8080"
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
              />
            </div>

            <div className="cw-surface-subtle p-3 space-y-1 font-mono text-[11px]">
              <div>Status: {backendStatus.message}</div>
              <div>Last Checked: {backendStatus.lastCheckedAt || 'Not checked yet'}</div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="cw-btn-primary px-4 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${backendStatus.checking ? 'animate-spin' : ''}`} />
                Save &amp; Probe GET /health
              </button>
            </div>
          </form>

          <div className="cw-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0A2540]">
              Modular Backend Service Layer Registry
            </h2>
            <div className="divide-y divide-[#EEF2F7]">
              {Object.entries(cloudwiseServiceRegistry).map(([mod, info]) => (
                <div key={mod} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold capitalize text-[#0A2540]">{mod}</span>{' '}
                    <code className="font-mono text-[10px] text-[#5C6B80]">{info.basePath}</code>
                  </div>
                  <StatusPill status={info.status} tone="slate" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'Profile & Workspace' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="cw-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0A2540]">Operator Profile</h2>
            <div className="cw-surface-subtle p-3 space-y-1">
              <div><strong>Name:</strong> Manik Mehra</div>
              <div><strong>Email:</strong> manik.mehra@cloudwise.dev</div>
              <div><strong>Role:</strong> Workspace Owner</div>
            </div>
          </div>
          <div className="cw-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0A2540]">Active Workspace Metadata</h2>
            <div className="cw-surface-subtle p-3 space-y-1">
              <div><strong>Workspace:</strong> {ws.name}</div>
              <div><strong>Tenant Slug:</strong> <code>{ws.slug}</code></div>
              <div><strong>Isolation Policy:</strong> {ws.tenantIsolationMode}</div>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => navigate('/platform/workspace/team')}
                className="px-3 py-1.5 rounded-lg border border-[#E3E8EE] font-semibold"
              >
                Team &amp; RBAC →
              </button>
              <button
                onClick={() => navigate('/platform/workspace/integrations')}
                className="px-3 py-1.5 rounded-lg border border-[#E3E8EE] font-semibold"
              >
                Cloud Integrations →
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'API Keys & Security' && (
        <div className="cw-card p-5 space-y-4 text-xs">
          <h2 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#2459C9]" /> Scoped CLI &amp; CI/CD API Keys
          </h2>
          <p className="text-[#425466]">
            Secrets are never hardcoded in client bundles. Production API keys are hashed with Argon2id on the Spring Boot backend.
          </p>
          <div className="cw-surface-subtle p-3.5 flex items-center justify-between font-mono">
            <span>cw_live_abes_****************************9f2a</span>
            <StatusPill status="Read + Estimate Scope" tone="emerald" />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Shield className="w-4 h-4 text-[#2459C9]" />
            <span>Audit Log Retention: 365 Days · Destructive Approval Gate: Mandatory</span>
          </div>
        </div>
      )}

      {tab === 'Notifications & Governance' && (
        <div className="cw-card p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold text-[#0A2540]">Alert Routing &amp; Budget Governance</h2>
          {[
            ['budgetThreshold', 'Notify FinOps channel when projected monthly spend crosses 75% warning threshold'],
            ['slaLagBreach', 'Alert SRE when 1-hour scale-up delay simulation detects potential SLA breaches'],
            ['approvalQueue', 'Require Owner/Admin sign-off on all destructive infrastructure plans'],
            ['ciFailure', 'Trigger AI Failure Analysis summary when main/canary pipelines fail'],
          ].map(([key, label]) => (
            <label key={key} className="cw-surface-subtle p-3 flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={notifAlerts[key as keyof typeof notifAlerts]}
                onChange={(e) =>
                  setNotifAlerts((prev) => ({ ...prev, [key]: e.target.checked }))
                }
                className="accent-[#2459C9]"
              />
              <span className="font-medium text-[#0A2540]">{label}</span>
            </label>
          ))}
          <div className="pt-2 flex gap-3">
            <button
              onClick={() => navigate('/platform/finops/budgets')}
              className="text-[#2459C9] font-semibold hover:underline"
            >
              Manage Budgets →
            </button>
            <button
              onClick={() => navigate('/platform/intelligence/audit-logs')}
              className="text-[#2459C9] font-semibold hover:underline"
            >
              View Audit Logs →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
