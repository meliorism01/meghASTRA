# MEGHASTRA — Versioned REST API Contract (`API_CONTRACT.md`)

All endpoints emit `X-Correlation-Id` and return JSON DTOs (never raw JPA entities with sensitive fields). Public endpoints include `X-RateLimit-Limit` and `X-RateLimit-Remaining`.

## 1. Health, Readiness & OpenAPI
- `GET /health` — Overall service & database health summary.
- `GET /health/live` — Liveness probe (`200 UP`).
- `GET /health/ready` — Readiness probe executing live JDBC validation (`200 READY` / `503 NOT_READY`).
- `GET /api/v1/openapi.json` — Machine-readable OpenAPI 3.0 specification for all MEGHASTRA endpoints.

## 2. Public Calculator & Scenarios (No Auth Required, Rate-Limited, Zero Tenant Data)
- `GET /api/v1/public/how-we-decide` — Deterministic rule transparency for Service & Deployment model selection.
- `POST /api/v1/public/calculator/estimate` (and legacy `POST /api/estimate`) — Deterministic 5-option & 8-model TCO breakdown.
- `POST /api/v1/public/calculator/recommendations` — Explainable recommendation with pros, cons, alternatives, and confidence.
- `POST /api/v1/public/calculator/simulate/{type}` — `type` in `workload | autoscaling | performance | failure | capacity | compare`.
- `POST /api/v1/public/calculator/report` — Generates structured Markdown & JSON evaluation report.
- `GET /api/v1/public/scenarios` — Lists anonymous scenarios matching `SHA-256(X-Anonymous-Owner-Key)`.
- `POST /api/v1/public/scenarios` — Persists anonymous scenario (`organization_id = NULL`).
- `DELETE /api/v1/public/scenarios/{id}` — Deletes owned anonymous scenario.
- `POST /api/v1/public/scenarios/{id}/share` & `POST /api/v1/public/scenarios/{id}/revoke` — Issues or revokes share link.
- `GET /api/v1/public/scenarios/shared/{shareToken}` — Resolves active non-revoked shared scenario (`410 Gone` if revoked).

## 3. Identity, Sessions, Users & Multi-Tenancy (`/api/v1/auth/*`, `/api/v1/users/*`, `/api/v1/organizations/*`, `/api/v1/workspaces/*`, `/api/v1/projects/*`)
- `POST /api/v1/auth/register` — Creates user, org, default workspace, default project + IRM, and claims anonymous scenarios.
- `POST /api/v1/auth/login` — BCrypt verification + JWT access token + refresh token + session record.
- `POST /api/v1/auth/refresh` — Rotates refresh token and revokes token family on replay detection.
- `POST /api/v1/auth/logout` — Invalidates refresh token family and session.
- `POST /api/v1/auth/forgot-password` & `POST /api/v1/auth/reset-password` — Single-use hashed reset token workflow.
- `GET /api/v1/auth/me` — Current user, organization, workspaces, permissions, and token expiry.
- `POST /api/v1/auth/claim-anonymous` — Transfers anonymous calculator scenarios into active tenant workspace.
- `GET /api/v1/organizations/current` — Organization profile, ERP departments, workspaces, members, budget totals.
- `POST /api/v1/organizations/current/departments` — Creates ERP department (`ORG_OWNER` / `ORG_ADMIN` / `SUPER_ADMIN`).
- `POST /api/v1/organizations/current/members/role` — Updates member RBAC role (`ORG_OWNER` / `ORG_ADMIN` / `SUPER_ADMIN`).
- `GET /api/v1/users/invitations` & `POST /api/v1/users/invitations` — Lists and creates role-scoped member invitations.
- `GET /api/v1/users/api-keys` & `POST /api/v1/users/api-keys` & `DELETE /api/v1/users/api-keys/{id}` — Manages SHA-256 hashed programmatic API keys.
- `GET /api/v1/workspaces` & `POST /api/v1/workspaces` — Tenant workspaces.
- `GET /api/v1/projects` & `POST /api/v1/projects` & `DELETE /api/v1/projects/{id}` — Workspace projects (initializes canonical Workload + IRM per project).

