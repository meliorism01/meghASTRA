import { create } from 'zustand';
import { APPLICATION_TEMPLATES, OFFICIAL_AUTOSCALING_DEFAULTS } from '@/constants/rateCard';
import {
  approvalApi,
  architectureApi,
  BackendScenarioRecord,
  budgetApi,
  checkBackendHealth,
  getConfiguredApiBaseUrl,
  identityApi,
  infrastructureApi,
  monitoringApi,
  MonitoringMetricPointRecord,
  platformBootstrapApi,
  projectApi,
  recommendationApi,
  scenarioApi,
  workloadApi,
  workspaceApi,
} from '@/services/api/cloudwiseApi';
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

interface HydrationState {
  loading: boolean;
  hydrated: boolean;
  error: string | null;
  lastMutationError: string | null;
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
  monitoringPoints: MonitoringMetricPointRecord[];
  monitoringProvenance: string;
  teamMembers: TeamMemberItem[];
  auditLogs: AuditLogEntry[];

  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  backendStatus: BackendStatusState;
  hydrationState: HydrationState;

  // Actions
  setSidebarCollapsed: (collapsed: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  clearMutationError: () => void;
  probeBackendHealth: (overrideUrl?: string) => Promise<void>;
  hydrateFromBackend: (projectId?: string) => Promise<void>;
  verifyCloudIntegration: (accountId: string) => Promise<{
    liveCredentialsPresent: boolean;
    missingEnvironmentVariables: string[];
    status: string;
  }>;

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

  saveCurrentScenario: (
    name: string,
    description: string,
    visibility: 'private' | 'public',
    tags: string[]
  ) => SavedScenario;
  loadScenarioIntoWorkspace: (scenario: SavedScenario) => void;
  updateScenarioMeta: (
    id: string,
    patch: Partial<Pick<SavedScenario, 'name' | 'description' | 'visibility' | 'tags'>>
  ) => void;
  duplicateScenario: (id: string) => void;
  deleteScenario: (id: string) => void;
  setComparisonScenarios: (idA: string, idB: string) => void;

  queueRecommendationForApproval: (recId: string) => void;
  dismissRecommendation: (recId: string) => void;

  createProvisioningApproval: (
    req: Omit<ApprovalOperationRequest, 'id' | 'createdAt' | 'workspaceId' | 'projectId'>
  ) => ApprovalOperationRequest;
  decideApproval: (approvalId: string, decision: 'approved' | 'rejected' | 'executed') => void;

  updateIncidentStatus: (incidentId: string, status: IncidentItem['status']) => void;
  upsertBudget: (budget: Omit<BudgetItem, 'id'> & { id?: string }) => void;
  inviteTeamMember: (name: string, email: string, role: TeamMemberItem['role']) => void;
  updateTeamMemberRole: (memberId: string, role: TeamMemberItem['role']) => void;
  appendAuditLog: (
    category: AuditLogEntry['category'],
    action: string,
    target: string,
    outcome?: AuditLogEntry['outcome']
  ) => void;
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
  version: 'v1.0.0',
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
  resources: [],
};

let workloadDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let positionDebounceTimer: ReturnType<typeof setTimeout> | null = null;

function mapBackendScenario(
  rec: BackendScenarioRecord,
  fallbackWsId: string,
  fallbackProjId: string,
  fallbackWl: WorkloadConfig,
  fallbackArch: ArchitectureDefinition
): SavedScenario {
  let wl: WorkloadConfig = structuredClone(fallbackWl);
  try {
    const parsed = JSON.parse(rec.workloadJson) as Partial<WorkloadConfig>;
    wl = { ...wl, ...parsed };
    if (!Array.isArray(wl.hourlyTrafficRps) || wl.hourlyTrafficRps.length !== 24) {
      wl.hourlyTrafficRps = structuredClone(fallbackWl.hourlyTrafficRps);
    }
  } catch {
    // keep fallback shape if compact JSON
  }

  let arch: ArchitectureDefinition = structuredClone(fallbackArch);
  if (rec.architectureJson) {
    try {
      const parsedArch = JSON.parse(rec.architectureJson) as Partial<ArchitectureDefinition>;
      arch = { ...arch, ...parsedArch };
    } catch {
      // ignore
    }
  }

  const sim = runAutoscalingSimulation(wl.hourlyTrafficRps, arch.autoscaling);
  return {
    id: rec.id,
    workspaceId: rec.workspaceId || fallbackWsId,
    projectId: fallbackProjId,
    name: rec.name,
    description: rec.description || '',
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
    visibility: rec.visibility === 'SHARED' || rec.visibility === 'PUBLIC' ? 'public' : 'private',
    tags: [rec.recommendedModel, rec.deploymentModel],
    workload: wl,
    architecture: arch,
    estimatedMonthlyINR: rec.estimatedMonthlyInr,
    recommendedModel: (rec.recommendedModel as ServiceModel) || 'PaaS',
    deploymentModel: (rec.deploymentModel as DeploymentModel) || 'Public Cloud',
    autoscalingSummary: {
      monthlyDynamicCostINR: sim.monthlyDynamicCostINR,
      monthlySavingsINR: sim.monthlySavingsINR,
      slaBreachHours: sim.slaBreachHours,
      overprovisionedInstanceHours: sim.overprovisionedInstanceHours,
      peakActiveInstances: Math.max(...sim.steps.map((st) => st.activeInstances)),
    },
  };
}

export const useCloudWiseStore = create<CloudWiseState>()((set, get) => ({
  workspaces: [],
  projects: [],
  activeWorkspaceId: '',
  activeProjectId: '',

  workload: initialWorkload,
  architecture: initialArchitecture,

  scenarios: [],
  comparisonScenarioIds: ['', ''],

  recommendations: [],
  approvals: [],
  integrations: [],
  pipelines: [],
  aiModels: [],
  incidents: [],
  budgets: [],
  optimizationHistory: [],
  monitoringPoints: [],
  monitoringProvenance: 'SIMULATED',
  teamMembers: [],
  auditLogs: [],

  sidebarCollapsed: false,
  commandPaletteOpen: false,
  backendStatus: {
    mode: 'simulation',
    checking: false,
    lastCheckedAt: null,
    latencyMs: null,
    baseUrl: getConfiguredApiBaseUrl(),
    message: 'Connecting to MEGHASTRA SQL Backend...',
  },
  hydrationState: {
    loading: false,
    hydrated: false,
    error: null,
    lastMutationError: null,
  },

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  clearMutationError: () =>
    set((s) => ({
      hydrationState: { ...s.hydrationState, lastMutationError: null, error: null },
    })),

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
          message: `Connected to MEGHASTRA SQL API (${res.payload.status || 'UP'} · ${res.latencyMs}ms)`,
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
              : 'Spring Boot backend unreachable.',
        },
      });
    }
  },

  hydrateFromBackend: async (projectId) => {
    set((s) => ({
      hydrationState: { ...s.hydrationState, loading: true, error: null },
    }));
    try {
      const { data, latencyMs } = await platformBootstrapApi.bootstrap(projectId);
      const mappedScenarios = (data.scenarios || []).map((sc) =>
        mapBackendScenario(
          sc,
          data.activeWorkspaceId,
          data.activeProjectId,
          data.workload,
          data.architecture
        )
      );
      const firstId = mappedScenarios[0]?.id ?? '';
      const secondId = mappedScenarios[1]?.id ?? firstId;

      set({
        workspaces: data.workspaces || [],
        projects: data.projects || [],
        activeWorkspaceId: data.activeWorkspaceId,
        activeProjectId: data.activeProjectId,
        workload: data.workload,
        architecture: data.architecture,
        scenarios: mappedScenarios,
        comparisonScenarioIds: [firstId, secondId],
        recommendations: data.recommendations || [],
        approvals: data.approvals || [],
        integrations: data.integrations || [],
        pipelines: data.pipelines || [],
        aiModels: data.aiModels || [],
        incidents: data.incidents || [],
        budgets: data.budgets || [],
        optimizationHistory: data.optimizationHistory || [],
        monitoringPoints: data.monitoring?.points || [],
        monitoringProvenance: data.monitoring?.provenance || 'SIMULATED',
        teamMembers: data.teamMembers || [],
        auditLogs: data.auditLogs || [],
        backendStatus: {
          mode: 'connected',
          checking: false,
          lastCheckedAt: new Date().toLocaleTimeString(),
          latencyMs,
          baseUrl: getConfiguredApiBaseUrl(),
          message: `Connected to MEGHASTRA SQL API (Hydrated in ${latencyMs}ms)`,
        },
        hydrationState: {
          loading: false,
          hydrated: true,
          error: null,
          lastMutationError: null,
        },
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to hydrate workspace state from MEGHASTRA backend.';
      set((s) => ({
        hydrationState: {
          ...s.hydrationState,
          loading: false,
          error: msg,
        },
      }));
    }
  },

  verifyCloudIntegration: async (accountId) => {
    const { data } = await infrastructureApi.verifyCloudAccount(accountId);
    set((s) => ({
      integrations: s.integrations.map((item) =>
        item.id === accountId
          ? {
              ...item,
              status: data.status,
              lastSync: data.lastSync,
              permissionsStatus: data.permissionsStatus,
            }
          : item
      ),
    }));
    return {
      liveCredentialsPresent: data.liveCredentialsPresent,
      missingEnvironmentVariables: data.missingEnvironmentVariables || [],
      status: data.status,
    };
  },

  selectWorkspace: (workspaceId) => {
    const state = get();
    const wsProjects = state.projects.filter((p) => p.workspaceId === workspaceId);
    const nextProjectId = wsProjects[0]?.id;
    set({ activeWorkspaceId: workspaceId });
    if (nextProjectId) {
      void get().hydrateFromBackend(nextProjectId);
    }
  },

  createWorkspace: (name, plan) => {
    void (async () => {
      try {
        const { data: ws } = await workspaceApi.create(name, 'Production');
        const { data: proj } = await projectApi.create({
          workspaceId: ws.id,
          name: `${name} Core Platform`,
          region: 'ap-south-1 (Mumbai)',
          monthlyBudgetInr: 50000,
          description: `Default ${plan} workspace project.`,
        });
        await get().hydrateFromBackend(proj.id);
      } catch (err) {
        set((s) => ({
          hydrationState: {
            ...s.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Workspace creation rejected by backend.',
          },
        }));
      }
    })();
  },

  selectProject: (projectId) => {
    set({ activeProjectId: projectId });
    void get().hydrateFromBackend(projectId);
  },

  createProject: (name, region, monthlyBudgetINR, description) => {
    const wsId = get().activeWorkspaceId;
    void (async () => {
      try {
        const { data: created } = await projectApi.create({
          workspaceId: wsId,
          name,
          region,
          monthlyBudgetInr: monthlyBudgetINR,
          description,
        });
        await get().hydrateFromBackend(created.id);
      } catch (err) {
        set((s) => ({
          hydrationState: {
            ...s.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Project creation failed on backend.',
          },
        }));
      }
    })();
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
              multiAz:
                nextWorkload.availabilityTargetPct >= 99.95
                  ? true
                  : state.architecture.multiAz,
              automatedBackups: state.architecture.automatedBackups,
              monitoringEnabled: state.architecture.monitoringEnabled,
              autoscaling: state.architecture.autoscaling,
            })
          : state.architecture.resources,
      };
      return { workload: nextWorkload, architecture: nextArch };
    });

    if (workloadDebounceTimer) clearTimeout(workloadDebounceTimer);
    workloadDebounceTimer = setTimeout(() => {
      const { activeProjectId, activeWorkspaceId, workload } = get();
      if (!activeProjectId) return;
      void (async () => {
        try {
          const { data: savedWl } = await workloadApi.save(
            activeProjectId,
            workload,
            regenerateGraph,
            activeWorkspaceId
          );
          if (regenerateGraph) {
            const { data: savedArch } = await architectureApi.getBlueprint(
              activeProjectId,
              activeWorkspaceId
            );
            set({ workload: savedWl, architecture: savedArch });
          } else {
            set({ workload: savedWl });
          }
        } catch (err) {
          set((s) => ({
            hydrationState: {
              ...s.hydrationState,
              lastMutationError:
                err instanceof Error ? err.message : 'Failed to persist workload to SQL.',
            },
          }));
        }
      })();
    }, 280);
  },

  applyApplicationTemplate: (templateId) => {
    const tpl = APPLICATION_TEMPLATES[templateId];
    if (!tpl) return;
    get().updateWorkload(structuredClone(tpl.workload), true);
  },

  setHourlyTrafficValue: (hour, rps) => {
    const clamped = Math.max(1, Math.round(rps));
    const curve = [...get().workload.hourlyTrafficRps];
    curve[hour] = clamped;
    get().updateWorkload({ hourlyTrafficRps: curve, peakRps: Math.max(...curve, 1) }, true);
  },

  setHourlyTrafficCurve: (curve) => {
    const normalized = curve.slice(0, 24).map((v) => Math.max(1, Math.round(v)));
    get().updateWorkload(
      { hourlyTrafficRps: normalized, peakRps: Math.max(...normalized, 1) },
      true
    );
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

    const { activeProjectId, activeWorkspaceId } = get();
    if (!activeProjectId) return;
    void (async () => {
      try {
        const { data } = await architectureApi.saveBlueprint(
          activeProjectId,
          patch as Record<string, unknown>,
          activeWorkspaceId
        );
        set({ architecture: data });
      } catch (err) {
        set((s) => ({
          hydrationState: {
            ...s.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Architecture update rejected by backend.',
          },
        }));
      }
    })();
  },

  updateAutoscalingPolicy: (patch) => {
    const nextPolicy: ScalingPolicyConfig = { ...get().architecture.autoscaling, ...patch };
    set((state) => ({
      architecture: {
        ...state.architecture,
        updatedAt: new Date().toISOString(),
        autoscaling: nextPolicy,
      },
    }));

    const { activeProjectId, activeWorkspaceId } = get();
    if (!activeProjectId) return;
    void (async () => {
      try {
        const { data } = await architectureApi.saveBlueprint(
          activeProjectId,
          { autoscaling: nextPolicy },
          activeWorkspaceId
        );
        set({ architecture: data });
      } catch (err) {
        set((s) => ({
          hydrationState: {
            ...s.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Failed to persist autoscaling policy.',
          },
        }));
      }
    })();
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
    const { activeProjectId, activeWorkspaceId } = get();
    if (!activeProjectId) return;
    void (async () => {
      try {
        const { data } = await architectureApi.saveBlueprint(
          activeProjectId,
          { regenerate: true },
          activeWorkspaceId
        );
        set({ architecture: data });
      } catch (err) {
        set((s) => ({
          hydrationState: {
            ...s.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Failed to regenerate IRM topology.',
          },
        }));
      }
    })();
  },

  addArchitectureNode: (category, name) => {
    const state = get();
    const id = `res-${category}-${Date.now().toString().slice(-5)}`;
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
      health: 'simulated',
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

    if (state.activeProjectId) {
      void architectureApi
        .upsertNode(state.activeProjectId, newNode, state.activeWorkspaceId)
        .catch((err) => {
          set((s) => ({
            hydrationState: {
              ...s.hydrationState,
              lastMutationError:
                err instanceof Error ? err.message : 'Failed to save IRM node.',
            },
          }));
          void get().hydrateFromBackend(state.activeProjectId);
        });
    }
  },

  updateResourceNode: (id, patch) => {
    set((s) => ({
      architecture: {
        ...s.architecture,
        updatedAt: new Date().toISOString(),
        resources: s.architecture.resources.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      },
    }));
    const { activeProjectId, activeWorkspaceId, architecture } = get();
    const updatedNode = architecture.resources.find((r) => r.id === id);
    if (activeProjectId && updatedNode) {
      void architectureApi
        .upsertNode(activeProjectId, updatedNode, activeWorkspaceId)
        .catch((err) => {
          set((s) => ({
            hydrationState: {
              ...s.hydrationState,
              lastMutationError:
                err instanceof Error ? err.message : 'Failed to update IRM node.',
            },
          }));
        });
    }
  },

  removeResourceNode: (id) => {
    const { activeProjectId, activeWorkspaceId } = get();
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
    if (activeProjectId) {
      void architectureApi
        .removeNode(activeProjectId, id, activeWorkspaceId)
        .catch((err) => {
          set((s) => ({
            hydrationState: {
              ...s.hydrationState,
              lastMutationError:
                err instanceof Error ? err.message : 'Failed to delete IRM node.',
            },
          }));
          void get().hydrateFromBackend(activeProjectId);
        });
    }
  },

  connectResourceNodes: (sourceId, targetId) => {
    if (sourceId === targetId) return;
    const { activeProjectId, activeWorkspaceId } = get();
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
    if (activeProjectId) {
      void architectureApi
        .connectNodes(activeProjectId, sourceId, targetId, 'HTTPS/TLS', activeWorkspaceId)
        .then(({ data }) => set({ architecture: data }))
        .catch((err) => {
          set((s) => ({
            hydrationState: {
              ...s.hydrationState,
              lastMutationError:
                err instanceof Error ? err.message : 'Failed to connect IRM nodes.',
            },
          }));
        });
    }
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
    if (positionDebounceTimer) clearTimeout(positionDebounceTimer);
    positionDebounceTimer = setTimeout(() => {
      const { activeProjectId, activeWorkspaceId, architecture } = get();
      const target = architecture.resources.find((r) => r.id === id);
      if (activeProjectId && target) {
        void architectureApi
          .upsertNode(activeProjectId, target, activeWorkspaceId)
          .catch(() => {});
      }
    }, 350);
  },

  saveCurrentScenario: (name, description, visibility, tags) => {
    const s = get();
    const costs = calculateCostComparison(s.workload);
    const recCost = costs.find((c) => c.recommended) ?? costs[0];
    const sim = runAutoscalingSimulation(
      s.workload.hourlyTrafficRps,
      s.architecture.autoscaling
    );
    const models = determineArchitectureModels(s.workload);
    const now = new Date().toISOString();

    const optimistic: SavedScenario = {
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

    set((state) => ({ scenarios: [optimistic, ...state.scenarios] }));

    void scenarioApi
      .create(
        {
          name,
          description,
          workspaceId: s.activeWorkspaceId,
          recommendedModel: models.serviceModel,
          deploymentModel: models.deploymentModel,
          estimatedMonthlyInr: recCost.totalMonthlyINR,
          workloadJson: JSON.stringify(s.workload),
          architectureJson: JSON.stringify(s.architecture),
        },
        s.activeWorkspaceId
      )
      .then(({ data }) => {
        const persisted = mapBackendScenario(
          data,
          s.activeWorkspaceId,
          s.activeProjectId,
          s.workload,
          s.architecture
        );
        set((state) => ({
          scenarios: state.scenarios.map((item) =>
            item.id === optimistic.id ? persisted : item
          ),
        }));
      })
      .catch((err) => {
        set((state) => ({
          scenarios: state.scenarios.filter((item) => item.id !== optimistic.id),
          hydrationState: {
            ...state.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Scenario save rejected by backend.',
          },
        }));
      });

    return optimistic;
  },

  loadScenarioIntoWorkspace: (scenario) => {
    get().updateWorkload(structuredClone(scenario.workload), true);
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
    get().saveCurrentScenario(
      `${orig.name} (Copy)`,
      orig.description,
      orig.visibility,
      orig.tags
    );
  },

  deleteScenario: (id) => {
    const prev = get().scenarios;
    set((s) => ({ scenarios: s.scenarios.filter((sc) => sc.id !== id) }));
    void scenarioApi.remove(id, get().activeWorkspaceId).catch((err) => {
      set((s) => ({
        scenarios: prev,
        hydrationState: {
          ...s.hydrationState,
          lastMutationError:
            err instanceof Error ? err.message : 'Scenario deletion rejected by backend.',
        },
      }));
    });
  },

  setComparisonScenarios: (idA, idB) => {
    set({ comparisonScenarioIds: [idA, idB] });
  },

  queueRecommendationForApproval: (recId) => {
    const s = get();
    const rec = s.recommendations.find((r) => r.id === recId);
    if (!rec || rec.status !== 'open') return;

    void (async () => {
      try {
        await recommendationApi.updateStatus(recId, 'queued-approval', s.activeWorkspaceId);
        const { data: createdApproval } = await approvalApi.create(
          {
            projectId: s.activeProjectId,
            title: rec.title,
            proposedAction: rec.recommendedAction,
            reason: rec.detected,
            affectedResources: ['asg-app-compute-01'],
            estimatedCostImpactINR: -rec.estimatedSavingsMonthlyINR,
            performanceImpact: rec.performanceImprovement,
            riskLevel: rec.riskLevel,
            rollbackStrategy:
              'Revert to previous immutable ArchitectureVersion snapshot if SLA degrades.',
          },
          s.activeWorkspaceId
        );
        set((state) => ({
          recommendations: state.recommendations.map((r) =>
            r.id === recId ? { ...r, status: 'queued-approval' } : r
          ),
          approvals: [createdApproval, ...state.approvals],
        }));
      } catch (err) {
        set((state) => ({
          hydrationState: {
            ...state.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Failed to queue recommendation for approval.',
          },
        }));
      }
    })();
  },

  dismissRecommendation: (recId) => {
    void recommendationApi
      .updateStatus(recId, 'dismissed', get().activeWorkspaceId)
      .then(() => {
        set((s) => ({
          recommendations: s.recommendations.map((r) =>
            r.id === recId ? { ...r, status: 'dismissed' } : r
          ),
        }));
      })
      .catch((err) => {
        set((s) => ({
          hydrationState: {
            ...s.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Recommendation dismissal rejected by backend.',
          },
        }));
      });
  },

  createProvisioningApproval: (req) => {
    const s = get();
    const optimistic: ApprovalOperationRequest = {
      ...req,
      id: `apr-${Date.now().toString().slice(-5)}`,
      workspaceId: s.activeWorkspaceId,
      projectId: s.activeProjectId,
      createdAt: new Date().toISOString(),
    };

    void approvalApi
      .create(
        {
          ...req,
          projectId: s.activeProjectId,
        },
        s.activeWorkspaceId
      )
      .then(({ data }) => {
        set((state) => ({ approvals: [data, ...state.approvals] }));
      })
      .catch((err) => {
        set((state) => ({
          hydrationState: {
            ...state.hydrationState,
            lastMutationError:
              err instanceof Error
                ? err.message
                : 'Provisioning plan submission rejected by backend.',
          },
        }));
      });

    return optimistic;
  },

  decideApproval: (approvalId, decision) => {
    const { activeWorkspaceId, activeProjectId } = get();
    void (async () => {
      try {
        const { data: updated } = await approvalApi.decide(
          approvalId,
          decision,
          activeWorkspaceId
        );
        set((state) => ({
          approvals: state.approvals.map((a) => (a.id === approvalId ? updated : a)),
        }));
        if (decision === 'executed') {
          await get().hydrateFromBackend(activeProjectId);
        }
      } catch (err) {
        set((state) => ({
          hydrationState: {
            ...state.hydrationState,
            lastMutationError:
              err instanceof Error
                ? err.message
                : 'Approval decision rejected by backend RBAC or policy guardrail.',
          },
        }));
      }
    })();
  },

  updateIncidentStatus: (incidentId, status) => {
    void monitoringApi
      .updateIncident(incidentId, status)
      .then(({ data }) => {
        set((s) => ({
          incidents: s.incidents.map((inc) => (inc.id === incidentId ? data : inc)),
        }));
      })
      .catch((err) => {
        set((s) => ({
          hydrationState: {
            ...s.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Incident status update rejected by backend.',
          },
        }));
      });
  },

  upsertBudget: (budget) => {
    const { activeWorkspaceId } = get();
    void budgetApi
      .upsert(budget, activeWorkspaceId)
      .then(({ data }) => {
        set((s) => {
          const exists = s.budgets.some((b) => b.id === data.id);
          return {
            budgets: exists
              ? s.budgets.map((b) => (b.id === data.id ? data : b))
              : [data, ...s.budgets],
          };
        });
      })
      .catch((err) => {
        set((s) => ({
          hydrationState: {
            ...s.hydrationState,
            lastMutationError:
              err instanceof Error
                ? err.message
                : 'FinOps budget update rejected by backend RBAC.',
          },
        }));
      });
  },

  inviteTeamMember: (name, email, role) => {
    const { activeWorkspaceId, activeProjectId } = get();
    const mappedRole =
      role === 'Owner'
        ? 'ORG_OWNER'
        : role === 'Admin'
        ? 'ORG_ADMIN'
        : role === 'Viewer'
        ? 'VIEWER'
        : 'DEVELOPER';
    void identityApi
      .inviteMember({ name, email, role: mappedRole, workspaceId: activeWorkspaceId })
      .then(() => get().hydrateFromBackend(activeProjectId))
      .catch((err) => {
        set((s) => ({
          hydrationState: {
            ...s.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Member invitation rejected by backend RBAC.',
          },
        }));
      });
  },

  updateTeamMemberRole: (memberId, role) => {
    const { activeProjectId } = get();
    const mappedRole =
      role === 'Owner'
        ? 'ORG_OWNER'
        : role === 'Admin'
        ? 'ORG_ADMIN'
        : role === 'Viewer'
        ? 'VIEWER'
        : 'DEVELOPER';
    void identityApi
      .updateMemberRole(memberId, mappedRole)
      .then(() => get().hydrateFromBackend(activeProjectId))
      .catch((err) => {
        set((s) => ({
          hydrationState: {
            ...s.hydrationState,
            lastMutationError:
              err instanceof Error ? err.message : 'Role update rejected by backend RBAC.',
          },
        }));
      });
  },

  appendAuditLog: (category, action, target, outcome = 'Success') => {
    const s = get();
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 99)}`,
      workspaceId: s.activeWorkspaceId,
      timestamp: new Date().toISOString(),
      actor: 'Session Operator',
      role: 'Authenticated',
      category,
      action,
      target,
      outcome,
    };
    set((state) => ({
      auditLogs: [entry, ...state.auditLogs.slice(0, 99)],
    }));
  },
}));
