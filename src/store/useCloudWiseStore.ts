import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { APPLICATION_TEMPLATES, OFFICIAL_AUTOSCALING_DEFAULTS } from '@/constants/rateCard';
import {
  SEED_AI_MODELS,
  SEED_APPROVALS,
  SEED_AUDIT_LOGS,
  SEED_BUDGETS,
  SEED_INCIDENTS,
  SEED_INTEGRATIONS,
  SEED_OPTIMIZATION_HISTORY,
  SEED_PIPELINES,
  SEED_PROJECTS,
  SEED_RECOMMENDATIONS,
  SEED_SCENARIOS,
  SEED_TEAM_MEMBERS,
  SEED_WORKSPACES,
} from '@/constants/seedData';
import { checkBackendHealth, getConfiguredApiBaseUrl } from '@/services/api/cloudwiseApi';
import {
  AiModelDeploymentItem,
  ApplicationTemplateId,
  ApprovalOperationRequest,
  ArchitectureDefinition,
  AuditLogEntry,
  BudgetItem,
  CiCdPipelineItem,
  CloudIntegrationItem,
  CloudProvider,
  DeploymentModel,
  IncidentItem,
  InfrastructureResource,
  OperatingEnvironment,
  OptimizationHistoryEntry,
  PlatformRecommendationItem,
  ResourceCategory,
  SavedScenario,
  ScalingPolicyConfig,
  ServiceModel,
  TeamMemberItem,
  WorkloadConfig,
  WorkspaceEntity,
  WorkspaceProject,
} from '@/types/infrastructure';
import {
  calculateCostComparison,
  determineArchitectureModels,
  generateResourcesFromWorkload,
  runAutoscalingSimulation,
} from '@/utils/calculations';

interface BackendStatusState {
  mode: OperatingEnvironment;
  checking: boolean;
  lastCheckedAt: string | null;
  latencyMs: number | null;
  baseUrl: string;
  message: string;
}

interface CloudWiseState {
  workspaces: WorkspaceEntity[];
  projects: WorkspaceProject[];
  activeWorkspaceId: string;
  activeProjectId: string;

  workload: WorkloadConfig;
  architecture: ArchitectureDefinition;

  scenarios: SavedScenario[];
  comparisonScenarioIds: [string, string];

  recommendations: PlatformRecommendationItem[];
  approvals: ApprovalOperationRequest[];
  integrations: CloudIntegrationItem[];
  pipelines: CiCdPipelineItem[];
  aiModels: AiModelDeploymentItem[];
  incidents: IncidentItem[];
  budgets: BudgetItem[];
  optimizationHistory: OptimizationHistoryEntry[];
  teamMembers: TeamMemberItem[];
  auditLogs: AuditLogEntry[];

  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  backendStatus: BackendStatusState;

