import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpDown, Plus, Search, Server, X } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { InfrastructureResource } from '@/types/infrastructure';
import { formatINR } from '@/utils/calculations';

export function InfrastructurePage() {
  const navigate = useNavigate();
  const { architecture } = useCloudWiseStore();

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'cost' | 'util' | 'name'>('cost');
  const [selected, setSelected] = useState<InfrastructureResource | null>(null);

  const items = useMemo(() => {
    const filtered = architecture.resources.filter((r) => {
      if (catFilter !== 'all' && r.category !== catFilter) return false;
      if (
        query.trim() &&
        !r.name.toLowerCase().includes(query.toLowerCase()) &&
        !r.resourceId.toLowerCase().includes(query.toLowerCase()) &&
        !r.region.toLowerCase().includes(query.toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'cost') return b.monthlyCostINR - a.monthlyCostINR;
      if (sortBy === 'util') return b.utilizationPct - a.utilizationPct;
      return a.name.localeCompare(b.name);
    });
  }, [architecture.resources, catFilter, query, sortBy]);

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Operate · Central Resource Inventory"
        title="Infrastructure Resource Inventory"
        description="Unified inventory backed by the Central Infrastructure Resource Model. Filter, sort, and inspect modeled and provisioned nodes."
        epistemic="simulated"
        actions={
          <button
            onClick={() => navigate('/platform/operate/provisioning')}
            className="cw-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Provision Resource
          </button>
        }
      />

      {/* Search & Filters */}
      <div className="cw-card p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-[#5C6B80] absolute left-2.5 top-2.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search resource name, ID, or region..."
              className="w-full pl-8 pr-3 py-2 border border-[#E3E8EE] rounded-lg"
            />
          </div>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white"
          >
            <option value="all">Type: All Categories</option>
            <option value="compute">Compute</option>
            <option value="app-server">App Server</option>
            <option value="database">Database</option>
            <option value="storage">Storage</option>
            <option value="cache">Cache</option>
            <option value="load-balancer">Load Balancer</option>
            <option value="cdn">CDN</option>
            <option value="security">Security</option>
          </select>
        </div>

        <button
          onClick={() =>
            setSortBy((prev) => (prev === 'cost' ? 'util' : prev === 'util' ? 'name' : 'cost'))
          }
          className="px-3 py-2 rounded-lg border border-[#E3E8EE] bg-[#F6F9FC] font-semibold inline-flex items-center gap-1.5 text-[#0A2540]"
        >
          <ArrowUpDown className="w-3.5 h-3.5 text-[#2459C9]" />
          Sort: {sortBy === 'cost' ? 'Monthly Cost' : sortBy === 'util' ? 'Utilization' : 'Name'}
        </button>
      </div>

      <div className="cw-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#EEF2F7] text-[#425466] uppercase text-[10px] font-bold">
              <tr>
                <th className="px-4 py-3">Resource Name &amp; ID</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Environment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Health</th>
                <th className="px-4 py-3 text-right">Monthly Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {items.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className="cursor-pointer hover:bg-[#F6F9FC]"
                >
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#0A2540] flex items-center gap-1.5">
                      <Server className="w-3.5 h-3.5 text-[#2459C9]" />
                      {r.name}
                    </div>
                    <div className="text-[10px] font-mono text-[#5C6B80]">{r.resourceId}</div>
                  </td>
                  <td className="px-4 py-3 font-mono uppercase">{r.provider}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={r.category} tone="indigo" />
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px]">{r.region}</td>
                  <td className="px-4 py-3 capitalize">{r.environment}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={r.status} tone="slate" />
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      status={`${r.health} (${r.utilizationPct}%)`}
                      tone={r.health === 'healthy' ? 'emerald' : 'amber'}
                    />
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

      {/* Resource Inspector Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2540]/35 flex justify-end"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-md bg-white h-full p-6 shadow-2xl border-l border-[#E3E8EE] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EEF2F7] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0A2540]">{selected.name}</h3>
                <span className="text-xs font-mono text-[#5C6B80]">{selected.resourceId}</span>
              </div>
              <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-[#EEF2F7]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="cw-surface-subtle p-3">
                <div className="text-[#5C6B80]">Provider / Region</div>
                <div className="font-bold mt-0.5 uppercase">{selected.provider} · {selected.region}</div>
              </div>
              <div className="cw-surface-subtle p-3">
                <div className="text-[#5C6B80]">Replicas</div>
                <div className="font-bold mt-0.5 font-mono">×{selected.replicas}</div>
              </div>
              <div className="cw-surface-subtle p-3">
                <div className="text-[#5C6B80]">Monthly Cost</div>
                <div className="font-bold mt-0.5 font-mono text-[#0A2540]">
                  {formatINR(selected.monthlyCostINR)}
                </div>
              </div>
              <div className="cw-surface-subtle p-3">
                <div className="text-[#5C6B80]">Mode</div>
                <div className="font-bold mt-0.5">
                  {selected.isSimulated ? 'Simulated Sandbox' : 'Connected'}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#0A2540] mb-1.5">Resource Configuration JSON</h4>
              <pre className="bg-[#0B0C14] text-[#E3E8EE] p-3.5 rounded-xl text-[11px] font-mono overflow-x-auto">
                {JSON.stringify(selected.config, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
