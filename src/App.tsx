import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppErrorBoundary } from '@/components/common/UIPrimitives';
import { AppShell } from '@/components/layout/AppShell';

// Overview
import { CommandCenterPage } from '@/pages/overview/CommandCenterPage';
import { WorkspaceOverviewPage } from '@/pages/overview/WorkspaceOverviewPage';

// Design
import { WorkloadIntelligencePage } from '@/pages/design/WorkloadIntelligencePage';
import { ArchitectureDesignerPage } from '@/pages/design/ArchitectureDesignerPage';
import { ResourceRecommendationsPage } from '@/pages/design/ResourceRecommendationsPage';
import { ArchitectureExplorerPage } from '@/pages/design/ArchitectureExplorerPage';

// Simulate
import { WorkloadSimulatorPage } from '@/pages/simulate/WorkloadSimulatorPage';
import { AutoscalingSimulatorPage } from '@/pages/simulate/AutoscalingSimulatorPage';
import { PerformanceSimulatorPage } from '@/pages/simulate/PerformanceSimulatorPage';
import { FailureSimulatorPage } from '@/pages/simulate/FailureSimulatorPage';
import { ScenarioComparisonPage } from '@/pages/simulate/ScenarioComparisonPage';

// Operate
import { InfrastructurePage } from '@/pages/operate/InfrastructurePage';
import { ResourceProvisioningPage } from '@/pages/operate/ResourceProvisioningPage';
import { DeploymentOrchestrationPage } from '@/pages/operate/DeploymentOrchestrationPage';
import { AutoscalingPoliciesPage } from '@/pages/operate/AutoscalingPoliciesPage';
import { CloudIntegrationsPage } from '@/pages/operate/CloudIntegrationsPage';

// Monitor
import { InfrastructureMonitoringPage } from '@/pages/monitor/InfrastructureMonitoringPage';
import { ApplicationMonitoringPage } from '@/pages/monitor/ApplicationMonitoringPage';
import { ServiceHealthPage } from '@/pages/monitor/ServiceHealthPage';
import { IncidentManagementPage } from '@/pages/monitor/IncidentManagementPage';

// FinOps
import { CostOverviewPage } from '@/pages/finops/CostOverviewPage';
import { CostExplorerPage } from '@/pages/finops/CostExplorerPage';
import { BudgetManagementPage } from '@/pages/finops/BudgetManagementPage';
import { CostForecastingPage } from '@/pages/finops/CostForecastingPage';
import { OptimizationRecommendationsPage } from '@/pages/finops/OptimizationRecommendationsPage';

// DevOps Intelligence
import { CiCdPipelinesPage } from '@/pages/devops/CiCdPipelinesPage';
import { BuildDeploymentMonitoringPage } from '@/pages/devops/BuildDeploymentMonitoringPage';
import { FailureAnalysisPage } from '@/pages/devops/FailureAnalysisPage';
import { AiModelDeploymentPage } from '@/pages/devops/AiModelDeploymentPage';

// Intelligence
import { AiOperationsAssistantPage } from '@/pages/intelligence/AiOperationsAssistantPage';
import { RecommendationsHubPage } from '@/pages/intelligence/RecommendationsHubPage';
import { AuditLogsPage } from '@/pages/intelligence/AuditLogsPage';

// Workspace
import { ProjectsPage } from '@/pages/workspace/ProjectsPage';
import { SavedScenariosPage } from '@/pages/workspace/SavedScenariosPage';
import { TeamMembersPage } from '@/pages/workspace/TeamMembersPage';
import { SettingsPage } from '@/pages/workspace/SettingsPage';

export function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/overview/command-center" replace />} />

            {/* Overview */}
            <Route path="/overview/command-center" element={<CommandCenterPage />} />
            <Route path="/overview/workspace" element={<WorkspaceOverviewPage />} />

            {/* CloudWise Design */}
            <Route path="/design/workload" element={<WorkloadIntelligencePage />} />
            <Route path="/design/architecture" element={<ArchitectureDesignerPage />} />
            <Route path="/design/recommendations" element={<ResourceRecommendationsPage />} />
            <Route path="/design/explorer" element={<ArchitectureExplorerPage />} />

            {/* CloudWise Simulate */}
            <Route path="/simulate/workload" element={<WorkloadSimulatorPage />} />
            <Route path="/simulate/autoscaling" element={<AutoscalingSimulatorPage />} />
            <Route path="/simulate/performance" element={<PerformanceSimulatorPage />} />
            <Route path="/simulate/failure" element={<FailureSimulatorPage />} />
            <Route path="/simulate/compare" element={<ScenarioComparisonPage />} />

            {/* CloudWise Operate */}
            <Route path="/operate/infrastructure" element={<InfrastructurePage />} />
            <Route path="/operate/provisioning" element={<ResourceProvisioningPage />} />
            <Route path="/operate/orchestration" element={<DeploymentOrchestrationPage />} />
            <Route path="/operate/autoscaling-policies" element={<AutoscalingPoliciesPage />} />
            <Route path="/operate/integrations" element={<CloudIntegrationsPage />} />

            {/* CloudWise Monitor */}
            <Route path="/monitor/infrastructure" element={<InfrastructureMonitoringPage />} />
            <Route path="/monitor/application" element={<ApplicationMonitoringPage />} />
            <Route path="/monitor/service-health" element={<ServiceHealthPage />} />
            <Route path="/monitor/incidents" element={<IncidentManagementPage />} />

            {/* CloudWise FinOps */}
            <Route path="/finops/overview" element={<CostOverviewPage />} />
            <Route path="/finops/explorer" element={<CostExplorerPage />} />
            <Route path="/finops/budgets" element={<BudgetManagementPage />} />
            <Route path="/finops/forecasting" element={<CostForecastingPage />} />
            <Route path="/finops/recommendations" element={<OptimizationRecommendationsPage />} />

            {/* DevOps Intelligence */}
            <Route path="/devops/pipelines" element={<CiCdPipelinesPage />} />
            <Route path="/devops/builds" element={<BuildDeploymentMonitoringPage />} />
            <Route path="/devops/failure-analysis" element={<FailureAnalysisPage />} />
            <Route path="/devops/ai-models" element={<AiModelDeploymentPage />} />

            {/* Intelligence */}
            <Route path="/intelligence/assistant" element={<AiOperationsAssistantPage />} />
            <Route path="/intelligence/recommendations" element={<RecommendationsHubPage />} />
            <Route path="/intelligence/audit-logs" element={<AuditLogsPage />} />

            {/* Workspace */}
            <Route path="/workspace/projects" element={<ProjectsPage />} />
            <Route path="/workspace/scenarios" element={<SavedScenariosPage />} />
            <Route path="/workspace/integrations" element={<CloudIntegrationsPage />} />
            <Route path="/workspace/team" element={<TeamMembersPage />} />
            <Route path="/workspace/settings" element={<SettingsPage />} />

            <Route path="*" element={<Navigate to="/overview/command-center" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
