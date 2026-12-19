import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Cpu, Gauge, RotateCcw } from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import { NoticeBanner, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

export function AiModelDeploymentPage() {
  const navigate = useNavigate();
  const { aiModels, queueRecommendationForApproval } = useCloudWiseStore();

  return (
    <div className="space-y-6">
      <PageHeader
        section="DevOps Intelligence · AI/ML Workload Observability"
        title="AI Model Deployment &amp; Inference Telemetry"
        description="Monitor external inference gateways across GPU/VRAM saturation, p95 token/embedding latency, failed inference rates, and canary version comparisons."
        epistemic="demo-telemetry"
      />

      <NoticeBanner title="External Model Runtime Scope" tone="info">
        MEGHASTRA observes telemetry and orchestrates deployment safety for externally hosted inference containers (e.g., FastAPI / vLLM / Triton on cloud GPUs). MEGHASTRA does not train or host foundation model weights directly.
      </NoticeBanner>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {aiModels.map((m) => (
          <div
            key={m.id}
            className={`cw-card p-5 flex flex-col justify-between gap-4 ${
              m.rollbackRecommended ? 'border-amber-300' : ''
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <StatusPill
                  status={m.environment.toUpperCase()}
                  tone={m.environment === 'canary' ? 'amber' : 'indigo'}
                />
                <StatusPill
                  status={`${m.availabilityPct}% Avail`}
                  tone={m.rollbackRecommended ? 'rose' : 'emerald'}
                />
              </div>

              <div>
                <h2 className="text-sm font-bold font-mono text-[#0A2540]">{m.modelName}</h2>
                <p className="text-[11px] text-[#5C6B80]">
                  Active: <strong>{m.version}</strong> (Prev: {m.previousVersion}) · {m.accelerator}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs cw-surface-subtle p-3 font-mono">
                <div>
                  <span className="text-[10px] font-sans text-[#5C6B80] block">GPU / CPU</span>
                  <strong>
                    {m.gpuUtilizationPct}% GPU · {m.cpuUtilizationPct}% CPU
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] font-sans text-[#5C6B80] block">Memory / VRAM</span>
                  <strong>
                    {m.memoryUsageGB} / {m.memoryTotalGB} GB
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] font-sans text-[#5C6B80] block">p95 Latency</span>
                  <strong>
                    {m.p95LatencyMs} ms (was {m.prevVersionLatencyMs}ms)
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] font-sans text-[#5C6B80] block">Throughput / Err</span>
                  <strong>
                    {m.throughputReqSec} req/s · {m.failedInferencePct}%
                  </strong>
                </div>
              </div>

              {m.rollbackRecommended && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-3 text-[11px] text-rose-900 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  <span>{m.rollbackReason}</span>
                </div>
              )}
            </div>

            {m.rollbackRecommended ? (
              <button
                onClick={() => {
                  queueRecommendationForApproval('rec-04');
                  navigate('/platform/operate/orchestration');
                }}
                className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Request Canary Rollback Approval
              </button>
            ) : (
              <div className="text-[11.5px] text-emerald-700 font-semibold flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" /> Inference SLA Within Guardrails
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="cw-card p-5 sm:p-6">
        <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-4 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-[#2459C9]" /> Model Version p95 Latency Comparison (Active vs Previous Stable ms)
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={aiModels} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid {...CHART_GRID_PROPS} />
              <XAxis dataKey="modelName" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} unit="ms" />
              <Tooltip content={<CloudWiseChartTooltip valueFormatter={(v) => `${v} ms`} />} />
              <Legend wrapperStyle={CHART_LEGEND_STYLE} />
              <Bar
                dataKey="prevVersionLatencyMs"
                name="Previous Stable Version (ms)"
                fill="#7DB8FF"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="p95LatencyMs"
                name="Active Deployed Version (ms)"
                fill="#2459C9"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
