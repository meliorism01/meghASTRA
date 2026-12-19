# MEGHASTRA (मेघास्त्र)

### **The Intelligence Behind Your Infrastructure.**

*Intelligent Cloud Infrastructure Design, Website Intelligence, Deterministic Cost Engineering, Real-Time Workload Simulation & Multi-Tenant Cloud Orchestration Platform.*

---

## 1. Project Overview

**MEGHASTRA (मेघास्त्र)** is a full-stack cloud infrastructure intelligence platform engineered to bridge the gap between pre-deployment architecture planning, FinOps cost modeling, performance load testing, and day-2 enterprise cloud governance.

Rather than forcing every visitor behind an enterprise login wall—or offering a toy cost calculator disconnected from real architecture and load testing—MEGHASTRA provides a **Dual-Entry Product Experience** powered by one shared **Canonical Infrastructure Resource Model (IRM)** and one **Deterministic Cloud Cost & Simulation Engine**:

1. **Public Cloud Cost Calculator, Website Intelligence & Simulation Lab (`/calculator` — No Login Required)**: A complete 6-phase engineering sandbox where anyone can audit an existing live website URL or configure workloads manually, compare 8 cloud/on-premise deployment models, calculate 1-month/3-year/5-year TCO, edit a Canonical IRM blueprint, run analytical queueing simulations or governed **Grafana `k6`** HTTP load tests, compare multi-cloud configurations side by side, and export unified PDF/JSON reports.
2. **Enterprise MEGHASTRA Platform (`/auth/login` → `/platform/*` — Authenticated & Multi-Tenant)**: A 38-module workspace with 7-role RBAC, strict `organization_id` tenant isolation, interactive React Flow architecture design, policy-guarded OpenTofu plan & approval workflows, provenance-tagged monitoring, FinOps budget/anomaly management, CI/CD intelligence, and AI-assisted cloud operations.

---

## 2. Problem Statement

Engineering teams, startups, academic institutions, and cloud architects routinely face four compounding infrastructure failures:

1. **Blind Pre-Deployment Guesswork**: Teams choose between IaaS, PaaS, SaaS, Public Cloud, Private Cloud, Hybrid Cloud, or On-Premise hardware without modeling 24-hour diurnal bursts, cold VM provisioning delays, or multi-year amortization break-even points.
2. **Disconnected Tools & Conflicting Schemas**: Architecture diagrams, cost spreadsheets, load-testing scripts, and Terraform templates live in separate silos—changing an instance count in a diagram never updates monthly TCO or tail-latency projections automatically.
3. **Opaque LLM Cost Hallucinations**: Generic AI assistants invent cloud prices and throughput numbers rather than grounding recommendations in deterministic rate cards, queueing mathematics, and observed HTTP/TLS telemetry.
4. **Unsafe or Uninterpretable Load Testing**: Raw load-testing CLI outputs rarely connect HTTP latency degradation back to canonical infrastructure tiers (`Compute`, `Database Pool`, `Redis Cache`, `CDN Egress`) or financial trade-offs.

---

## 3. Proposed Solution & Core Value Proposition

MEGHASTRA unifies **deterministic systems engineering** with **schema-validated open-weight AI interpretation**:

- **Deterministic Where Precision Matters**: Authoritative financial totals (`INR` monthly, annual, 3-year & 5-year TCO), break-even months, G/G/c queueing latencies, autoscaling boot-lag breaches, and bottleneck rules are computed deterministically from versioned pricing catalogs (`v2026.12`)—never delegated to an LLM.
- **Evidence-First Website Intelligence**: Passively inspects DNS, X.509 TLS certificates, HTTP security headers, DOM technology markers, and socket TTFB, classifying every datum strictly as `OBSERVED`, `INFERRED`, `USER_PROVIDED`, or `UNKNOWN`.
- **Single Canonical IRM (`v1.0.0`)**: One versioned infrastructure model drives recommendations, React Flow diagrams, OpenTofu HCL generation, multi-cloud cost comparisons, theoretical simulations, and Grafana `k6` bottleneck diagnostics.
- **Seamless Anonymous-to-Enterprise Continuity**: Visitors evaluate and save scenarios anonymously (`SHA-256(X-Anonymous-Owner-Key)`) and transfer their entire workload, IRM blueprint, and scenarios into an authenticated organization workspace upon registration with zero data loss.

