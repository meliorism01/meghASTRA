# MEGHASTRA — Frontend-to-Backend Integration & Honesty Matrix

Every route in `src/App.tsx` (`48` routes total) and every backend subsystem is categorized transparently below. MEGHASTRA never claims unconfigured cloud providers or theoretical simulations are live production telemetry.

---

## Classification Legend
- **`IMPLEMENTED AND TESTED`**: Backed by real Spring Boot `/api/v1/*` services, Flyway SQL tables, RBAC, tenant isolation, and automated tests.
- **`SIMULATED / DEMO MODE`**: Deterministic mathematical simulation or fictional ABES demonstration dataset (`is_demo = true`), explicitly labeled in API responses and UI pills.
- **`BLOCKED BY EXTERNAL CREDENTIALS`**: Provider adapter & API contract implemented; live external cloud/LLM execution gated until operator supplies external credentials (`AWS_ACCESS_KEY_ID`, `MEGHASTRA_AI_API_KEY`, etc.).

---

## Subsystem Status Matrix

| Subsystem | Frontend Routes | Backend Endpoints | SQL Tables | Status |
|---|---|---|---|---|
| **Public Landing & Health** | `/` | `GET /health`, `/health/live`, `/health/ready`, `/api/v1/openapi.json` | JDBC Probe | **IMPLEMENTED AND TESTED** |
| **Public Calculator, 8-Model Matrix & 6 Simulators** | `/calculator`, `/share/:shareToken` | `/api/estimate`, `/api/v1/public/calculator/*`, `/api/v1/public/scenarios/*`, `/api/v1/public/how-we-decide` | `pricing_catalog`, `scenarios`, `simulations` | **IMPLEMENTED AND TESTED** *(Simulation outputs tagged `SIMULATED_THEORETICAL_ESTIMATE`)* |
| **Auth, Sessions, Refresh Rotation, API Keys & RBAC** | `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/platform/workspace/team`, `/platform/workspace/settings` | `/api/v1/auth/*`, `/api/v1/users/members`, `/api/v1/users/invitations`, `/api/v1/users/api-keys`, `/api/v1/users/sessions` | `users`, `refresh_tokens`, `password_reset_tokens`, `user_sessions`, `invitations`, `api_keys` | **IMPLEMENTED AND TESTED** *(Password reset & invite emails return sandbox token preview until SMTP is configured)* |
| **Enterprise Org, ERP Depts, Workspaces & Projects** | `/platform/enterprise/organization`, `/platform/overview/*`, `/platform/workspace/projects` | `/api/v1/platform/bootstrap`, `/api/v1/organizations/current/*`, `/api/v1/workspaces`, `/api/v1/projects/*` | `organizations`, `departments`, `workspaces`, `projects` | **IMPLEMENTED AND TESTED** |
| **Workload Intelligence & Templates** | `/platform/design/workload` | `GET/PUT /api/v1/workloads/{projectId}`, `/versions`, `/templates` | `workloads`, `workload_versions` | **IMPLEMENTED AND TESTED** |
| **Canonical IRM Architecture Designer, Validation & HCL** | `/platform/design/architecture`, `/platform/design/explorer`, `/platform/operate/infrastructure` | `GET/PUT /api/v1/architectures/{projectId}`, `/resources`, `/relationships`, `/validate`, `/versions`, `/iac`, `/api/v1/infrastructure/resources` | `architectures`, `architecture_versions`, `infrastructure_resources`, `resource_relationships` | **IMPLEMENTED AND TESTED** |
| **Deterministic Recommendations** | `/platform/design/recommendations`, `/platform/intelligence/recommendations` | `/api/v1/recommendations`, `/evaluate`, `/{id}/status` | `recommendations`, `pricing_catalog` | **IMPLEMENTED AND TESTED** |
| **6 Platform Simulators & Saved Scenarios** | `/platform/simulate/*`, `/platform/workspace/scenarios` | `/api/v1/simulations/{type}`, `/api/v1/scenarios/*` | `simulations`, `scenarios` | **IMPLEMENTED AND TESTED** *(Labeled `SIMULATED / DEMO MODE`)* |
| **Cloud Provider Connectors (AWS, Azure, GCP, etc.)** | `/platform/operate/integrations`, `/platform/workspace/integrations` | `/api/v1/cloud/accounts`, `/{id}/verify`, `/discover` | `cloud_accounts` | **BLOCKED BY EXTERNAL CREDENTIALS** *(Adapters & handshake probes implemented; returns exact missing env vars when unset)* |
| **IaC Provisioning, Policies, Approvals & Rollback** | `/platform/operate/provisioning`, `/platform/operate/orchestration`, `/platform/operate/autoscaling-policies` | `/api/v1/provisioning/*`, `/api/v1/approvals`, `/{id}/decide` | `policies`, `approvals`, `deployments`, `optimization_history` | **IMPLEMENTED AND TESTED** *(Executes in deterministic sandbox unless live cloud credentials & runner are enabled)* |
| **Monitoring, OTel Ingestion, Alert Rules & Incidents** | `/platform/monitor/*` | `/api/v1/monitoring/metrics`, `/ingest`, `/service-health`, `/alert-rules`, `/api/v1/incidents/*` | `monitoring_metrics`, `alert_rules`, `incidents` | **IMPLEMENTED AND TESTED** *(Explicitly distinguishes `ACTUAL_INGESTED` vs `DEMO_SEEDED` / `SIMULATED`)* |
| **FinOps Budgets, Forecasting, Anomalies & History** | `/platform/finops/*` | `/api/v1/finops/overview`, `/budgets`, `/forecast`, `/anomalies`, `/optimization-history` | `budgets`, `optimization_history`, `pricing_catalog` | **IMPLEMENTED AND TESTED** |
| **DevOps CI/CD Webhooks & AI Model Monitoring** | `/platform/devops/*` | `/api/v1/devops/pipelines`, `/{id}/analyze-failure`, `/webhooks/{provider}`, `/ai-models` | `cicd_pipelines`, `ai_model_deployments` | **IMPLEMENTED AND TESTED** |
| **AI Operations Assistant & Audit Trail** | `/platform/intelligence/assistant`, `/platform/intelligence/audit-logs` | `/api/v1/ai/chat`, `/status`, `/history`, `/api/v1/audit-logs`, `/api/v1/reports/generate` | `ai_requests`, `audit_logs` | **IMPLEMENTED AND TESTED** *(Uses SQL-grounded deterministic advisor fallback unless `MEGHASTRA_AI_API_KEY` is configured)* |
| **Website Intelligence Engine (Crawler + Qwen AI + Adaptive Questionnaire + 20-Section PDF)** | `/platform/intelligence/website-audit`, `/platform/intelligence/website-audit/:auditId`, `/website-intelligence` | `/api/v1/website-intelligence/*`, `/api/v1/public/website-intelligence/*` + FastAPI `:8091` (`/api/audit`) + Local Qwen `:8085` | `website_audits`, `website_audit_pages`, `website_technology_findings`, `website_infrastructure_findings`, `website_performance_findings`, `website_security_findings`, `website_ai_analyses`, `website_questionnaires`, `website_questionnaire_responses`, `website_audit_reports` | **IMPLEMENTED AND TESTED** *(Local dev runs Apache-2.0 `Qwen/Qwen3-4B-Q4_K_M` on RTX 4050 6 GB GPU; production profile `Qwen/Qwen3.6-35B-A3B` requires >=24 GB GPU)* |