  // Actions
  setSidebarCollapsed: (collapsed: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  probeBackendHealth: (overrideUrl?: string) => Promise<void>;

  selectWorkspace: (workspaceId: string) => void;
  createWorkspace: (name: string, plan: WorkspaceEntity['plan']) => void;
  selectProject: (projectId: string) => void;
  createProject: (name: string, region: string, monthlyBudgetINR: number, description: string) => void;

  updateWorkload: (patch: Partial<WorkloadConfig>, regenerateGraph?: boolean) => void;
  applyApplicationTemplate: (templateId: ApplicationTemplateId) => void;
  setHourlyTrafficValue: (hour: number, rps: number) => void;
  setHourlyTrafficCurve: (curve: number[]) => void;

  updateArchitectureMeta: (patch: Partial<Omit<ArchitectureDefinition, 'resources' | 'autoscaling'>>) => void;
  updateAutoscalingPolicy: (patch: Partial<ScalingPolicyConfig>) => void;
  resetAutoscalingToHackathonDefaults: () => void;
  regenerateArchitectureGraph: () => void;

  addArchitectureNode: (category: ResourceCategory, name: string) => void;
  updateResourceNode: (id: string, patch: Partial<InfrastructureResource>) => void;
  removeResourceNode: (id: string) => void;
  connectResourceNodes: (sourceId: string, targetId: string) => void;
  updateResourcePosition: (id: string, x: number, y: number) => void;

  saveCurrentScenario: (name: string, description: string, visibility: 'private' | 'public', tags: string[]) => SavedScenario;
  loadScenarioIntoWorkspace: (scenario: SavedScenario) => void;
  updateScenarioMeta: (id: string, patch: Partial<Pick<SavedScenario, 'name' | 'description' | 'visibility' | 'tags'>>) => void;
  duplicateScenario: (id: string) => void;
  deleteScenario: (id: string) => void;
  setComparisonScenarios: (idA: string, idB: string) => void;

  queueRecommendationForApproval: (recId: string) => void;
  dismissRecommendation: (recId: string) => void;

  createProvisioningApproval: (req: Omit<ApprovalOperationRequest, 'id' | 'createdAt' | 'workspaceId' | 'projectId'>) => ApprovalOperationRequest;
  decideApproval: (approvalId: string, decision: 'approved' | 'rejected' | 'executed') => void;

  updateIncidentStatus: (incidentId: string, status: IncidentItem['status']) => void;
  upsertBudget: (budget: Omit<BudgetItem, 'id'> & { id?: string }) => void;
  inviteTeamMember: (name: string, email: string, role: TeamMemberItem['role']) => void;
  updateTeamMemberRole: (memberId: string, role: TeamMemberItem['role']) => void;
  appendAuditLog: (category: AuditLogEntry['category'], action: string, target: string, outcome?: AuditLogEntry['outcome']) => void;
}

const initialWorkload = structuredClone(APPLICATION_TEMPLATES['college-erp'].workload);
const initialModels = determineArchitectureModels(initialWorkload);
const initialAutoscaling: ScalingPolicyConfig = {
  enabled: true,
  minInstances: OFFICIAL_AUTOSCALING_DEFAULTS.minInstances,
  maxInstances: OFFICIAL_AUTOSCALING_DEFAULTS.maxInstances,
  targetUtilizationPct: OFFICIAL_AUTOSCALING_DEFAULTS.targetUtilizationPct,
  scaleUpDelayHours: OFFICIAL_AUTOSCALING_DEFAULTS.scaleUpDelayHours,
  cooldownMinutes: OFFICIAL_AUTOSCALING_DEFAULTS.cooldownMinutes,
  instanceTier: 'medium',
  predictivePrewarm: false,
};

const initialArchitecture: ArchitectureDefinition = {
  version: 'v1.2.0',
  updatedAt: new Date().toISOString(),
  serviceModel: initialModels.serviceModel,
  deploymentModel: initialModels.deploymentModel,
  primaryProvider: 'aws',
  primaryRegion: initialWorkload.dataResidencyRegion,
  multiAz: true,
  cdnEnabled: true,
  wafEnabled: true,
  cacheEnabled: true,
  automatedBackups: true,
  monitoringEnabled: true,
  autoscaling: initialAutoscaling,
  resources: generateResourcesFromWorkload(initialWorkload, {
    workspaceId: 'ws-abes-cloud',
    projectId: 'proj-campus-erp',
    provider: 'aws',
    region: initialWorkload.dataResidencyRegion,
    serviceModel: initialModels.serviceModel,
    cdnEnabled: true,
    wafEnabled: true,
    cacheEnabled: true,
    multiAz: true,
    automatedBackups: true,
    monitoringEnabled: true,
    autoscaling: initialAutoscaling,
  }),
};

export const useCloudWiseStore = create<CloudWiseState>()(
  persist(
    (set, get) => ({
      workspaces: SEED_WORKSPACES,
      projects: SEED_PROJECTS,
      activeWorkspaceId: 'ws-abes-cloud',
      activeProjectId: 'proj-campus-erp',

      workload: initialWorkload,
      architecture: initialArchitecture,

      scenarios: SEED_SCENARIOS,
      comparisonScenarioIds: ['scen-campus-paas', 'scen-quickbite-iaas'],

      recommendations: SEED_RECOMMENDATIONS,
      approvals: SEED_APPROVALS,
      integrations: SEED_INTEGRATIONS,
      pipelines: SEED_PIPELINES,
      aiModels: SEED_AI_MODELS,
      incidents: SEED_INCIDENTS,
      budgets: SEED_BUDGETS,
      optimizationHistory: SEED_OPTIMIZATION_HISTORY,
      teamMembers: SEED_TEAM_MEMBERS,
      auditLogs: SEED_AUDIT_LOGS,

      sidebarCollapsed: false,
      commandPaletteOpen: false,
      backendStatus: {
        mode: 'simulation',
        checking: false,
        lastCheckedAt: null,
        latencyMs: null,
        baseUrl: getConfiguredApiBaseUrl(),
        message: 'Operating in deterministic local Simulation Mode (Backend not yet probed)',
      },

      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

      probeBackendHealth: async (overrideUrl) => {
        const baseUrl = overrideUrl ?? getConfiguredApiBaseUrl();
        set((state) => ({
          backendStatus: {
            ...state.backendStatus,
            checking: true,
            baseUrl,
          },
        }));
        try {
          const res = await checkBackendHealth(baseUrl);
          set({
            backendStatus: {
              mode: 'connected',
              checking: false,
              lastCheckedAt: new Date().toLocaleTimeString(),
              latencyMs: res.latencyMs,
              baseUrl,
              message: `Connected to MEGHASTRA API (${res.payload.status || 'UP'} · ${res.latencyMs}ms)`,
            },
          });
        } catch (err) {
          set({
            backendStatus: {
              mode: 'simulation',
              checking: false,
              lastCheckedAt: new Date().toLocaleTimeString(),
              latencyMs: null,
              baseUrl,
              message:
                err instanceof Error
                  ? err.message
                  : 'Spring Boot backend unreachable — running local deterministic Simulation Mode.',
            },
          });
        }
      },

      selectWorkspace: (workspaceId) => {
        const state = get();
        const wsProjects = state.projects.filter((p) => p.workspaceId === workspaceId);
        const nextProjectId = wsProjects[0]?.id ?? state.activeProjectId;
        set({
          activeWorkspaceId: workspaceId,
          activeProjectId: nextProjectId,
        });
      },

      createWorkspace: (name, plan) => {
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const wsId = `ws-${Date.now()}`;
        const projId = `proj-${Date.now()}`;
        const newWs: WorkspaceEntity = {
          id: wsId,
          name,
          slug,
          plan,
          tenantIsolationMode: 'Strict Schema + RLS',
        };
        const defaultProj: WorkspaceProject = {
          id: projId,
          workspaceId: wsId,
          name: `${name} Core Platform`,
          slug: `${slug}-core`,
          environment: 'Simulation',
          region: 'ap-south-1 (Mumbai)',
          monthlySpendINR: 18400,
          monthlyBudgetINR: 50000,
          resourceCount: 8,
          description: 'Default workspace infrastructure project.',
        };
        set((state) => ({
          workspaces: [...state.workspaces, newWs],
          projects: [...state.projects, defaultProj],
          activeWorkspaceId: wsId,
          activeProjectId: projId,
        }));
        get().appendAuditLog('Security', `Created multi-tenant workspace "${name}"`, wsId);
      },

      selectProject: (projectId) => {
        const state = get();
        const proj = state.projects.find((p) => p.id === projectId);
        if (!proj) return;
        let templateId: ApplicationTemplateId = 'college-erp';
        if (projectId.includes('quickbite')) templateId = 'food-delivery';
        else if (projectId.includes('cortex')) templateId = 'ai-ml';
        else if (projectId.includes('cartpulse')) templateId = 'ecommerce';

        const nextWorkload = structuredClone(APPLICATION_TEMPLATES[templateId].workload);
        nextWorkload.appName = proj.name;
        const models = determineArchitectureModels(nextWorkload);

        set((s) => ({
          activeProjectId: projectId,
          workload: nextWorkload,
          architecture: {
            ...s.architecture,
            serviceModel: models.serviceModel,
            deploymentModel: models.deploymentModel,
            primaryRegion: nextWorkload.dataResidencyRegion,
            resources: generateResourcesFromWorkload(nextWorkload, {
              workspaceId: proj.workspaceId,
              projectId,
              provider: s.architecture.primaryProvider,
              region: nextWorkload.dataResidencyRegion,
              serviceModel: models.serviceModel,
              cdnEnabled: s.architecture.cdnEnabled,
              wafEnabled: s.architecture.wafEnabled,
              cacheEnabled: s.architecture.cacheEnabled,
              multiAz: s.architecture.multiAz,
              automatedBackups: s.architecture.automatedBackups,
              monitoringEnabled: s.architecture.monitoringEnabled,
              autoscaling: s.architecture.autoscaling,
            }),
          },
        }));
      },

      createProject: (name, region, monthlyBudgetINR, description) => {
        const state = get();
        const id = `proj-${Date.now()}`;
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const newProj: WorkspaceProject = {
          id,
          workspaceId: state.activeWorkspaceId,
          name,
          slug,
          environment: 'Simulation',
          region,
          monthlySpendINR: 14400,
          monthlyBudgetINR,
          resourceCount: 8,
          description,
        };
        set((s) => ({
          projects: [...s.projects, newProj],
          activeProjectId: id,
          workload: {
            ...s.workload,
            appName: name,
            dataResidencyRegion: region,
            monthlyBudgetINR,
            description,
          },
        }));
        get().appendAuditLog('Architecture', `Created project "${name}"`, id);
      },

      updateWorkload: (patch, regenerateGraph = true) => {
        set((state) => {
          const nextWorkload: WorkloadConfig = { ...state.workload, ...patch };
          if (patch.hourlyTrafficRps) {
            nextWorkload.peakRps = Math.max(...patch.hourlyTrafficRps, 1);
          }
          const models = determineArchitectureModels(nextWorkload);
          const nextArch: ArchitectureDefinition = {
            ...state.architecture,
            updatedAt: new Date().toISOString(),
            serviceModel: models.serviceModel,
            deploymentModel: models.deploymentModel,
            primaryRegion: nextWorkload.dataResidencyRegion,
            resources: regenerateGraph
              ? generateResourcesFromWorkload(nextWorkload, {
                  workspaceId: state.activeWorkspaceId,
                  projectId: state.activeProjectId,
                  provider: state.architecture.primaryProvider,
                  region: nextWorkload.dataResidencyRegion,
                  serviceModel: models.serviceModel,
                  cdnEnabled: state.architecture.cdnEnabled,
                  wafEnabled: state.architecture.wafEnabled,
                  cacheEnabled: state.architecture.cacheEnabled,
                  multiAz: nextWorkload.availabilityTargetPct >= 99.95 ? true : state.architecture.multiAz,
                  automatedBackups: state.architecture.automatedBackups,
                  monitoringEnabled: state.architecture.monitoringEnabled,
                  autoscaling: state.architecture.autoscaling,
                })
              : state.architecture.resources,
          };
          return { workload: nextWorkload, architecture: nextArch };
        });
      },

      applyApplicationTemplate: (templateId) => {
        const tpl = APPLICATION_TEMPLATES[templateId];
        if (!tpl) return;
        const cloned = structuredClone(tpl.workload);
        const models = determineArchitectureModels(cloned);
        set((state) => ({
          workload: cloned,
          architecture: {
            ...state.architecture,
            updatedAt: new Date().toISOString(),
            serviceModel: models.serviceModel,
            deploymentModel: models.deploymentModel,
            primaryRegion: cloned.dataResidencyRegion,
            multiAz: cloned.availabilityTargetPct >= 99.95,
            resources: generateResourcesFromWorkload(cloned, {
              workspaceId: state.activeWorkspaceId,
              projectId: state.activeProjectId,
              provider: state.architecture.primaryProvider,
              region: cloned.dataResidencyRegion,
              serviceModel: models.serviceModel,
              cdnEnabled: state.architecture.cdnEnabled,
              wafEnabled: state.architecture.wafEnabled,
              cacheEnabled: state.architecture.cacheEnabled,
              multiAz: cloned.availabilityTargetPct >= 99.95,
              automatedBackups: state.architecture.automatedBackups,
              monitoringEnabled: state.architecture.monitoringEnabled,
              autoscaling: state.architecture.autoscaling,
            }),
          },
        }));
        get().appendAuditLog('Architecture', `Applied workload template "${tpl.name}"`, cloned.appName);
      },

      setHourlyTrafficValue: (hour, rps) => {
        const clamped = Math.max(0, Math.round(rps));
        const curve = [...get().workload.hourlyTrafficRps];
        curve[hour] = clamped;
        get().updateWorkload({ hourlyTrafficRps: curve, peakRps: Math.max(...curve, 1) }, true);
      },

      setHourlyTrafficCurve: (curve) => {
        const normalized = curve.slice(0, 24).map((v) => Math.max(0, Math.round(v)));
        get().updateWorkload({ hourlyTrafficRps: normalized, peakRps: Math.max(...normalized, 1) }, true);
      },

      updateArchitectureMeta: (patch) => {
        set((state) => {
          const merged = { ...state.architecture, ...patch, updatedAt: new Date().toISOString() };
          merged.resources = generateResourcesFromWorkload(state.workload, {
            workspaceId: state.activeWorkspaceId,
            projectId: state.activeProjectId,
            provider: merged.primaryProvider as CloudProvider,
            region: merged.primaryRegion,
            serviceModel: merged.serviceModel as ServiceModel,
            cdnEnabled: merged.cdnEnabled,
            wafEnabled: merged.wafEnabled,
            cacheEnabled: merged.cacheEnabled,
            multiAz: merged.multiAz,
            automatedBackups: merged.automatedBackups,
            monitoringEnabled: merged.monitoringEnabled,
            autoscaling: merged.autoscaling,
          });
          return { architecture: merged };
        });
      },

      updateAutoscalingPolicy: (patch) => {
        set((state) => {
          const nextPolicy: ScalingPolicyConfig = { ...state.architecture.autoscaling, ...patch };
          return {
            architecture: {
              ...state.architecture,
              updatedAt: new Date().toISOString(),
              autoscaling: nextPolicy,
              resources: generateResourcesFromWorkload(state.workload, {
                workspaceId: state.activeWorkspaceId,
                projectId: state.activeProjectId,
                provider: state.architecture.primaryProvider,
                region: state.architecture.primaryRegion,
                serviceModel: state.architecture.serviceModel,
                cdnEnabled: state.architecture.cdnEnabled,
                wafEnabled: state.architecture.wafEnabled,
                cacheEnabled: state.architecture.cacheEnabled,
                multiAz: state.architecture.multiAz,
                automatedBackups: state.architecture.automatedBackups,
                monitoringEnabled: state.architecture.monitoringEnabled,
                autoscaling: nextPolicy,
              }),
            },
          };
        });
      },

      resetAutoscalingToHackathonDefaults: () => {
        get().updateAutoscalingPolicy({
          enabled: true,
          targetUtilizationPct: OFFICIAL_AUTOSCALING_DEFAULTS.targetUtilizationPct,
          minInstances: OFFICIAL_AUTOSCALING_DEFAULTS.minInstances,
          maxInstances: OFFICIAL_AUTOSCALING_DEFAULTS.maxInstances,
          scaleUpDelayHours: OFFICIAL_AUTOSCALING_DEFAULTS.scaleUpDelayHours,
          cooldownMinutes: OFFICIAL_AUTOSCALING_DEFAULTS.cooldownMinutes,
        });
      },

      regenerateArchitectureGraph: () => {
        const s = get();
        set({
          architecture: {
            ...s.architecture,
            updatedAt: new Date().toISOString(),
            resources: generateResourcesFromWorkload(s.workload, {
              workspaceId: s.activeWorkspaceId,
              projectId: s.activeProjectId,
              provider: s.architecture.primaryProvider,
              region: s.architecture.primaryRegion,
              serviceModel: s.architecture.serviceModel,
              cdnEnabled: s.architecture.cdnEnabled,
              wafEnabled: s.architecture.wafEnabled,
              cacheEnabled: s.architecture.cacheEnabled,
              multiAz: s.architecture.multiAz,
              automatedBackups: s.architecture.automatedBackups,
              monitoringEnabled: s.architecture.monitoringEnabled,
              autoscaling: s.architecture.autoscaling,
            }),
          },
        });
      },

      addArchitectureNode: (category, name) => {
        const state = get();
        const id = `res-${category}-${Date.now().toString().slice(-4)}`;
        const defaultCosts: Record<ResourceCategory, number> = {
          users: 0,
          dns: 450,
          cdn: 1800,
          'load-balancer': 1800,
          compute: 5760,
          'app-server': 4320,
          database: 5760,
          storage: 1600,
          cache: 2880,
          monitoring: 1200,
          backup: 900,
          security: 1500,
        };
        const newNode: InfrastructureResource = {
          id,
          name,
          resourceId: `${category}-${Math.floor(100 + Math.random() * 899)}`,
          category,
          provider: state.architecture.primaryProvider,
          region: state.architecture.primaryRegion,
          projectId: state.activeProjectId,
          workspaceId: state.activeWorkspaceId,
          environment: 'simulation',
          serviceModel: state.architecture.serviceModel,
          tier: 'medium',
          replicas: 1,
          vcpu: category === 'compute' || category === 'database' ? 4 : undefined,
          memoryGB: category === 'compute' || category === 'database' || category === 'cache' ? 8 : undefined,
          capacityRps: category === 'compute' ? 280 : category === 'app-server' ? 200 : undefined,
          status: 'simulated',
          health: 'healthy',
          utilizationPct: 45,
          monthlyCostINR: defaultCosts[category] ?? 2000,
          dependencies: [],
          position: {
            x: 540 + ((state.architecture.resources.length * 70) % 420),
            y: 90 + ((state.architecture.resources.length * 60) % 340),
          },
          config: { customAdded: true },
          isSimulated: true,
        };
        set((s) => ({
          architecture: {
            ...s.architecture,
            updatedAt: new Date().toISOString(),
            resources: [...s.architecture.resources, newNode],
          },
        }));
        get().appendAuditLog('Architecture', `Added ${category} component "${name}"`, id);
      },

      updateResourceNode: (id, patch) => {
        set((s) => ({
          architecture: {
            ...s.architecture,
            updatedAt: new Date().toISOString(),
            resources: s.architecture.resources.map((r) => (r.id === id ? { ...r, ...patch } : r)),
          },
        }));
      },

      removeResourceNode: (id) => {
        set((s) => ({
          architecture: {
            ...s.architecture,
            updatedAt: new Date().toISOString(),
            resources: s.architecture.resources
              .filter((r) => r.id !== id)
              .map((r) => ({
                ...r,
                dependencies: r.dependencies.filter((dep) => dep !== id),
              })),
          },
        }));
      },

      connectResourceNodes: (sourceId, targetId) => {
        if (sourceId === targetId) return;
        set((s) => ({
          architecture: {
            ...s.architecture,
            resources: s.architecture.resources.map((r) =>
              r.id === sourceId && !r.dependencies.includes(targetId)
                ? { ...r, dependencies: [...r.dependencies, targetId] }
                : r
            ),
          },
        }));
      },

      updateResourcePosition: (id, x, y) => {
        set((s) => ({
          architecture: {
            ...s.architecture,
            resources: s.architecture.resources.map((r) =>
              r.id === id ? { ...r, position: { x, y } } : r
            ),
          },
        }));
      },

      saveCurrentScenario: (name, description, visibility, tags) => {
        const s = get();
        const costs = calculateCostComparison(s.workload);
        const recCost = costs.find((c) => c.recommended) ?? costs[0];
        const sim = runAutoscalingSimulation(s.workload.hourlyTrafficRps, s.architecture.autoscaling);
        const models = determineArchitectureModels(s.workload);
        const now = new Date().toISOString();

        const created: SavedScenario = {
          id: `scen-${Date.now()}`,
          workspaceId: s.activeWorkspaceId,
          projectId: s.activeProjectId,
          name,
          description,
          createdAt: now,
          updatedAt: now,
          visibility,
          tags,
          workload: structuredClone(s.workload),
          architecture: structuredClone(s.architecture),
          estimatedMonthlyINR: recCost.totalMonthlyINR,
          recommendedModel: models.serviceModel,
          deploymentModel: models.deploymentModel as DeploymentModel,
          autoscalingSummary: {
            monthlyDynamicCostINR: sim.monthlyDynamicCostINR,
            monthlySavingsINR: sim.monthlySavingsINR,
            slaBreachHours: sim.slaBreachHours,
            overprovisionedInstanceHours: sim.overprovisionedInstanceHours,
            peakActiveInstances: Math.max(...sim.steps.map((st) => st.activeInstances)),
          },
        };

        set((state) => ({
          scenarios: [created, ...state.scenarios],
        }));
        get().appendAuditLog('Simulation', `Saved scenario "${name}" (${visibility})`, created.id);
        return created;
      },

      loadScenarioIntoWorkspace: (scenario) => {
        set({
          workload: structuredClone(scenario.workload),
          architecture: structuredClone(scenario.architecture),
        });
        get().appendAuditLog('Architecture', `Loaded scenario "${scenario.name}" into active designer`, scenario.id);
      },

      updateScenarioMeta: (id, patch) => {
        set((s) => ({
          scenarios: s.scenarios.map((sc) =>
            sc.id === id ? { ...sc, ...patch, updatedAt: new Date().toISOString() } : sc
          ),
        }));
      },

      duplicateScenario: (id) => {
        const orig = get().scenarios.find((sc) => sc.id === id);
        if (!orig) return;
        const copy: SavedScenario = {
          ...structuredClone(orig),
          id: `scen-${Date.now()}`,
          name: `${orig.name} (Copy)`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((s) => ({ scenarios: [copy, ...s.scenarios] }));
        get().appendAuditLog('Simulation', `Duplicated scenario "${orig.name}"`, copy.id);
      },

      deleteScenario: (id) => {
        set((s) => ({
          scenarios: s.scenarios.filter((sc) => sc.id !== id),
        }));
      },

      setComparisonScenarios: (idA, idB) => {
        set({ comparisonScenarioIds: [idA, idB] });
      },

      queueRecommendationForApproval: (recId) => {
        const s = get();
        const rec = s.recommendations.find((r) => r.id === recId);
        if (!rec || rec.status !== 'open') return;

        const approvalReq: ApprovalOperationRequest = {
          id: `apr-${Date.now().toString().slice(-4)}`,
          workspaceId: s.activeWorkspaceId,
          projectId: s.activeProjectId,
          title: rec.title,
          proposedAction: rec.recommendedAction,
          reason: rec.detected,
          affectedResources: ['asg-app-compute-01'],
          estimatedCostImpactINR: -rec.estimatedSavingsMonthlyINR,
          performanceImpact: rec.performanceImprovement,
          riskLevel: rec.riskLevel,
          rollbackStrategy: 'Automated state snapshot rollback within 5 minutes if SLA degrades.',
          requester: 'Manik Mehra (via Intelligence Hub)',
          createdAt: new Date().toISOString(),
          stage: 'Request Approval',
          status: 'pending',
          isSimulatedExecution: true,
        };

        set((state) => ({
          recommendations: state.recommendations.map((r) =>
            r.id === recId ? { ...r, status: 'queued-approval' } : r
          ),
          approvals: [approvalReq, ...state.approvals],
        }));
        get().appendAuditLog('FinOps', `Queued recommendation "${rec.title}" for approval`, approvalReq.id, 'Pending Approval');
      },

      dismissRecommendation: (recId) => {
        set((s) => ({
          recommendations: s.recommendations.map((r) =>
            r.id === recId ? { ...r, status: 'dismissed' } : r
          ),
        }));
      },

      createProvisioningApproval: (req) => {
        const s = get();
        const created: ApprovalOperationRequest = {
          ...req,
          id: `apr-${Date.now().toString().slice(-4)}`,
          workspaceId: s.activeWorkspaceId,
          projectId: s.activeProjectId,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          approvals: [created, ...state.approvals],
        }));
        get().appendAuditLog('Orchestration', `Created provisioning plan "${created.title}"`, created.id, 'Pending Approval');
        return created;
      },

      decideApproval: (approvalId, decision) => {
        const s = get();
        const target = s.approvals.find((a) => a.id === approvalId);
        if (!target) return;

        const nextStatus: ApprovalOperationRequest['status'] =
          decision === 'approved'
            ? 'approved'
            : decision === 'executed'
            ? 'completed'
            : 'rejected';

        const nextStage: ApprovalOperationRequest['stage'] =
          decision === 'approved'
            ? 'Execute'
            : decision === 'executed'
            ? 'Verify'
            : 'Audit/Rollback';

        set((state) => {
          const nextHistory =
            decision === 'executed' && target.estimatedCostImpactINR < 0
              ? [
                  {
                    id: `opt-${Date.now()}`,
                    projectId: target.projectId,
                    appliedDate: new Date().toISOString().slice(0, 10),
                    actionTitle: target.title,
                    resourceTarget: target.affectedResources.join(', '),
                    expectedMonthlySavingsINR: Math.abs(target.estimatedCostImpactINR),
                    realizedMonthlySavingsINR: Math.abs(target.estimatedCostImpactINR),
                    verificationStatus: 'Monitoring Window' as const,
                  },
                  ...state.optimizationHistory,
                ]
              : state.optimizationHistory;

          return {
            approvals: state.approvals.map((a) =>
              a.id === approvalId ? { ...a, status: nextStatus, stage: nextStage } : a
            ),
            optimizationHistory: nextHistory,
          };
        });

        get().appendAuditLog(
          'Orchestration',
          `Operation "${target.title}" marked ${nextStatus.toUpperCase()} (Simulated Execution)`,
          approvalId,
          decision === 'rejected' ? 'Blocked' : 'Success'
        );
      },

      updateIncidentStatus: (incidentId, status) => {
        set((s) => ({
          incidents: s.incidents.map((inc) =>
            inc.id === incidentId
              ? {
                  ...inc,
                  status,
                  timeline: [
                    ...inc.timeline,
                    {
                      time: new Date().toTimeString().slice(0, 5),
                      message: `Incident status updated to ${status} by operator.`,
                    },
                  ],
                }
              : inc
          ),
        }));
      },

      upsertBudget: (budget) => {
        set((s) => {
          if (budget.id) {
            return {
              budgets: s.budgets.map((b) => (b.id === budget.id ? ({ ...b, ...budget } as BudgetItem) : b)),
            };
          }
          const created: BudgetItem = {
            ...budget,
            id: `bdg-${Date.now()}`,
          };
          return { budgets: [created, ...s.budgets] };
        });
        get().appendAuditLog('FinOps', `Updated budget policy "${budget.name}"`, budget.projectId);
      },

      inviteTeamMember: (name, email, role) => {
        const s = get();
        const member: TeamMemberItem = {
          id: `usr-${Date.now()}`,
          workspaceId: s.activeWorkspaceId,
          name,
          email,
          role,
          status: 'Invited',
          mfaEnabled: false,
          lastActive: 'Invite sent just now',
        };
        set((state) => ({ teamMembers: [...state.teamMembers, member] }));
        get().appendAuditLog('Security', `Invited ${email} with role ${role}`, member.id);
      },

      updateTeamMemberRole: (memberId, role) => {
        set((s) => ({
          teamMembers: s.teamMembers.map((m) => (m.id === memberId ? { ...m, role } : m)),
        }));
        get().appendAuditLog('Security', `Updated member RBAC role to ${role}`, memberId);
      },

      appendAuditLog: (category, action, target, outcome = 'Success') => {
        const s = get();
        const entry: AuditLogEntry = {
          id: `aud-${Date.now()}-${Math.floor(Math.random() * 99)}`,
          workspaceId: s.activeWorkspaceId,
          timestamp: `${new Date().toISOString().replace('T', ' ').slice(0, 19)} UTC`,
          actor: 'Manik Mehra',
          role: 'Owner',
          category,
          action,
          target,
          outcome,
        };
        set((state) => ({
          auditLogs: [entry, ...state.auditLogs.slice(0, 99)],
        }));
      },
    }),
    {
      name: 'cloudwise-platform-store-v1',
      partialize: (state) => ({
        workspaces: state.workspaces,
        projects: state.projects,
        activeWorkspaceId: state.activeWorkspaceId,
        activeProjectId: state.activeProjectId,
        workload: state.workload,
        architecture: state.architecture,
        scenarios: state.scenarios,
        comparisonScenarioIds: state.comparisonScenarioIds,
        recommendations: state.recommendations,
        approvals: state.approvals,
        incidents: state.incidents,
        budgets: state.budgets,
        optimizationHistory: state.optimizationHistory,
        teamMembers: state.teamMembers,
        auditLogs: state.auditLogs,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
