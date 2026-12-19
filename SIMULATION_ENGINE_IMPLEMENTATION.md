# MEGHASTRA — Simulation Engine Implementation Reference

## 1. Backend Implementation Map (`backend/src/main/java/io/meghastra/`)

| Layer | File | Responsibility |
|---|---|---|
| Migration | `src/main/resources/db/migration/V5__production_simulation_engine.sql` | Creates 8 simulation, authorization, bottleneck, comparison, AI, and audit tables with tenant/anonymous indexes |
| Entities | `domain/sim/SimulationProfileEntity.java`<br>`domain/sim/LoadTestAuthorizationEntity.java`<br>`domain/sim/SimulationJobEntity.java`<br>`domain/sim/SimulationResultEntity.java`<br>`domain/sim/SimulationBottleneckEntity.java`<br>`domain/sim/SimulationComparisonEntity.java`<br>`domain/sim/SimulationAiRecommendationEntity.java`<br>`domain/sim/SimulationAuditEventEntity.java` | JPA entities validated against Flyway `V5` with `spring.jpa.hibernate.ddl-auto=validate` |
| Repositories | `repository/sim/*Repository.java` (8 interfaces) | Tenant-scoped (`organizationId`) and public session-scoped (`anonymousOwnerHash`) queries + 30-day retention cleanup |
| Profiles Engine | `service/sim/PlatformWorkloadProfileService.java` | Seeds & customizes all 8 built-in application workload profiles |
| Analytical, Cost & Bottleneck Engine | `service/sim/AnalyticalSimulationAndComparisonService.java` | Seeds multi-cloud catalog (`aws`, `azure`, `gcp`, `private-cloud`), executes Mode A G/G/c simulation, side-by-side multi-cloud comparison, 12-preset What-If analysis, and 5-domain bottleneck detection |
| k6 Worker, Security, SSE, Prometheus & Qwen AI | `service/sim/LoadTestAuthorizationAndWorkerService.java` | Ownership verification, SSRF/DNS-rebinding guard, validated k6 script compiler (9 executors), async worker execution, JSONL live tailing, `SseEmitter` streaming, Prometheus `/api/v1/query` enrichment, Emergency `STOP`, and Qwen3-4B schema-validated advisor |
| Combined Report Exporter | `service/sim/CombinedSimulationReportPdfGenerator.java` | Generates multi-section OpenPDF binary reports (`%PDF-`) consolidating IRM, cost, multi-cloud, telemetry, bottlenecks, and Qwen AI insights |
| REST + SSE + Sandbox Controller | `web/ProductionSimulationController.java` | Exposes authenticated (`/api/v1/simulations/**`), public no-login (`/api/v1/public/simulations/**`), and loopback instrumented sandbox (`/api/v1/public/sandbox-target/{profile}/**`) APIs |

---

## 2. Complete REST & SSE API Surface

All endpoints are available in **Organization-Scoped JWT mode** (`/api/v1/simulations/...`) and **Public Calculator No-Login mode** (`/api/v1/public/simulations/...` protected by `X-Anonymous-Owner-Key` SHA-256 isolation + `PublicRateLimitFilter`):

- `GET /api/v1/{public/}simulations/capabilities` — Reports Grafana `k6` installation status, Prometheus connectivity, OpenTelemetry bridge status, active worker count, and governance VU/RPS/duration limits.
- `GET /api/v1/{public/}simulations/profiles` — Lists the 8 built-in workload profiles (`college-erp`, `ecommerce`, `food-delivery`, `saas`, `social-media`, `video-streaming`, `ai-ml`, `cms`) plus any custom profiles.
- `PUT /api/v1/{public/}simulations/profiles/{code}` — Saves `USER_CUSTOMIZED` overrides without mutating built-in defaults.
- `POST /api/v1/{public/}simulations/load-tests/authorizations` — Issues or verifies load-test target authorization (`LOCAL_CONTROLLED_SANDBOX`, `DNS_TXT`, `WELL_KNOWN_HTTP`, `ADMIN_SANDBOX_APPROVAL`).
- `POST /api/v1/simulations/load-tests/authorizations/{authId}/verify` — Verifies live DNS `TXT` (`_meghastra-loadtest.<domain>`) or `/.well-known/meghastra-verify.txt` ownership tokens.
- `POST /api/v1/{public/}simulations/jobs` — Creates and executes Mode A (`THEORETICAL`) or Mode B (`REAL_HTTP_K6`) simulation jobs.
- `GET /api/v1/{public/}simulations/jobs` — Lists persisted simulation jobs for the authenticated tenant or anonymous session.
- `GET /api/v1/{public/}simulations/jobs/{jobId}` — Recovers full job metadata, results, time-series, bottlenecks, Qwen AI analysis, and audit trail.
- `GET /api/v1/{public/}simulations/jobs/{jobId}/stream` (`text/event-stream`) — Streams real-time `status`, `history`, `tick`, and `complete` SSE events.
- `POST /api/v1/{public/}simulations/jobs/{jobId}/stop` — **Emergency STOP**: forcibly terminates active `k6` worker processes and marks job `CANCELLED`.
- `POST /api/v1/{public/}simulations/comparisons` — Evaluates multiple cloud/deployment configurations (`AWS`, `Azure`, `GCP`, `Private Cloud`, `Hybrid`, `On-Premise`, `ABES Rate Card`) under identical workload inputs.
- `POST /api/v1/{public/}simulations/cost-recalculate` — Immediately recalculates monthly, annual, 3-year, and 5-year TCO when IRM sizing or pricing model (`ON_DEMAND`, `SAVINGS_PLAN`, `RESERVED_1YR`) changes.
- `POST /api/v1/{public/}simulations/what-if` — Evaluates 12 infrastructure & chaos presets (`double-traffic`, `5x-traffic`, `10x-traffic`, `20x-traffic`, `database-failure`, `az-failure`, `storage-growth`, `geo-expansion`, `cache-disabled`, `autoscaling-disabled`, `instance-failure`, `baseline`).
- `POST /api/v1/{public/}simulations/jobs/{jobId}/ai-analysis` — Executes schema-validated Qwen inference (`summary`, `detected_bottlenecks`, `evidence`, `recommendations`, `cost_impact`, `performance_tradeoffs`, `confidence`, `limitations`).
- `POST /api/v1/{public/}simulations/reports/combined-pdf` & `combined-json` — Exports the unified multi-phase assessment report.

---

## 3. Frontend 6-Phase Calculator & Command Center Implementation

| File | Description |
|---|---|
| `src/services/api/simulationEngineApi.ts` | Typed REST + `EventSource` SSE client + binary PDF/JSON download utilities |
| `src/components/simulation/SimulationCommandCenterPanel.tsx` | 4-workspace progressive-disclosure Simulation Command Center (`1. Control Center & Live Telemetry`, `2. Canonical IRM & Bottlenecks`, `3. Multi-Cloud, Cost & What-If Lab`, `4. Qwen AI Advisor & History`) |
| `src/pages/public/PublicCalculatorPage.tsx` | Reorganized into the 6-Phase Journey (`Phase 1: Infrastructure Requirements` -> `Phase 2: Cloud Comparison` -> `Phase 3: Cost Calculation` -> `Phase 4: Infrastructure Blueprint (IRM)` -> `Phase 5: Simulation & Multi-Cloud Lab` -> `Phase 6: Final Report & Scenarios`) with `?jobId=` reload persistence |
| `src/pages/simulate/WorkloadSimulatorPage.tsx` | Embeds `SimulationCommandCenterPanel` (`useOrgAuth={true}`) inside the authenticated `/platform/simulate/workload` workspace |
