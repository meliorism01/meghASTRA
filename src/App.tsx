import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedPlatformRoute } from '@/components/auth/ProtectedPlatformRoute';
import { AppErrorBoundary } from '@/components/common/UIPrimitives';
import { AppShell } from '@/components/layout/AppShell';

// Public Dual-Entry Landing + Journey A Standalone Calculator + Revocable Share View
import { LandingPage } from '@/pages/public/LandingPage';
import { PublicCalculatorPage } from '@/pages/public/PublicCalculatorPage';
import { SharedScenarioViewPage } from '@/pages/public/SharedScenarioViewPage';

// Authentication Suite (Journey B Gate)
import {
  ForgotAndResetPasswordPage,
  LoginPage,
  RegisterPage,
} from '@/pages/auth/AuthPages';

// Authenticated Platform Modules (Journey B)
import { CommandCenterPage } from '@/pages/overview/CommandCenterPage';
import { WorkspaceOverviewPage } from '@/pages/overview/WorkspaceOverviewPage';

import { WorkloadIntelligencePage } from '@/pages/design/WorkloadIntelligencePage';
import { ArchitectureDesignerPage } from '@/pages/design/ArchitectureDesignerPage';
import { ResourceRecommendationsPage } from '@/pages/design/ResourceRecommendationsPage';
import { ArchitectureExplorerPage } from '@/pages/design/ArchitectureExplorerPage';

import { WorkloadSimulatorPage } from '@/pages/simulate/WorkloadSimulatorPage';
import { AutoscalingSimulatorPage } from '@/pages/simulate/AutoscalingSimulatorPage';
import { PerformanceSimulatorPage } from '@/pages/simulate/PerformanceSimulatorPage';
import { FailureSimulatorPage } from '@/pages/simulate/FailureSimulatorPage';
import { CapacityPlanningPage } from '@/pages/simulate/CapacityPlanningPage';
import { ScenarioComparisonPage } from '@/pages/simulate/ScenarioComparisonPage';

import { InfrastructurePage } from '@/pages/operate/InfrastructurePage';
import { ResourceProvisioningPage } from '@/pages/operate/ResourceProvisioningPage';
import { DeploymentOrchestrationPage } from '@/pages/operate/DeploymentOrchestrationPage';
import { AutoscalingPoliciesPage } from '@/pages/operate/AutoscalingPoliciesPage';
import { CloudIntegrationsPage } from '@/pages/operate/CloudIntegrationsPage';

import { InfrastructureMonitoringPage } from '@/pages/monitor/InfrastructureMonitoringPage';
import { ApplicationMonitoringPage } from '@/pages/monitor/ApplicationMonitoringPage';
import { ServiceHealthPage } from '@/pages/monitor/ServiceHealthPage';
import { IncidentManagementPage } from '@/pages/monitor/IncidentManagementPage';

import { CostOverviewPage } from '@/pages/finops/CostOverviewPage';
import { CostExplorerPage } from '@/pages/finops/CostExplorerPage';
import { BudgetManagementPage } from '@/pages/finops/BudgetManagementPage';
import { CostForecastingPage } from '@/pages/finops/CostForecastingPage';
import { OptimizationRecommendationsPage } from '@/pages/finops/OptimizationRecommendationsPage';

import { CiCdPipelinesPage } from '@/pages/devops/CiCdPipelinesPage';
import { BuildDeploymentMonitoringPage } from '@/pages/devops/BuildDeploymentMonitoringPage';
import { FailureAnalysisPage } from '@/pages/devops/FailureAnalysisPage';
import { AiModelDeploymentPage } from '@/pages/devops/AiModelDeploymentPage';

import { AiOperationsAssistantPage } from '@/pages/intelligence/AiOperationsAssistantPage';
import { WebsiteIntelligencePage } from '@/pages/intelligence/WebsiteIntelligencePage';
import { RecommendationsHubPage } from '@/pages/intelligence/RecommendationsHubPage';
import { AuditLogsPage } from '@/pages/intelligence/AuditLogsPage';

import { OrganizationErpPage } from '@/pages/enterprise/OrganizationErpPage';
import { ProjectsPage } from '@/pages/workspace/ProjectsPage';
import { SavedScenariosPage } from '@/pages/workspace/SavedScenariosPage';
import { TeamMembersPage } from '@/pages/workspace/TeamMembersPage';
import { SettingsPage } from '@/pages/workspace/SettingsPage';

