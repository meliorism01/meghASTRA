import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import { APPLICATION_TEMPLATES } from '@/constants/rateCard';
import { TrafficCurveEditor } from '@/components/charts/TrafficCurveEditor';
import {
  EpistemicBadge,
  PageHeader,
  StatusPill,
} from '@/components/common/UIPrimitives';
import {
  ApiRequestError,
  submitBackendEstimate,
} from '@/services/api/cloudwiseApi';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { ApplicationTemplateId, EstimateApiResponse } from '@/types/infrastructure';
import {
  calculateCostComparison,
  determineArchitectureModels,
  formatINR,
} from '@/utils/calculations';

export function WorkloadIntelligencePage() {
  const navigate = useNavigate();
  const {
    workload,
    updateWorkload,
    applyApplicationTemplate,
    setHourlyTrafficValue,
    setHourlyTrafficCurve,
    saveCurrentScenario,
  } = useCloudWiseStore();

  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [apiState, setApiState] = useState<{
    status: 'idle' | 'loading' | 'success' | 'error';
    latencyMs?: number;
    endpoint?: string;
    data?: EstimateApiResponse;
    errorKind?: string;
    errorMessage?: string;
  }>({ status: 'idle' });

  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [scenarioName, setScenarioName] = useState('');
  const [scenarioVisibility, setScenarioVisibility] = useState<'public' | 'private'>('public');
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const models = useMemo(() => determineArchitectureModels(workload), [workload]);
  const costs = useMemo(() => calculateCostComparison(workload), [workload]);
  const recOption = costs.find((c) => c.recommended) ?? costs[0];

  const handleValidateAndProceed = (targetPath: string) => {
    if (!workload.appName.trim()) {
      setValidationMsg('Application name cannot be empty.');
      return;
    }
    if (workload.expectedUsers < 1 || workload.concurrentUsers < 1) {
      setValidationMsg('Expected users and concurrent users must both be at least 1.');
      return;
    }
    if (workload.concurrentUsers > workload.expectedUsers) {
      setValidationMsg('Concurrent users should not exceed total expected users.');
      return;
    }
    setValidationMsg(null);
    navigate(targetPath);
  };

  const handleBackendEstimate = async () => {
    setApiState({ status: 'loading' });
    try {
      const res = await submitBackendEstimate(workload);
      setApiState({
        status: 'success',
        latencyMs: res.latencyMs,
        endpoint: res.endpoint,
        data: res.response,
      });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setApiState({
          status: 'error',
          errorKind: err.kind.toUpperCase(),
          errorMessage: err.message,
        });
      } else {
        setApiState({
          status: 'error',
          errorKind: 'UNKNOWN',
          errorMessage: err instanceof Error ? err.message : 'Unexpected request failure',
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Design · Step 1"
        title="Workload Intelligence &amp; Traffic Modeling"
        description="Define user concurrency, storage, compliance, OS governance, and 24-hour request dynamics to synthesize optimal cloud architectures."
        epistemic="deterministic"
        actions={
          <>
            <button
              onClick={() => {
                setScenarioName(`${workload.appName} — Snapshot`);
                setSaveModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E3E8EE] bg-white hover:bg-[#EEF2F7] text-[#0A2540] inline-flex items-center gap-1.5"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-[#2459C9]" /> Save Scenario
            </button>
            <button
              onClick={() => handleValidateAndProceed('/platform/design/architecture')}
              className="cw-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
            >
              Open Architecture Designer <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        }
      />

      {savedToast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 flex items-center justify-between">
          <span>{savedToast}</span>
          <button
            onClick={() => navigate('/platform/workspace/scenarios')}
            className="font-bold underline"
          >
            Open Scenario Library →
          </button>
        </div>
      )}

      {/* 7 Application Templates */}
      <div className="cw-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-bold text-[#0A2540]">
              Application Archetype Templates (7 Presets)
            </h2>
            <p className="text-xs text-[#5C6B80]">
              Select a domain preset to pre-populate realistic traffic curves, storage, and SLA constraints
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
          {(Object.keys(APPLICATION_TEMPLATES) as ApplicationTemplateId[]).map((tplKey) => {
            const tpl = APPLICATION_TEMPLATES[tplKey];
            const active = workload.templateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyApplicationTemplate(tpl.id)}
                className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between ${
                  active
                    ? 'border-[#3B82F6] bg-[#EAF4FF]/80 shadow-xs'
                    : 'border-[#E3E8EE] bg-[#FAFBFD] hover:border-[#9CC5FF] hover:bg-white'
                }`}
              >
                <div>
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white border border-[#E3E8EE] text-[#2459C9] mb-1.5">
                    {tpl.badge}
                  </span>
                  <div className="text-xs font-bold text-[#0A2540] leading-snug">{tpl.name}</div>
                  <p className="text-[11px] text-[#5C6B80] mt-1 line-clamp-2">{tpl.summary}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {validationMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationMsg}</span>
        </div>
      )}

      {/* Workload Form + Live Synthesis Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="cw-card p-5 xl:col-span-2 space-y-5">
          <h2 className="text-base font-bold text-[#0A2540] border-b border-[#EEF2F7] pb-2.5">
            Workload Specification Parameters
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">1. Application Name *</label>
              <input
                value={workload.appName}
                onChange={(e) => updateWorkload({ appName: e.target.value }, false)}
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">2. Application Type</label>
              <select
                value={workload.appType}
                onChange={(e) =>
                  updateWorkload({ appType: e.target.value as typeof workload.appType })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white outline-none focus:border-[#3B82F6]"
              >
                <option>Web Application</option>
                <option>Mobile + API Backend</option>
                <option>Enterprise Portal</option>
                <option>Microservices Platform</option>
                <option>AI/ML Inference Service</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-[#0A2540] mb-1">
                3. Application Description
              </label>
              <textarea
                rows={2}
                value={workload.description}
                onChange={(e) => updateWorkload({ description: e.target.value }, false)}
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                4. Expected Total Monthly Users
              </label>
              <input
                type="number"
                min={1}
                value={workload.expectedUsers}
                onChange={(e) =>
                  updateWorkload({ expectedUsers: Math.max(1, Number(e.target.value)) })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                5. Peak Concurrent Users
              </label>
              <input
                type="number"
                min={1}
                value={workload.concurrentUsers}
                onChange={(e) =>
                  updateWorkload({ concurrentUsers: Math.max(1, Number(e.target.value)) })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                6. Expected Peak Requests / Sec (RPS)
              </label>
              <input
                type="number"
                min={1}
                value={workload.peakRps}
                onChange={(e) => {
                  const newPeak = Math.max(1, Number(e.target.value));
                  const currentMax = Math.max(...workload.hourlyTrafficRps, 1);
                  const ratio = newPeak / currentMax;
                  const scaledCurve = workload.hourlyTrafficRps.map((v) =>
                    Math.max(1, Math.round(v * ratio))
                  );
                  updateWorkload({ peakRps: newPeak, hourlyTrafficRps: scaledCurve }, true);
                }}
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                7. Application Category
              </label>
              <select
                value={workload.appCategory}
                onChange={(e) =>
                  updateWorkload({ appCategory: e.target.value as typeof workload.appCategory })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white outline-none focus:border-[#3B82F6]"
              >
                <option>Education</option>
                <option>Logistics &amp; Commerce</option>
                <option>Retail E-Commerce</option>
                <option>B2B SaaS</option>
                <option>Media &amp; Publishing</option>
                <option>AI / Data Intensive</option>
                <option>General</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                8. Storage Requirement (GB) · ₹2/GB/mo
              </label>
              <input
                type="number"
                min={1}
                value={workload.storageGB}
                onChange={(e) =>
                  updateWorkload({ storageGB: Math.max(1, Number(e.target.value)) })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                9. Monthly Data Transfer (GB) · ₹5/GB
              </label>
              <input
                type="number"
                min={1}
                value={workload.monthlyDataTransferGB}
                onChange={(e) =>
                  updateWorkload({
                    monthlyDataTransferGB: Math.max(1, Number(e.target.value)),
                  })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                12. Monthly Budget Constraint (INR)
              </label>
              <input
                type="number"
                min={1000}
                step={1000}
                value={workload.monthlyBudgetINR}
                onChange={(e) =>
                  updateWorkload({ monthlyBudgetINR: Math.max(1000, Number(e.target.value)) }, false)
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                13. Availability Target (SLA)
              </label>
              <select
                value={workload.availabilityTargetPct}
                onChange={(e) =>
                  updateWorkload({ availabilityTargetPct: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white outline-none focus:border-[#3B82F6]"
              >
                <option value={99.0}>99.0% (Standard · Single AZ)</option>
                <option value={99.9}>99.9% (Business Critical · Load Balanced)</option>
                <option value={99.95}>99.95% (High Availability · Multi-AZ)</option>
                <option value={99.99}>99.99% (Mission Critical · Active-Active)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                14. Max p95 Response Latency Target (ms)
              </label>
              <input
                type="number"
                min={20}
                max={2000}
                value={workload.maxLatencyMs}
                onChange={(e) =>
                  updateWorkload({ maxLatencyMs: Math.max(20, Number(e.target.value)) }, false)
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                Preferred Sovereign / Cloud Region
              </label>
              <select
                value={workload.dataResidencyRegion}
                onChange={(e) => updateWorkload({ dataResidencyRegion: e.target.value })}
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white outline-none focus:border-[#3B82F6]"
              >
                <option>ap-south-1 (Mumbai)</option>
                <option>ap-south-2 (Hyderabad)</option>
                <option>us-east-1 (N. Virginia)</option>
                <option>eu-central-1 (Frankfurt)</option>
                <option>ap-southeast-1 (Singapore)</option>
              </select>
            </div>
          </div>

          {/* Governance Switches (#10 OS Control & #11 Data Residency) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <label className="cw-surface-subtle p-3 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={workload.osControlRequired}
                onChange={(e) => updateWorkload({ osControlRequired: e.target.checked })}
                className="mt-0.5 accent-[#2459C9]"
              />
              <div>
                <div className="text-xs font-bold text-[#0A2540]">
                  10. Host Operating System &amp; Kernel Control Required
                </div>
                <p className="text-[11px] text-[#5C6B80]">
                  Requires root SSH, custom kernel drivers, or GPU daemon control (favors IaaS over PaaS/SaaS).
                </p>
              </div>
            </label>

            <label className="cw-surface-subtle p-3 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={workload.strictDataResidency}
                onChange={(e) => updateWorkload({ strictDataResidency: e.target.checked })}
                className="mt-0.5 accent-[#2459C9]"
              />
              <div>
                <div className="text-xs font-bold text-[#0A2540]">
                  11. Strict Sovereign Data Residency Compliance
                </div>
                <p className="text-[11px] text-[#5C6B80]">
                  Mandates in-country PII storage &amp; audit boundaries (influences Community/Hybrid/Private cloud).
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Instant Deterministic Synthesis + Backend POST /api/estimate Integration */}
        <div className="space-y-4">
          <div className="cw-card p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2459C9] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Live Synthesis
              </span>
              <EpistemicBadge source="deterministic" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="cw-surface-subtle p-3">
                <div className="text-[10px] uppercase font-semibold text-[#5C6B80]">
                  Service Model
                </div>
                <div className="text-lg font-bold font-display text-[#0A2540] mt-0.5">
                  {models.serviceModel}
                </div>
              </div>
              <div className="cw-surface-subtle p-3">
                <div className="text-[10px] uppercase font-semibold text-[#5C6B80]">
                  Deployment Model
                </div>
                <div className="text-sm font-bold font-display text-[#0A2540] mt-1">
                  {models.deploymentModel}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#CFE8FF] bg-[#F6F9FC] p-3.5">
              <div className="text-[11px] text-[#425466]">
                Recommended Option ({recOption.label})
              </div>
              <div className="text-2xl font-bold font-display text-[#0A2540] mt-0.5">
                {formatINR(recOption.totalMonthlyINR)}
                <span className="text-xs font-normal text-[#5C6B80]"> / month</span>
              </div>
              <div className="text-[11px] text-[#425466] mt-1">{recOption.tierLabel}</div>
            </div>

            <ul className="space-y-1.5 text-[11px] text-[#425466]">
              {models.serviceRationale.map((r, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => handleValidateAndProceed('/platform/design/recommendations')}
                className="w-full py-2 rounded-lg text-xs font-semibold border border-[#CFE8FF] bg-[#EAF4FF] text-[#0A2540] hover:bg-[#E3E8EE]"
              >
                Inspect Full Explainable Recommendations →
              </button>
              <button
                onClick={() => handleValidateAndProceed('/platform/finops/overview')}
                className="w-full py-2 rounded-lg text-xs font-semibold border border-[#E3E8EE] bg-white text-[#425466] hover:bg-[#F6F9FC]"
              >
                Compare All 5 ABES Rate-Card Options →
              </button>
            </div>
          </div>

          {/* Mandatory Backend API Integration: POST /api/estimate */}
          <div className="cw-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0A2540]">
                  Spring Boot Backend Estimate API
                </h3>
                <p className="text-[11px] text-[#5C6B80] font-mono">POST /api/estimate</p>
              </div>
              <StatusPill
                status={
                  apiState.status === 'success'
                    ? '200 OK'
                    : apiState.status === 'error'
                    ? apiState.errorKind || 'ERROR'
                    : 'Ready'
                }
                tone={
                  apiState.status === 'success'
                    ? 'emerald'
                    : apiState.status === 'error'
                    ? 'amber'
                    : 'slate'
                }
              />
            </div>

            <p className="text-[11px] text-[#425466] leading-relaxed">
              Dispatches this workload configuration to the configured Java 21 Spring Boot backend. Never substitutes fake API responses if the backend is offline.
            </p>

            <button
              type="button"
              onClick={handleBackendEstimate}
              disabled={apiState.status === 'loading'}
              className="w-full cw-btn-primary py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {apiState.status === 'loading' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Calling POST /api/estimate...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" /> Request Backend Estimate
                </>
              )}
            </button>

            {apiState.status === 'success' && apiState.data && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-3 text-[11px] text-emerald-950 space-y-1">
                <div className="font-bold">
                  Verified Response ({apiState.latencyMs}ms · {apiState.endpoint})
                </div>
                <pre className="font-mono text-[10px] overflow-x-auto bg-white/80 p-2 rounded border border-emerald-200 max-h-40">
                  {JSON.stringify(apiState.data, null, 2)}
                </pre>
              </div>
            )}

            {apiState.status === 'error' && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-950 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
                  Backend API {apiState.errorKind} Notice
                </div>
                <p>{apiState.errorMessage}</p>
                <p className="text-[10px] text-amber-800">
                  Local deterministic calculations above remain active and unaffected. Configure <code>VITE_API_BASE_URL</code> in Settings when your Spring Boot server is running.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Editable 24-Hour Traffic Curve */}
      <TrafficCurveEditor
        hourlyRps={workload.hourlyTrafficRps}
        onChangeHour={setHourlyTrafficValue}
        onChangeCurve={setHourlyTrafficCurve}
      />

      {/* Save Scenario Modal */}
      {saveModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2540]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSaveModalOpen(false)}
        >
          <div className="cw-card max-w-md w-full p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[#0A2540] mb-1">Save Scenario Snapshot</h3>
            <p className="text-xs text-[#5C6B80] mb-4">
              Preserves workload inputs, 24-hour curve, architecture topology, cost breakdown, and autoscaling metrics.
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Scenario Title</label>
                <input
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg outline-none focus:border-[#3B82F6]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Sharing Visibility</label>
                <select
                  value={scenarioVisibility}
                  onChange={(e) => setScenarioVisibility(e.target.value as 'public' | 'private')}
                  className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white"
                >
                  <option value="public">Public (Shareable URL Enabled)</option>
                  <option value="private">Private (Workspace Scoped)</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setSaveModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs border border-[#E3E8EE]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!scenarioName.trim()) return;
                  const created = saveCurrentScenario(
                    scenarioName.trim(),
                    workload.description,
                    scenarioVisibility,
                    [models.serviceModel, models.deploymentModel]
                  );
                  setSaveModalOpen(false);
                  setSavedToast(`Saved scenario "${created.name}" (${created.visibility}).`);
                }}
                className="cw-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold"
              >
                Save Scenario
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