---

## 4. Major Features Implemented

| Domain | Implemented Capabilities |
|---|---|
| **Dual-Entry Experience** | Split-journey landing page (`/`), frictionless 6-phase public `/calculator`, revocable scenario share links (`/share/:shareToken`), and seamless registration transfer into `/platform/*` |
| **Website Intelligence Engine** | SSRF-guarded Python FastAPI crawler, passive tech/DNS/TLS/header/performance audit, evidence normalizer, adaptive questionnaire, Reverse Canonical IRM generator, and 20-section OpenPDF report |
| **Deterministic Cost & FinOps** | 5-option & 8-model cloud suitability comparison (`IaaS`, `PaaS`, `SaaS`, `Public`, `Private`, `Hybrid`, `Community`, `On-Premise`), ABES benchmark rate card (`720h/mo`, `36m` amort), AWS/Azure/GCP/Private reference catalog (`v2026.12`), 3Y/5Y TCO, budgets, forecasting, and optimization tracking |
| **Production Simulation Engine** | **Mode A** G/G/c Kingman + Little's Law analytical simulator (`SIMULATED_THEORETICAL_ESTIMATE`), **Mode B** authorized **Grafana `k6`** live HTTP runner (`ACTUAL_MEASURED`, 9 executors, live SSE streaming, Emergency `STOP`), **8 built-in platform profiles**, **12 What-If presets**, Multi-Cloud comparison lab, and 5-domain bottleneck detector |
| **Dual-Profile Qwen AI Layer** | Profile A (`Qwen/Qwen3.6-35B-A3B`) + Profile B (`Qwen/Qwen3-4B-Q4_K_M` verified on local CUDA GPU), `<think>` sanitization, strict JSON schema validation, repair retries, and honest `MODEL_UNAVAILABLE` fallback |
| **Enterprise Cloud Operations** | Interactive XYFlow Architecture Designer, desired vs observed IRM state, OpenTofu HCL plan generation, policy guardrails, multi-stage approval & rollback workflows, provenance-tagged monitoring, incidents, CI/CD HMAC webhooks, 7-role RBAC, and immutable audit logs |

---

## 5. Key Differentiators & Target Users

### Key Differentiators
1. **Strict Epistemic Provenance**: Every metric badge explicitly distinguishes `ACTUAL_MEASURED`, `SIMULATED_THEORETICAL_ESTIMATE`, `DETERMINISTIC_FORMULA`, `OBSERVED`, `INFERRED`, `USER_PROVIDED`, `UNKNOWN`, and `AI_ADVISORY`.
2. **Defense-in-Depth Load-Testing Governance**: Mode B blocks unauthenticated external load testing (`403`), enforces cryptographic DNS `TXT` or `.well-known` domain ownership for orgs, re-validates DNS against SSRF/rebinding before `k6` spawn (`maxRedirects: 0`), redacts runtime auth headers from DB persistence, and provides an instant operator kill-switch.
3. **1-Hour Provisioning Lag Modeling**: Captures real-world cold VM boot delays (`scaleUpDelayHours = 1`) during flash spikes such as academic examination result announcements.

### Target Users & Use Cases
- **University & ERP IT Architects**: Sizing examination-day & admission surges, comparing on-premise server CapEx vs hybrid/public cloud bursts.
- **Startup Founders & Full-Stack Developers**: Auditing an MVP URL via `/calculator` to get an immediate IRM blueprint, 3-year TCO, and bottleneck forecast without creating an account.
- **Platform, SRE & FinOps Teams**: Governing multi-workspace architectures, budgets, OpenTofu plans, approvals, and load-test baselines under role-based access control.

