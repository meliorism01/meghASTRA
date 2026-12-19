import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Boxes,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  CreditCard,
  Cpu,
  Database,
  Flame,
  Gauge,
  GitBranch,
  Globe,
  Layers,
  Lock,
  Network,
  Rocket,
  Scale,
  Server,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Workflow,
} from 'lucide-react';
import { OrbitalConvergenceBanner } from '@/components/common/OrbitalConvergenceBanner';
import { SoundFieldCanvas } from '@/components/common/SoundFieldCanvas';
import {
  EpistemicBadge,
  EyebrowPill,
  SectionRule,
  StatusPill,
  WaveformGlyph,
} from '@/components/common/UIPrimitives';
import { TemplateBackground } from '@/components/layout/TemplateBackground';
import { ABES_RATE_CARD, APPLICATION_TEMPLATES } from '@/constants/rateCard';
import { useAuthStore } from '@/store/useAuthStore';
import { ApplicationTemplateId } from '@/types/infrastructure';
import {
  calculateCostComparison,
  determineArchitectureModels,
  formatINR,
  runAutoscalingSimulation,
} from '@/utils/calculations';

const PREVIEW_PRESETS: Array<{ id: ApplicationTemplateId; label: string }> = [
  { id: 'college-erp', label: 'College ERP' },
  { id: 'food-delivery', label: 'Food Delivery' },
  { id: 'ecommerce', label: 'E-Commerce' },
  { id: 'saas-app', label: 'SaaS App' },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const [previewPreset, setPreviewPreset] = useState<ApplicationTemplateId>('college-erp');
  const [workflowStep, setWorkflowStep] = useState<number>(0);

  const previewWorkload = APPLICATION_TEMPLATES[previewPreset].workload;
  const previewCosts = useMemo(
    () => calculateCostComparison(previewWorkload),
    [previewWorkload]
  );
  const previewModels = useMemo(
    () => determineArchitectureModels(previewWorkload),
    [previewWorkload]
  );
  const previewSim = useMemo(
    () =>
      runAutoscalingSimulation(previewWorkload.hourlyTrafficRps, {
        enabled: true,
        minInstances: 1,
        maxInstances: 16,
        targetUtilizationPct: 70,
        scaleUpDelayHours: 1,
        cooldownMinutes: 15,
        instanceTier: 'medium',
        predictivePrewarm: false,
      }),
    [previewWorkload.hourlyTrafficRps]
  );

  const recommendedPreviewOption =
    previewCosts.find((c) => c.recommended) ?? previewCosts[0];
  const maxBarCost = Math.max(
    1,
    ...previewCosts.filter((c) => c.id !== 'saas').map((c) => c.totalMonthlyINR)
  );

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen text-[#0A2540]">
      <TemplateBackground />

      {/* Sticky Floating Pill Navigation Bar (Undertone Reference Geometry) */}
      <div className="sticky top-0 z-40 pt-3.5 pb-2 px-4 sm:px-6 lg:px-8 pointer-events-none">
        <header className="pointer-events-auto max-w-[1280px] mx-auto h-[56px] ut-nav-pill-light px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <WaveformGlyph colorClass="bg-[#0A2540]" size="md" />
            <span className="font-display font-semibold text-[16px] tracking-[-0.03em] text-[#0A2540]">
              meghastra
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-[#425466]">
            <button onClick={() => scrollToSection('capabilities')} className="hover:text-[#0A2540]">
              Capabilities
            </button>
            <button onClick={() => scrollToSection('cost-intelligence')} className="hover:text-[#0A2540]">
              Cost Intelligence
            </button>
            <button onClick={() => scrollToSection('simulation-engine')} className="hover:text-[#0A2540]">
              Simulators
            </button>
            <button onClick={() => scrollToSection('industries')} className="hover:text-[#0A2540]">
              Solutions
            </button>
            <button onClick={() => scrollToSection('security')} className="hover:text-[#0A2540]">
              Security &amp; RBAC
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => navigate('/calculator?mode=website')}
              className="hidden md:inline-flex cw-btn-secondary px-3.5 py-1.5 text-xs font-semibold items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-[#2459C9]" />
              Website Audit
            </button>
            <button
              onClick={() => navigate('/calculator')}
              className="hidden sm:inline-flex cw-btn-secondary px-4 py-1.5 text-xs font-semibold items-center gap-1.5"
            >
              <Calculator className="w-3.5 h-3.5 text-[#2459C9]" />
              Start Calculating
            </button>
            <button
              onClick={() =>
                navigate(isAuthenticated ? '/platform/overview/command-center' : '/auth/login')
              }
              className="cw-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {isAuthenticated ? `Open Workspace (${user?.fullName.split(' ')[0]})` : 'Login to Platform'}
            </button>
          </div>
        </header>
      </div>

      {/* Architectural 1px Framed Container */}
      <main className="relative z-10 px-4 sm:px-6 lg:px-8 pb-16">
        <div className="max-w-[1320px] mx-auto border-x border-[#E3E8EE] bg-white/95 px-4 sm:px-7 lg:px-10">
          {/* =================================================================
              SECTION 1: HERO + TWO PRIMARY PRODUCT ENTRY JOURNEYS
             ================================================================= */}
          <section id="hero" className="pt-2 pb-12">
            <div className="relative overflow-hidden -mx-4 sm:-mx-7 lg:-mx-10 -mt-[80px] pt-[112px] pb-24 px-5 sm:px-10 ut-hero-sky text-white">
              <div className="pointer-events-none absolute inset-0 ut-horizon-glow" />
              <SoundFieldCanvas
                clear={0.58}
                step={14}
                speed={0.8}
                sidesFrom={600}
                horizon
                className="absolute inset-0 w-full h-full"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(216,244,255,0) 0%, rgba(226,242,255,0.72) 58%, rgba(255,255,255,0.99) 100%)',
                }}
              />

              <div className="relative z-10 max-w-3xl mx-auto text-center space-y-4">
                <div className="flex justify-center">
                  <EyebrowPill
                    variant="dark"
                    label="MEGHASTRA · Intelligent Cloud Design, Simulation & Enterprise Orchestration"
                  />
                </div>
                <h1 className="text-[30px] sm:text-[56px] font-semibold font-display !text-white tracking-[-0.035em] leading-[1.06]">
                  One cloud intelligence engine.
                  <br />
                  <span className="font-serif-italic font-normal pr-2.5 text-[#E8F6FF]">
                    Two distinct
                  </span>
                  ways to begin.
                </h1>
                <p className="text-sm sm:text-[15.5px] text-[#DCEEFF]/92 max-w-2xl mx-auto leading-relaxed">
                  Evaluate workloads, compare 8 cloud &amp; on-premise models, and run 5 deterministic simulators immediately with zero signup—or sign in to your organization’s full MEGHASTRA cloud control plane.
                </p>
              </div>
            </div>

            {/* DUAL-ENTRY SPLIT STAGE — THE MOST PROMINENT FUNCTIONAL ELEMENT */}
            <div className="relative z-20 -mt-14 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* =============================================================
                  OPTION 1 (LEFT PANEL): MEGHASTRA PLATFORM (Enterprise Workspace)
                 ============================================================= */}
              <div className="ut-obsidian-card rounded-[26px] p-6 sm:p-8 flex flex-col justify-between gap-6 border border-[#23325B] shadow-[0_24px_60px_-16px_rgba(3,10,31,0.45)] relative overflow-hidden">
                <div
                  className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-35"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(36,89,201,0.65) 0%, rgba(36,89,201,0) 70%)',
                  }}
                />

                <div className="relative z-10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#152857] border border-[#5AD1FF]/35 text-[11px] font-mono font-semibold text-[#9CC7FF]">
                      <Building2 className="w-3.5 h-3.5 text-[#5AD1FF]" />
                      JOURNEY B · AUTHENTICATED ENTERPRISE SUITE
                    </span>
                    <span className="text-[11px] font-mono text-[#8FA8CC]">
                      7-Role RBAC · Multi-Tenant
                    </span>
                  </div>

                  <div>
                    <h2 className="text-2xl sm:text-[28px] font-semibold font-display !text-white tracking-[-0.03em]">
                      Enter MEGHASTRA Platform
                    </h2>
                    <p className="text-xs sm:text-sm text-[#C8D8F0] mt-2 leading-relaxed">
                      For teams and businesses ready to manage, design, deploy and optimize their cloud infrastructure through one intelligent platform.
                    </p>
                  </div>

                  {/* Live Product Visualization: Connected Architecture & Orchestration Telemetry */}
                  <div className="rounded-2xl bg-[#0D152C] border border-white/[0.10] p-4 space-y-3.5">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#7DB8FF] flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]" />
                        LIVE TOPOLOGY &amp; ORCHESTRATION PIPELINE
                      </span>
                      <span className="text-[#8FA8CC]">OpenTofu + FinOps + CI/CD</span>
                    </div>

                    {/* Connected Resource Nodes Mini-Graph */}
                    <div className="grid grid-cols-4 gap-2 text-[10.5px]">
                      {[
                        { icon: <Globe className="w-3.5 h-3.5 text-[#5AD1FF]" />, name: 'WAF + CDN', meta: 'TLS 1.3' },
                        { icon: <Network className="w-3.5 h-3.5 text-[#7DB8FF]" />, name: 'Ingress ALB', meta: 'Multi-AZ' },
                        { icon: <Cpu className="w-3.5 h-3.5 text-[#10B981]" />, name: 'App Cluster', meta: 'Autoscaled' },
                        { icon: <Database className="w-3.5 h-3.5 text-[#FBBF24]" />, name: 'Postgres HA', meta: 'PITR Sync' },
                      ].map((node, i) => (
                        <div
                          key={node.name}
                          className="relative rounded-xl bg-[#131F40] border border-[#2B4278] p-2.5 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between">
                            {node.icon}
                            <span className="text-[9px] font-mono text-[#8FA8CC]">0{i + 1}</span>
                          </div>
                          <div className="font-semibold text-white truncate">{node.name}</div>
                          <div className="text-[9.5px] font-mono text-[#9CC7FF]">{node.meta}</div>
                        </div>
                      ))}
                    </div>

                    {/* Orchestration & Monitoring Status Strip */}
                    <div className="pt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono text-[#C8D8F0]">
                      <span>Monitor → Validate Policy → Approve → Execute</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 text-[#6EE7B7]">
                        ABES Demo Org Ready
                      </span>
                    </div>
                  </div>

                  {/* Module Coverage Pills */}
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {[
                      'Full React Flow Designer',
                      'Cloud Provisioning & IaC',
                      'Approval Center',
                      'Live Observability',
                      'FinOps Budgets & Anomalies',
                      'CI/CD & AI Copilot',
                      'Organization & ERP Depts',
                    ].map((cap) => (
                      <span
                        key={cap}
                        className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.10] text-[#DCE8FA]"
                      >
                        {cap}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 pt-3 border-t border-white/10 space-y-2.5">
                  <button
                    onClick={() =>
                      navigate(
                        isAuthenticated ? '/platform/overview/command-center' : '/auth/login'
                      )
                    }
                    className="w-full py-3.5 px-6 rounded-full bg-white hover:bg-[#EAF4FF] text-[#0A2540] font-semibold text-sm shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <span>
                      {isAuthenticated ? 'Continue to MEGHASTRA Workspace' : 'Login to Platform'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[11.5px] text-center text-[#9BB0D0]">
                    Already evaluated your infrastructure? Continue to your complete cloud workspace.
                  </p>
                </div>
              </div>

              {/* =============================================================
                  OPTION 2 (RIGHT PANEL): CLOUD COST CALCULATOR & SIMULATOR
                 ============================================================= */}
              <div className="cw-card rounded-[26px] p-6 sm:p-8 flex flex-col justify-between gap-6 border-[1.5px] border-[#2459C9]/40 shadow-[0_24px_60px_-16px_rgba(36,89,201,0.16)] bg-white">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAF4FF] border border-[#CFE8FF] text-[11px] font-mono font-semibold text-[#2459C9]">
                      <Calculator className="w-3.5 h-3.5" />
                      JOURNEY A · INSTANT PUBLIC SANDBOX
                    </span>
                    <span className="text-[11px] font-mono text-[#059669] font-semibold">
                      ● Zero Login Required
                    </span>
                  </div>

                  <div>
                    <h2 className="text-2xl sm:text-[28px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
                      Calculate &amp; Simulate Infrastructure
                    </h2>
                    <p className="text-xs sm:text-sm text-[#425466] mt-2 leading-relaxed">
                      Estimate infrastructure costs, compare cloud deployment models and simulate different infrastructure configurations before making a deployment decision.
                    </p>
                  </div>

                  {/* Interactive Live Cost & Simulation Preview inside Entry Card */}
                  <div className="rounded-2xl bg-[#F6F9FC] border border-[#E3E8EE] p-4 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-semibold text-[#425466]">
                        INTERACTIVE COST &amp; SCALING PREVIEW
                      </span>
                      <div className="inline-flex rounded-full bg-white border border-[#E3E8EE] p-0.5 text-[11px]">
                        {PREVIEW_PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setPreviewPreset(p.id)}
                            className={`px-2.5 py-0.5 rounded-full font-semibold transition-all ${
                              previewPreset === p.id
                                ? 'bg-[#0B0C14] text-white'
                                : 'text-[#5C6B80] hover:text-[#0A2540]'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Live Deterministic Comparison Bars */}
                    <div className="space-y-2">
                      {previewCosts
                        .filter((c) => c.id !== 'saas')
                        .map((opt) => {
                          const widthPct = Math.max(
                            14,
                            Math.round((opt.totalMonthlyINR / maxBarCost) * 100)
                          );
                          return (
                            <div key={opt.id} className="space-y-1">
                              <div className="flex items-center justify-between text-[11.5px]">
                                <span className="font-medium text-[#0A2540] flex items-center gap-1.5">
                                  {opt.label}
                                  {opt.recommended && (
                                    <span className="px-1.5 py-0.2 rounded-full bg-[#EAF4FF] text-[#2459C9] text-[9.5px] font-mono font-semibold">
                                      Best Fit
                                    </span>
                                  )}
                                </span>
                                <span className="font-mono font-semibold text-[#0A2540]">
                                  {formatINR(opt.totalMonthlyINR)}/mo
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-[#E3E8EE] overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    opt.recommended ? 'bg-[#2459C9]' : 'bg-[#8CA2C0]'
                                  }`}
                                  style={{ width: `${widthPct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    {/* Simulation Indicators Preview */}
                    <div className="pt-2 border-t border-[#E3E8EE] grid grid-cols-3 gap-2 text-[11px]">
                      <div>
                        <div className="text-[#5C6B80] font-mono text-[10px]">RECOMMENDED</div>
                        <div className="font-semibold text-[#0A2540]">
                          {previewModels.serviceModel} · {previewModels.deploymentModel.replace(' Cloud', '')}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#5C6B80] font-mono text-[10px]">DYNAMIC SAVINGS</div>
                        <div className="font-semibold text-[#059669]">
                          {previewSim.savingsPct}% ({formatINR(previewSim.monthlySavingsINR)}/mo)
                        </div>
                      </div>
                      <div>
                        <div className="text-[#5C6B80] font-mono text-[10px]">COST / USER</div>
                        <div className="font-semibold font-mono text-[#0A2540]">
                          ₹{recommendedPreviewOption.costPerUserINR}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Public Sandbox Capabilities */}
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {[
                      '8 Cloud & On-Prem Models',
                      'Editable 24h Traffic Curve',
                      '5 Live Simulators',
                      'Save & Compare Scenarios',
                      'Revocable Share Links',
                      'Exportable TCO Report',
                    ].map((cap) => (
                      <span
                        key={cap}
                        className="px-2.5 py-1 rounded-full bg-[#F6F9FC] border border-[#E3E8EE] text-[#0A2540] font-medium"
                      >
                        {cap}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EEF2F7] space-y-2.5">
                  <button
                    onClick={() => navigate(`/calculator?template=${previewPreset}`)}
                    className="w-full py-3.5 px-6 cw-btn-cobalt font-semibold text-sm flex items-center justify-center gap-2"
                  >
                    <span>Start Calculating</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[11.5px] text-center text-[#5C6B80]">
                    No account required to explore infrastructure costs and simulations.
                  </p>
                </div>
              </div>
            </div>

            {/* Website Intelligence Engine Strip */}
            <div className="mt-6 cw-card rounded-2xl p-4 sm:p-5 border border-[#DCE6F5] bg-[#F8FBFF] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EAF4FF] border border-[#CFE8FF] flex items-center justify-center shrink-0 text-[#2459C9]">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold font-display text-[#0A2540]">
                      Website Intelligence Engine
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF4FF] border border-[#CFE8FF] text-[10px] font-mono font-semibold text-[#2459C9]">
                      NEW · CRAWLER + LOCAL QWEN AI + 20-SECTION PDF
                    </span>
                  </div>
                  <p className="text-xs text-[#425466] mt-1 leading-relaxed">
                    Have a live URL? Run a passive SSRF-protected website audit (DNS, TLS, stack fingerprinting, socket TTFB), answer an adaptive questionnaire, and export a 20-section Website Intelligence Report PDF.
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  navigate(
                    isAuthenticated
                      ? '/platform/intelligence/website-audit'
                      : '/calculator?mode=website'
                  )
                }
                className="cw-btn-secondary px-4 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#2459C9]" />
                <span>Audit a Website URL</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          <SectionRule flush />

          {/* =================================================================
              SECTION 2: INFRASTRUCTURE CHALLENGES
             ================================================================= */}
          <section id="challenges" className="py-12 space-y-7">
            <div className="max-w-2xl space-y-2.5">
              <EyebrowPill label="02 · Infrastructure challenges" />
              <h2 className="text-2xl sm:text-[36px] font-semibold font-display text-[#0A2540] tracking-[-0.03em] leading-[1.12]">
                Why cloud budgets drift and deployments breach SLAs.
              </h2>
              <p className="text-xs sm:text-sm text-[#425466] leading-relaxed">
                Engineering teams routinely choose between guesswork spreadsheets and complex enterprise consoles that require weeks of onboarding before answering fundamental sizing questions.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  icon: <CreditCard className="w-5 h-5 text-[#D95D39]" />,
                  title: 'Peak-Sized Waste',
                  desc: 'Provisioning static instances for rare peak hours leaves 50–70% of paid compute idle overnight.',
                },
                {
                  icon: <AlertTriangle className="w-5 h-5 text-[#D97706]" />,
                  title: 'Boot-Lag SLA Breaches',
                  desc: 'Ignoring VM warm-up and container image pull delays causes request drops during sharp morning surges.',
                },
                {
                  icon: <Layers className="w-5 h-5 text-[#2459C9]" />,
                  title: 'Opaque Model Trade-offs',
                  desc: 'Comparing IaaS, PaaS, SaaS, Hybrid, Community, and 36-month On-Premise CapEx is rarely deterministic.',
                },
                {
                  icon: <Lock className="w-5 h-5 text-[#0A2540]" />,
                  title: 'Unguarded Mutations',
                  desc: 'Applying AI or manual scaling changes without policy validation and human approval risks outages.',
                },
              ].map((c) => (
                <div key={c.title} className="cw-bento-shell p-5 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#E3E8EE] flex items-center justify-center shadow-2xs">
                    {c.icon}
                  </div>
                  <h3 className="text-[15px] font-semibold font-display text-[#0A2540]">
                    {c.title}
                  </h3>
                  <p className="text-xs text-[#425466] leading-relaxed">{c.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <SectionRule flush />

          {/* =================================================================
              SECTION 3: THE MEGHASTRA SOLUTION ("By the numbers" Strip)
             ================================================================= */}
          <section id="solution" className="py-12 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <EyebrowPill label="03 · The MEGHASTRA solution" />
              <h2 className="text-2xl sm:text-[40px] font-semibold font-display text-[#0A2540] tracking-[-0.03em] leading-[1.1]">
                Start frictionless in the calculator.
                <br />
                Scale into full cloud governance.
              </h2>
              <p className="text-xs sm:text-sm text-[#5C6B80]">
                Every workload you model anonymously can be transferred intact—curves, architecture nodes, and saved scenarios—into your authenticated organization workspace.
              </p>
            </div>

            <div className="-mx-4 sm:-mx-7 lg:-mx-10 grid grid-cols-2 lg:grid-cols-4 border-y border-[#E3E8EE] divide-y sm:divide-y-0 sm:divide-x divide-[#E3E8EE] bg-white">
              {[
                { num: '8 Models', sub: 'IaaS, PaaS, SaaS, Public, Private,\nHybrid, Community & On-Premise' },
                { num: '5 Simulators', sub: 'Autoscaling, Performance, Workload,\nFailure Chaos & Capacity Planning' },
                { num: '720 hrs', sub: 'Deterministic monthly billing cycle\nwith 40% Reserved & 36m amortization' },
                { num: '0 Data Loss', sub: 'One-click anonymous scenario transfer\ninto authenticated RBAC workspaces' },
              ].map((stat) => (
                <div key={stat.num} className="py-7 px-4 text-center">
                  <div className="text-3xl sm:text-[40px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
                    {stat.num}
                  </div>
                  <div className="text-xs text-[#5C6B80] mt-2 whitespace-pre-line leading-relaxed">
                    {stat.sub}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* =================================================================
              SECTION 4: PLATFORM CAPABILITIES & JOURNEY BOUNDARY MATRIX
             ================================================================= */}
          <section id="capabilities" className="py-10 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-xl space-y-2">
                <EyebrowPill label="04 · Platform capabilities & boundaries" />
                <h2 className="text-2xl sm:text-[34px] font-semibold font-display text-[#0A2540] tracking-[-0.03em] leading-[1.12]">
                  Two purpose-built journeys with strict security boundaries.
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate('/calculator')}
                  className="cw-btn-secondary px-4 py-2 text-xs font-semibold"
                >
                  Open Public Calculator →
                </button>
                <button
                  onClick={() => navigate('/auth/login')}
                  className="cw-btn-primary px-4 py-2 text-xs font-semibold"
                >
                  Enter Full Platform →
                </button>
              </div>
            </div>

            <div className="cw-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E3E8EE] bg-[#F6F9FC] text-[11px] font-mono uppercase text-[#5C6B80]">
                      <th className="py-3.5 px-5">Capability Domain</th>
                      <th className="py-3.5 px-5">Journey A: Cost Calculator &amp; Simulator</th>
                      <th className="py-3.5 px-5">Journey B: Full MEGHASTRA Platform</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F7]">
                    {[
                      ['Workload Input & 24h Traffic Curve', 'Yes — Full Editable Form', 'Yes — Multi-Project Synced'],
                      ['Cost Calculation & 8-Model Comparison', 'Yes — Deterministic TCO & Break-Even', 'Yes + Live Spring Boot Estimate API'],
                      ['5-Engine Infrastructure Simulation', 'Yes — All 5 Simulators Unlocked', 'Yes + Policy & Pre-Warm Integration'],
                      ['Save, Share & Compare Scenarios', 'Yes — Anonymous DB + Revocable Links', 'Yes — Organization Library + Claimed'],
                      ['Architecture Design', 'Basic Generated Blueprint View', 'Full Interactive React Flow Designer + HCL'],
                      ['Organization & ERP Department Admin', 'No (Protected)', 'Yes — Multi-Department Budgets & Quotas'],
                      ['Team Collaboration & 7-Role RBAC', 'No (Protected)', 'Yes — Super Admin to Read-Only Viewer'],
                      ['Cloud Provisioning & Approval Workflows', 'No (Protected)', 'Yes — 9-Stage Closed-Loop Orchestration'],
                      ['Infrastructure & APM Observability', 'No (Protected)', 'Yes — Host, Service Map & Incident Center'],
                      ['FinOps Budgets, Forecasting & Anomalies', 'Basic Cost Estimates', 'Full Continuous FinOps & Waste History'],
                      ['CI/CD & AI Model Deployment Telemetry', 'No (Protected)', 'Yes — GitHub, GitLab, Jenkins & GPU Canary'],
                      ['Authentication Requirement', 'Optional (Zero Barrier)', 'Required (BCrypt + JWT + Refresh Rotation)'],
                    ].map(([cap, jA, jB]) => (
                      <tr key={cap} className="hover:bg-[#F9FBFE]">
                        <td className="py-3 px-5 font-semibold text-[#0A2540]">{cap}</td>
                        <td className="py-3 px-5 text-[#425466]">{jA}</td>
                        <td className="py-3 px-5 font-medium text-[#2459C9]">{jB}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <SectionRule flush />

          {/* =================================================================
              SECTION 5: ARCHITECTURE DESIGN WORKFLOW
             ================================================================= */}
          <section id="workflow" className="py-12 space-y-6">
            <div className="max-w-2xl space-y-2">
              <EyebrowPill label="05 · Architecture design workflow" />
              <h2 className="text-2xl sm:text-[34px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
                From raw user concurrency to OpenTofu blueprint in four steps.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-5 space-y-2.5">
                {[
                  {
                    title: '1. Specify Workload & Residency Constraints',
                    desc: 'Enter expected users, RPS curve, storage, data transfer, OS governance, and sovereign residency requirements.',
                  },
                  {
                    title: '2. Deterministic Model & Sizing Synthesis',
                    desc: 'Evaluate IaaS, PaaS, SaaS, Public, Private, Hybrid, Community, and On-Premise suitability scores.',
                  },
                  {
                    title: '3. Interactive Dependency Graph Construction',
                    desc: 'Visualize WAF, CDN, ALB, Compute Pools, Redis Cache, PostgreSQL Multi-AZ, and PITR Backups.',
                  },
                  {
                    title: '4. Policy Validation & OpenTofu Export',
                    desc: 'Verify SLA redundancy guardrails and export ready-to-review HCL or JSON blueprints.',
                  },
                ].map((st, idx) => (
                  <button
                    key={st.title}
                    type="button"
                    onClick={() => setWorkflowStep(idx)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all ${
                      workflowStep === idx
                        ? 'bg-[#EAF4FF] border-[#2459C9] shadow-xs'
                        : 'bg-white border-[#E3E8EE] hover:bg-[#F6F9FC]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#0A2540]">{st.title}</div>
                    <p className="text-[11.5px] text-[#425466] mt-1 leading-relaxed">{st.desc}</p>
                  </button>
                ))}
              </div>

              <div className="lg:col-span-7 ut-dark-cosmos rounded-[24px] p-6 sm:p-7 text-white flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-[#7DB8FF]">
                    STEP 0{workflowStep + 1} · CENTRAL INFRASTRUCTURE RESOURCE MODEL
                  </span>
                  <EpistemicBadge source="deterministic" onDark />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  {[
                    ['Client Edge', 'Anycast DNS + CDN', 'TLS 1.3'],
                    ['Perimeter Shield', 'OWASP WAF + Rate Limit', 'Active'],
                    ['Ingress Tier', 'Multi-AZ Load Balancer', 'HTTP/2'],
                    ['Compute Pool', `${previewModels.serviceModel} Autoscaled Nodes`, '70% Target'],
                    ['Data Layer', 'PostgreSQL 16 HA + Redis', 'Sync Standby'],
                    ['Resilience', 'Immutable Backup + OTel', 'PITR 35d'],
                  ].map(([tier, spec, tag]) => (
                    <div
                      key={tier}
                      className="rounded-2xl bg-white/[0.06] border border-white/[0.12] p-3.5 space-y-1"
                    >
                      <div className="text-[10px] font-mono text-[#9CC7FF]">{tier}</div>
                      <div className="font-semibold text-white">{spec}</div>
                      <div className="text-[10.5px] font-mono text-[#6EE7B7]">{tag}</div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
                  <span className="text-[#C8D8F0]">
                    Basic topology view included free in Calculator; full drag-and-drop editor in Platform.
                  </span>
                  <button
                    onClick={() => navigate('/calculator?tab=results')}
                    className="px-4 py-1.5 rounded-full bg-white text-[#0A2540] font-semibold"
                  >
                    Try Live Generator →
                  </button>
                </div>
              </div>
            </div>
          </section>

          <SectionRule flush />

          {/* =================================================================
              SECTION 6: COST INTELLIGENCE & TRANSPARENT RATE CARD
             ================================================================= */}
          <section id="cost-intelligence" className="py-12 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <EyebrowPill label="06 · Cost intelligence" />
                <h2 className="text-2xl sm:text-[34px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
                  100% deterministic formulas. Zero invented cloud quotes.
                </h2>
                <p className="text-xs sm:text-sm text-[#425466]">
                  All benchmark calculations use the immutable ABES demonstration rate card (720 hrs/month, 36-month server amortization, ₹3,000/mo maintenance)—never hallucinated LLM estimates.
                </p>
              </div>
              <EpistemicBadge source="deterministic" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
              {[
                ['IaaS Compute', `₹${ABES_RATE_CARD.IAAS_HOURLY_INR.small} / ₹${ABES_RATE_CARD.IAAS_HOURLY_INR.medium} / ₹${ABES_RATE_CARD.IAAS_HOURLY_INR.large} per hr`, 'Small · Med · Large'],
                ['Reserved IaaS', '40% Discount', 'Steady 24×7 commitment'],
                ['Managed PaaS', `₹${ABES_RATE_CARD.PAAS_HOURLY_INR} / hour`, 'Zero OS maintenance'],
                ['Managed SaaS', `₹${ABES_RATE_CARD.SAAS_PER_USER_MONTHLY_INR} / user / mo`, 'Turnkey per-seat'],
                ['On-Premise', '₹2,40,000 upfront', '36m amort + ₹3,000/mo'],
              ].map(([title, price, note]) => (
                <div key={title} className="cw-card p-4 space-y-1.5">
                  <div className="text-[11px] font-mono text-[#5C6B80]">{title}</div>
                  <div className="text-base font-semibold font-display text-[#0A2540]">{price}</div>
                  <div className="text-[11px] text-[#2459C9] font-medium">{note}</div>
                </div>
              ))}
            </div>
          </section>

          <SectionRule flush />

          {/* =================================================================
              SECTION 7: FIVE-ENGINE SIMULATION WORKSPACE
             ================================================================= */}
          <section id="simulation-engine" className="py-12 space-y-6">
            <div className="max-w-2xl space-y-2">
              <EyebrowPill label="07 · Simulation engine" />
              <h2 className="text-2xl sm:text-[34px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
                Five specialized simulators before you spend a single rupee.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 text-xs">
              {[
                {
                  icon: <Scale className="w-4 h-4 text-[#2459C9]" />,
                  name: 'Autoscaling Simulator',
                  desc: 'Models ceil(RPS / (cap × 0.70)) with mandatory 1-hour VM boot delay and SLA breach detection.',
                  tab: 'autoscaling',
                },
                {
                  icon: <Gauge className="w-4 h-4 text-[#059669]" />,
                  name: 'Performance Simulator',
                  desc: 'Projects CPU, RAM, DB connection saturation, and clearly labeled simulated p95 response latency.',
                  tab: 'performance',
                },
                {
                  icon: <Activity className="w-4 h-4 text-[#2459C9]" />,
                  name: 'Workload Simulator',
                  desc: 'Shapes 24-hour diurnal traffic curves, flash-sale bursts, and peak-to-average demand ratios.',
                  tab: 'workload',
                },
                {
                  icon: <Flame className="w-4 h-4 text-[#D95D39]" />,
                  name: 'Failure Simulator',
                  desc: 'Tests node crashes, DB overload, AZ link cuts, and 300% traffic spikes with recovery playbooks.',
                  tab: 'failure',
                },
                {
                  icon: <TrendingUp className="w-4 h-4 text-[#6D4AFF]" />,
                  name: 'Capacity Planning',
                  desc: 'Forecasts 12–24 month compound user growth, node ceiling exhaustion, and Reserved savings.',
                  tab: 'capacity',
                },
              ].map((sim) => (
                <div key={sim.name} className="cw-card p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#F6F9FC] border border-[#E3E8EE] flex items-center justify-center">
                      {sim.icon}
                    </div>
                    <h3 className="text-sm font-semibold font-display text-[#0A2540]">{sim.name}</h3>
                    <p className="text-[11.5px] text-[#425466] leading-relaxed">{sim.desc}</p>
                  </div>
                  <button
                    onClick={() => navigate(`/calculator?tab=simulate&sim=${sim.tab}`)}
                    className="text-[11.5px] font-semibold text-[#2459C9] hover:underline text-left"
                  >
                    Launch Simulator →
                  </button>
                </div>
              ))}
            </div>
          </section>

          <SectionRule flush />

          {/* =================================================================
              SECTION 8 & 9: CLOUD ORCHESTRATION + MONITORING & FINOPS
             ================================================================= */}
          <section id="orchestration" className="py-12 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="cw-card p-6 sm:p-7 space-y-4">
              <EyebrowPill label="08 · Cloud orchestration" />
              <h3 className="text-xl sm:text-2xl font-semibold font-display text-[#0A2540]">
                9-Stage Human-Gated Deployment Orchestration
              </h3>
              <p className="text-xs text-[#425466] leading-relaxed">
                Destructive or cost-impacting changes never auto-execute. MEGHASTRA enforces policy checks, rollback plans, and role-authorized approvals at every stage.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-mono">
                {[
                  '1. Monitor',
                  '2. Detect',
                  '3. Recommend',
                  '4. Simulate',
                  '5. Validate Policy',
                  '6. Request Approval',
                  '7. Execute',
                  '8. Verify',
                  '9. Audit/Rollback',
                ].map((stage, i) => (
                  <span
                    key={stage}
                    className={`px-2.5 py-1 rounded-full border ${
                      i === 5
                        ? 'bg-[#0B0C14] text-white border-[#0B0C14]'
                        : 'bg-[#F6F9FC] text-[#0A2540] border-[#E3E8EE]'
                    }`}
                  >
                    {stage}
                  </span>
                ))}
              </div>
            </div>

            <div id="monitoring-finops" className="cw-card p-6 sm:p-7 space-y-4">
              <EyebrowPill label="09 · Monitoring & continuous FinOps" />
              <h3 className="text-xl sm:text-2xl font-semibold font-display text-[#0A2540]">
                Provenance-Honest Observability &amp; Budget Guardrails
              </h3>
              <p className="text-xs text-[#425466] leading-relaxed">
                Every chart clearly distinguishes Live API Metrics, Last-Known Cached Snapshots, Simulated Outcomes, and Demo Telemetry—paired with department budget alerts and waste tracking.
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div className="cw-surface-subtle p-3.5">
                  <div className="font-semibold text-[#0A2540]">Department FinOps</div>
                  <div className="text-[11px] text-[#5C6B80] mt-0.5">
                    Per-department monthly caps, 80% warning thresholds &amp; realized savings ledger.
                  </div>
                </div>
                <div className="cw-surface-subtle p-3.5">
                  <div className="font-semibold text-[#0A2540]">Service &amp; Incident Map</div>
                  <div className="text-[11px] text-[#5C6B80] mt-0.5">
                    Correlates deployment failures, DB query latency, and SEV-1/2 root-cause timelines.
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* =================================================================
              SECTION 10: AI OPERATIONS INTELLIGENCE (Orbital Starfield Banner)
             ================================================================= */}
          <section id="ai-operations" className="py-6 space-y-5">
            <div className="max-w-2xl space-y-2">
              <EyebrowPill label="10 · AI operations intelligence" />
              <h2 className="text-2xl sm:text-[34px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
                AI-assisted explanations grounded in deterministic math.
              </h2>
            </div>

            <OrbitalConvergenceBanner
              badgeLabel="Many workload & telemetry signals in, one verified cloud plan out"
              nodes={[
                { code: 'WL', label: 'Workload · 24h RPS & Residency' },
                { code: 'TC', label: 'TCO · 8-Model Rate Card Math' },
                { code: 'SM', label: 'Simulators · 1h Boot Lag & Chaos' },
                { code: 'CI', label: 'DevOps · Pipeline & Canary Logs' },
                { code: 'RB', label: 'RBAC · Human Approval Guardrails' },
              ]}
              cardTitle="MEGHASTRA AI Operations Copilot"
              cardBullets={[
                'Separates Deterministic Formulas from AI Advisory',
                'Diagnoses CI/CD stage failures & GPU canary drift',
                'Recommends 07:00 pre-warm rules before surge hours',
                'Never bypasses security policies or approval gates',
              ]}
              onCardClick={() => navigate('/auth/login')}
            />
          </section>

          <SectionRule flush />

          {/* =================================================================
              SECTION 11: CLOUD & DEVOPS ECOSYSTEM
             ================================================================= */}
          <section id="ecosystem" className="py-10 space-y-4">
            <div className="text-center">
              <EyebrowPill label="11 · Cloud & DevOps ecosystem" />
              <p className="text-xs text-[#5C6B80] mt-2">
                Extensible architecture contracts across major cloud providers, IaC toolchains, and CI/CD runners
              </p>
            </div>
            <div className="-mx-4 sm:-mx-7 lg:-mx-10 border-y border-[#E3E8EE] bg-[#FAFBFD] px-6 py-5 flex flex-wrap items-center justify-around gap-6">
              {[
                'AWS Cloud',
                'Microsoft Azure',
                'Google Cloud',
                'OpenTofu / Terraform',
                'PostgreSQL & Supabase',
                'GitHub Actions',
                'GitLab CI/CD',
                'Jenkins',
              ].map((item) => (
                <span
                  key={item}
                  className="font-display text-sm sm:text-base font-semibold text-[#425466] tracking-[-0.02em]"
                >
                  {item}
                </span>
              ))}
            </div>
          </section>

          {/* =================================================================
              SECTION 12: INDUSTRY SOLUTIONS (3x2 Architectural Hairline Grid)
             ================================================================= */}
          <section id="industries" className="py-10 space-y-6">
            <div className="max-w-2xl space-y-2">
              <EyebrowPill label="12 · Industry solutions" />
              <h2 className="text-2xl sm:text-[34px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
                Pre-calibrated workload archetypes ready to simulate.
              </h2>
            </div>

            <div className="-mx-4 sm:-mx-7 lg:-mx-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-[#E3E8EE]">
              {[
                {
                  id: 'college-erp' as ApplicationTemplateId,
                  title: 'University & College ERP',
                  desc: 'Models 9:00 AM attendance surges, semester exam result spikes, sovereign student data residency, and department budgets.',
                },
                {
                  id: 'food-delivery' as ApplicationTemplateId,
                  title: 'Hyperlocal Food Delivery',
                  desc: 'Simulates dual lunch/dinner RPS peaks, real-time rider telemetry, Redis caching, and 1-hour VM boot-lag mitigation.',
                },
                {
                  id: 'ecommerce' as ApplicationTemplateId,
                  title: 'High-Burst E-Commerce',
                  desc: 'Stress-tests 4× flash-sale traffic surges, Edge CDN offload, Multi-AZ PostgreSQL failover, and Reserved compute.',
                },
                {
                  id: 'saas-app' as ApplicationTemplateId,
                  title: 'Multi-Tenant B2B SaaS',
                  desc: 'Compares per-seat SaaS vs PaaS container economics, strict tenant row-level isolation, and 24-month capacity growth.',
                },
                {
                  id: 'cms' as ApplicationTemplateId,
                  title: 'Digital Media & Publishing CDN',
                  desc: 'Optimizes high egress bandwidth (₹5/GB), object storage tiers (₹2/GB/mo), and origin shield caching.',
                },
                {
                  id: 'ai-ml' as ApplicationTemplateId,
                  title: 'AI / ML Inference & RAG Clusters',
                  desc: 'Tracks GPU utilization, p95 token latency, canary version rollbacks, and OS-level kernel/driver governance.',
                },
              ].map((sol, idx) => (
                <div
                  key={sol.id}
                  className={`p-6 sm:p-7 border-b border-[#E3E8EE] ${
                    (idx + 1) % 3 !== 0 ? 'lg:border-r' : ''
                  } bg-white hover:bg-[#F8FBFF] transition-colors flex flex-col justify-between gap-4`}
                >
                  <div className="space-y-1.5">
                    <h3 className="text-[15px] font-semibold font-display text-[#0A2540]">
                      {sol.title}
                    </h3>
                    <p className="text-xs text-[#425466] leading-relaxed">{sol.desc}</p>
                  </div>
                  <button
                    onClick={() => navigate(`/calculator?template=${sol.id}`)}
                    className="text-xs font-semibold text-[#2459C9] hover:underline text-left"
                  >
                    Simulate {sol.title} →
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* =================================================================
              SECTION 13: SECURITY, RBAC & MULTI-TENANT GOVERNANCE
             ================================================================= */}
          <section id="security" className="py-12 space-y-6">
            <div className="max-w-2xl space-y-2">
              <EyebrowPill label="13 · Security, RBAC & governance" />
              <h2 className="text-2xl sm:text-[34px] font-semibold font-display text-[#0A2540] tracking-[-0.03em]">
                Enterprise-grade authentication and tenant isolation built in.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="cw-card p-5 space-y-2">
                <ShieldCheck className="w-5 h-5 text-[#2459C9]" />
                <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                  BCrypt + Rotating Refresh Tokens
                </h3>
                <p className="text-[#425466] leading-relaxed">
                  Passwords hashed with BCrypt (cost 12), short-lived HS256 JWT access tokens, family-tracked refresh-token rotation with reuse revocation, and time-limited password reset tokens.
                </p>
              </div>
              <div className="cw-card p-5 space-y-2">
                <Users className="w-5 h-5 text-[#2459C9]" />
                <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                  7 Granular Enterprise Roles
                </h3>
                <p className="text-[#425466] leading-relaxed">
                  Enforces Super Admin, Organization Owner, Organization Admin, Cloud Architect, Developer, Finance Manager, and Read-Only Viewer permissions in both Spring Security and UI.
                </p>
              </div>
              <div className="cw-card p-5 space-y-2">
                <Lock className="w-5 h-5 text-[#2459C9]" />
                <h3 className="text-sm font-semibold font-display text-[#0A2540]">
                  Strict Public vs Tenant Isolation
                </h3>
                <p className="text-[#425466] leading-relaxed">
                  Public calculator APIs are rate-limited and cryptographically scoped per anonymous owner key—never exposing organization data—with revocable share links.
                </p>
              </div>
            </div>
          </section>

          <SectionRule flush />

          {/* =================================================================
              SECTION 14: FINAL DUAL-JOURNEY CTA
             ================================================================= */}
          <section id="final-cta" className="py-12">
            <div className="rounded-[26px] ut-hero-sky p-8 sm:p-12 text-center text-white relative overflow-hidden">
              <SoundFieldCanvas
                clear={0.62}
                step={15}
                speed={0.75}
                className="absolute inset-0 w-full h-full opacity-85"
              />
              <div className="relative z-10 max-w-2xl mx-auto space-y-5">
                <EyebrowPill variant="dark" label="14 · Get started with MEGHASTRA" />
                <h2 className="text-2xl sm:text-4xl font-semibold font-display !text-white tracking-[-0.03em]">
                  Choose your entry point into deterministic cloud engineering.
                </h2>
                <p className="text-xs sm:text-sm text-[#DCEEFF]/90">
                  Run free workload simulations and TCO comparisons right now, or log into the full MEGHASTRA platform (including the fictional ABES ERP demonstration organization).
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => navigate('/calculator')}
                    className="px-6 py-3 rounded-full bg-white text-[#0A2540] text-xs sm:text-sm font-semibold shadow-md hover:bg-[#F6F9FC]"
                  >
                    Start Calculating (No Login)
                  </button>
                  <button
                    onClick={() => navigate('/auth/login')}
                    className="px-6 py-3 rounded-full bg-[#0B0C14] border border-white/25 text-white text-xs sm:text-sm font-semibold hover:bg-[#14192B]"
                  >
                    Login to MEGHASTRA Platform
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* =================================================================
              SECTION 15: FOOTER
             ================================================================= */}
          <footer
            id="footer"
            className="-mx-4 sm:-mx-7 lg:-mx-10 border-t border-[#E3E8EE] px-6 sm:px-10 py-10 bg-[#FAFBFD] text-xs text-[#5C6B80]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-[#E3E8EE]">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <WaveformGlyph colorClass="bg-[#0A2540]" size="sm" />
                  <span className="font-display font-semibold text-sm text-[#0A2540]">
                    MEGHASTRA
                  </span>
                </div>
                <p className="leading-relaxed">
                  Intelligent Cloud Infrastructure Cost Calculator, Workload Simulation &amp; Enterprise Orchestration Platform.
                </p>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[#0A2540]">Journey A · Public Sandbox</div>
                <ul className="space-y-1.5">
                  <li>
                    <Link to="/calculator" className="hover:text-[#2459C9]">
                      Infrastructure Requirement Form
                    </Link>
                  </li>
                  <li>
                    <Link to="/calculator?tab=models" className="hover:text-[#2459C9]">
                      8-Model Cloud Comparison
                    </Link>
                  </li>
                  <li>
                    <Link to="/calculator?tab=simulate" className="hover:text-[#2459C9]">
                      5-Engine Simulation Suite
                    </Link>
                  </li>
                  <li>
                    <Link to="/calculator?tab=scenarios" className="hover:text-[#2459C9]">
                      Saved Scenarios &amp; Share Links
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[#0A2540]">Journey B · Full Platform</div>
                <ul className="space-y-1.5">
                  <li>
                    <Link to="/auth/login" className="hover:text-[#2459C9]">
                      Platform Login (ABES Demo Ready)
                    </Link>
                  </li>
                  <li>
                    <Link to="/auth/register" className="hover:text-[#2459C9]">
                      Create Organization &amp; Workspace
                    </Link>
                  </li>
                  <li>
                    <Link to="/platform/design/architecture" className="hover:text-[#2459C9]">
                      Interactive Architecture Designer
                    </Link>
                  </li>
                  <li>
                    <Link to="/platform/enterprise/organization" className="hover:text-[#2459C9]">
                      Enterprise &amp; ERP Departments
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[#0A2540]">Governance &amp; Transparency</div>
                <p className="leading-relaxed">
                  ABES demonstration environment uses strictly fictional records, departments, and rate-card constants (720h/mo) with no claim of official institutional affiliation.
                </p>
              </div>
            </div>

            <div className="pt-6 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono">
              <span>© 2026 MEGHASTRA Cloud Engineering Platform</span>
              <span>Journey A: Calculate → Simulate · Journey B: Login → Deploy → Optimize</span>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
