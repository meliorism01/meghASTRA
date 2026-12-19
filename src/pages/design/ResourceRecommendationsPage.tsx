import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  HardDrive,
  Scale,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import {
  buildArchitectureRecommendation,
  calculateCostComparison,
  formatINR,
  runAutoscalingSimulation,
} from '@/utils/calculations';

export function ResourceRecommendationsPage() {
  const navigate = useNavigate();
  const { workload, architecture, updateArchitectureMeta } = useCloudWiseStore();

  const costOptions = useMemo(() => calculateCostComparison(workload), [workload]);
  const autoscalingSim = useMemo(
    () => runAutoscalingSimulation(workload.hourlyTrafficRps, architecture.autoscaling),
    [workload.hourlyTrafficRps, architecture.autoscaling]
  );
  const rec = useMemo(
    () => buildArchitectureRecommendation(workload, costOptions, autoscalingSim),
    [workload, costOptions, autoscalingSim]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Design · Explainable Recommendation Engine"
        title={`Recommended Architecture for ${workload.appName}`}
        description="Deterministic architectural synthesis evaluating OS governance, user concurrency, sovereign residency, SLA targets, and ABES rate-card economics."
        epistemic="deterministic"
        actions={
          <>
            <button
              onClick={() => {
                updateArchitectureMeta({
                  serviceModel: rec.recommendedServiceModel,
                  deploymentModel: rec.recommendedDeploymentModel,
                });
                navigate('/platform/design/architecture');
              }}
              className="cw-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
            >
              Apply to Architecture Graph <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        }
      />

      {/* Top Primary Verdict Banner */}
      <div className="cw-card p-6 bg-gradient-to-br from-white via-[#FAFBFD] to-[#EAF4FF]">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-center">
          <div className="lg:col-span-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={`Service: ${rec.recommendedServiceModel}`} tone="indigo" />
              <StatusPill status={`Deployment: ${rec.recommendedDeploymentModel}`} tone="emerald" />
              <span className="text-xs font-mono text-[#2459C9]">
                Rule Engine Confidence: {rec.confidencePct}%
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#0A2540]">
              {rec.recommendedDeploymentModel} · {rec.recommendedServiceModel} Architecture ({rec.recommendedComputeSummary})
            </h2>
            <p className="text-xs text-[#425466] leading-relaxed">
              Selected deterministically for {workload.expectedUsers.toLocaleString('en-IN')} expected users,{' '}
              {workload.peakRps} peak RPS, {workload.availabilityTargetPct}% target availability, and{' '}
              {workload.osControlRequired ? 'mandatory host OS control' : 'managed runtime velocity'}.
            </p>
          </div>
          <div className="rounded-xl bg-white border border-[#CFE8FF] p-4 text-right">
            <div className="text-[11px] font-semibold uppercase text-[#5C6B80]">
              Estimated Monthly Cost
            </div>
            <div className="text-2xl font-bold font-display text-[#0A2540] mt-1">
              {formatINR(rec.estimatedMonthlyCostINR)}
            </div>
            <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
              Budget: {formatINR(workload.monthlyBudgetINR)}/mo
            </div>
          </div>
        </div>
      </div>

      {/* Component-by-Component Specifications */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="cw-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0A2540]">
            <Cpu className="w-4 h-4 text-[#2459C9]" /> Compute &amp; Runtime Specification
          </div>
          <p className="text-xs font-semibold text-[#0A2540]">{rec.recommendedComputeSummary}</p>
          <ul className="space-y-1.5 text-xs text-[#425466]">
            {rec.serviceModelRationale.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="cw-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0A2540]">
            <Sparkles className="w-4 h-4 text-[#2459C9]" /> Cloud Deployment Strategy
          </div>
          <p className="text-xs font-semibold text-[#0A2540]">
            {rec.recommendedDeploymentModel} ({workload.dataResidencyRegion})
          </p>
          <ul className="space-y-1.5 text-xs text-[#425466]">
            {rec.deploymentModelRationale.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="cw-card p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0A2540]">
            <Database className="w-4 h-4 text-[#2459C9]" /> Database &amp; Persistence Tier
          </div>
          <p className="text-xs font-semibold text-[#0A2540]">{rec.recommendedDatabase}</p>
          <div className="flex items-center gap-2 text-sm font-bold text-[#0A2540] pt-2">
            <HardDrive className="w-4 h-4 text-[#2459C9]" /> Object &amp; Block Storage
          </div>
          <p className="text-xs text-[#425466]">{rec.recommendedStorage}</p>
        </div>

        <div className="cw-card p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0A2540]">
            <Scale className="w-4 h-4 text-[#2459C9]" /> Autoscaling &amp; Security Posture
          </div>
          <p className="text-xs text-[#0A2540] font-medium">{rec.scalingSummary}</p>
          <ul className="space-y-1 text-xs text-[#425466] pt-1">
            {rec.securityConsiderations.map((sec, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2459C9] shrink-0 mt-0.5" />
                <span>{sec}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Why Preferred Over Alternatives */}
      <div className="cw-card p-5">
        <h2 className="text-base font-bold text-[#0A2540] mb-1">
          Why This Architecture Is Preferred Over Alternatives
        </h2>
        <p className="text-xs text-[#5C6B80] mb-4">
          Transparent trade-off matrix against every non-selected service and infrastructure model
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {rec.whyPreferredOverAlternatives.map((alt, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#E3E8EE] bg-[#FAFBFD] p-4 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0A2540] flex items-center gap-1.5">
                  <XCircle className="w-3.5 h-3.5 text-rose-500" />
                  Alternative: {alt.alternative}
                </span>
                <span
                  className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                    alt.costDeltaINR > 0
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-[#EEF2F7] text-[#425466]'
                  }`}
                >
                  {alt.costDeltaINR >= 0
                    ? `+${formatINR(alt.costDeltaINR)}/mo`
                    : `${formatINR(alt.costDeltaINR)}/mo`}
                </span>
              </div>
              <p className="text-xs text-[#425466] leading-relaxed">{alt.reasonRejected}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