---

## 6. Complete Technology Stack

| Layer | Technologies Used |
|---|---|
| **Frontend (`src/`)** | React `18.3`, TypeScript `5.7`, Vite `6.4`, Tailwind CSS `4.0`, React Router `7.18`, Zustand `5.0`, XYFlow (`@xyflow/react 12.4`), Recharts `2.15`, Lucide Icons |
| **Primary Backend (`backend/`)** | Java `17` / `21` LTS, Spring Boot `3.4.3`, Spring Security, Spring Data JPA / Hibernate, Bean Validation, Flyway SQL Migrations (`V1`–`V5`), LibrePDF / OpenPDF `1.3.35` |
| **Database** | PostgreSQL `16` / Supabase PostgreSQL (production & Docker) · H2 `2.3` in `MODE=PostgreSQL` (zero-config local development & JUnit tests) |
| **Website Audit Service (`services/website-audit/`)** | Python `3.11+` / `3.12`, FastAPI, Uvicorn, HTTPX, BeautifulSoup4, `lxml`, `dnspython`, `cryptography`, Pydantic `2`, `pytest` |
| **AI Inference Runtime** | Open-weight `Qwen/Qwen3.6-35B-A3B` (Profile A, `Apache-2.0`) & `Qwen/Qwen3-4B-Q4_K_M` (Profile B, `Apache-2.0`) via `llama.cpp` / `vLLM` / OpenAI-compatible HTTP |
| **Simulation & Observability** | Grafana `k6` (`v0.54.0`), Prometheus (`v2.53.3`), Spring Boot Actuator, Micrometer Prometheus Registry, Micrometer OpenTelemetry Tracing Bridge |
| **Packaging & Deployment** | Multi-stage `backend/Dockerfile` (`eclipse-temurin:21-jre-alpine`), `Dockerfile.frontend` (`nginx:1.27-alpine`), `services/website-audit/Dockerfile` (`python:3.12-slim`), `docker-compose.yml` |

---

## 7. System & Component Architecture

```mermaid
flowchart TB
    subgraph Client["Browser Client Tier"]
        Landing["Dual-Entry Landing (/)"]
        PublicCalc["6-Phase Public Calculator (/calculator)"]
        EnterpriseUI["Protected Enterprise Workspace (/platform/*)"]
    end

    subgraph CoreBackend["Spring Boot 3.4 Modular Monolith (:8080)"]
        Sec["Security Filter Chain (HS256 JWT + RBAC + Rate Limiter + SSRF Gate)"]
        IRM["CanonicalIrmService (Desired/Observed IRM + OpenTofu HCL)"]
        Cost["DeterministicCloudEngineService (Pricing Catalog v2026.12 + TCO)"]
        WebOrch["WebsiteIntelligenceService (Evidence + Questionnaire + 20-Sec PDF)"]
        SimEngine["Analytical & k6 Worker Simulation Services + SSE Stream"]
        AiSvc["InferenceService (Dual-Profile Qwen JSON Validator)"]
    end

    subgraph CompanionServices["Companion Microservices & Workers"]
        Crawler["FastAPI Website Crawler (:8091)"]
        Qwen["Qwen Inference Server (:8085 Local / :8000 Prod GPU)"]
        K6["Isolated Grafana k6 v0.54 Worker"]
        Prom["Prometheus v2.53.3 (:9090)"]
    end

    subgraph Storage["Relational Persistence"]
        PG[("PostgreSQL 16 / Supabase (51 Normalized Tables · Flyway V1–V5)")]
    end

    Landing --> PublicCalc
    Landing --> EnterpriseUI
    PublicCalc -->|REST + EventSource SSE| Sec
    EnterpriseUI -->|Bearer JWT + REST| Sec
    Sec --> IRM
    Sec --> Cost
    Sec --> WebOrch
    Sec --> SimEngine
    WebOrch -->|Internal Key| Crawler
    WebOrch --> AiSvc
    SimEngine --> AiSvc
    AiSvc --> Qwen
    SimEngine -->|Compiled ES6 Script| K6
    Prom -->|Scrapes /actuator/prometheus| SimEngine
    IRM --> PG
    Cost --> PG
    WebOrch --> PG
    SimEngine --> PG
```

