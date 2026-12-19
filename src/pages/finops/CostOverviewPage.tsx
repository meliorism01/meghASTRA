import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Calculator,
  CreditCard,
  PiggyBank,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { ABES_RATE_CARD } from '@/constants/rateCard';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import {
  MetricCard,
  PageHeader,
  StatusPill,
} from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import {
  calculateBreakEven,
  calculateCostComparison,
  formatINR,
  runAutoscalingSimulation,
} from '@/utils/calculations';

export function CostOverviewPage() {
  const navigate = useNavigate();
  const { workload, architecture } = useCloudWiseStore();

  const options = useMemo(() => calculateCostComparison(workload), [workload]);
  const recommended = options.find((o) => o.recommended) ?? options[0];
  const onDemandOption = options.find((o) => o.id === 'iaas-ondemand') ?? options[0];
  const autoscalingSim = useMemo(
    () => runAutoscalingSimulation(workload.hourlyTrafficRps, architecture.autoscaling),
    [workload.hourlyTrafficRps, architecture.autoscaling]
  );

  const breakEven = useMemo(
    () => calculateBreakEven(workload, recommended.totalMonthlyINR),
    [workload, recommended.totalMonthlyINR]
  );

  const prevMonthSpend = Math.round(recommended.totalMonthlyINR * 0.93);
  const potentialSavings =
    Math.max(0, onDemandOption.totalMonthlyINR - recommended.totalMonthlyINR) +
    Math.round(autoscalingSim.monthlySavingsINR * 0.35);
  const budgetPct = Math.round(
    (recommended.totalMonthlyINR / Math.max(1, workload.monthlyBudgetINR)) * 100
  );

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA FinOps · Cost Intelligence & ABES Rate Card"
        title="Cloud Cost Overview, 5-Way Comparison &amp; Break-Even Engine"
        description="Deterministic monthly expenditure across On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise using the exact official MEGHASTRA rate card."
        epistemic="deterministic"
        actions={
          <>
            <button
              onClick={() => navigate('/platform/finops/explorer')}
              className="cw-btn-secondary px-3.5 py-1.5 rounded-xl text-xs font-semibold"
            >
              Open Cost Explorer
            </button>
            <button
              onClick={() => navigate('/platform/finops/recommendations')}
              className="cw-btn-primary px-3.5 py-1.5 rounded-xl text-xs font-semibold"
            >
              View FinOps Savings
            </button>
          </>
        }
      />

      {/* Executive FinOps KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          label="Current Monthly Spend"
          value={formatINR(recommended.totalMonthlyINR)}
          subtext={recommended.label}
          icon={<CreditCard className="w-4 h-4" />}
        />
        <MetricCard
          label="Previous Month Spend"
          value={formatINR(prevMonthSpend)}
          subtext="+7.5% workload growth"
          icon={<TrendingUp className="w-4 h-4" />}
        />
        <MetricCard
          label="Projected EOM Spend"
          value={formatINR(Math.round(recommended.totalMonthlyINR * 1.02))}
          subtext="720-hour billing cycle"
          icon={<Calculator className="w-4 h-4" />}
        />
        <MetricCard
          label="Budget Consumption"
          value={`${budgetPct}%`}
          subtext={`Limit: ${formatINR(workload.monthlyBudgetINR)}/mo`}
          trend={budgetPct <= 90 ? 'Healthy' : 'Near Limit'}
          trendTone={budgetPct <= 90 ? 'positive' : 'warning'}
          icon={<Scale className="w-4 h-4" />}
        />
        <MetricCard
          label="Identifiable Savings"
          value={formatINR(potentialSavings)}
          subtext="Reserved + dynamic scaling"
          trend="Actionable"
          trendTone="positive"
          icon={<PiggyBank className="w-4 h-4" />}
        />
      </div>

      {/* Deterministic 5-Option Comparison Table + Official Rate Card */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
        <div className="cw-card overflow-hidden xl:col-span-3">
          <div className="px-5 py-4 border-b border-[#E3E8EE] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold font-display text-[#0A2540]">
                Deterministic 5-Option Cloud &amp; On-Premise Cost Comparison
              </h2>
              <p className="text-xs text-[#5C6B80]">
                720 hours/month · 36-month on-premise amortization · ₹3,000/server/mo power &amp; upkeep
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[#2459C9] bg-[#EAF4FF] px-2.5 py-1 rounded-lg border border-[#CFE8FF]">
              {workload.expectedUsers.toLocaleString('en-IN')} Users · {workload.peakRps} RPS
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#EEF2F7]/90 text-[#425466] uppercase text-[10.5px] font-bold">
                <tr>
                  <th className="px-4 py-3">Deployment Option</th>
                  <th className="px-3 py-3 text-right">Compute</th>
                  <th className="px-3 py-3 text-right">Storage</th>
                  <th className="px-3 py-3 text-right">Transfer</th>
                  <th className="px-3 py-3 text-right">Licensing</th>
                  <th className="px-3 py-3 text-right">Infra/Amort</th>
                  <th className="px-4 py-3 text-right">Total / Mo</th>
                  <th className="px-3 py-3 text-right">Capacity</th>
                  <th className="px-3 py-3 text-right">Cost/User</th>
                  <th className="px-3 py-3 text-center">Efficiency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7]">
                {options.map((opt) => (
                  <tr
                    key={opt.id}
                    className={
                      opt.recommended ? 'bg-[#EAF4FF]/75 font-medium' : 'hover:bg-white/90'
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[#0A2540]">{opt.label}</span>
                        {opt.recommended && (
                          <Award className="w-3.5 h-3.5 text-[#2459C9] shrink-0" />
                        )}
                      </div>
                      <div className="text-[10.5px] text-[#5C6B80]">{opt.tierLabel}</div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      {formatINR(opt.computeMonthlyINR)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      {formatINR(opt.storageMonthlyINR)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      {formatINR(opt.dataTransferMonthlyINR)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      {formatINR(opt.licensingMonthlyINR)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      {formatINR(opt.infrastructureMonthlyINR)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-[#0A2540]">
                      {formatINR(opt.totalMonthlyINR)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      {opt.provisionedCapacityRps} RPS
                    </td>
                    <td className="px-3 py-3 text-right font-mono">₹{opt.costPerUserINR}</td>
                    <td className="px-3 py-3 text-center">
                      <StatusPill
                        status={`${opt.efficiencyScore}/100`}
                        tone={opt.efficiencyScore >= 75 ? 'emerald' : 'slate'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Official ABES Rate Card Reference */}
        <div className="cw-card p-5 space-y-3">
          <div>
            <h3 className="text-[15px] font-bold font-display text-[#0A2540]">
              Official MEGHASTRA Rate Card
            </h3>
            <p className="text-xs text-[#5C6B80]">Immutable deterministic pricing constants</p>
          </div>
          <div className="divide-y divide-[#EEF2F7] text-xs">
            {[
              ['IaaS Small', `₹${ABES_RATE_CARD.IAAS_HOURLY_INR.small}/hour`],
              ['IaaS Medium', `₹${ABES_RATE_CARD.IAAS_HOURLY_INR.medium}/hour`],
              ['IaaS Large', `₹${ABES_RATE_CARD.IAAS_HOURLY_INR.large}/hour`],
              ['Reserved IaaS', '40% discount'],
              ['PaaS Unit', `₹${ABES_RATE_CARD.PAAS_HOURLY_INR}/hour`],
              ['SaaS Seat', `₹${ABES_RATE_CARD.SAAS_PER_USER_MONTHLY_INR}/user/month`],
              ['On-Premise Server', '₹2,40,000 upfront'],
              ['On-Prem Amortization', '36 months'],
              ['On-Prem Power/Upkeep', '₹3,000/month'],
              ['Storage', `₹${ABES_RATE_CARD.STORAGE_PER_GB_MONTHLY_INR}/GB/month`],
              ['Data Transfer', `₹${ABES_RATE_CARD.DATA_TRANSFER_PER_GB_INR}/GB`],
            ].map(([res, rate]) => (
              <div key={res} className="py-1.5 flex items-center justify-between">
                <span className="text-[#425466]">{res}</span>
                <span className="font-mono font-bold text-[#0A2540]">{rate}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Visual Comparison Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-1">
            Monthly Total Cost Across All 5 Models (INR)
          </h3>
          <p className="text-xs text-[#5C6B80] mb-4">
            Recommended option highlighted in deep indigo; per-seat SaaS scales linearly with user count
          </p>
          <div className="h-68">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={options} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="label" tick={{ ...CHART_AXIS_TICK, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  content={<CloudWiseChartTooltip valueFormatter={(v) => formatINR(v)} />}
                />
                <Bar dataKey="totalMonthlyINR" name="Monthly Total Cost" radius={[8, 8, 0, 0]}>
                  {options.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={entry.recommended ? '#2459C9' : '#7DB8FF'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Break-Even Analysis */}
        <div className="cw-card p-5 sm:p-6 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-bold font-display text-[#0A2540]">
                60-Month Break-Even Analysis: Cloud vs On-Premise
              </h3>
              <p className="text-xs text-[#5C6B80]">
                Initial On-Prem CapEx: {formatINR(breakEven.onPremUpfrontINR)} ({breakEven.serverCount} server{breakEven.serverCount > 1 ? 's' : ''}) +{' '}
                {formatINR(breakEven.onPremMonthlyOpExINR)}/mo OpEx
              </p>
            </div>
            <StatusPill
              status={
                breakEven.breakEvenMonth
                  ? `Break-Even: Month ${breakEven.breakEvenMonth}`
                  : 'Cloud Permanently Lower TCO'
              }
              tone={breakEven.breakEvenMonth ? 'indigo' : 'emerald'}
            />
          </div>

          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={breakEven.timeline.filter((_, idx) => idx % 3 === 0)}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="month" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} unit="m" />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
                />
                <Tooltip
                  content={<CloudWiseChartTooltip valueFormatter={(v) => formatINR(v)} />}
                />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                {breakEven.breakEvenMonth && (
                  <ReferenceLine
                    x={Math.round(breakEven.breakEvenMonth / 3) * 3}
                    stroke="#10B981"
                    strokeDasharray="4 4"
                    label={{ value: `M${breakEven.breakEvenMonth}`, fontSize: 10, fill: '#047857' }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="cloudCumulativeINR"
                  name="Cumulative Cloud Spend (₹0 Upfront)"
                  stroke="#2459C9"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="onPremCumulativeINR"
                  name="Cumulative On-Premise Spend"
                  stroke="#FF8A6B"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="cw-surface-subtle p-3 text-xs text-[#425466] flex items-center justify-between">
            <span>Year-1 Cumulative Delta (Cloud − On-Premise):</span>
            <span className="font-mono font-bold text-[#0A2540] inline-flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
              {formatINR(breakEven.timeline[12].deltaINR)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
