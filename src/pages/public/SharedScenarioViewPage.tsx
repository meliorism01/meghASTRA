import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Calculator, Lock } from 'lucide-react';
import { EyebrowPill, StatusPill, WaveformGlyph } from '@/components/common/UIPrimitives';
import { TemplateBackground } from '@/components/layout/TemplateBackground';
import { publicCalculatorApi, PublicScenarioRecord } from '@/services/auth/meghastraAuthApi';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { WorkloadConfig } from '@/types/infrastructure';
import { formatINR } from '@/utils/calculations';

export function SharedScenarioViewPage() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const navigate = useNavigate();
  const { updateWorkload } = useCloudWiseStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scenario, setScenario] = useState<PublicScenarioRecord | null>(null);

  useEffect(() => {
    if (!shareToken) return;
    setLoading(true);
    setError(null);
    publicCalculatorApi
      .resolveSharedToken(shareToken)
      .then((res) => setScenario(res))
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Shared scenario link is invalid or has been revoked.'
        );
      })
      .finally(() => setLoading(false));
  }, [shareToken]);

  const parsedWorkload: Partial<WorkloadConfig> | null = React.useMemo(() => {
    if (!scenario?.workloadJson) return null;
    try {
      return JSON.parse(scenario.workloadJson) as Partial<WorkloadConfig>;
    } catch {
      return null;
    }
  }, [scenario]);

  return (
    <div className="relative min-h-screen text-[#0A2540] p-4 sm:p-8">
      <TemplateBackground />
      <div className="max-w-3xl mx-auto space-y-6 relative z-10">
        <header className="ut-nav-pill-light h-[54px] px-5 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <WaveformGlyph colorClass="bg-[#0A2540]" size="sm" />
            <span className="font-display font-semibold text-sm text-[#0A2540]">meghastra</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/calculator" className="cw-btn-secondary px-3.5 py-1.5 text-xs font-semibold">
              Open Calculator
            </Link>
            <Link to="/auth/login" className="cw-btn-primary px-3.5 py-1.5 text-xs font-semibold">
              Platform Login
            </Link>
          </div>
        </header>

        {loading ? (
          <div className="cw-card p-10 text-center text-xs text-[#5C6B80]">
            Verifying revocable share token against MEGHASTRA database...
          </div>
        ) : error || !scenario ? (
          <div className="cw-card p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-semibold font-display text-[#0A2540]">
              Shared Scenario Unavailable or Revoked
            </h1>
            <p className="text-xs text-[#425466] max-w-md mx-auto">{error}</p>
            <button
              onClick={() => navigate('/calculator')}
              className="cw-btn-primary px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Calculator className="w-3.5 h-3.5" /> Start New Calculation
            </button>
          </div>
        ) : (
          <div className="cw-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <EyebrowPill label="Verified Shared Scenario Snapshot" />
              <StatusPill status="Active Share Token" tone="emerald" />
            </div>

            <div>
              <h1 className="text-2xl font-semibold font-display text-[#0A2540]">
                {scenario.name}
              </h1>
              {scenario.description && (
                <p className="text-xs text-[#425466] mt-1">{scenario.description}</p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="cw-surface-subtle p-3.5">
                <div className="font-mono text-[10px] text-[#5C6B80]">SERVICE MODEL</div>
                <div className="font-semibold text-sm text-[#0A2540] mt-0.5">
                  {scenario.recommendedModel}
                </div>
              </div>
              <div className="cw-surface-subtle p-3.5">
                <div className="font-mono text-[10px] text-[#5C6B80]">DEPLOYMENT</div>
                <div className="font-semibold text-sm text-[#0A2540] mt-0.5">
                  {scenario.deploymentModel}
                </div>
              </div>
              <div className="cw-surface-subtle p-3.5">
                <div className="font-mono text-[10px] text-[#5C6B80]">ESTIMATED MONTHLY</div>
                <div className="font-semibold text-sm font-mono text-[#2459C9] mt-0.5">
                  {formatINR(scenario.estimatedMonthlyInr)}/mo
                </div>
              </div>
              <div className="cw-surface-subtle p-3.5">
                <div className="font-mono text-[10px] text-[#5C6B80]">PEAK USERS / RPS</div>
                <div className="font-semibold text-sm font-mono text-[#0A2540] mt-0.5">
                  {parsedWorkload?.expectedUsers?.toLocaleString('en-IN') ?? '—'} /{' '}
                  {parsedWorkload?.peakRps ?? '—'} RPS
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-[#5C6B80] inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[#2459C9]" />
                Read-only snapshot — loading copies inputs into your own sandbox.
              </span>
              <button
                onClick={() => {
                  if (parsedWorkload) {
                    updateWorkload(parsedWorkload, true);
                  }
                  navigate('/calculator');
                }}
                className="cw-btn-cobalt px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                Load Into Public Calculator <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
