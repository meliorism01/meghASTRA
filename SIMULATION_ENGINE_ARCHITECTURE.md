# MEGHASTRA — Production Workload Simulation, Real-Time Load Testing, Multi-Cloud Comparison & AI Optimization Architecture

## 1. Architectural Overview & Core Principle

The MEGHASTRA Simulation Engine is integrated directly into the **6-Phase Public Cloud Cost Calculator & Simulator (`/calculator`)** as well as the authenticated enterprise platform (`/platform/simulate/workload`). It enforces a **single canonical, versioned Infrastructure Resource Model (IRM v1.0.0)** and a **single deterministic pricing engine (`DeterministicCloudEngineService` + `PricingCatalogRepository`, `v2026.12`)** across every design, cost, simulation, comparison, and AI optimization workflow.

```mermaid
flowchart TD
    UI["React 19 + TypeScript Calculator (/calculator Phase 1–6)"]
    API["ProductionSimulationController (REST + SSE)"]
    AUTH["Ownership, RBAC & SSRF Security Gate"]
    PROF["PlatformWorkloadProfileService (8 Profiles)"]
    ANA["AnalyticalSimulationAndComparisonService (Mode A G/G/c + Multi-Cloud + What-If + Bottlenecks)"]
    WRK["LoadTestAuthorizationAndWorkerService (Mode B Grafana k6 + SSE + Kill Switch)"]
    K6["Isolated Grafana k6 v0.54.0 Process / Container"]
    PROM["Prometheus v2.53.3 + Micrometer OTel Bridge (:9090)"]
    QWEN["InferenceService (Profile B: Qwen3-4B Local GPU / Profile A: Qwen3.6-35B-A3B)"]
    PDF["CombinedSimulationReportPdfGenerator (OpenPDF + JSON)"]
    DB[("PostgreSQL / H2 V1–V5 Schema · 51 Tables")]

    UI -->|REST + EventSource SSE| API
    API --> AUTH
    AUTH --> PROF
    AUTH --> ANA
    AUTH --> WRK
    ANA -->|Canonical IRM + Pricing v2026.12| DB
    WRK -->|Validated JS + Env-Only Secrets| K6
    K6 -->|JSONL Stream + Summary Export| WRK
    PROM -->|Scrapes /actuator/prometheus| WRK
    WRK -->|Structured Evidence JSON| QWEN
    API --> PDF
    WRK --> DB
```

---

## 2. Canonical Infrastructure Resource Model (IRM) Dependency Map

Zero duplicate infrastructure representations or disconnected pricing tables exist in MEGHASTRA. Every module consumes and mutates the same canonical IRM attributes (`version`, `provider`, `serviceModel`, `deploymentModel`, `pricingModel`, `instanceTier`, `instances`, `minInstances`, `maxInstances`, `autoscalingEnabled`, `multiAz`, `cacheEnabled`, `cdnEnabled`, `wafEnabled`, `storageGB`, `monthlyDataTransferGB`):

| Product Module | Primary Backend Service | Consumes IRM | Consumes Pricing Catalog | Provenance Tag |
|---|---|---|---|---|
| Website Intelligence Reverse IRM | `WebsiteIntelligenceService` + `CanonicalIrmService` | Yes | Yes | `OBSERVED` / `INFERRED` / `USER_PROVIDED` |
| Deterministic Cost & TCO Engine | `DeterministicCloudEngineService` | Yes | Yes (`v2026.12`) | `DETERMINISTIC_FORMULA` |
| Mode A Theoretical Simulation | `AnalyticalSimulationAndComparisonService` | Yes | Yes (`v2026.12`) | `SIMULATED_THEORETICAL_ESTIMATE` |
| Mode B Real HTTP Load Testing | `LoadTestAuthorizationAndWorkerService` | Yes | Yes (`v2026.12`) | `ACTUAL_MEASURED` |
| Multi-Cloud Side-by-Side Matrix | `AnalyticalSimulationAndComparisonService` | Yes | Yes (`v2026.12`) | `SIMULATED_THEORETICAL_ESTIMATE + PROVIDER_CATALOG_DERIVED` |
| 12-Preset What-If & Chaos Lab | `AnalyticalSimulationAndComparisonService` | Yes | Yes (`v2026.12`) | `SIMULATED_THEORETICAL_ESTIMATE` |
| 5-Domain Bottleneck Detector | `AnalyticalSimulationAndComparisonService` | Yes | Yes (`v2026.12`) | `DETERMINISTIC_RULE` |
| Qwen AI Optimization Advisor | `LoadTestAuthorizationAndWorkerService` -> `InferenceService` | Yes (read-only) | Never calculates authoritative totals | `AI_ADVISORY` (Schema-Validated JSON) |
| Phase 6 Combined PDF & JSON Report | `CombinedSimulationReportPdfGenerator` | Yes | Yes | Preserves per-section provenance |

---

## 3. Dual Simulation Engine Design

### Mode A — Theoretical Analytical Simulation (`SIMULATED_THEORETICAL_ESTIMATE`)
Predicts latency, queueing, resource saturation, and multi-year costs without generating live network traffic:
1. **Effective Throughput & Cache Offload**:
   - Computes effective compute cluster capacity $C_{\text{cluster}} = N_{\text{active}} \cdot \lfloor C_{\text{tier}} / \alpha_{\text{complexity}} \rfloor$, accounting for horizontal autoscaling between `minInstances` and `maxInstances` at the `70%` target CPU threshold.
   - Models database RPS pressure after cache offload:
     $$R_{\text{db}} = R_{\text{eff}} \cdot \left(1.35 f_{\text{write}} + (1 - f_{\text{write}})(1 - h_{\text{cache}})\right)$$
