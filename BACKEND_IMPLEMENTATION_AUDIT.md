# MEGHASTRA — Backend Implementation Audit (`Phase 0`)

Generated after full non-destructive inspection of the `meliorism01/meghASTRA` repository (`branch: main`, commit `db0145c`).

## 1. Executive Summary of Existing Repository State

- **Frontend Stack**: React 18.3, TypeScript 5.7, Vite 6.4, Tailwind CSS v4, React Router v6, Zustand 5, `@xyflow/react` 12, Recharts 2.15, Lucide Icons.
- **Frontend Route Count**: **45 total routes** (`1` dual-entry landing page, `2` public calculator/share routes, `4` authentication routes, and `38` protected `/platform/*` routes).
- **Existing Backend (`backend/`)**: Spring Boot `3.4.3` (Maven, Spring Web, Spring Security, Spring Data JPA, Hibernate 6.6, Flyway, PostgreSQL driver + embedded file-persisted H2 in `MODE=PostgreSQL`), currently containing **8 SQL tables** (`organizations`, `departments`, `workspaces`, `users`, `refresh_tokens`, `password_reset_tokens`, `scenarios`, `audit_logs`) and **3 controllers**.
- **Core Gap Identified**:
  1. While authentication, refresh-token rotation, organization departments, public/org scenarios, and basic `/api/estimate` are persisted in SQL, **32 of the 38 authenticated `/platform/*` pages still read and mutate `SEED_*` frontend arrays inside `src/store/useCloudWiseStore.ts` (`localStorage`)** instead of backed PostgreSQL/JPA persistence.
  2. The **Canonical Infrastructure Resource Model (IRM)** (`ArchitectureDefinition` + `InfrastructureResource` desired vs. observed state, dependency edges, version history) currently exists only in TypeScript (`src/utils/calculations.ts`) rather than as a versioned, validated backend domain model stored in SQL.
  3. Cloud integrations, IaC provisioning plans, approval state machines, FinOps budgets/anomalies/optimization history, pricing catalog, monitoring metrics/incidents/alerts, CI/CD pipelines/builds/webhooks, AI request/usage logs, projects, user invitations, and API keys require first-class backend tables, services, RBAC enforcement, and frontend wiring.

---

## 2. Comprehensive Feature-to-Backend Audit Matrix

