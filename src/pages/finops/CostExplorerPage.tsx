import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Filter, Search } from 'lucide-react';
import {
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CloudWiseChartTooltip,
} from '@/components/charts/ChartPrimitives';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { formatINR } from '@/utils/calculations';

export function CostExplorerPage() {
  const { architecture, projects, activeWorkspaceId } = useCloudWiseStore();

  const [providerFilter, setProviderFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [envFilter, setEnvFilter] = useState('all');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredResources = useMemo(() => {
    return architecture.resources.filter((r) => {
      if (providerFilter !== 'all' && r.provider !== providerFilter) return false;
      if (regionFilter !== 'all' && !r.region.includes(regionFilter)) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (envFilter !== 'all' && r.environment !== envFilter) return false;
      if (
        searchQuery.trim() &&
        !r.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !r.resourceId.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [architecture.resources, providerFilter, regionFilter, categoryFilter, envFilter, searchQuery]);

  const totalFilteredMonthly = filteredResources.reduce((s, r) => s + r.monthlyCostINR, 0);

  const dailyExpenditureData = useMemo(() => {
    const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 14 : 18;
    const dailyBase = Math.max(120, Math.round(totalFilteredMonthly / 30));
    return Array.from({ length: days }, (_, idx) => ({
      day: `D-${days - idx}`,
      compute: Math.round(dailyBase * (0.52 + ((idx * 7) % 15) / 100)),
      storageAndDb: Math.round(dailyBase * 0.31),
      network: Math.round(dailyBase * (0.14 + ((idx * 3) % 9) / 100)),
    }));
  }, [dateRange, totalFilteredMonthly]);

  const projectSpendData = useMemo(
    () =>
      projects
        .filter((p) => p.workspaceId === activeWorkspaceId)
        .map((p) => ({
          project: p.name,
          monthlySpendINR: p.monthlySpendINR,
          budgetINR: p.monthlyBudgetINR,
        })),
    [projects, activeWorkspaceId]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        section="CloudWise FinOps · Multi-Dimensional Ledger"
        title="Cloud Cost Explorer"
        description="Slice infrastructure expenditure by provider, region, service category, project, environment, and date range."
        epistemic="deterministic"
      />

      <div className="cw-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#0A2540]">
          <span className="inline-flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#2459C9]" /> Cost Dimensions &amp; Facet Filters
          </span>
          <span className="font-mono text-[#0A2540] bg-[#EAF4FF] px-3 py-1 rounded-lg border border-[#CFE8FF]">
            Filtered Monthly Run-Rate: {formatINR(totalFilteredMonthly)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5C6B80] absolute left-3 top-2.5" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Resource or ID..."
              className="w-full pl-8.5 pr-2.5 py-2 border rounded-xl"
            />
          </div>

          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="px-2.5 py-2 border rounded-xl"
          >
            <option value="all">Provider: All</option>
            <option value="aws">AWS</option>
            <option value="azure">Azure</option>
            <option value="gcp">GCP</option>
            <option value="on-premise">On-Premise</option>
          </select>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-2.5 py-2 border rounded-xl"
          >
            <option value="all">Region: All</option>
            <option value="ap-south-1">ap-south-1 (Mumbai)</option>
            <option value="Global">Global Edge</option>
            <option value="us-east-1">us-east-1</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-2 border rounded-xl"
          >
            <option value="all">Service: All</option>
            <option value="compute">Compute</option>
            <option value="app-server">App Server</option>
            <option value="database">Database</option>
            <option value="storage">Storage</option>
            <option value="cdn">Edge CDN</option>
            <option value="load-balancer">Load Balancer</option>
          </select>

          <select
            value={envFilter}
            onChange={(e) => setEnvFilter(e.target.value)}
            className="px-2.5 py-2 border rounded-xl"
          >
            <option value="all">Env: All</option>
            <option value="simulation">Simulation</option>
            <option value="production">Production</option>
            <option value="staging">Staging</option>
          </select>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as '7d' | '30d' | '90d')}
            className="px-2.5 py-2 border rounded-xl font-semibold"
          >
            <option value="7d">Window: Last 7 Days</option>
            <option value="30d">Window: Last 30 Days</option>
            <option value="90d">Window: Last 90 Days</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-4">
            Daily Expenditure Breakdown ({dateRange})
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyExpenditureData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="day" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  content={<CloudWiseChartTooltip valueFormatter={(v) => formatINR(v)} />}
                />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                <Area
                  type="monotone"
                  dataKey="compute"
                  stackId="1"
                  name="Compute"
                  stroke="#2459C9"
                  fill="#3B82F6"
                  fillOpacity={0.75}
                />
                <Area
                  type="monotone"
                  dataKey="storageAndDb"
                  stackId="1"
                  name="DB & Storage"
                  stroke="#0EA5E9"
                  fill="#80E5FF"
                  fillOpacity={0.65}
                />
                <Area
                  type="monotone"
                  dataKey="network"
                  stackId="1"
                  name="Network & Edge"
                  stroke="#FF8A6B"
                  fill="#FDBA74"
                  fillOpacity={0.65}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-[15px] font-bold font-display text-[#0A2540] mb-4">
            Expenditure vs Budget by Workspace Project
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectSpendData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="project" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  content={<CloudWiseChartTooltip valueFormatter={(v) => formatINR(v)} />}
                />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} />
                <Bar
                  dataKey="monthlySpendINR"
                  name="Monthly Spend"
                  fill="#2459C9"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="budgetINR"
                  name="Monthly Budget"
                  fill="#E3E8EE"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="cw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E3E8EE] text-[15px] font-bold font-display text-[#0A2540]">
          Granular Resource Cost Attribution ({filteredResources.length} Resources)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#EEF2F7]/90 text-[#425466] uppercase text-[10.5px] font-bold">
              <tr>
                <th className="px-4 py-3">Resource</th>
                <th className="px-4 py-3">Service Category</th>
                <th className="px-4 py-3">Provider / Region</th>
                <th className="px-4 py-3">Utilization</th>
                <th className="px-4 py-3 text-right">Daily Est</th>
                <th className="px-4 py-3 text-right">Monthly Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {filteredResources.map((r) => (
                <tr key={r.id} className="hover:bg-white/90">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#0A2540]">{r.name}</div>
                    <div className="text-[10.5px] font-mono text-[#5C6B80]">{r.resourceId}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={r.category} tone="indigo" />
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px]">
                    {r.provider.toUpperCase()} · {r.region}
                  </td>
                  <td className="px-4 py-3 font-mono">{r.utilizationPct}%</td>
                  <td className="px-4 py-3 text-right font-mono">
                    {formatINR(r.monthlyCostINR / 30)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-[#0A2540]">
                    {formatINR(r.monthlyCostINR)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