## 4. Platform Bootstrap, Workloads, Canonical IRM & Architectures
- `GET /api/v1/platform/bootstrap?projectId=...` — Hydrates complete tenant-scoped state (workspaces, projects, active workload, canonical IRM architecture & resources, scenarios, recommendations, approvals, cloud accounts, pipelines, AI models, incidents, budgets, optimization history, members, audit logs) in one authenticated roundtrip.
- `GET /api/v1/workloads/{projectId}`, `PUT /api/v1/workloads/{projectId}`, `GET /api/v1/workloads/{projectId}/versions` — Workload CRUD, template application, and version history.
- `GET /api/v1/architectures/{projectId}`, `PUT /api/v1/architectures/{projectId}`, `POST /api/v1/architectures/{projectId}/validate`, `GET /api/v1/architectures/{projectId}/versions`, `GET /api/v1/architectures/{projectId}/iac` — Canonical IRM graph persistence, validation, version snapshots, and OpenTofu HCL generation.
- `GET /api/v1/infrastructure/resources` — Lists canonical desired & observed IRM resources across the organization/project with filtering.

## 5. Intelligence, Cost, Simulations, Cloud, Provisioning, Monitoring, FinOps, DevOps, AI & Audit
- `GET /api/v1/recommendations`, `POST /api/v1/recommendations/evaluate`, `PATCH /api/v1/recommendations/{id}`
- `GET /api/v1/cost/catalog`, `POST /api/v1/cost/calculate`, `GET /api/v1/finops/overview`, `GET /api/v1/finops/budgets`, `POST /api/v1/finops/budgets`, `GET /api/v1/finops/forecast`, `GET /api/v1/finops/history`
- `POST /api/v1/simulations/{type}`, `GET /api/v1/simulations/history`
- `GET /api/v1/cloud/providers`, `GET /api/v1/cloud/accounts`, `POST /api/v1/cloud/accounts`, `POST /api/v1/cloud/discover`
- `POST /api/v1/provisioning/plan`, `GET /api/v1/approvals`, `POST /api/v1/approvals`, `POST /api/v1/approvals/{id}/decision`, `GET /api/v1/provisioning/deployments`, `POST /api/v1/provisioning/deployments/{id}/rollback`
- `GET /api/v1/monitoring/telemetry`, `POST /api/v1/monitoring/metrics`, `GET /api/v1/monitoring/service-health`, `GET /api/v1/incidents`, `POST /api/v1/incidents`, `PATCH /api/v1/incidents/{id}`
- `GET /api/v1/devops/pipelines`, `POST /api/v1/devops/pipelines/{id}/analyze`, `POST /api/v1/devops/webhooks/{provider}`, `GET /api/v1/devops/ai-models`, `PATCH /api/v1/devops/ai-models/{id}`
- `POST /api/v1/ai/chat` (and `/ai/v1/chat`), `GET /api/v1/ai/history`, `GET /api/v1/ai/usage`
- `GET /api/v1/reports/executive`, `GET /api/v1/audit` (paginated & filterable)

### 10. Website Intelligence Engine (`WebsiteIntelligenceController` + FastAPI `:8091`)
- `GET /api/v1/website-intelligence/model-status` & `GET /api/v1/public/website-intelligence/model-status`
- `POST /api/v1/website-intelligence/audits`, `GET /api/v1/website-intelligence/audits`, `GET /api/v1/website-intelligence/audits/{id}`
- `GET /api/v1/website-intelligence/audits/{id}/status`, `GET .../findings`, `GET .../questionnaire`
- `POST /api/v1/website-intelligence/audits/{id}/questionnaire/responses`, `POST .../analysis`
- `GET /api/v1/website-intelligence/audits/{id}/report`, `GET .../report/pdf` (`application/pdf`)
- Controlled Public Sandbox (`X-Anonymous-Owner-Key` SHA-256 isolated): `POST/GET /api/v1/public/website-intelligence/audits`, `GET .../{id}`, `POST .../{id}/questionnaire/responses`, `GET .../{id}/report/pdf`
