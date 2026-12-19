import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderKanban, Plus } from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { formatINR } from '@/utils/calculations';

export function ProjectsPage() {
  const navigate = useNavigate();
  const {
    projects,
    activeWorkspaceId,
    activeProjectId,
    selectProject,
    createProject,
  } = useCloudWiseStore();

  const wsProjects = projects.filter((p) => p.workspaceId === activeWorkspaceId);

  const [name, setName] = useState('');
  const [region, setRegion] = useState('ap-south-1 (Mumbai)');
  const [budget, setBudget] = useState(45000);
  const [desc, setDesc] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createProject(name.trim(), region, budget, desc.trim() || 'MEGHASTRA infrastructure project.');
    setName('');
    setDesc('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        section="Workspace · Project Portfolio"
        title="Workspace Cloud Projects"
        description="Switch active engineering context or create new isolated project environments within your workspace."
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {wsProjects.map((p) => {
            const active = p.id === activeProjectId;
            return (
              <div
                key={p.id}
                className={`cw-card p-5 flex flex-col justify-between gap-3 ${
                  active ? 'border-[#2459C9] bg-[#F6F9FC]' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0A2540]">
                      <FolderKanban className="w-4 h-4 text-[#2459C9]" />
                      {p.name}
                    </span>
                    <StatusPill
                      status={active ? 'Active' : p.environment}
                      tone={active ? 'indigo' : 'slate'}
                    />
                  </div>
                  <p className="text-xs text-[#425466]">{p.description}</p>
                  <div className="mt-3 cw-surface-subtle p-2.5 text-[11px] font-mono space-y-1">
                    <div>Region: {p.region}</div>
                    <div>
                      Spend: {formatINR(p.monthlySpendINR)} / {formatINR(p.monthlyBudgetINR)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => {
                      selectProject(p.id);
                      navigate('/platform/design/workload');
                    }}
                    className="cw-btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    {active ? 'Configure Workload' : 'Switch to Project'}
                  </button>
                  <button
                    onClick={() => {
                      selectProject(p.id);
                      navigate('/platform/design/architecture');
                    }}
                    className="text-xs font-semibold text-[#2459C9] hover:underline"
                  >
                    Topology →
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleCreate} className="cw-card p-5 space-y-3.5 text-xs h-fit">
          <h2 className="text-sm font-bold text-[#0A2540]">Create New Project</h2>
          <div>
            <label className="block font-semibold text-[#425466] mb-1">Project Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Logistics Core API"
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#425466] mb-1">Region</label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg bg-white"
            >
              <option>ap-south-1 (Mumbai)</option>
              <option>ap-south-2 (Hyderabad)</option>
              <option>us-east-1 (N. Virginia)</option>
              <option>eu-central-1 (Frankfurt)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#425466] mb-1">Monthly Budget (INR)</label>
            <input
              type="number"
              min={5000}
              step={1000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#425466] mb-1">Description</label>
            <textarea
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full px-3 py-2 border border-[#E3E8EE] rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="w-full cw-btn-primary py-2 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Create Project
          </button>
        </form>
      </div>
    </div>
  );
}
