import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Layers, Shield, Sparkles } from 'lucide-react';
import { APPLICATION_TEMPLATES } from '@/constants/rateCard';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { ApplicationTemplateId } from '@/types/infrastructure';
import { calculateCostComparison, determineArchitectureModels, formatINR } from '@/utils/calculations';

const BLUEPRINTS: Array<{
  templateId: ApplicationTemplateId;
  version: string;
  architecturePattern: string;
  highlights: string[];
}> = [
  {
    templateId: 'college-erp',
    version: 'v2.1.0',
    architecturePattern: 'Sovereign Community Cloud · Managed PaaS + Multi-AZ PostgreSQL',
    highlights: ['Edge PDF scorecard caching', 'Morning 08:00 pre-warm cron', 'Indian data residency compliance'],
  },
  {
    templateId: 'food-delivery',
    version: 'v1.9.4',
    architecturePattern: 'Elastic Public Cloud · Autoscaled IaaS + Redis Geo-Index',
    highlights: ['Dual lunch/dinner peak autoscaler', 'Low-latency WebSocket ALB', 'Reserved baseline + On-Demand burst'],
  },
  {
    templateId: 'ecommerce',
    version: 'v3.0.2',
    architecturePattern: '99.99% HA Multi-AZ Storefront · Edge CDN + Read Replicas',
    highlights: ['88% static CDN offload', 'WAF bot rate-limiting', '4× flash sale headroom'],
  },
  {
    templateId: 'ai-ml',
    version: 'v1.4.0',
    architecturePattern: 'Hybrid Sovereign AI Gateway · Custom OS Kernel + Vector Store',
    highlights: ['Dedicated GPU/SIMD workers', 'Canary VRAM safety gate', 'Nightly batch queue isolation'],
  },
  {
    templateId: 'saas-app',
    version: 'v2.0.1',
    architecturePattern: 'Multi-Tenant B2B SaaS · Row-Level Security + Steady Reserved Pool',
    highlights: ['Strict tenant RLS boundary', 'High Reserved IaaS discount capture', 'Zero-downtime blue/green CI'],
  },
  {
    templateId: 'cms',
    version: 'v1.6.0',
    architecturePattern: 'Global Edge-First Media CMS · Origin Shield + Object Storage',
    highlights: ['Minimal origin compute footprint', 'Immutable S3/Object versioning', 'Automated Brotli compression'],
  },
];

export function ArchitectureExplorerPage() {
  const navigate = useNavigate();
  const { applyApplicationTemplate } = useCloudWiseStore();

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Design · Reference Catalog"
        title="Validated Cloud Architecture Explorer"
        description="Explore versioned MEGHASTRA reference topologies with pre-calculated ABES rate-card costs. Load any blueprint directly into the active designer."
        epistemic="deterministic"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {BLUEPRINTS.map((bp) => {
          const tpl = APPLICATION_TEMPLATES[bp.templateId];
          const models = determineArchitectureModels(tpl.workload);
          const costs = calculateCostComparison(tpl.workload);
          const recCost = costs.find((c) => c.recommended) ?? costs[0];

          return (
            <div
              key={bp.templateId}
              className="cw-card cw-card-interactive p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <StatusPill status={models.serviceModel} tone="indigo" />
                  <span className="text-[11px] font-mono text-[#5C6B80]">{bp.version}</span>
                </div>
                <h2 className="text-base font-bold text-[#0A2540]">{tpl.name}</h2>
                <p className="text-xs font-semibold text-[#2459C9] mt-0.5">
                  {bp.architecturePattern}
                </p>
                <p className="text-xs text-[#425466] mt-2 leading-relaxed">{tpl.summary}</p>

                <div className="mt-3 pt-3 border-t border-[#EEF2F7] space-y-1.5">
                  {bp.highlights.map((h, i) => (
                    <div key={i} className="text-[11px] text-[#0A2540] flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-[#3B82F6] shrink-0" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E3E8EE] flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase text-[#5C6B80] font-semibold">
                    Baseline Estimate
                  </div>
                  <div className="text-base font-bold font-display text-[#0A2540]">
                    {formatINR(recCost.totalMonthlyINR)}/mo
                  </div>
                </div>
                <button
                  onClick={() => {
                    applyApplicationTemplate(bp.templateId);
                    navigate('/platform/design/architecture');
                  }}
                  className="cw-btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                >
                  Load Blueprint <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="cw-card p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#425466]">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#2459C9]" />
          <span>
            All blueprints compile into the shared Central Infrastructure Resource Model for simulation and FinOps auditing.
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[#2459C9] font-semibold">
          <Shield className="w-3.5 h-3.5" /> Schema Version v1.2
        </div>
      </div>
    </div>
  );
}
