export type CloudProvider = 'aws' | 'azure' | 'gcp' | 'on-premise' | 'supabase' | 'hybrid';

export type ServiceModel = 'IaaS' | 'PaaS' | 'SaaS';

export type DeploymentModel = 'Public Cloud' | 'Private Cloud' | 'Hybrid Cloud' | 'Community Cloud';

export type OperatingEnvironment = 'simulation' | 'connected' | 'production';

export type ResourceCategory =
  | 'users'
  | 'dns'
  | 'cdn'
  | 'load-balancer'
  | 'compute'
  | 'app-server'
  | 'database'
  | 'storage'
  | 'cache'
  | 'monitoring'
  | 'backup'
  | 'security';

export type InstanceSizeTier = 'small' | 'medium' | 'large';

export type HealthStatus = 'healthy' | 'degraded' | 'critical' | 'simulated' | 'provisioning';

export type ApplicationTemplateId =
  | 'college-erp'
  | 'food-delivery'
  | 'ecommerce'
  | 'saas-app'
  | 'cms'
  | 'ai-ml'
  | 'custom';

export interface WorkloadConfig {
  appName: string;
  templateId: ApplicationTemplateId;
  appType: 'Web Application' | 'Mobile + API Backend' | 'Enterprise Portal' | 'Microservices Platform' | 'AI/ML Inference Service';
  description: string;
  appCategory: 'Education' | 'Logistics & Commerce' | 'Retail E-Commerce' | 'B2B SaaS' | 'Media & Publishing' | 'AI / Data Intensive' | 'General';
  expectedUsers: number;
  concurrentUsers: number;
  peakRps: number;
  storageGB: number;
  monthlyDataTransferGB: number;
  osControlRequired: boolean;
  strictDataResidency: boolean;
  dataResidencyRegion: string;
  monthlyBudgetINR: number;
  availabilityTargetPct: number; // e.g. 99.9, 99.95, 99.99
  maxLatencyMs: number;
  hourlyTrafficRps: number[]; // length 24 (00:00 .. 23:00)
}

export interface ScalingPolicyConfig {
  enabled: boolean;
  minInstances: number;
  maxInstances: number;
  targetUtilizationPct: number; // default 70
  scaleUpDelayHours: number; // default 1
  cooldownMinutes: number;
  instanceTier: InstanceSizeTier;
  predictivePrewarm: boolean;
}

export interface InfrastructureResource {
  id: string;
  name: string;
  resourceId: string;
  category: ResourceCategory;
  provider: CloudProvider;
  region: string;
  projectId: string;
  workspaceId: string;
  environment: 'production' | 'staging' | 'development' | 'simulation';
  serviceModel: ServiceModel;
  tier?: InstanceSizeTier;
  replicas: number;
  vcpu?: number;
  memoryGB?: number;
  storageGB?: number;
  capacityRps?: number;
  status: 'running' | 'standby' | 'stopped' | 'simulated' | 'pending-approval';
  health: HealthStatus;
  utilizationPct: number;
  monthlyCostINR: number;
  dependencies: string[]; // IDs of downstream resources
  position: { x: number; y: number };
  config: Record<string, string | number | boolean>;
  isSimulated: boolean;
}

export interface ArchitectureDefinition {
  version: string;
  updatedAt: string;
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  primaryProvider: CloudProvider;
  primaryRegion: string;
  multiAz: boolean;
  cdnEnabled: boolean;
  wafEnabled: boolean;
  cacheEnabled: boolean;
  automatedBackups: boolean;
  monitoringEnabled: boolean;
  autoscaling: ScalingPolicyConfig;
  resources: InfrastructureResource[];
}

export type EnterpriseRole =
  | 'SUPER_ADMIN'
  | 'ORG_OWNER'
  | 'ORG_ADMIN'
  | 'CLOUD_ARCHITECT'
  | 'DEVELOPER'
  | 'FINANCE_MANAGER'
  | 'VIEWER';

export interface EightModelComparisonEntry {
  id:
    | 'iaas'
    | 'paas'
    | 'saas'
    | 'public-cloud'
    | 'private-cloud'
    | 'hybrid-cloud'
    | 'community-cloud'
    | 'on-premise';
  name: string;
  axis: 'Service Model' | 'Deployment Model';
  estimatedMonthlyINR: number;
  suitabilityScore: number;
  controlLevel: 'Full OS & Kernel' | 'Managed Runtime' | 'Vendor Managed' | 'Dedicated Hardware';
  elasticity: 'High Elastic' | 'Moderate Elastic' | 'Fixed Hardware' | 'Per-Seat';
  bestFor: string;
  rationale: string;
  recommended: boolean;
}

export interface CapacityPlanningMonthPoint {
  month: number;
  label: string;
  projectedUsers: number;
  projectedPeakRps: number;
  projectedStorageGB: number;
  requiredInstances: number;
  onDemandMonthlyINR: number;
  reservedHybridMonthlyINR: number;
  exceedsCurrentMaxInstances: boolean;
  exceedsBudget: boolean;
}