### Frontend Architecture (`src/`)
- **`src/pages/public/`**: `LandingPage.tsx`, `PublicCalculatorPage.tsx` (unified 6-phase pipeline), and `SharedScenarioViewPage.tsx`.
- **`src/components/calculator/` & `src/components/simulation/`**: `WebsiteUrlAssessmentPanel.tsx` (8-stage live crawl tracker, normalized evidence explorer, adaptive questionnaire, Reverse IRM editor) and `SimulationCommandCenterPanel.tsx` (8 profiles, Mode A/Mode B k6 controls, Emergency STOP, SSE Recharts telemetry, IRM bottleneck highlighter, Multi-Cloud lab, Qwen advisor).
- **`src/pages/{overview,design,simulate,operate,monitor,finops,devops,intelligence,enterprise,workspace}/`**: 38 authenticated enterprise views backed by `useCloudWiseStore.ts` and `useAuthStore.ts`.

### Backend Architecture (`backend/src/main/java/io/meghastra/`)
Organized as a clean modular monolith:
- `security` (`SecurityConfig`, `JwtAuthenticationFilter`, `PublicRateLimitFilter`, `CryptoTokenService`)
- `ai` (`ModelProvider`, `LocalModelProvider`, `QwenModelProvider`, `ModelConfigurationService`, `ModelHealthService`, `InferenceService`)
- `service` (`CanonicalIrmService`, `DeterministicCloudEngineService`, `AuthService`, `CloudProviderService`, `AbesDemoDataInitializer`)
- `service.webintel` (`WebsiteIntelligenceService`, `WebsiteReportPdfGenerator`)
- `service.sim` (`PlatformWorkloadProfileService`, `AnalyticalSimulationAndComparisonService`, `LoadTestAuthorizationAndWorkerService`, `CombinedSimulationReportPdfGenerator`)
- `web` (11 focused `@RestController` classes + `ApiErrorAdvice`)

