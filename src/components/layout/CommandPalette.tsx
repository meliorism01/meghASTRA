import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Boxes,
  FolderKanban,
  Lightbulb,
  Search,
  Server,
  Sparkles,
  X,
} from 'lucide-react';
import { SIDEBAR_NAVIGATION } from '@/constants/navigation';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { formatINR } from '@/utils/calculations';

interface PaletteEntry {
  id: string;
  category: 'Navigation' | 'Project' | 'Saved Scenario' | 'Resource' | 'Recommendation' | 'Quick Action';
  title: string;
  subtitle: string;
  onSelect: () => void;
}

export function CommandPalette() {
  const navigate = useNavigate();
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    activeWorkspaceId,
    projects,
    scenarios,
    architecture,
    recommendations,
    selectProject,
    loadScenarioIntoWorkspace,
    resetAutoscalingToHackathonDefaults,
    probeBackendHealth,
  } = useCloudWiseStore();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (e.key === 'Escape' && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const list: PaletteEntry[] = [];

    // Quick Actions
    list.push(
      {
        id: 'act-health',
        category: 'Quick Action',
        title: 'Probe Spring Boot Backend Health (GET /health)',
        subtitle: 'Verify live connectivity and update Operating Environment indicator',
        onSelect: () => {
          probeBackendHealth();
          setCommandPaletteOpen(false);
        },
      },
      {
        id: 'act-reset-sim',
        category: 'Quick Action',
        title: 'Reset Autoscaling Simulator to Official Hackathon Defaults',
        subtitle: 'Target utilization 70% · Min instances 1 · Scale-up delay 1 hour',
        onSelect: () => {
          resetAutoscalingToHackathonDefaults();
          navigate('/platform/simulate/autoscaling');
          setCommandPaletteOpen(false);
        },
      }
    );

    // All Navigation Pages
    for (const group of SIDEBAR_NAVIGATION) {
      for (const item of group.items) {
        list.push({
          id: `nav-${item.path}`,
          category: 'Navigation',
          title: item.label,
          subtitle: `${group.title} · ${(item.keywords || []).slice(0, 3).join(', ')}`,
          onSelect: () => {
            navigate(item.path);
            setCommandPaletteOpen(false);
          },
        });
      }
    }

    // Projects in active workspace
    for (const proj of projects.filter((p) => p.workspaceId === activeWorkspaceId)) {
      list.push({
        id: `proj-${proj.id}`,
        category: 'Project',
        title: `Switch Project: ${proj.name}`,
        subtitle: `${proj.region} · Budget ${formatINR(proj.monthlyBudgetINR)}/mo`,
        onSelect: () => {
          selectProject(proj.id);
          navigate('/platform/overview/command-center');
          setCommandPaletteOpen(false);
        },
      });
    }

    // Saved Scenarios
    for (const sc of scenarios.filter((s) => s.workspaceId === activeWorkspaceId)) {
      list.push({
        id: `scen-${sc.id}`,
        category: 'Saved Scenario',
        title: `Load Scenario: ${sc.name}`,
        subtitle: `${sc.recommendedModel} · ${formatINR(sc.estimatedMonthlyINR)}/mo`,
        onSelect: () => {
          loadScenarioIntoWorkspace(sc);
          navigate('/platform/workspace/scenarios');
          setCommandPaletteOpen(false);
        },
      });
    }

    // Infrastructure Resources
    for (const res of architecture.resources) {
      list.push({
        id: `res-${res.id}`,
        category: 'Resource',
        title: `${res.name} (${res.resourceId})`,
        subtitle: `${res.category.toUpperCase()} · ${res.region} · ${formatINR(res.monthlyCostINR)}/mo`,
        onSelect: () => {
          navigate('/platform/operate/infrastructure');
          setCommandPaletteOpen(false);
        },
      });
    }

    // Recommendations
    for (const rec of recommendations.filter((r) => r.workspaceId === activeWorkspaceId)) {
      list.push({
        id: `rec-${rec.id}`,
        category: 'Recommendation',
        title: rec.title,
        subtitle: `${rec.category} · Save ${formatINR(rec.estimatedSavingsMonthlyINR)}/mo`,
        onSelect: () => {
          navigate('/platform/intelligence/recommendations');
          setCommandPaletteOpen(false);
        },
      });
    }

    const q = query.trim().toLowerCase();
    if (!q) return list.slice(0, 28);
    return list.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.subtitle.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
    );
  }, [
    query,
    projects,
    scenarios,
    architecture.resources,
    recommendations,
    activeWorkspaceId,
    navigate,
    probeBackendHealth,
    resetAutoscalingToHackathonDefaults,
    selectProject,
    loadScenarioIntoWorkspace,
    setCommandPaletteOpen,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!commandPaletteOpen) return null;

  const iconForCategory = (cat: PaletteEntry['category']) => {
    switch (cat) {
      case 'Project':
        return <FolderKanban className="w-4 h-4 text-[#2459C9]" />;
      case 'Saved Scenario':
        return <Boxes className="w-4 h-4 text-cyan-600" />;
      case 'Resource':
        return <Server className="w-4 h-4 text-emerald-600" />;
      case 'Recommendation':
        return <Lightbulb className="w-4 h-4 text-amber-600" />;
      case 'Quick Action':
        return <Sparkles className="w-4 h-4 text-[#3B82F6]" />;
      default:
        return <ArrowRight className="w-4 h-4 text-[#425466]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A2540]/40 backdrop-blur-[2px] flex items-start justify-center pt-16 px-4"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-white border border-[#E3E8EE] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E3E8EE]">
          <Search className="w-4 h-4 text-[#2459C9]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((i) => Math.min(entries.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && entries[selectedIndex]) {
                e.preventDefault();
                entries[selectedIndex].onSelect();
              }
            }}
            placeholder="Jump to any page, project, saved scenario, cloud resource, or recommendation..."
            className="flex-1 text-sm text-[#0A2540] placeholder:text-[#5C6B80] outline-none !bg-transparent !border-0 !shadow-none !p-0"
          />
          <button
            onClick={() => setCommandPaletteOpen(false)}
            className="p-1 rounded-md text-[#5C6B80] hover:bg-[#EEF2F7]"
            aria-label="Close command palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[400px] overflow-y-auto divide-y divide-[#EEF2F7]">
          {entries.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#5C6B80]">
              No matching pages, resources, scenarios, or recommendations for "{query}".
            </div>
          ) : (
            entries.map((entry, idx) => (
              <button
                key={entry.id}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={entry.onSelect}
                className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                  idx === selectedIndex ? 'bg-[#EAF4FF]' : 'hover:bg-[#F6F9FC]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-white border border-[#E3E8EE] flex items-center justify-center shrink-0">
                    {iconForCategory(entry.category)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0A2540] truncate">
                      {entry.title}
                    </div>
                    <div className="text-[11px] text-[#5C6B80] truncate">
                      {entry.subtitle}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-white border border-[#E3E8EE] text-[#2459C9] shrink-0">
                  {entry.category}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 bg-[#F6F9FC] border-t border-[#E3E8EE] flex items-center justify-between text-[11px] text-[#5C6B80]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>ESC Close</span>
          </div>
          <span>MEGHASTRA Command Interface</span>
        </div>
      </div>
    </div>
  );
}