export interface CapacityPlanningSummary {
  horizonMonths: number;
  monthlyGrowthPct: number;
  saturationMonth: number | null;
  budgetBreachMonth: number | null;
  finalMonthUsers: number;
  finalMonthPeakRps: number;
  finalMonthInstances: number;
  cumulativeReservedSavingsINR: number;
  points: CapacityPlanningMonthPoint[];
}

export interface CostOptionBreakdown {
  id: 'iaas-ondemand' | 'iaas-reserved' | 'paas' | 'saas' | 'on-premise';
  label: string;
  serviceModel: ServiceModel | 'On-Premise';
  tierLabel: string;
  unitCount: number;
  computeMonthlyINR: number;
  storageMonthlyINR: number;
  dataTransferMonthlyINR: number;
  licensingMonthlyINR: number;
  infrastructureMonthlyINR: number; // amortization + power/upkeep
  amortizationMonthlyINR?: number;
  maintenanceMonthlyINR?: number;
  upfrontInvestmentINR: number;
  totalMonthlyINR: number;
  provisionedCapacityRps: number;
  costPerUserINR: number;
  costPerRequestINR?: number;
  costPerMillionRequestsINR?: number;
  efficiencyScore: number; // 0-100 deterministic score
  recommended: boolean;
  notes: string;
}

export interface BreakEvenPointResult {
  cloudMonthlyINR: number;
  onPremUpfrontINR: number;
  onPremMonthlyOpExINR: number;
  breakEvenMonth: number | null; // null if cloud is cheaper forever
  serverCount: number;
  timeline: Array<{
    month: number;
    cloudCumulativeINR: number;
    onPremCumulativeINR: number;
    deltaINR: number;
  }>;
}

export interface AutoscalingHourStep {
  hour: number;
  label: string;
  trafficRps: number;
  requiredInstances: number;
  activeInstances: number;
  pendingInstances: number;
  availableRawCapacityRps: number;
  targetSafeCapacityRps: number;
  utilizationPct: number;
  underprovisionedRps: number;
  overprovisionedInstances: number;
  slaBreach: boolean;
  scaleEvent: 'scale-up-requested' | 'scale-up-ready' | 'scale-down' | 'steady';
  hourlyDynamicCostINR: number;
  hourlyFixedCostINR: number;
}

export interface AutoscalingSimulationSummary {
  steps: AutoscalingHourStep[];
  instanceTier: InstanceSizeTier;
  instanceCapacityRps: number;
  hourlyUnitRateINR: number;
  fixedPeakInstances: number;
  dailyDynamicCostINR: number;
  dailyFixedCostINR: number;
  monthlyDynamicCostINR: number;
  monthlyFixedCostINR: number;
  monthlySavingsINR: number;
  savingsPct: number;
  slaBreachHours: number;
  totalUnderprovisionedRpsHours: number;
  overprovisionedInstanceHours: number;
  scaleUpEvents: number;
  scaleDownEvents: number;
}

export interface ArchitectureRecommendation {
  recommendedServiceModel: ServiceModel;
  recommendedDeploymentModel: DeploymentModel;
  recommendedTier: InstanceSizeTier;
  recommendedComputeSummary: string;
  recommendedDatabase: string;
  recommendedStorage: string;
  scalingSummary: string;
  securityConsiderations: string[];
  estimatedMonthlyCostINR: number;
  confidencePct: number;
  serviceModelRationale: string[];
  deploymentModelRationale: string[];
  whyPreferredOverAlternatives: Array<{
    alternative: string;
    reasonRejected: string;
    costDeltaINR: number;
  }>;
}

export interface SavedScenario {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  visibility: 'private' | 'public';
  tags: string[];
  workload: WorkloadConfig;
  architecture: ArchitectureDefinition;
  estimatedMonthlyINR: number;
  recommendedModel: ServiceModel;
  deploymentModel: DeploymentModel;
  autoscalingSummary: {
    monthlyDynamicCostINR: number;
    monthlySavingsINR: number;
    slaBreachHours: number;
    overprovisionedInstanceHours: number;
    peakActiveInstances: number;
  };
}

export interface PlatformRecommendationItem {
  id: string;
  workspaceId: string;
  projectId: string;
  category: 'Overprovisioning' | 'Underutilized Resource' | 'Traffic Spike Risk' | 'Budget Risk' | 'Deployment Health' | 'Capacity & Resilience';
  title: string;
  detected: string;
  whyItMatters: string;
  expectedImpact: string;
  recommendedAction: string;
  estimatedSavingsMonthlyINR: number;
  performanceImprovement: string;
  confidencePct: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  approvalRequired: boolean;
  status: 'open' | 'queued-approval' | 'applied' | 'dismissed';
  currentCostINR?: number;
  optimizedCostINR?: number;
}

export type OrchestrationStage =
  | 'Monitor'
  | 'Detect'
  | 'Recommend'
  | 'Simulate'
  | 'Validate Policy'
  | 'Request Approval'
  | 'Execute'
  | 'Verify'
  | 'Audit/Rollback';

