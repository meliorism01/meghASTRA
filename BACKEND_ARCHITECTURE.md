# MEGHASTRA — Backend Architecture (`BACKEND_ARCHITECTURE.md`)

## 1. Architectural Pattern: Modular Monolith

MEGHASTRA's primary backend is engineered as a **Modular Monolith** in **Java / Spring Boot 3.4** (`backend/`) backed by **PostgreSQL** (with embedded PostgreSQL-compatible file-persisted **H2** out-of-the-box for zero-daemon local execution and JUnit integration testing, plus Docker Compose PostgreSQL 16 for containerized deployment).

Why Modular Monolith:
- Zero network serialization overhead between tightly coupled domain engines (Workload -> Canonical IRM -> Cost Engine -> Simulators -> Policy Guardrails -> Provisioning Approvals).
- ACID transactional consistency across multi-table operations (e.g., transferring anonymous calculator scenarios into a newly registered tenant workspace, or executing an approved deployment and recording optimization history + audit logs atomically).
- Clear package boundaries (`io.meghastra.*`) allow future extraction of AI/FastAPI or cloud worker services only when traffic scale justifies it—avoiding premature Kafka/Kubernetes operational overhead.

> **JVM Compatibility Note**: `pom.xml` sets `<java.version>17</java.version>` so the project compiles and runs natively on both Java 17 LTS (installed on developer workstations) and Java 21 LTS (`Dockerfile` uses `eclipse-temurin:21-jdk-alpine` / `eclipse-temurin:21-jre-alpine`).

---

## 2. Backend Module Map (`io.meghastra`)

- `config` / `common`: Request correlation (`X-Correlation-Id`), structured logging, OpenAPI 3 specification endpoint (`/api/v1/openapi.json`), standardized pagination & error envelopes (`ApiErrorAdvice`), liveness/readiness/DB health probes (`/health`, `/health/live`, `/health/ready`).
- `security` / `identity`: Stateless HS256 JWT filter, `BCryptPasswordEncoder(12)`, family-tracked refresh-token rotation with replay revocation, password reset tokens, SHA-256 API keys, sliding-window IP rate limiter (`PublicRateLimitFilter`), 7-role RBAC (`SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, `CLOUD_ARCHITECT`, `DEVELOPER`, `FINANCE_MANAGER`, `VIEWER`).
- `organization` / `workspace` / `users`: Multi-tenant Organizations, ERP Departments, Workspaces, Projects, Memberships, and User Invitations with strict `organization_id` isolation on every query.
- `irm` / `workload` / `architecture` / `infrastructure`: **Canonical Infrastructure Resource Model (IRM)** — single authoritative domain representation of workloads, versioned architectures, desired vs. observed `infrastructure_resources`, `resource_relationships`, topology validation, diffing, and OpenTofu HCL synthesis.
- `recommendation` / `cost` / `finops`: Configurable `pricing_catalog` (preserving immutable ABES rate-card rules + clearly attributed provider catalog entries), deterministic 5-way & 8-model TCO engine, `/api/v1/public/how-we-decide`, budgets, cost explorer, forecasting, anomaly detection, rightsizing recommendations, and realized optimization history.
- `simulation` / `scenarios`: Authoritative backend engines for all 6 simulations (Workload, Autoscaling with 1-hour boot lag, Performance queueing model, Failure chaos, Capacity Planning, and Side-by-Side Scenario Comparison) + anonymous & tenant-scoped scenarios with revocable share tokens.
- `cloud` / `provisioning` / `orchestration` / `policy`: `CloudProviderAdapter` interface (`AwsCloudProviderAdapter`, `AzureCloudProviderAdapter`, `GcpCloudProviderAdapter`, `OnPremiseProviderAdapter`), OpenTofu plan generation, policy evaluation, deployment locks, idempotency keys, human approval state machine, drift check, and rollback safeguards.
- `monitoring` / `incidents`: Metric ingestion & time-series queries (explicitly tagged `ACTUAL_INGESTED`, `SIMULATED`, or `DEMO_SEEDED`), alert rules, service health dependency rollups, and incident lifecycle management.
- `devops` / `ai` / `reporting` / `audit`: CI/CD pipeline & build tracking, HMAC-SHA256 webhook verification (`/api/v1/devops/webhooks/{provider}`), GPU/AI model deployment monitoring, `AiProviderAdapter` (external LLM API when configured + deterministic grounded fallback), prompt templates, token usage ledger, report generator, and immutable tenant audit logs.

---

## 3. Canonical Infrastructure Resource Model (IRM)

Every module reads and writes the same versioned IRM persisted across:
1. `workloads` & `workload_versions` (inputs, 24-hour RPS profile, residency, OS control, SLA, budget).
2. `architectures` & `architecture_versions` (service model, deployment model, provider, region, HA/CDN/WAF/Cache/Backup/Monitoring flags, scaling policy JSON, semantic version `v1.0`, `v1.1`, ...).
3. `infrastructure_resources` (canonical nodes: `users`, `dns`, `cdn`, `security`, `load-balancer`, `compute`, `app-server`, `cache`, `database`, `storage`, `backup`, `monitoring` — storing **both** `desired_state_json` and `observed_state_json`, `drift_status`, coordinates, sizing, utilization, and monthly cost).
4. `resource_relationships` (validated directed edges with protocol metadata `HTTPS`, `HTTP/2`, `SQL :5432`, `RESP3`, `OTLP gRPC`).