### AI Service & Website Intelligence Architecture
1. **URL & SSRF Gate**: Rejects private/loopback/link-local/CGNAT/IMDS IPs and restricted ports in both Java and Python (`ssrf_guard.py`), re-checking every HTTP redirect hop.
2. **Bounded Passive Audit**: Crawls up to `max_pages` (`<= 12`), extracts framework markers with explicit evidence, resolves DNS (`A`, `AAAA`, `CNAME`, `NS`, `MX`, `TXT`), inspects X.509 TLS validity/expiry, measures DNS/TCP/TLS/TTFB timings, and audits passive security headers (`HSTS`, `CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
3. **Normalized Evidence & Adaptive Questionnaire**: Tags every finding `OBSERVED`, `INFERRED`, `USER_PROVIDED`, or `UNKNOWN`. Never fabricates private server counts, traffic, or monthly cloud bills; missing operational parameters are collected via an adaptive questionnaire before generating the Reverse IRM and 20-section PDF report.

### Canonical IRM, Cost Engine & Simulation Engine
- **Canonical IRM (`v1.0.0`)**: Represents `organizations`, `workspaces`, `projects`, `workloads`, `architectures`, `infrastructure_resources` (desired vs observed JSON + drift status), `resource_relationships`, and version snapshots.
- **Cost Engine**: Preserves the exact benchmark rate card (`IaaS Small ₹4/hr`, `IaaS Medium ₹8/hr`, `IaaS Large ₹16/hr`, `Reserved IaaS 40% discount`, `PaaS ₹6/hr`, `SaaS ₹150/user/mo`, `On-Premise ₹2,40,000 upfront / 36m amort + ₹3,000/mo upkeep`, `Storage ₹2/GB/mo`, `Data Transfer ₹5/GB` at `720 hours/month`) alongside configured multi-cloud reference catalog entries (`aws`, `azure`, `gcp`, `private-cloud`, `v2026.12`).
- **Simulation Engine**: Combines **Mode A** G/G/c Kingman queueing + Little's Law (`SIMULATED_THEORETICAL_ESTIMATE`) with **Mode B** server-compiled **Grafana `k6`** HTTP load generation (`ACTUAL_MEASURED`, 9 execution strategies, SSE live streaming, Prometheus `/actuator/prometheus` scraping, and immediate `destroyForcibly()` Emergency STOP).

---

## 8. Database Architecture (`51` Normalized Tables · Flyway `V1`–`V5`)

| Migration | Tables Created / Altered | Key Entities |
|---|---|---|
| `V1__meghastra_schema.sql` | `8` tables | `organizations`, `departments`, `workspaces`, `users`, `refresh_tokens`, `password_reset_tokens`, `scenarios`, `audit_logs` |
| `V2__enterprise_irm_and_platform_domains.sql` | `25` tables | `user_sessions`, `invitations`, `api_keys`, `projects`, `workloads`, `workload_versions`, `architectures`, `architecture_versions`, `infrastructure_resources`, `resource_relationships`, `pricing_catalog`, `recommendations`, `budgets`, `optimization_history`, `simulations`, `cloud_accounts`, `policies`, `approvals`, `deployments`, `monitoring_metrics`, `alert_rules`, `incidents`, `cicd_pipelines`, `ai_model_deployments`, `ai_requests` |
| `V3__website_intelligence_engine.sql` | `10` tables | `website_audits`, `website_audit_pages`, `website_technology_findings`, `website_infrastructure_findings`, `website_performance_findings`, `website_security_findings`, `website_ai_analyses`, `website_questionnaires`, `website_questionnaire_responses`, `website_audit_reports` |
| `V4__website_intelligence_irm_and_simulations.sql` | Schema extension | Adds `reverse_irm_json`, `workload_profile_json`, and `audit_id` simulation linkage |
| `V5__production_simulation_engine.sql` | `8` tables | `simulation_profiles`, `load_test_authorizations`, `simulation_jobs`, `simulation_results`, `simulation_bottlenecks`, `simulation_comparisons`, `simulation_ai_recommendations`, `simulation_audit_events` |

---

## 9. API Architecture & Key Endpoints

| Category | Representative Endpoints | Auth Model |
|---|---|---|
| **Health & OpenAPI** | `GET /health`, `GET /health/live`, `GET /health/ready`, `GET /actuator/prometheus`, `GET /api/v1/openapi.json` | Public |
| **Public Cost & Scenarios** | `POST /api/estimate`, `POST /api/v1/public/calculator/estimate`, `GET/POST /api/v1/public/scenarios`, `GET /api/v1/public/scenarios/shared/{token}` | Public (`X-Anonymous-Owner-Key` + `120/min` rate limit) |
| **Website Intelligence** | `POST /api/v1/{public/}website-intelligence/audits`, `GET .../findings`, `POST .../questionnaire/responses`, `GET/PUT .../architecture`, `POST .../simulations`, `GET .../report/pdf` | Public (`X-Anonymous-Owner-Key`) or JWT |
| **Production Simulation & k6** | `GET /api/v1/{public/}simulations/capabilities`, `GET/PUT .../profiles`, `POST .../load-tests/authorizations`, `POST/GET .../jobs`, `GET .../jobs/{id}/stream` (SSE), `POST .../jobs/{id}/stop`, `POST .../comparisons`, `POST .../cost-recalculate`, `POST .../what-if`, `POST .../jobs/{id}/ai-analysis`, `POST .../reports/combined-pdf` | Public (`X-Anonymous-Owner-Key`) or JWT (`VIEWER` read-only) |
| **Enterprise Auth & IRM** | `POST /api/v1/auth/{register,login,refresh,logout}`, `GET /api/v1/platform/bootstrap`, `GET/PUT /api/v1/workloads/{projectId}`, `GET/PUT /api/v1/architectures/{projectId}`, `POST /api/v1/provisioning/plan`, `POST /api/v1/approvals/{id}/decision`, `POST /api/v1/ai/chat` | Bearer JWT + 7-Role RBAC + Tenant Isolation |

---

## 10. Authentication, Security & Data Flow

### Security Model
- **Password & Token Cryptography**: `BCryptPasswordEncoder(12)` password hashing, `HS256` signed short-lived access tokens, SHA-256 hashed refresh-token families with rotation, and SHA-256 `mgh_live_*` API keys.
- **7-Role Enterprise RBAC**: `SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, `CLOUD_ARCHITECT`, `DEVELOPER`, `FINANCE_MANAGER`, and `VIEWER` (strictly enforced server-side).
- **Multi-Tenant & Session Isolation**: Every organization query scopes by `principal.organizationId()`; every anonymous `/calculator` record scopes by `SHA-256(X-Anonymous-Owner-Key)`. Cross-tenant or cross-visitor access returns `403 Forbidden`.

### End-to-End Data Flow
`URL or Manual Input` → `Website Audit / Workload Spec` → `Normalized Evidence + Adaptive Questionnaire` → `Canonical IRM v1.0.0` → `Deterministic Cost & Multi-Cloud Matrix (Pricing v2026.12)` → `Mode A Analytical / Mode B Grafana k6 + SSE + Prometheus` → `5-Domain Bottlenecks + Schema-Validated Qwen AI Insights` → `Combined PDF/JSON Export or Enterprise Workspace Transfer`.

---

## 11. Local Installation, Environment Variables & Startup

### Prerequisites
- **JDK**: Java `17+` or `21` LTS & **Apache Maven** `3.9+`
- **Node.js**: Node `20+` or `22+` & `npm`
- **Python**: Python `3.11+` (for `services/website-audit`)
- **Optional Local Companions**: PostgreSQL `16+` (defaults to zero-config embedded H2 file DB if omitted), `llama.cpp` / `Ollama` (for local Qwen inference), Grafana `k6` `v0.54+`, and Prometheus `v2.53+`.

### Environment Variable Configuration (`.env.example`)
Copy [.env.example](.env.example) to `.env` (untracked by Git) and populate your environment values—never commit real secrets:

```ini
VITE_API_BASE_URL=http://localhost:8080
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

SUPABASE_URL=
SUPABASE_DB_PASSWORD=
SPRING_DATASOURCE_URL=
SPRING_DATASOURCE_USERNAME=
SPRING_DATASOURCE_PASSWORD=

JWT_SECRET=
CRAWLER_SERVICE_URL=http://127.0.0.1:8091
QWEN_SERVICE_URL=http://127.0.0.1:8085
MEGHASTRA_MODEL_PROFILE=LOCAL_DEV
MEGHASTRA_K6_BINARY=
MEGHASTRA_PROMETHEUS_URL=http://127.0.0.1:9090
```

### Database & Migration Instructions
Flyway (`V1`–`V5`) runs automatically on Spring Boot startup:
- **Zero-Config Local Mode**: Omit `SPRING_DATASOURCE_URL` to use `./backend/data/meghastra.mv.db` (`MODE=PostgreSQL`).
- **PostgreSQL / Supabase Mode**: Set `SPRING_PROFILES_ACTIVE=prod`, `SPRING_DATASOURCE_URL=jdbc:postgresql://<host>:5432/postgres?sslmode=require`, `SPRING_DATASOURCE_USERNAME`, and `SUPABASE_DB_PASSWORD`. Migrations are strictly forward-only and never reset existing data.

### Starting All Services Locally

1. **Python Website Audit Microservice (`:8091`)**:
   ```bash
   cd services/website-audit
   pip install -r requirements.txt
   python -m uvicorn app.main:app --host 127.0.0.1 --port 8091
   ```
2. **Optional Local Qwen AI Server (`:8085`)**:
   ```bash
   # Using llama.cpp with Qwen3-4B-Q4_K_M.gguf stored outside the Git repository:
   llama-server -m ~/.meghastra-models/weights/Qwen3-4B-Q4_K_M.gguf --alias "Qwen/Qwen3-4B-Q4_K_M" --host 127.0.0.1 --port 8085 -ngl 99 -c 8192
   ```
3. **Spring Boot Backend (`:8080`)**:
   ```bash
   mvn -f backend/pom.xml spring-boot:run -B
   ```
4. **React + Vite Frontend (`:5173`)**:
   ```bash
   npm install
   npm run dev -- --host --port 5173
   ```

### Evaluator / Demo Account Creation
On first startup in `default` development mode, `AbesDemoDataInitializer` seeds a synthetic `is_demo = true` evaluation tenant. For production or custom evaluator onboarding, register a clean organization workspace directly via `http://localhost:5173/auth/register` or `POST /api/v1/auth/register` (no pre-published production passwords are stored in documentation).

---

## 12. Docker & Production Deployment

Launch the complete containerized stack (`postgres:16-alpine`, `website-audit`, `prometheus`, `backend`, `frontend`, plus isolated `k6-worker` profile):

```bash
cp .env.example .env
# Populate POSTGRES_PASSWORD, JWT_SECRET, MEGHASTRA_CRAWLER_INTERNAL_KEY, and CORS_ALLOWED_ORIGINS in .env
docker compose up -d --build
```

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for full cloud hosting, Supabase JDBC pooling, and production GPU configuration details.

---

## 13. Health Checks, Automated Testing & Example Workflows

### Health-Check Endpoints
- `GET http://localhost:8080/health` — Subsystem status (`database`, `websiteCrawler`, `qwenAiModel`, `grafanaK6Worker`, `prometheusTelemetry`)
- `GET http://localhost:8080/health/live` — Liveness probe
- `GET http://localhost:8080/health/ready` — JDBC readiness probe
- `GET http://localhost:8080/actuator/prometheus` — Prometheus metrics exposition
- `GET http://localhost:8091/health` — FastAPI crawler health probe

### Running Automated Tests
```bash
# 1. Backend Clean Build + Flyway Migration Validation + 22 JUnit 5 Unit/Security/k6 Tests
mvn -f backend/pom.xml clean test -B

# 2. Python Crawler & SSRF Security Suite (5 Pytest Tests)
cd services/website-audit && python -m pytest -v

# 3. Frontend Dependency Audit & TypeScript + Vite Production Build
npm audit --omit=dev
npm run build
```

### Example End-to-End Workflows
1. **No-Login Website Audit to Multi-Cloud Simulation**: Open `http://localhost:5173/calculator` → select **Entry A: Analyze an Existing Website** → submit an HTTPS URL → answer the adaptive questionnaire → inspect the generated 11-node Reverse IRM → click **Proceed to Phase 5 Simulation** → compare AWS, Azure, GCP, and Private Cloud TCO side by side → export the Combined PDF Report in Phase 6.
2. **Governed Grafana `k6` Load Test**: In `/calculator` Phase 5 → switch to **Mode B · Grafana k6 HTTP** → click **Use Controlled Sandbox** → select `Ramping VUs` → click **Launch Authorized k6 Load Test** → watch live SSE latency/RPS curves and Prometheus JVM/DB metrics → test **EMERGENCY STOP** or run **Analyze Simulation with Qwen AI**.

---

## 14. Interface Previews (Placeholders)

> *Add deployment screenshots under `docs/screenshots/` after hosting if desired:*
> - `[Screenshot Placeholder: Dual-Entry Landing Page (/)]`
> - `[Screenshot Placeholder: Public Calculator — Website Intelligence & Reverse IRM (/calculator?mode=website)]`
> - `[Screenshot Placeholder: Phase 5 Simulation Command Center & Multi-Cloud Comparison Lab (/calculator?mode=manual&tab=simulate)]`
> - `[Screenshot Placeholder: Enterprise Command Center & React Flow Architecture Designer (/platform/design/architecture)]`

---

## 15. Known Limitations & Future Roadmap

### Known Limitations
1. **Companion Service Hosting**: Remote cloud deployments of the Spring Boot JAR must also deploy `services/website-audit`, a Qwen inference endpoint, and `k6` if live URL crawling, AI narratives, and Mode B HTTP load testing are desired; otherwise `/health` marks those optional subsystems `UNAVAILABLE` and falls back cleanly to deterministic Mode A / Manual workflows.
2. **Local GPU Sizing**: `Qwen/Qwen3.6-35B-A3B` (`Profile A`) requires `>= 24 GB VRAM` server GPUs; `6 GB VRAM` development hardware runs `Qwen/Qwen3-4B-Q4_K_M` (`Profile B`) under the identical schema contract.
3. **Catalog vs Live Billing APIs**: Cloud cost comparisons use deterministic rate-card and configured reference catalog rates (`v2026.12`) rather than live AWS/Azure/GCP billing account credentials, and OpenTofu execution defaults to non-destructive plan/approval mode (`OPENTOFU_EXECUTION_ENABLED=false`).

### Future Roadmap
- Distributed multi-region Kubernetes `k6-operator` worker pools for geo-distributed load generation.
- Optional read-only AWS Cost Explorer, Azure Cost Management, and GCP BigQuery Billing export sync adapters.
- Automated OpenTofu state-lock execution backends (S3/DynamoDB & GCS) behind multi-approver enterprise policies.

---

## 16. Documentation Index, Maintainer & License Note

### Engineering Documentation Suite
- [MEGHASTRA_FINAL_AUDIT_REPORT.md](MEGHASTRA_FINAL_AUDIT_REPORT.md) — Pre-release repository audit, defects fixed, test ledger, and readiness classification.
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — Cloud & Docker Compose deployment, Supabase setup, environment variables, and troubleshooting.
- [AI_TOOLS_DECLARATION.md](AI_TOOLS_DECLARATION.md) — Development AI tools, runtime Qwen models, and human verification declaration.
- [ORIGINAL_WORK_DECLARATION.md](ORIGINAL_WORK_DECLARATION.md) — Original engineering ownership and third-party open-source attributions.
- [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) · [API_CONTRACT.md](API_CONTRACT.md) · [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) · [SECURITY.md](SECURITY.md)
- [WEBSITE_INTELLIGENCE_GUIDE.md](WEBSITE_INTELLIGENCE_GUIDE.md) · [WEBSITE_INTELLIGENCE_E2E_AUDIT.md](WEBSITE_INTELLIGENCE_E2E_AUDIT.md)
- [SIMULATION_ENGINE_ARCHITECTURE.md](SIMULATION_ENGINE_ARCHITECTURE.md) · [SIMULATION_ENGINE_IMPLEMENTATION.md](SIMULATION_ENGINE_IMPLEMENTATION.md) · [SIMULATION_ENGINE_SECURITY_AUDIT.md](SIMULATION_ENGINE_SECURITY_AUDIT.md) · [SIMULATION_ENGINE_TEST_REPORT.md](SIMULATION_ENGINE_TEST_REPORT.md)

### Contributors, Repository & License
- **Confirmed Maintainer / Author**: **Manik Mehra**
- **Repository & Issue Tracker**: https://github.com/meliorism01/meghASTRA.git
- **License Status**: No standalone open-source `LICENSE` file is currently included in the root repository (standard copyright applies unless a license is added by the repository owner; third-party open-source dependencies and `Apache-2.0` Qwen models retain their respective licenses as documented in [ORIGINAL_WORK_DECLARATION.md](ORIGINAL_WORK_DECLARATION.md)).