export interface ApprovalOperationRequest {
  id: string;
  workspaceId: string;
  projectId: string;
  title: string;
  proposedAction: string;
  reason: string;
  affectedResources: string[];
  estimatedCostImpactINR: number; // negative = savings, positive = additional spend
  performanceImpact: string;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Destructive';
  rollbackStrategy: string;
  requester: string;
  createdAt: string;
  stage: OrchestrationStage;
  status: 'pending' | 'approved' | 'running' | 'completed' | 'rejected' | 'failed';
  terraformPlanSnippet?: string;
  isSimulatedExecution: boolean;
}

export interface CloudIntegrationItem {
  id: string;
  name: string;
  category: 'Cloud Provider' | 'Database & Backend' | 'CI/CD & SCM' | 'IaC Engine';
  status: 'not-connected' | 'sandbox-simulated' | 'connected';
  lastSync: string | null;
  permissionsStatus: string;
  capabilities: string[];
  endpointHint: string;
}

export interface CiCdPipelineItem {
  id: string;
  projectId: string;
  provider: 'GitHub Actions' | 'GitLab CI/CD' | 'Jenkins';
  name: string;
  repository: string;
  branch: string;
  buildStatus: 'passing' | 'failed' | 'running' | 'warning';
  deploymentStatus: 'deployed' | 'blocked' | 'rolled-back' | 'pending-check';
  durationSec: number;
  lastExecution: string;
  failedStage: string | null;
  errorSnippet?: string;
  rootCauseHypothesis?: string;
  suggestedFix?: string;
  configWarning?: string;
  aiConfidencePct?: number;
}

export interface AiModelDeploymentItem {
  id: string;
  projectId: string;
  modelName: string;
  version: string;
  previousVersion: string;
  environment: 'production' | 'staging' | 'canary';
  accelerator: string;
  gpuUtilizationPct: number;
  cpuUtilizationPct: number;
  memoryUsageGB: number;
  memoryTotalGB: number;
  p95LatencyMs: number;
  prevVersionLatencyMs: number;
  throughputReqSec: number;
  failedInferencePct: number;
  availabilityPct: number;
  rollbackRecommended: boolean;
  rollbackReason?: string;
}

export interface IncidentItem {
  id: string;
  projectId: string;
  title: string;
  severity: 'SEV-1' | 'SEV-2' | 'SEV-3';
  status: 'Investigating' | 'Mitigated' | 'Resolved';
  startedAt: string;
  affectedServices: string[];
  rootCauseHypothesis: string;
  recommendedActions: string[];
  relatedDeployment: string;
  timeline: Array<{ time: string; message: string }>;
}

export interface BudgetItem {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  monthlyLimitINR: number;
  currentSpendINR: number;
  projectedSpendINR: number;
  warningThresholdPct: number;
  criticalThresholdPct: number;
  alertEmail: string;
  slackWebhookConfigured: boolean;
}

export interface OptimizationHistoryEntry {
  id: string;
  projectId: string;
  appliedDate: string;
  actionTitle: string;
  resourceTarget: string;
  expectedMonthlySavingsINR: number;
  realizedMonthlySavingsINR: number;
  verificationStatus: 'Verified Target Met' | 'Partial Realization' | 'Monitoring Window';
}

export interface WorkspaceProject {
  id: string;
  workspaceId: string;
  name: string;
  slug: string;
  environment: 'Production' | 'Staging' | 'Simulation';
  region: string;
  monthlySpendINR: number;
  monthlyBudgetINR: number;
  resourceCount: number;
  description: string;
}

export interface WorkspaceEntity {
  id: string;
  name: string;
  slug: string;
  plan: 'Startup' | 'Growth' | 'Enterprise';
  tenantIsolationMode: 'Strict Schema + RLS';
}

export interface TeamMemberItem {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Developer' | 'Viewer';
  status: 'Active' | 'Invited';
  mfaEnabled: boolean;
  lastActive: string;
}

export interface AuditLogEntry {
  id: string;
  workspaceId: string;
  timestamp: string;
  actor: string;
  role: string;
  category: 'Architecture' | 'FinOps' | 'Simulation' | 'Orchestration' | 'Security' | 'API';
  action: string;
  target: string;
  outcome: 'Success' | 'Pending Approval' | 'Warning' | 'Blocked';
}

/* Mandatory Backend API Contracts */
export interface BackendHealthResponse {
  status: 'UP' | 'DOWN' | 'DEGRADED' | string;
  service?: string;
  version?: string;
  timestamp?: string;
  database?: string;
}

export interface EstimateApiRequest {
  applicationName: string;
  applicationType: string;
  expectedUsers: number;
  concurrentUsers: number;
  peakRps: number;
  storageGB: number;
  monthlyDataTransferGB: number;
  osControlRequired: boolean;
  strictDataResidency: boolean;
  availabilityTargetPct: number;
  monthlyBudgetINR: number;
  hourlyTrafficRps: number[];
}

export interface EstimateApiResponse {
  recommendedServiceModel?: ServiceModel;
  recommendedDeploymentModel?: DeploymentModel;
  estimatedMonthlyCostINR?: number;
  options?: Array<{
    name: string;
    monthlyCostINR: number;
    computeCostINR?: number;
    storageCostINR?: number;
    transferCostINR?: number;
  }>;
  [key: string]: unknown;
}