2. **G/G/c Kingman VUT Queueing Formula & Little's Law**:
   - Models arrival squared coefficient of variation $c_a^2$ (`1.0` Poisson, `1.35` Diurnal Wave, `1.9` Bursty Pareto, `2.4` Synchronized Academic Spike) and service-time variation $c_s^2$:
     $$W_q \approx \left(\frac{c_a^2 + c_s^2}{2}\right) \cdot \left(\frac{\rho^{\sqrt{2(c+1)}-1}}{c(1-\rho)}\right) \cdot S_{\text{base}}$$
   - Derives monotonic percentile ladder (`Min ≤ P50 ≤ Avg/P90 ≤ P95 ≤ P99 ≤ Max`), active concurrent sessions ($L = \lambda \cdot W$ via Little's Law), CPU/Memory/DB/Connection-Pool utilization, error probability under queue saturation, and deterministic step time-series curves.

### Mode B — Authorized Real HTTP Load Testing (`ACTUAL_MEASURED`)
Integrates official **Grafana k6 (`v0.54.0`)** for controlled HTTP traffic execution:
- **Zero Arbitrary Script Execution**: Users never submit raw JavaScript or shell commands. `LoadTestAuthorizationAndWorkerService.generateValidatedK6Script(...)` compiles structured JSON parameters into a sandboxed ES6 k6 script enforcing `maxRedirects: 0`, `GET`/`POST` allowlists, bounded `5s` request timeouts, and runtime environment-variable header injection (`__ENV.MEGHASTRA_AUTH_HDR_VAL`) that is stripped prior to database persistence.
- **9 Official k6 Execution Strategies**: `constant-vus`, `constant-arrival-rate`, `ramping-vus`, `ramping-arrival-rate`, `spike`, `stress`, `soak`, `smoke`, and `breakpoint` (with `abortOnFail: true`).
- **Real-Time JSONL Tailing & Server-Sent Events (`SseEmitter`)**: While `k6` executes, the worker tails `--out json=k6_stream.jsonl` every `650ms`, computes live interval `RPS`, `VUs`, `Avg/P95/P99` latency, `Error %`, and `Mbps`, updates Micrometer gauges (`meghastra_sim_live_rps`, `meghastra_sim_live_p95_ms`), enriches with live Prometheus `/api/v1/query` host/DB metrics when instrumenting local targets, and pushes `status`, `tick`, and `complete` events to subscribed browsers.
- **Emergency Kill-Switch**: `POST /api/v1/{public/}simulations/jobs/{jobId}/stop` sets an atomic cancellation flag and invokes `ProcessHandle.descendants().forEach(destroyForcibly)` + `Process.destroyForcibly()`, terminating active HTTP generation immediately and recording a `K6_EMERGENCY_STOP` audit event.

---

## 4. Telemetry Honesty & Prometheus / OpenTelemetry Architecture

- **Spring Boot Instrumentation**: Exposes `/actuator/prometheus` via `micrometer-registry-prometheus` and distributed trace context (`traceId` / `spanId`) via `micrometer-tracing-bridge-otel`.
- **Prometheus Time-Series Server (`127.0.0.1:9090`)**: Scrapes `/actuator/prometheus` (`process_cpu_usage`, `jvm_memory_used_bytes`, `hikaricp_connections_active`, `hikaricp_connections_max`, `meghastra_sim_active_workers`).
- **Strict Internal vs External Distinction**:
  - When Mode B runs against an instrumented target (such as `/api/v1/public/sandbox-target/{profile}`), `internalTelemetryAvailable = true` and real Prometheus-scraped `cpuUtilizationPct`, `memoryUtilizationPct`, and `dbConnUtilizationPct` are recorded.
  - When Mode B runs against an external verified domain without attached Prometheus instrumentation, internal host fields remain `null` and the system explicitly reports: `"Internal infrastructure telemetry unavailable — external HTTP measurements only."`

---

## 5. Persistence Schema (Flyway Migration `V5__production_simulation_engine.sql`)

Migration `V5` adds **8 normalized tables** (bringing the total MEGHASTRA schema to **51 tables**):
1. `simulation_profiles` — 8 built-in platform profiles + tenant-customized profiles (`PLATFORM_DEFAULT` vs `USER_CUSTOMIZED`).
2. `load_test_authorizations` — Target origin ownership challenges (`LOCAL_CONTROLLED_SANDBOX`, `DNS_TXT`, `WELL_KNOWN_HTTP`, `ADMIN_SANDBOX_APPROVAL`), verification tokens, expiry, and VU/RPS/duration caps.
3. `simulation_jobs` — Full lifecycle state (`CREATED` → `COMPLETED` / `CANCELLED` / `FAILED` / `TIMED_OUT`), `organization_id` / `anonymous_owner_hash` isolation, `audit_id` & `scenario_id` foreign links, `irm_version`, `pricing_version`, and redacted `traffic_params_json`.
4. `simulation_results` — Complete latency percentiles, request/HTTP status counters, utilization metrics, time-series JSON, deterministic cost breakdown JSON, and epistemic `provenance`.
5. `simulation_bottlenecks` — Deterministic bottleneck records across `COMPUTE`, `DATABASE`, `CACHE`, `NETWORK`, and `APPLICATION`.
6. `simulation_comparisons` — Persisted side-by-side multi-cloud evaluation snapshots.
7. `simulation_ai_recommendations` — Raw + schema-validated Qwen model outputs, model profile/ID, and inference latency.
8. `simulation_audit_events` — Append-only compliance log for authorizations, worker starts, timeouts, and emergency stops.
