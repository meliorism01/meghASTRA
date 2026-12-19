import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, Plus, RefreshCw, ServerCog, Shield, Trash2 } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import {
  ApiKeyRecordDto,
  cloudwiseServiceRegistry,
  getConfiguredApiBaseUrl,
  identityApi,
  setConfiguredApiBaseUrl,
} from '@/services/api/cloudwiseApi';
import { useAuthStore } from '@/store/useAuthStore';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

const TABS = [
  'Application & API',
  'Profile & Workspace',
  'API Keys & Security',
  'Notifications & Governance',
] as const;

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, organization } = useAuthStore();
  const { workspaces, activeWorkspaceId, backendStatus, probeBackendHealth } =
    useCloudWiseStore();

  const ws = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  const [tab, setTab] = useState<(typeof TABS)[number]>('Application & API');
  const [apiUrlInput, setApiUrlInput] = useState(getConfiguredApiBaseUrl());
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecordDto[]>([]);
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [mintedSecretOnce, setMintedSecretOnce] = useState<string | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);

  const [notifAlerts, setNotifAlerts] = useState({
    budgetThreshold: true,
    slaLagBreach: true,
    approvalQueue: true,
    ciFailure: true,
  });

  useEffect(() => {
    if (tab === 'API Keys & Security') {
      identityApi
        .listApiKeys()
        .then(({ data }) => setApiKeys(data))
        .catch(() => {});
    }
  }, [tab]);

  const handleSaveApiUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfiguredApiBaseUrl(apiUrlInput);
    await probeBackendHealth(apiUrlInput);
    setSavedNotice(`Saved API base URL (${apiUrlInput || 'default'}) and probed GET /health.`);
  };

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyLabel.trim()) return;
    setKeyError(null);
    setMintedSecretOnce(null);
    try {
      const { data } = await identityApi.createApiKey(newKeyLabel.trim());
      if (data.rawSecretOnce) {
        setMintedSecretOnce(data.rawSecretOnce);
      }
      setNewKeyLabel('');
      const refreshed = await identityApi.listApiKeys();
      setApiKeys(refreshed.data);
    } catch (err) {
      setKeyError(err instanceof Error ? err.message : 'Failed to create API key.');
    }
  };

  const handleRevokeKey = async (id: string) => {
    try {
      await identityApi.revokeApiKey(id);
      const refreshed = await identityApi.listApiKeys();
      setApiKeys(refreshed.data);
    } catch (err) {
      setKeyError(err instanceof Error ? err.message : 'Failed to revoke API key.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        section="Workspace · Settings & Administration"
        title="Platform Settings, Backend API &amp; Security Governance"
        description="Manage operator profile, workspace tenant isolation, Spring Boot API endpoints, SHA-256 hashed API keys, notifications, and governance."
      />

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
                status={backendStatus.mode === 'connected' ? 'Connected' : 'Unreachable'}
                tone={backendStatus.mode === 'connected' ? 'emerald' : 'amber'}
              />
            </div>
            <p className="text-[#425466] leading-relaxed">
              Configure the Spring Boot API server URL used for <code>GET /health</code>, <code>GET /api/v1/platform/bootstrap</code>, and all authenticated domain services.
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
            <div className="divide-y divide-[#EEF2F7] max-h-96 overflow-y-auto">
              {Object.entries(cloudwiseServiceRegistry).map(([mod, info]) => (
                <div key={mod} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold capitalize text-[#0A2540]">{mod}</span>{' '}
                    <code className="font-mono text-[10px] text-[#5C6B80]">{info.basePath}</code>
                  </div>
                  <StatusPill status={info.status} tone="emerald" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'Profile & Workspace' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="cw-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0A2540]">Authenticated Operator Profile</h2>
            <div className="cw-surface-subtle p-3 space-y-1.5">
              <div><strong>Name:</strong> {user?.fullName || 'Authenticated Operator'}</div>
              <div><strong>Email:</strong> {user?.email || '—'}</div>
              <div><strong>Enterprise RBAC Role:</strong> <code>{user?.role || 'VIEWER'}</code></div>
              <div><strong>Organization:</strong> {organization?.name || '—'}</div>
            </div>
          </div>
          <div className="cw-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0A2540]">Active Workspace Metadata</h2>
            <div className="cw-surface-subtle p-3 space-y-1.5">
              <div><strong>Workspace:</strong> {ws?.name || 'Primary Workspace'}</div>
              <div><strong>Tenant Slug:</strong> <code>{ws?.slug || 'primary'}</code></div>
              <div><strong>Isolation Policy:</strong> {ws?.tenantIsolationMode || 'Strict Schema + RLS'}</div>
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
            <KeyRound className="w-4 h-4 text-[#2459C9]" /> Scoped Programmatic CLI &amp; CI/CD API Keys
          </h2>
          <p className="text-[#425466]">
            Raw secrets are shown strictly once at creation time; only the SHA-256 digest is stored in PostgreSQL/SQL (<code>api_keys</code> table). Pass via <code>X-API-Key: mgh_live_...</code>.
          </p>

          <form onSubmit={handleCreateApiKey} className="flex flex-wrap items-center gap-2">
            <input
              value={newKeyLabel}
              onChange={(e) => setNewKeyLabel(e.target.value)}
              placeholder="e.g., GitHub Actions IRM Validator"
              className="flex-1 min-w-[220px] px-3 py-2 border border-[#E3E8EE] rounded-lg"
            />
            <button
              type="submit"
              className="cw-btn-primary px-4 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Mint API Key
            </button>
          </form>

          {keyError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
              {keyError}
            </div>
          )}

          {mintedSecretOnce && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-300 space-y-1">
              <div className="font-bold text-emerald-900">
                Copy Your New API Key Now (Displayed Once Only):
              </div>
              <code className="block font-mono text-[11px] bg-white px-3 py-2 rounded border border-emerald-200 select-all">
                {mintedSecretOnce}
              </code>
            </div>
          )}

          <div className="divide-y divide-[#EEF2F7]">
            {apiKeys.length === 0 ? (
              <div className="py-4 text-[#5C6B80]">
                No programmatic API keys minted yet for this organization.
              </div>
            ) : (
              apiKeys.map((k) => (
                <div key={k.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#0A2540]">{k.name}</div>
                    <div className="font-mono text-[11px] text-[#5C6B80]">
                      {k.keyPrefix} · Scopes: {k.scopes}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill
                      status={k.revoked ? 'Revoked' : 'Active'}
                      tone={k.revoked ? 'slate' : 'emerald'}
                    />
                    {!k.revoked && (
                      <button
                        onClick={() => handleRevokeKey(k.id)}
                        className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1 font-semibold"
                      >
                        <Trash2 className="w-3 h-3" /> Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-[#EEF2F7]">
            <Shield className="w-4 h-4 text-[#2459C9]" />
            <span>Audit Log Retention: 365 Days · Destructive Approval Gate: Mandatory</span>
          </div>
        </div>
      )}

      {tab === 'Notifications & Governance' && (
        <div className="cw-card p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold text-[#0A2540]">Alert Routing &amp; Budget Governance</h2>
          {[
            ['budgetThreshold', 'Notify FinOps channel when projected monthly spend crosses 80% warning threshold'],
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
