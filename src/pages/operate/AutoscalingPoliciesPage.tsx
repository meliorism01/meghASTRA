import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CloudCog, Play, RotateCcw } from 'lucide-react';
import { INSTANCE_SPECS } from '@/constants/rateCard';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { InstanceSizeTier } from '@/types/infrastructure';

export function AutoscalingPoliciesPage() {
  const navigate = useNavigate();
  const {
    architecture,
    updateAutoscalingPolicy,
    resetAutoscalingToHackathonDefaults,
  } = useCloudWiseStore();

  const p = architecture.autoscaling;

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Operate · Elasticity Governance"
        title="Autoscaling Policy &amp; Pre-Warming Configuration"
        description="Configure target CPU/RPS thresholds, instance bounds, cooldown intervals, and scheduled pre-warming rules shared with the Autoscaling Simulator."
        epistemic="deterministic"
        actions={
          <>
            <button
              onClick={resetAutoscalingToHackathonDefaults}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E3E8EE] bg-white hover:bg-[#EEF2F7] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Hackathon Defaults
            </button>
            <button
              onClick={() => navigate('/platform/simulate/autoscaling')}
              className="cw-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> Test Policy in Simulator
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="cw-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
              <CloudCog className="w-4 h-4 text-[#2459C9]" /> Primary Horizontal Scaling Rule
            </h2>
            <StatusPill status={p.enabled ? 'Policy Enabled' : 'Fixed Capacity'} tone="emerald" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#425466] mb-1">Instance Tier</label>
              <select
                value={p.instanceTier}
                onChange={(e) =>
                  updateAutoscalingPolicy({ instanceTier: e.target.value as InstanceSizeTier })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white"
              >
                {(['small', 'medium', 'large'] as InstanceSizeTier[]).map((t) => (
                  <option key={t} value={t}>
                    {INSTANCE_SPECS[t].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#425466] mb-1">
                Target Utilization (%)
              </label>
              <input
                type="number"
                min={40}
                max={95}
                value={p.targetUtilizationPct}
                onChange={(e) =>
                  updateAutoscalingPolicy({ targetUtilizationPct: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#425466] mb-1">Minimum Instances</label>
              <input
                type="number"
                min={1}
                max={p.maxInstances}
                value={p.minInstances}
                onChange={(e) =>
                  updateAutoscalingPolicy({ minInstances: Math.max(1, Number(e.target.value)) })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#425466] mb-1">Maximum Instances</label>
              <input
                type="number"
                min={p.minInstances}
                max={64}
                value={p.maxInstances}
                onChange={(e) =>
                  updateAutoscalingPolicy({
                    maxInstances: Math.max(p.minInstances, Number(e.target.value)),
                  })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#425466] mb-1">
                Scale-Up Boot Delay (Hours)
              </label>
              <input
                type="number"
                min={0}
                max={3}
                value={p.scaleUpDelayHours}
                onChange={(e) =>
                  updateAutoscalingPolicy({
                    scaleUpDelayHours: Math.max(0, Number(e.target.value)),
                  })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#425466] mb-1">
                Scale-In Cooldown (Minutes)
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={p.cooldownMinutes}
                onChange={(e) =>
                  updateAutoscalingPolicy({ cooldownMinutes: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
              />
            </div>
          </div>
        </div>

        <div className="cw-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#0A2540]">
            Predictive Pre-Warming &amp; Flapping Protection
          </h2>
          <label className="cw-surface-subtle p-3.5 flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={p.predictivePrewarm}
              onChange={(e) => updateAutoscalingPolicy({ predictivePrewarm: e.target.checked })}
              className="mt-0.5 accent-[#2459C9]"
            />
            <div>
              <div className="font-bold text-[#0A2540]">
                Enable Scheduled Diurnal Pre-Warming (T-60m Before Morning Surge)
              </div>
              <p className="text-[11px] text-[#5C6B80] mt-0.5">
                Mitigates the 1-hour VM boot lag by launching warm capacity ahead of predictable daily surges.
              </p>
            </div>
          </label>

          <div className="cw-surface-subtle p-3.5 space-y-1.5 text-[11px] text-[#425466]">
            <div className="font-bold text-[#0A2540]">Policy Guardrail Summary</div>
            <p>• Scale-out formula: <code>ceil(RPS / (capacity × {(p.targetUtilizationPct / 100).toFixed(2)}))</code></p>
            <p>• Anti-flapping stabilization window: {p.cooldownMinutes} minutes before terminating idle instances.</p>
            <p>• Hard spend ceiling bounded at {p.maxInstances} instances.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