export function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <Routes>
          {/* =================================================================
              PUBLIC DUAL-ENTRY LANDING PAGE & JOURNEY A (NO AUTH REQUIRED)
             ================================================================= */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/calculator" element={<PublicCalculatorPage />} />
          <Route
            path="/website-intelligence"
            element={<WebsiteIntelligencePage standalonePublic />}
          />
          <Route path="/share/:shareToken" element={<SharedScenarioViewPage />} />

          {/* =================================================================
              PLATFORM AUTHENTICATION FLOWS
             ================================================================= */}
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
          <Route path="/auth/forgot-password" element={<ForgotAndResetPasswordPage />} />
          <Route path="/auth/reset-password" element={<ForgotAndResetPasswordPage />} />

          {/* =================================================================
              JOURNEY B: PROTECTED FULL MEGHASTRA PLATFORM (/platform/*)
             ================================================================= */}
          <Route element={<ProtectedPlatformRoute />}>
            <Route element={<AppShell />}>
              <Route
                path="/platform"
                element={<Navigate to="/platform/overview/command-center" replace />}
              />

              {/* Overview */}
              <Route path="/platform/overview/command-center" element={<CommandCenterPage />} />
              <Route path="/platform/overview/workspace" element={<WorkspaceOverviewPage />} />

              {/* Infrastructure Intelligence */}
              <Route path="/platform/design/workload" element={<WorkloadIntelligencePage />} />
              <Route path="/platform/design/architecture" element={<ArchitectureDesignerPage />} />
              <Route
                path="/platform/design/recommendations"
                element={<ResourceRecommendationsPage />}
              />
              <Route path="/platform/design/explorer" element={<ArchitectureExplorerPage />} />

              {/* Simulation */}
              <Route path="/platform/simulate/workload" element={<WorkloadSimulatorPage />} />
              <Route
                path="/platform/simulate/autoscaling"
                element={<AutoscalingSimulatorPage />}
              />
              <Route
                path="/platform/simulate/performance"
                element={<PerformanceSimulatorPage />}
              />
              <Route path="/platform/simulate/failure" element={<FailureSimulatorPage />} />
              <Route path="/platform/simulate/capacity" element={<CapacityPlanningPage />} />
              <Route path="/platform/simulate/compare" element={<ScenarioComparisonPage />} />

              {/* Cloud Operations */}
              <Route path="/platform/operate/infrastructure" element={<InfrastructurePage />} />
              <Route
                path="/platform/operate/provisioning"
                element={<ResourceProvisioningPage />}
              />
              <Route
                path="/platform/operate/orchestration"
                element={<DeploymentOrchestrationPage />}
              />
              <Route
                path="/platform/operate/autoscaling-policies"
                element={<AutoscalingPoliciesPage />}
              />
              <Route
                path="/platform/operate/integrations"
                element={<CloudIntegrationsPage />}
              />

              {/* Monitoring */}
              <Route
                path="/platform/monitor/infrastructure"
                element={<InfrastructureMonitoringPage />}
              />
              <Route
                path="/platform/monitor/application"
                element={<ApplicationMonitoringPage />}
              />
              <Route path="/platform/monitor/service-health" element={<ServiceHealthPage />} />
              <Route path="/platform/monitor/incidents" element={<IncidentManagementPage />} />

              {/* FinOps */}
              <Route path="/platform/finops/overview" element={<CostOverviewPage />} />
              <Route path="/platform/finops/explorer" element={<CostExplorerPage />} />
              <Route path="/platform/finops/budgets" element={<BudgetManagementPage />} />
              <Route path="/platform/finops/forecasting" element={<CostForecastingPage />} />
              <Route
                path="/platform/finops/recommendations"
                element={<OptimizationRecommendationsPage />}
              />

              {/* DevOps Intelligence */}
              <Route path="/platform/devops/pipelines" element={<CiCdPipelinesPage />} />
              <Route
                path="/platform/devops/builds"
                element={<BuildDeploymentMonitoringPage />}
              />
              <Route
                path="/platform/devops/failure-analysis"
                element={<FailureAnalysisPage />}
              />
              <Route path="/platform/devops/ai-models" element={<AiModelDeploymentPage />} />

              {/* AI Intelligence */}
              <Route
                path="/platform/intelligence/website-audit"
                element={<WebsiteIntelligencePage />}
              />
              <Route
                path="/platform/intelligence/website-audit/:auditId"
                element={<WebsiteIntelligencePage />}
              />
              <Route
                path="/platform/intelligence/assistant"
                element={<AiOperationsAssistantPage />}
              />
              <Route
                path="/platform/intelligence/recommendations"
                element={<RecommendationsHubPage />}
              />
              <Route path="/platform/intelligence/audit-logs" element={<AuditLogsPage />} />

              {/* Enterprise & Business Management */}
              <Route
                path="/platform/enterprise/organization"
                element={<OrganizationErpPage />}
              />
              <Route path="/platform/workspace/projects" element={<ProjectsPage />} />
              <Route path="/platform/workspace/scenarios" element={<SavedScenariosPage />} />
              <Route
                path="/platform/workspace/integrations"
                element={<CloudIntegrationsPage />}
              />
              <Route path="/platform/workspace/team" element={<TeamMembersPage />} />
              <Route path="/platform/workspace/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