| Existing Feature | Frontend Location | Current Implementation | Backend Required | Database Required | Pre-Upgrade Status |
|---|---|---|---|---|---|
| Dual-Entry Landing Page & Live Preview | `src/pages/public/LandingPage.tsx` | Client calculation preview + links | `/api/v1/public/calculator/estimate`, `/api/v1/public/how-we-decide` | `pricing_catalog` | PARTIALLY IMPLEMENTED |
| Public Infrastructure Requirement Form | `src/pages/public/PublicCalculatorPage.tsx` | Client Zustand + `POST /api/estimate` | `/api/v1/public/calculator/estimate` | `pricing_catalog` | PARTIALLY IMPLEMENTED |
| Public 8-Model Cloud Comparison | `src/pages/public/PublicCalculatorPage.tsx` | Client `compareAllEightModels` | `/api/v1/public/calculator/recommendations` | `pricing_catalog`, `recommendation_rules` | FRONTEND-ONLY |
| Public 5-Simulator Suite | `src/pages/public/PublicCalculatorPage.tsx` | Client `calculations.ts` | `/api/v1/public/calculator/simulate/{type}` | Stateless + optional `simulations` | FRONTEND-ONLY |
| Public Anonymous Scenarios & Share Links | `src/pages/public/PublicCalculatorPage.tsx`, `SharedScenarioViewPage.tsx` | Integrated with `/api/public/scenarios` | Alias `/api/v1/public/scenarios/*` + pagination | `scenarios` | IMPLEMENTED AND TESTED |
| Public Exportable Engineering Report | `src/pages/public/PublicCalculatorPage.tsx` | Integrated with `/api/public/reports/export` | `/api/v1/public/calculator/report` | Stateless / `scenarios` | IMPLEMENTED AND TESTED |
| Auth: Register + Anonymous Transfer | `src/pages/auth/AuthPages.tsx` | Integrated with `POST /api/v1/auth/register` | Session tracking + default project/IRM seed | `users`, `organizations`, `workspaces`, `projects`, `scenarios` | IMPLEMENTED AND TESTED |
| Auth: Login, Logout, Refresh Rotation | `src/pages/auth/AuthPages.tsx`, `ProtectedPlatformRoute.tsx` | Integrated with `/api/v1/auth/*` | Active session registry + revocation | `users`, `refresh_tokens`, `user_sessions` | IMPLEMENTED AND TESTED |
| Auth: Forgot & Reset Password | `src/pages/auth/AuthPages.tsx` | Integrated with `/api/v1/auth/forgot-password` | Rate-limited token lifecycle | `password_reset_tokens` | IMPLEMENTED AND TESTED |
| Command Center Overview | `src/pages/overview/CommandCenterPage.tsx` | Reads `useCloudWiseStore` (`SEED_*`) | `/api/v1/platform/bootstrap`, `/api/v1/finops/overview`, `/api/v1/monitoring/summary` | All core tenant tables | FRONTEND-ONLY (Mock State) |
| Workspace Portfolio Overview | `src/pages/overview/WorkspaceOverviewPage.tsx` | Reads `SEED_WORKSPACES`, `SEED_PROJECTS` | `/api/v1/workspaces`, `/api/v1/projects` | `workspaces`, `projects` | PARTIALLY IMPLEMENTED |
| Workload Intelligence & Templates | `src/pages/design/WorkloadIntelligencePage.tsx` | Mutates `localStorage` + calls `/api/estimate` | `/api/v1/workloads` CRUD + versioning + templates | `workloads`, `workload_versions` | PARTIALLY IMPLEMENTED |
| Interactive Architecture Designer (IRM) | `src/pages/design/ArchitectureDesignerPage.tsx` | Mutates `localStorage` React Flow nodes | `/api/v1/architectures` CRUD, validate, version, HCL | `architectures`, `architecture_versions`, `infrastructure_resources`, `resource_relationships` | FRONTEND-ONLY |
| Cloud Recommendation Engine | `src/pages/design/ResourceRecommendationsPage.tsx` | Client `buildArchitectureRecommendation` | `/api/v1/recommendations/evaluate`, `/api/v1/public/how-we-decide` | `recommendations` | FRONTEND-ONLY |
| Architecture Explorer & Blueprints | `src/pages/design/ArchitectureExplorerPage.tsx` | Client blueprint presets | `/api/v1/architectures/history`, `/api/v1/architectures/compare` | `architectures`, `architecture_versions` | FRONTEND-ONLY |
| Workload Simulator | `src/pages/simulate/WorkloadSimulatorPage.tsx` | Client curve math | `/api/v1/simulations/workload` | `simulations` | FRONTEND-ONLY |
| Autoscaling Simulator (1h Lag) | `src/pages/simulate/AutoscalingSimulatorPage.tsx` | Client `runAutoscalingSimulation` | `/api/v1/simulations/autoscaling` | `simulations` | FRONTEND-ONLY |
| Performance Simulator | `src/pages/simulate/PerformanceSimulatorPage.tsx` | Client queueing model | `/api/v1/simulations/performance` | `simulations` | FRONTEND-ONLY |
| Failure & Chaos Simulator | `src/pages/simulate/FailureSimulatorPage.tsx` | Client `FAULT_SCENARIOS` | `/api/v1/simulations/failure` | `simulations` | FRONTEND-ONLY |
| Capacity Planning Simulator | `src/pages/simulate/CapacityPlanningPage.tsx` | Client `runCapacityPlanningSimulation` | `/api/v1/simulations/capacity` | `simulations` | FRONTEND-ONLY |
| Two-Scenario Comparison | `src/pages/simulate/ScenarioComparisonPage.tsx` | Compares local store scenarios | `/api/v1/simulations/compare`, `/api/v1/scenarios` | `scenarios`, `simulations` | PARTIALLY IMPLEMENTED |
| Infrastructure Resource Inventory | `src/pages/operate/InfrastructurePage.tsx` | Reads `architecture.resources` in store | `/api/v1/infrastructure/resources` (desired + observed) | `infrastructure_resources` | FRONTEND-ONLY |
| Resource Provisioning & IaC Wizard | `src/pages/operate/ResourceProvisioningPage.tsx` | Creates local approval item | `/api/v1/provisioning/plan`, `/api/v1/provisioning/validate`, `/api/v1/provisioning/deployments` | `deployments`, `infrastructure_states`, `approvals`, `policies` | FRONTEND-ONLY |
| Orchestration & Approval Center | `src/pages/operate/DeploymentOrchestrationPage.tsx` | `SEED_APPROVALS` + `/api/v1/operations/execute` | Full `/api/v1/approvals` CRUD, policy check, execute, rollback | `approvals`, `deployments`, `infrastructure_states`, `optimization_history` | PARTIALLY IMPLEMENTED |
| Autoscaling Policies | `src/pages/operate/AutoscalingPoliciesPage.tsx` | Mutates `localStorage` policy | `/api/v1/architectures/{projectId}/scaling-policy` | `architectures` | FRONTEND-ONLY |
| Cloud Provider Integrations | `src/pages/operate/CloudIntegrationsPage.tsx` | `SEED_INTEGRATIONS` static array | `/api/v1/cloud/providers`, `/api/v1/cloud/accounts`, `/api/v1/cloud/discover` | `cloud_accounts` | FRONTEND-ONLY |
| Infrastructure Monitoring | `src/pages/monitor/InfrastructureMonitoringPage.tsx` | Calls `/api/v1/monitoring/telemetry` (404 -> fallback) | `/api/v1/monitoring/telemetry`, `/api/v1/monitoring/ingest`, `/api/v1/monitoring/alerts` | `monitoring_metrics`, `alert_rules` | PARTIALLY IMPLEMENTED |
| Application Monitoring (APM) | `src/pages/monitor/ApplicationMonitoringPage.tsx` | Derived client curves | `/api/v1/monitoring/apm` | `monitoring_metrics`, `service_health` | FRONTEND-ONLY |
| Service Health & Dependency Map | `src/pages/monitor/ServiceHealthPage.tsx` | Reads IRM nodes in local store | `/api/v1/monitoring/service-health` | `service_health`, `infrastructure_resources` | FRONTEND-ONLY |
| Incident Management | `src/pages/monitor/IncidentManagementPage.tsx` | `SEED_INCIDENTS` in local store | `/api/v1/incidents` CRUD, assign, status update | `incidents` | FRONTEND-ONLY |
| Cost Overview & 5-Way Comparison | `src/pages/finops/CostOverviewPage.tsx` | Client `calculateCostComparison` | `/api/v1/cost/calculate`, `/api/v1/cost/catalog` | `pricing_catalog`, `cost_estimates` | PARTIALLY IMPLEMENTED |
| Cost Explorer | `src/pages/finops/CostExplorerPage.tsx` | Client filtering over IRM | `/api/v1/finops/explorer` | `infrastructure_resources`, `cost_estimates` | FRONTEND-ONLY |
| Budget Management | `src/pages/finops/BudgetManagementPage.tsx` | `SEED_BUDGETS` in local store | `/api/v1/finops/budgets` CRUD + threshold alerts | `budgets` | FRONTEND-ONLY |
| Cost Forecasting & Anomalies | `src/pages/finops/CostForecastingPage.tsx` | Client projection | `/api/v1/finops/forecast`, `/api/v1/finops/anomalies` | `cost_estimates`, `budgets` | FRONTEND-ONLY |
| Optimization Recommendations & History | `src/pages/finops/OptimizationRecommendationsPage.tsx` | `SEED_RECOMMENDATIONS` + `SEED_OPTIMIZATION_HISTORY` | `/api/v1/finops/recommendations`, `/api/v1/finops/history` | `recommendations`, `optimization_history` | FRONTEND-ONLY |
| CI/CD Pipeline Integration | `src/pages/devops/CiCdPipelinesPage.tsx` | `SEED_PIPELINES` in local store | `/api/v1/devops/pipelines`, `/api/v1/devops/webhooks/{provider}` | `cicd_pipelines`, `cicd_builds` | FRONTEND-ONLY |
| Build & Deployment Safety | `src/pages/devops/BuildDeploymentMonitoringPage.tsx` | `SEED_PIPELINES` in local store | `/api/v1/devops/builds`, `/api/v1/devops/deployments` | `cicd_builds`, `deployments` | FRONTEND-ONLY |
| CI/CD Failure Analysis | `src/pages/devops/FailureAnalysisPage.tsx` | `SEED_PIPELINES` snippets | `/api/v1/devops/pipelines/{id}/analyze` | `cicd_pipelines`, `ai_requests` | FRONTEND-ONLY |
| AI Model Deployment Monitoring | `src/pages/devops/AiModelDeploymentPage.tsx` | `SEED_AI_MODELS` in local store | `/api/v1/devops/ai-models` CRUD & rollback recommendation | `ai_model_deployments` | FRONTEND-ONLY |
| AI Operations Assistant | `src/pages/intelligence/AiOperationsAssistantPage.tsx` | Client rule engine + `/ai/v1/chat` | `/api/v1/ai/chat`, `/api/v1/ai/history`, `/api/v1/ai/usage` | `ai_requests`, `ai_usage` | PARTIALLY IMPLEMENTED |
| Recommendations Hub | `src/pages/intelligence/RecommendationsHubPage.tsx` | `SEED_RECOMMENDATIONS` in local store | `/api/v1/recommendations` CRUD, queue-approval, dismiss | `recommendations`, `approvals` | FRONTEND-ONLY |
| Activity & Audit Trails | `src/pages/intelligence/AuditLogsPage.tsx` | `SEED_AUDIT_LOGS` in local store | `/api/v1/audit` (paginated, filterable) | `audit_logs` | PARTIALLY IMPLEMENTED |
| Organization & ERP Departments | `src/pages/enterprise/OrganizationErpPage.tsx` | Integrated with `/api/v1/organizations/current` | Extend with invitations & org settings | `organizations`, `departments`, `users`, `invitations` | IMPLEMENTED AND TESTED |
| Projects Management | `src/pages/workspace/ProjectsPage.tsx` | `SEED_PROJECTS` in local store | `/api/v1/projects` CRUD | `projects`, `workloads`, `architectures` | FRONTEND-ONLY |
| Team Members & Invitations | `src/pages/workspace/TeamMembersPage.tsx` | `SEED_TEAM_MEMBERS` in local store | `/api/v1/users/members`, `/api/v1/users/invitations` | `users`, `invitations` | PARTIALLY IMPLEMENTED |
| Settings & API Keys | `src/pages/workspace/SettingsPage.tsx` | Local state toggles | `/api/v1/users/api-keys`, `/api/v1/organizations/settings` | `api_keys`, `organizations` | FRONTEND-ONLY |
