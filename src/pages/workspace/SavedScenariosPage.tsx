import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookmarkPlus,
  Boxes,
  Check,
  Copy,
  Database,
  Edit3,
  Globe,
  Link2,
  Link2Off,
  Lock,
  Trash2,
} from 'lucide-react';
import { NoticeBanner, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { enterpriseOrgApi, PublicScenarioRecord } from '@/services/auth/meghastraAuthApi';
import { useAuthStore } from '@/store/useAuthStore';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { SavedScenario } from '@/types/infrastructure';
import { encodeScenarioSharePayload, formatINR } from '@/utils/calculations';

export function SavedScenariosPage() {
  const navigate = useNavigate();
  const {
    scenarios,
    workload,
    saveCurrentScenario,
    loadScenarioIntoWorkspace,
    updateScenarioMeta,
    duplicateScenario,
    deleteScenario,
    setComparisonScenarios,
  } = useCloudWiseStore();

  const { accessToken, user } = useAuthStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<SavedScenario | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editVis, setEditVis] = useState<'public' | 'private'>('public');
  const [orgDbScenarios, setOrgDbScenarios] = useState<PublicScenarioRecord[]>([]);

  const loadOrgScenarios = useCallback(async () => {
    if (!accessToken) return;
    try {
      const list = await enterpriseOrgApi.listOrgScenarios(accessToken);
      setOrgDbScenarios(list);
    } catch {
      // ignore offline
    }
  }, [accessToken]);

  useEffect(() => {
    loadOrgScenarios();
  }, [loadOrgScenarios]);

  const handleSaveCurrent = async () => {
    const saved = saveCurrentScenario(
      `${workload.appName} (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
      workload.description,
      'public',
      [workload.appCategory]
    );
    if (accessToken && user?.role !== 'VIEWER') {
      try {
        await enterpriseOrgApi.saveOrgScenario(accessToken, {
          name: saved.name,
          description: saved.description,
          recommendedModel: saved.recommendedModel,
          deploymentModel: saved.deploymentModel,
          estimatedMonthlyInr: saved.estimatedMonthlyINR,
          workloadJson: JSON.stringify(saved.workload),
        });
        await loadOrgScenarios();
      } catch {
        // ignore
      }
    }
  };

  const copyShareUrl = (sc: SavedScenario) => {
    const token = encodeScenarioSharePayload(sc);
    const url = `${window.location.origin}/design/workload?share=${token}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(sc.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        section="Workspace · Scenario Library & Shareable URLs"
        title="Saved Architecture &amp; Simulation Scenarios"
        description="Save, edit, duplicate, delete, generate URL-encoded shareable links, and launch side-by-side comparisons."
        epistemic="deterministic"
        actions={
          <>
            <button
              onClick={() => navigate('/platform/simulate/compare')}
              className="cw-btn-secondary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Boxes className="w-3.5 h-3.5" /> Compare Two Scenarios
            </button>
            <button
              onClick={handleSaveCurrent}
              className="cw-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <BookmarkPlus className="w-3.5 h-3.5" /> Snapshot Current Active State
            </button>
          </>
        }
      />

      {orgDbScenarios.length > 0 && (
        <div className="cw-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold font-display text-[#0A2540]">
              <Database className="w-4 h-4 text-[#2459C9]" />
              Database-Persisted &amp; Transferred Organization Scenarios ({orgDbScenarios.length})
            </div>
            <StatusPill status="Synced with SQL Backend" tone="emerald" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {orgDbScenarios.map((dbSc) => (
              <div
                key={dbSc.id}
                className="cw-surface-subtle p-4 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#0A2540]">{dbSc.name}</div>
                    <div className="text-[11px] text-[#5C6B80]">{dbSc.description}</div>
                  </div>
                  <span className="font-mono font-semibold text-[#2459C9] shrink-0">
                    {formatINR(dbSc.estimatedMonthlyInr)}/mo
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    onClick={async () => {
                      if (!accessToken) return;
                      const res = await enterpriseOrgApi.shareOrgScenario(accessToken, dbSc.id);
                      const url = `${window.location.origin}/share/${res.shareToken}`;
                      navigator.clipboard?.writeText(url);
                      setCopiedId(dbSc.id);
                      await loadOrgScenarios();
                      setTimeout(() => setCopiedId(null), 2500);
                    }}
                    className="cw-btn-secondary px-3 py-1 font-semibold inline-flex items-center gap-1"
                  >
                    {copiedId === dbSc.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" /> Copied Link!
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3 h-3 text-[#2459C9]" /> Revocable Share Link
                      </>
                    )}
                  </button>
                  {dbSc.shareToken && !dbSc.shareRevoked && (
                    <button
                      onClick={async () => {
                        if (!accessToken) return;
                        await enterpriseOrgApi.revokeOrgScenario(accessToken, dbSc.id);
                        await loadOrgScenarios();
                      }}
                      className="px-3 py-1 rounded-full border border-amber-200 bg-amber-50 text-amber-800 font-semibold inline-flex items-center gap-1"
                    >
                      <Link2Off className="w-3 h-3" /> Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {scenarios.map((sc, idx) => (
          <div key={sc.id} className="cw-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusPill status={sc.recommendedModel} tone="indigo" />
                  <StatusPill status={sc.deploymentModel} tone="slate" />
                </div>
                <button
                  onClick={() =>
                    updateScenarioMeta(sc.id, {
                      visibility: sc.visibility === 'public' ? 'private' : 'public',
                    })
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    sc.visibility === 'public'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-[#EEF2F7] text-[#425466] border-[#E3E8EE]'
                  }`}
                  title="Click to toggle Public / Private share state"
                >
                  {sc.visibility === 'public' ? (
                    <>
                      <Globe className="w-3 h-3" /> Public Shareable
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" /> Private
                    </>
                  )}
                </button>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#0A2540]">{sc.name}</h2>
                <p className="text-xs text-[#425466] mt-0.5 line-clamp-2">{sc.description}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs cw-surface-subtle p-3 font-mono">
                <div>
                  <span className="text-[10px] font-sans text-[#5C6B80] block">Monthly Cost</span>
                  <strong className="text-[#0A2540]">{formatINR(sc.estimatedMonthlyINR)}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-sans text-[#5C6B80] block">Users / Peak</span>
                  <strong>
                    {sc.workload.expectedUsers.toLocaleString('en-IN')} / {sc.workload.peakRps} RPS
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] font-sans text-[#5C6B80] block">SLA Breaches</span>
                  <strong
                    className={
                      sc.autoscalingSummary.slaBreachHours === 0
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }
                  >
                    {sc.autoscalingSummary.slaBreachHours}h lag
                  </strong>
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => {
                    loadScenarioIntoWorkspace(sc);
                    navigate('/platform/design/workload');
                  }}
                  className="cw-btn-primary px-3 py-1.5 rounded-lg font-semibold"
                >
                  Load into Designer
                </button>

                {sc.visibility === 'public' && (
                  <button
                    onClick={() => copyShareUrl(sc)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#CFE8FF] bg-[#EAF4FF] text-[#0A2540] font-semibold inline-flex items-center gap-1"
                  >
                    {copiedId === sc.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> URL Copied!
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5" /> Share URL
                      </>
                    )}
                  </button>
                )}

                {scenarios.length >= 2 && (
                  <button
                    onClick={() => {
                      const other = scenarios[(idx + 1) % scenarios.length];
                      setComparisonScenarios(sc.id, other.id);
                      navigate('/platform/simulate/compare');
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E3E8EE] bg-white text-[#425466] hover:bg-[#F6F9FC]"
                  >
                    Compare
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setEditing(sc);
                    setEditName(sc.name);
                    setEditDesc(sc.description);
                    setEditVis(sc.visibility);
                  }}
                  className="p-1.5 rounded-lg hover:bg-[#EEF2F7] text-[#425466]"
                  title="Edit Scenario"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => duplicateScenario(sc.id)}
                  className="p-1.5 rounded-lg hover:bg-[#EEF2F7] text-[#425466]"
                  title="Duplicate Scenario"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                {scenarios.length > 1 && (
                  <button
                    onClick={() => deleteScenario(sc.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
                    title="Delete Scenario"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2540]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <div className="cw-card max-w-md w-full p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[#0A2540]">Edit Scenario Metadata</h3>
            <div>
              <label className="block font-semibold mb-1">Scenario Name</label>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Description</label>
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Visibility</label>
              <select
                value={editVis}
                onChange={(e) => setEditVis(e.target.value as 'public' | 'private')}
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white"
              >
                <option value="public">Public (Shareable URL Active)</option>
                <option value="private">Private (Workspace Only)</option>
              </select>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setEditing(null)}
                className="px-3 py-1.5 rounded-lg border border-[#E3E8EE]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  updateScenarioMeta(editing.id, {
                    name: editName.trim() || editing.name,
                    description: editDesc,
                    visibility: editVis,
                  });
                  setEditing(null);
                }}
                className="cw-btn-primary px-3.5 py-1.5 rounded-lg font-semibold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
