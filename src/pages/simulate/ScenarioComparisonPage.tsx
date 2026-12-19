import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Boxes } from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import { EmptyStateBox, PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { formatINR, runAutoscalingSimulation } from '@/utils/calculations';

export function ScenarioComparisonPage() {
  const navigate = useNavigate();
  const { scenarios, comparisonScenarioIds, setComparisonScenarios } = useCloudWiseStore();

  const scenA = scenarios.find((s) => s.id === comparisonScenarioIds[0]) ?? scenarios[0];
  const scenB =
    scenarios.find((s) => s.id === comparisonScenarioIds[1]) ??
    scenarios[1] ??
    scenarios[0];

  const simA = useMemo(
    () =>
      scenA
        ? runAutoscalingSimulation(
            scenA.workload.hourlyTrafficRps,
            scenA.architecture.autoscaling
          )
        : null,
    [scenA]
  );
  const simB = useMemo(
    () =>
      scenB
        ? runAutoscalingSimulation(
            scenB.workload.hourlyTrafficRps,
            scenB.architecture.autoscaling
          )
        : null,
    [scenB]
  );

  if (scenarios.length < 2 || !scenA || !scenB || !simA || !simB) {
    return (
      <div className="space-y-6">
        <PageHeader
          section="MEGHASTRA Simulate · Side-by-Side Diff"
          title="Two-Scenario Architecture &amp; FinOps Comparison"
          description="Save at least two scenarios to compare architecture topology, SLA breaches, scaling behavior, and monthly costs."
        />
        <EmptyStateBox
          title="Need at Least Two Saved Scenarios"
          description="Create scenarios from Workload Intelligence or the Saved Scenarios Library to compare them side by side."
          action={
            <button
              onClick={() => navigate('/platform/design/workload')}
              className="cw-btn-primary px-4 py-2 rounded-xl text-xs font-semibold"
            >
              Go to Workload Intelligence
            </button>
          }
        />
      </div>
    );
  }

  const scoreA =
    100 -
    simA.slaBreachHours * 12 -
    Math.round(scenA.estimatedMonthlyINR / 4000) -
    Math.round(simA.overprovisionedInstanceHours * 0.5);
  const scoreB =
    100 -
    simB.slaBreachHours * 12 -
    Math.round(scenB.estimatedMonthlyINR / 4000) -
    Math.round(simB.overprovisionedInstanceHours * 0.5);

  const winner = scoreA >= scoreB ? scenA : scenB;

  const overlaidTraffic = Array.from({ length: 24 }, (_, h) => ({
    hour: `${String(h).padStart(2, '0')}:00`,
    rpsA: scenA.workload.hourlyTrafficRps[h] ?? 0,
    rpsB: scenB.workload.hourlyTrafficRps[h] ?? 0,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Simulate · Side-by-Side Diff"
        title="Two-Scenario Architecture &amp; Cost Comparison"
        description="Compare architecture models, resource footprints, monthly ABES rate-card spend, scaling responsiveness, overprovisioning, and SLA breaches."
        epistemic="deterministic"
      />

      <div className="cw-card p-4.5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-bold text-[#2459C9] uppercase tracking-wider text-[10px] mb-1">
            Scenario A (Baseline)
          </label>
          <select
            value={scenA.id}
            onChange={(e) => setComparisonScenarios(e.target.value, scenB.id)}
            className="w-full px-3 py-2 border rounded-xl font-semibold text-[#0A2540]"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatINR(s.estimatedMonthlyINR)}/mo)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-sky-700 uppercase tracking-wider text-[10px] mb-1">
            Scenario B (Challenger)
          </label>
          <select
            value={scenB.id}
            onChange={(e) => setComparisonScenarios(scenA.id, e.target.value)}
            className="w-full px-3 py-2 border rounded-xl font-semibold text-[#0A2540]"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatINR(s.estimatedMonthlyINR)}/mo)
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="cw-card p-5 bg-gradient-to-r from-[#EAF4FF]/90 to-white/95 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#2459C9] to-[#3B82F6] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#2459C9]">
              Recommended Scenario Verdict
            </div>
            <h2 className="text-base font-bold font-display text-[#0A2540] mt-0.5">{winner.name}</h2>
            <p className="text-xs text-[#425466] mt-0.5">
              Achieves optimal balance of monthly TCO ({formatINR(winner.estimatedMonthlyINR)}/mo),{' '}
              {winner.autoscalingSummary.slaBreachHours} SLA breach hours, and{' '}
              {winner.recommendedModel} operational fit.
            </p>
          </div>
        </div>
        <StatusPill status="Preferred Configuration" tone="emerald" />
      </div>

      <div className="cw-card p-5 sm:p-6">
        <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-4">
          24-Hour Workload Demand Overlay (RPS)
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={overlaidTraffic} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid {...CHART_GRID_PROPS} />
              <XAxis dataKey="hour" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip
                content={<CloudWiseChartTooltip valueFormatter={(v) => `${v} RPS`} />}
              />
              <Legend wrapperStyle={CHART_LEGEND_STYLE} />
              <Line
                type="monotone"
                dataKey="rpsA"
                name={`A: ${scenA.name}`}
                stroke="#2459C9"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="rpsB"
                name={`B: ${scenB.name}`}
                stroke="#0EA5E9"
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="cw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E3E8EE] flex items-center gap-2">
          <Boxes className="w-4 h-4 text-[#2459C9]" />
          <h3 className="text-[15px] font-bold font-display text-[#0A2540]">
            Comprehensive Scenario Diff Table
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#EEF2F7]/90 text-[#425466] uppercase text-[10.5px] font-bold">
              <tr>
                <th className="px-4 py-3">Dimension</th>
                <th className="px-4 py-3">Scenario A: {scenA.name}</th>
                <th className="px-4 py-3">Scenario B: {scenB.name}</th>
                <th className="px-4 py-3">Delta / Observation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A2540]">Service &amp; Deployment Model</td>
                <td className="px-4 py-3">{scenA.recommendedModel} · {scenA.deploymentModel}</td>
                <td className="px-4 py-3">{scenB.recommendedModel} · {scenB.deploymentModel}</td>
                <td className="px-4 py-3 text-[#2459C9] font-medium">
                  {scenA.recommendedModel === scenB.recommendedModel ? 'Same Service Paradigm' : 'Architectural Paradigm Shift'}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A2540]">Resource Node Count</td>
                <td className="px-4 py-3 font-mono">{scenA.architecture.resources.length} nodes (Multi-AZ: {scenA.architecture.multiAz ? 'Yes' : 'No'})</td>
                <td className="px-4 py-3 font-mono">{scenB.architecture.resources.length} nodes (Multi-AZ: {scenB.architecture.multiAz ? 'Yes' : 'No'})</td>
                <td className="px-4 py-3 font-mono">
                  {scenB.architecture.resources.length - scenA.architecture.resources.length} node diff
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A2540]">Estimated Monthly Cost</td>
                <td className="px-4 py-3 font-mono font-bold text-[#0A2540]">{formatINR(scenA.estimatedMonthlyINR)}</td>
                <td className="px-4 py-3 font-mono font-bold text-[#0A2540]">{formatINR(scenB.estimatedMonthlyINR)}</td>
                <td className="px-4 py-3 font-mono font-semibold">
                  {formatINR(scenB.estimatedMonthlyINR - scenA.estimatedMonthlyINR)}/mo
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A2540]">Peak Capacity &amp; Tier</td>
                <td className="px-4 py-3 font-mono">{simA.fixedPeakInstances}× {simA.instanceTier} ({simA.fixedPeakInstances * simA.instanceCapacityRps} RPS)</td>
                <td className="px-4 py-3 font-mono">{simB.fixedPeakInstances}× {simB.instanceTier} ({simB.fixedPeakInstances * simB.instanceCapacityRps} RPS)</td>
                <td className="px-4 py-3 text-[#425466]">Peak RPS: {scenA.workload.peakRps} vs {scenB.workload.peakRps}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A2540]">Dynamic Autoscaling Cost</td>
                <td className="px-4 py-3 font-mono">{formatINR(simA.monthlyDynamicCostINR)}/mo (saves {simA.savingsPct}%)</td>
                <td className="px-4 py-3 font-mono">{formatINR(simB.monthlyDynamicCostINR)}/mo (saves {simB.savingsPct}%)</td>
                <td className="px-4 py-3 text-emerald-700 font-medium">
                  1h boot lag modeled on both
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A2540]">SLA Breach Hours (24h)</td>
                <td className="px-4 py-3 font-mono">{simA.slaBreachHours} hrs</td>
                <td className="px-4 py-3 font-mono">{simB.slaBreachHours} hrs</td>
                <td className="px-4 py-3">
                  <StatusPill
                    status={simA.slaBreachHours <= simB.slaBreachHours ? 'A More Resilient' : 'B More Resilient'}
                    tone="indigo"
                  />
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A2540]">Overprovisioned Surplus</td>
                <td className="px-4 py-3 font-mono">{simA.overprovisionedInstanceHours} inst-hrs/day</td>
                <td className="px-4 py-3 font-mono">{simB.overprovisionedInstanceHours} inst-hrs/day</td>
                <td className="px-4 py-3 text-[#5C6B80]">Lower surplus = higher FinOps efficiency</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
