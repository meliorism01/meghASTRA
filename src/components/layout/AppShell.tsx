import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  Menu,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { SIDEBAR_NAVIGATION } from '@/constants/navigation';
import { ABES_RATE_CARD, OFFICIAL_AUTOSCALING_DEFAULTS } from '@/constants/rateCard';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import { WaveformGlyph } from '@/components/common/UIPrimitives';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { TemplateBackground } from '@/components/layout/TemplateBackground';
import { decodeScenarioSharePayload } from '@/utils/calculations';

const PILL_SHORTCUTS = [
  { label: 'Design', path: '/design/workload' },
  { label: 'Architecture', path: '/design/architecture' },
  { label: 'Simulate', path: '/simulate/autoscaling' },
  { label: 'FinOps', path: '/finops/overview' },
  { label: 'Operate', path: '/operate/orchestration' },
];

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    workspaces,
    projects,
    activeWorkspaceId,
    activeProjectId,
    selectWorkspace,
    selectProject,
    createWorkspace,
    sidebarCollapsed,
    setSidebarCollapsed,
    setCommandPaletteOpen,
    approvals,
    recommendations,
    incidents,
    backendStatus,
    probeBackendHealth,
    updateWorkload,
  } = useCloudWiseStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [envPopoverOpen, setEnvPopoverOpen] = useState(false);
  const [newWsModalOpen, setNewWsModalOpen] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [sharedBannerName, setSharedBannerName] = useState<string | null>(null);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  const isCommandCenter =
    location.pathname === '/' || location.pathname === '/overview/command-center';
  const isHeroGlassNav = isCommandCenter && !scrolledPastHero;

  useEffect(() => {
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > 250);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  useEffect(() => {
    probeBackendHealth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const shareToken = params.get('share');
    if (shareToken) {
      const decoded = decodeScenarioSharePayload(shareToken);
      if (decoded?.workload) {
        updateWorkload(decoded.workload, true);
        setSharedBannerName(decoded.name || 'Shared CloudWise Scenario');
      }
    }
  }, [location.search, updateWorkload]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  const workspaceProjects = projects.filter((p) => p.workspaceId === activeWorkspaceId);
  const pendingApprovalsCount = approvals.filter(
    (a) => a.workspaceId === activeWorkspaceId && a.status === 'pending'
  ).length;
  const openRecsCount = recommendations.filter(
    (r) => r.workspaceId === activeWorkspaceId && r.status === 'open'
  ).length;
  const activeIncidentsCount = incidents.filter((i) => i.status !== 'Resolved').length;

  const badgeCount = (key?: 'approvals' | 'recommendations' | 'incidents') => {
    if (key === 'approvals') return pendingApprovalsCount;
    if (key === 'recommendations') return openRecsCount;
    if (key === 'incidents') return activeIncidentsCount;
    return 0;
  };

  const envBadgeConfig =
    backendStatus.mode === 'connected'
      ? {
          label: 'Connected',
          classes: 'bg-[#D3F6EE] text-[#065F46] border-[#9FE6D8]',
          dot: 'bg-[#10B981]',
        }
      : backendStatus.mode === 'production'
      ? {
          label: 'Production',
          classes: 'bg-[#0B0C14] text-white border-[#0B0C14]',
          dot: 'bg-[#5AD1FF]',
        }
      : {
          label: 'Simulation',
          classes: 'bg-[#EAF4FF] text-[#2459C9] border-[#CFE8FF]',
          dot: 'bg-[#2459C9]',
        };

  return (
    <div className="relative min-h-screen flex text-[#0A2540]">
      <TemplateBackground />

      {/* Architectural Left Sidebar Rail */}
      <aside
        className={`${
          mobileMenuOpen
            ? 'fixed inset-y-0 left-0 z-50 w-[256px] shadow-2xl flex bg-white'
            : 'hidden lg:flex bg-white/95 backdrop-blur-md'
        } ${
          sidebarCollapsed && !mobileMenuOpen ? 'w-[68px]' : 'w-[248px]'
        } relative z-30 flex-col border-r border-[#E3E8EE] shrink-0 transition-all duration-200 sticky top-0 h-screen`}
      >
        {/* Sidebar Top Brand & Workspace Switcher */}
        <div className="px-4 h-[64px] border-b border-[#E3E8EE] flex items-center justify-between gap-2 shrink-0">
          <NavLink
            to="/overview/command-center"
            className="flex items-center gap-2.5 min-w-0"
          >
            <WaveformGlyph colorClass="bg-[#0A2540]" size="md" />
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <span className="font-display font-semibold text-[17px] tracking-[-0.03em] text-[#0A2540] truncate">
                cloudwise
              </span>
            )}
          </NavLink>

          {mobileMenuOpen && (
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-full hover:bg-[#EEF2F7] text-[#425466]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scoped Workspace & Project Selector inside Sidebar */}
        {(!sidebarCollapsed || mobileMenuOpen) && (
          <div className="px-3 py-3 border-b border-[#E3E8EE] bg-[#F6F9FC]/70 space-y-2">
            <div className="relative">
              <select
                aria-label="Select Workspace"
                value={activeWorkspaceId}
                onChange={(e) => {
                  if (e.target.value === '__new__') {
                    setNewWsModalOpen(true);
                  } else {
                    selectWorkspace(e.target.value);
                  }
                }}
                className="appearance-none w-full text-[11.5px] font-semibold bg-white border border-[#E3E8EE] rounded-full pl-3 pr-7 py-1.5 text-[#0A2540] cursor-pointer truncate"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
                <option value="__new__">+ New Workspace...</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#5C6B80] absolute right-2.5 top-2 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                aria-label="Select Project"
                value={activeProjectId}
                onChange={(e) => selectProject(e.target.value)}
                className="appearance-none w-full text-[11.5px] font-medium bg-white border border-[#E3E8EE] rounded-full pl-3 pr-7 py-1.5 text-[#425466] cursor-pointer truncate"
              >
                {workspaceProjects.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#5C6B80] absolute right-2.5 top-2 pointer-events-none" />
            </div>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-3.5 px-2.5 space-y-4">
          {SIDEBAR_NAVIGATION.map((group) => {
            const isGroupCollapsed = collapsedGroups[group.id];
            return (
              <div key={group.id}>
                {(!sidebarCollapsed || mobileMenuOpen) && (
                  <button
                    onClick={() =>
                      setCollapsedGroups((prev) => ({
                        ...prev,
                        [group.id]: !prev[group.id],
                      }))
                    }
                    className="w-full flex items-center justify-between px-2.5 mb-1.5 text-[10px] font-mono font-medium uppercase tracking-[0.06em] text-[#5C6B80] hover:text-[#0A2540]"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${
                        isGroupCollapsed ? '-rotate-90' : ''
                      }`}
                    />
                  </button>
                )}
                {!isGroupCollapsed && (
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const count = badgeCount(item.badgeKey);
                      return (
                        <li key={item.path}>
                          <NavLink
                            to={item.path}
                            title={sidebarCollapsed ? `${group.title}: ${item.label}` : undefined}
                            className={({ isActive }) =>
                              `group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[12.5px] transition-all ${
                                isActive
                                  ? 'bg-[#EAF4FF] text-[#0A2540] font-semibold border border-[#2459C9]/40 shadow-[0_1px_2px_rgba(36,89,201,0.08)]'
                                  : 'text-[#425466] font-medium hover:bg-[#F6F9FC] hover:text-[#0A2540] border border-transparent'
                              }`
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <Icon
                                    className={`w-4 h-4 shrink-0 ${
                                      isActive
                                        ? 'text-[#2459C9]'
                                        : 'text-[#5C6B80] group-hover:text-[#0A2540]'
                                    }`}
                                  />
                                  {(!sidebarCollapsed || mobileMenuOpen) && (
                                    <span className="truncate">{item.label}</span>
                                  )}
                                </div>
                                {(!sidebarCollapsed || mobileMenuOpen) && count > 0 && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#0B0C14] text-white">
                                    {count}
                                  </span>
                                )}
                              </>
                            )}
                          </NavLink>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Collapse Footer */}
        <div className="hidden lg:flex items-center justify-between px-3 py-2.5 border-t border-[#E3E8EE] bg-[#F6F9FC]/60">
          {!sidebarCollapsed && (
            <span className="text-[10.5px] font-mono text-[#5C6B80]">
              v1.2 · ABES Rate Card
            </span>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 rounded-lg border border-[#E3E8EE] bg-white hover:bg-[#EEF2F7] text-[#425466] mx-auto lg:mx-0"
            aria-label="Collapse or expand sidebar"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronLeft className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Column with Floating Pill Header & 1px Architectural Frame */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Sticky Floating Pill Navigation Bar (Exact Reference Geometry from Screenshots 1-6) */}
        <div className="sticky top-0 z-30 pt-3.5 pb-2 px-4 sm:px-6 lg:px-8 pointer-events-none">
          <header
            className={`pointer-events-auto max-w-[1260px] mx-auto h-[54px] rounded-full px-3.5 sm:px-5 flex items-center justify-between gap-3 transition-all duration-300 ${
              isHeroGlassNav
                ? 'bg-[#0B1638]/62 backdrop-blur-xl border border-white/[0.14] text-white shadow-[0_12px_32px_rgba(3,10,31,0.35)]'
                : 'ut-nav-pill-light text-[#0A2540]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className={`lg:hidden p-2 rounded-full ${
                  isHeroGlassNav
                    ? 'hover:bg-white/10 text-white'
                    : 'hover:bg-[#EEF2F7] text-[#0A2540]'
                }`}
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>

              <NavLink
                to="/overview/command-center"
                className="flex items-center gap-2 shrink-0 pl-1"
              >
                <WaveformGlyph
                  colorClass={isHeroGlassNav ? 'bg-white' : 'bg-[#0A2540]'}
                  size="sm"
                />
                <span
                  className={`font-display font-semibold text-[15px] tracking-[-0.03em] ${
                    isHeroGlassNav ? 'text-white' : 'text-[#0A2540]'
                  }`}
                >
                  cloudwise
                </span>
              </NavLink>
            </div>

            {/* Center Pill Navigation Links (Visible on xl+ where full horizontal room exists) */}
            <nav className="hidden xl:flex items-center gap-6">
              {PILL_SHORTCUTS.map((link) => {
                const active = location.pathname.startsWith(
                  '/' + link.path.split('/')[1]
                );
                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    className={`text-[13px] transition-colors ${
                      isHeroGlassNav
                        ? active
                          ? 'text-white font-semibold'
                          : 'text-[#DCE9FF]/85 hover:text-white font-medium'
                        : active
                        ? 'text-[#0A2540] font-semibold'
                        : 'text-[#425466] hover:text-[#0A2540] font-medium'
                    }`}
                  >
                    {link.label}
                  </NavLink>
                );
              })}
            </nav>

            {/* Right Controls inside Floating Pill */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                onClick={() => setCommandPaletteOpen(true)}
                aria-label="Open Command Search"
                className={`flex items-center gap-2 p-2 sm:px-3 sm:py-1.5 rounded-full border text-xs transition-colors ${
                  isHeroGlassNav
                    ? 'bg-white/[0.08] hover:bg-white/[0.14] border-white/[0.16] text-[#DCE9FF]'
                    : 'bg-[#F6F9FC] hover:bg-[#EEF2F7] border-[#E3E8EE] text-[#5C6B80]'
                }`}
              >
                <Search
                  className={`w-3.5 h-3.5 ${
                    isHeroGlassNav ? 'text-[#CFE8FF]' : 'text-[#425466]'
                  }`}
                />
                <span className="hidden 2xl:inline">Search...</span>
                <kbd
                  className={`hidden sm:inline-flex items-center gap-0.5 text-[10px] font-mono ${
                    isHeroGlassNav ? 'text-[#CFE8FF]' : 'text-[#425466]'
                  }`}
                >
                  <Command className="w-2.5 h-2.5" />K
                </kbd>
              </button>

              {/* Honest Environment Mode Pill */}
              <div className="relative hidden sm:block">
                <button
                  onClick={() => setEnvPopoverOpen(!envPopoverOpen)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${
                    isHeroGlassNav
                      ? 'bg-white/[0.10] border-white/[0.20] text-white'
                      : envBadgeConfig.classes
                  }`}
                  title="Inspect backend API status"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isHeroGlassNav ? 'bg-[#5AD1FF]' : envBadgeConfig.dot
                    }`}
                  />
                  <span>{envBadgeConfig.label}</span>
                </button>

                {envPopoverOpen && (
                  <div className="absolute right-0 mt-2.5 w-80 cw-card p-4 z-50 shadow-xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-[#0A2540]">
                        Mode: {envBadgeConfig.label}
                      </span>
                      <button
                        onClick={() => probeBackendHealth()}
                        disabled={backendStatus.checking}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2459C9] hover:underline"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${backendStatus.checking ? 'animate-spin' : ''}`}
                        />
                        Probe /health
                      </button>
                    </div>
                    <p className="text-[11px] text-[#425466] leading-relaxed mb-2.5">
                      {backendStatus.message}
                    </p>
                    <div className="cw-surface-subtle p-2.5 text-[11px] space-y-1 font-mono text-[#0A2540]">
                      <div>API: {backendStatus.baseUrl}</div>
                      <div>
                        Last: {backendStatus.lastCheckedAt || 'Checking...'}
                        {backendStatus.latencyMs !== null ? ` (${backendStatus.latencyMs}ms)` : ''}
                      </div>
                    </div>
                    <div className="mt-3 flex justify-between items-center">
                      <button
                        onClick={() => {
                          setEnvPopoverOpen(false);
                          navigate('/workspace/settings');
                        }}
                        className="text-[11px] font-semibold text-[#2459C9] hover:underline"
                      >
                        Configure Backend URL →
                      </button>
                      <button
                        onClick={() => setEnvPopoverOpen(false)}
                        className="text-[11px] text-[#5C6B80]"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className={`relative p-2 rounded-full ${
                    isHeroGlassNav
                      ? 'hover:bg-white/10 text-[#DCE9FF]'
                      : 'hover:bg-[#EEF2F7] text-[#425466]'
                  }`}
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {pendingApprovalsCount + activeIncidentsCount > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#FF8A6B]" />
                  )}
                </button>
                {notificationsOpen && (
                  <div className="absolute right-0 mt-2.5 w-80 cw-card p-3 z-50 shadow-xl">
                    <div className="text-xs font-bold text-[#0A2540] px-2 pb-2 border-b border-[#EEF2F7]">
                      Operational Alerts
                    </div>
                    <div className="divide-y divide-[#EEF2F7] mt-1">
                      <button
                        onClick={() => navigate('/operate/orchestration')}
                        className="w-full text-left py-2.5 px-2 hover:bg-[#F6F9FC] rounded-xl"
                      >
                        <div className="text-xs font-semibold text-[#0A2540]">
                          {pendingApprovalsCount} Pending Approval Request{pendingApprovalsCount === 1 ? '' : 's'}
                        </div>
                        <div className="text-[11px] text-[#5C6B80]">
                          Review proposed infrastructure modifications
                        </div>
                      </button>
                      <button
                        onClick={() => navigate('/intelligence/recommendations')}
                        className="w-full text-left py-2.5 px-2 hover:bg-[#F6F9FC] rounded-xl"
                      >
                        <div className="text-xs font-semibold text-[#0A2540]">
                          {openRecsCount} Active FinOps Recommendations
                        </div>
                        <div className="text-[11px] text-[#5C6B80]">
                          Deterministic cost &amp; scaling improvements
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Docs */}
              <button
                onClick={() => setDocsOpen(true)}
                className={`hidden sm:inline-flex p-2 rounded-full ${
                  isHeroGlassNav
                    ? 'hover:bg-white/10 text-[#DCE9FF]'
                    : 'hover:bg-[#EEF2F7] text-[#425466]'
                }`}
                title="Engineering Reference"
                aria-label="Documentation"
              >
                <BookOpen className="w-4 h-4" />
              </button>

              {/* Profile */}
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className={`hidden sm:inline-flex text-[13px] font-medium px-2 py-1 ${
                    isHeroGlassNav
                      ? 'text-[#DCE9FF] hover:text-white'
                      : 'text-[#425466] hover:text-[#0A2540]'
                  }`}
                >
                  Manik M.
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2.5 w-56 cw-card p-2 z-50 shadow-xl text-xs">
                    <div className="px-2.5 py-2 border-b border-[#EEF2F7]">
                      <div className="font-bold text-[#0A2540]">Manik Mehra</div>
                      <div className="text-[11px] text-[#5C6B80]">Owner · Multi-Tenant Admin</div>
                    </div>
                    <button
                      onClick={() => navigate('/workspace/settings')}
                      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F6F9FC] flex items-center gap-2 text-[#0A2540] mt-1 font-medium"
                    >
                      <User className="w-3.5 h-3.5 text-[#2459C9]" /> Settings &amp; API
                    </button>
                    <button
                      onClick={() => navigate('/intelligence/audit-logs')}
                      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F6F9FC] flex items-center gap-2 text-[#0A2540] font-medium"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#2459C9]" /> Audit Logs
                    </button>
                  </div>
                )}
              </div>

              {/* Signature Pill CTA: White solid pill over dark hero (Screenshot 6), Obsidian solid pill over light sheet (Screenshots 1-5) */}
              <button
                onClick={() => navigate('/intelligence/assistant')}
                className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-[12.5px] font-semibold shrink-0 transition-all ${
                  isHeroGlassNav
                    ? 'bg-white text-[#0A2540] hover:bg-[#F6F9FC] shadow-sm'
                    : 'cw-btn-primary'
                }`}
              >
                AI Copilot
              </button>
            </div>
          </header>
        </div>

        {/* Shared Scenario Hydration Banner */}
        {sharedBannerName && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-2">
            <div className="max-w-[1320px] mx-auto rounded-full bg-[#EAF4FF] border border-[#CFE8FF] px-4 py-2 flex items-center justify-between text-xs text-[#0A2540]">
              <span>
                Loaded shared scenario link into active designer:{' '}
                <strong>{sharedBannerName}</strong>
              </span>
              <button
                onClick={() => {
                  setSharedBannerName(null);
                  navigate(location.pathname, { replace: true });
                }}
                className="text-[#2459C9] font-semibold hover:underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Architectural 1px Framed Page Container (Matching Screenshots 1, 2, 3, 4) */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pb-10">
          <div className="max-w-[1320px] mx-auto border-x border-[#E3E8EE] bg-white/92 min-h-[calc(100vh-80px)] px-4 sm:px-7 lg:px-10 py-6">
            <Outlet />
          </div>
        </main>
      </div>

      <CommandPalette />

      {/* Documentation Modal */}
      {docsOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2540]/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDocsOpen(false)}
        >
          <div
            className="cw-card max-w-2xl w-full p-6 max-h-[85vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E8EE]">
              <div>
                <h2 className="text-lg font-semibold font-display text-[#0A2540]">
                  CloudWise Deterministic Engineering Reference
                </h2>
                <p className="text-xs text-[#5C6B80]">
                  Official Rate Card, Autoscaling Delay Equations &amp; API Integration Spec
                </p>
              </div>
              <button
                onClick={() => setDocsOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#EEF2F7]"
              >
                <X className="w-4 h-4 text-[#425466]" />
              </button>
            </div>
            <div className="mt-4 space-y-4 text-xs text-[#425466]">
              <div>
                <h3 className="font-bold text-[#0A2540] mb-1.5">
                  1. Official CloudWise Rate Card (720 hrs/month)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11px] text-[#0A2540]">
                  <div className="cw-surface-subtle p-2.5">IaaS Small: ₹{ABES_RATE_CARD.IAAS_HOURLY_INR.small}/hr</div>
                  <div className="cw-surface-subtle p-2.5">IaaS Medium: ₹{ABES_RATE_CARD.IAAS_HOURLY_INR.medium}/hr</div>
                  <div className="cw-surface-subtle p-2.5">IaaS Large: ₹{ABES_RATE_CARD.IAAS_HOURLY_INR.large}/hr</div>
                  <div className="cw-surface-subtle p-2.5">Reserved IaaS: 40% Off</div>
                  <div className="cw-surface-subtle p-2.5">PaaS: ₹{ABES_RATE_CARD.PAAS_HOURLY_INR}/hr</div>
                  <div className="cw-surface-subtle p-2.5">SaaS: ₹{ABES_RATE_CARD.SAAS_PER_USER_MONTHLY_INR}/user/mo</div>
                  <div className="cw-surface-subtle p-2.5">On-Prem: ₹2,40,000 / 36m</div>
                  <div className="cw-surface-subtle p-2.5">Power/Upkeep: ₹3,000/mo</div>
                  <div className="cw-surface-subtle p-2.5">Storage ₹2/GB · Xfer ₹5/GB</div>
                </div>
              </div>
              <div>
                <h3 className="font-bold text-[#0A2540] mb-1">
                  2. Autoscaling Formula &amp; 1-Hour Provisioning Delay
                </h3>
                <p className="leading-relaxed">
                  Required instances at hour <code>h</code>:{' '}
                  <code className="px-1.5 py-0.5 rounded bg-[#EEF2F7]">
                    ceil(RPS[h] / (instanceCapacity × {OFFICIAL_AUTOSCALING_DEFAULTS.targetUtilizationPct / 100}))
                  </code>{' '}
                  with minimum <code>{OFFICIAL_AUTOSCALING_DEFAULTS.minInstances}</code> instance and{' '}
                  <code>{OFFICIAL_AUTOSCALING_DEFAULTS.scaleUpDelayHours} hour</code> scale-up lag before newly requested nodes join active capacity.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Workspace Modal */}
      {newWsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2540]/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setNewWsModalOpen(false)}
        >
          <div
            className="cw-card max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold font-display text-[#0A2540] mb-1">
              Create New Workspace
            </h3>
            <p className="text-xs text-[#5C6B80] mb-4">
              Workspaces enforce multi-tenant isolation across projects, budgets, and scenarios.
            </p>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Workspace Name
            </label>
            <input
              value={newWsName}
              onChange={(e) => setNewWsName(e.target.value)}
              placeholder="e.g., Sovereign FinTech Cloud"
              className="w-full px-3.5 py-2 text-xs border rounded-xl mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setNewWsModalOpen(false)}
                className="cw-btn-secondary px-4 py-1.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!newWsName.trim()) return;
                  createWorkspace(newWsName.trim(), 'Enterprise');
                  setNewWsName('');
                  setNewWsModalOpen(false);
                }}
                className="cw-btn-primary px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Create Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
