# MEGHASTRA — Intelligent Cloud Infrastructure Design, Simulation, FinOps & Orchestration Platform

**Design. Simulate. Deploy. Monitor. Optimize.**

MEGHASTRA is a dual-entry, full-stack cloud infrastructure intelligence platform combining **deterministic cloud engineering & cost mathematics** with **Canonical Infrastructure Resource Model (IRM)** persistence, multi-tenant RBAC governance, policy-guarded OpenTofu orchestration, provenance-tagged observability, and SQL-grounded AI operations advisory.

---

## Dual-Entry Product Architecture

1. **Journey A — Authenticated MEGHASTRA Enterprise Platform (`/auth/login` -> `/platform/*`)**
   - Protected by `HS256` JWTs, rotating refresh-token families, scoped SHA-256 `mgh_live_...` API keys, 7-role RBAC (`SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, `CLOUD_ARCHITECT`, `DEVELOPER`, `FINANCE_MANAGER`, `VIEWER`), and strict `organization_id` tenant isolation across **38 platform modules**.
2. **Journey B — Public Cloud Cost Calculator & Simulator (`/calculator`)**
   - Unified **6-Phase No-Login Assessment Pipeline**:
     1. **Phase 1 · Infrastructure Requirements** (Entry A: Website Intelligence URL Crawler + Local Qwen AI; Entry B: Manual Workload & 24h Traffic Curve)
     2. **Phase 2 · Cloud Comparison** (8-Model Suitability Matrix: `IaaS`, `PaaS`, `SaaS`, `Public`, `Private`, `Hybrid`, `Community`, `On-Premise`)
     3. **Phase 3 · Cost Calculation** (Deterministic ABES & Multi-Cloud Reference Catalog `v2026.12`, Break-Even & 3Y/5Y TCO)
     4. **Phase 4 · Infrastructure Blueprint** (Editable Canonical IRM v1.0.0)
     5. **Phase 5 · Production Workload Simulation, Live Grafana k6 Load Testing & Multi-Cloud Lab** (Mode A G/G/c Analytical + Mode B Authorized Grafana `k6` Live HTTP + SSE Streaming + Prometheus/OTel + 8 Profiles + 12 What-If Presets + Qwen AI Optimizer)
     6. **Phase 6 · Combined PDF/JSON Report & Saved Scenarios** (`SHA-256(X-Anonymous-Owner-Key)` persistence, revocable share links, and zero-data-loss workspace handoff)

---

## Technology Stack

- **Backend (`backend/`)**: Java 17/21 · Spring Boot 3.4.3 · Spring Security · Spring Data JPA / Hibernate · Flyway SQL Migrations (`51` normalized tables across `V1`–`V5`) · Micrometer Prometheus & OpenTelemetry Tracing Bridge · OpenPDF (`1.3.35`) · PostgreSQL / Supabase PostgreSQL (with zero-config H2 PostgreSQL-mode local persistence).
- **Load Testing & Observability**: Official Grafana `k6` (`v0.54.0`) isolated worker execution (9 execution strategies, server-compiled scripts, Emergency STOP kill-switch) + Prometheus (`v2.53.3`) real-time telemetry scraping.
- **Website Audit Microservice (`services/website-audit/`)**: Python 3.11+ · FastAPI · `httpx` · `BeautifulSoup4` · `dnspython` · X.509 SSL/TLS inspection · SSRF & DNS-rebinding guard · Normalized Evidence Engine (`OBSERVED` / `INFERRED` / `USER_PROVIDED` / `UNKNOWN`).
- **Dual-Profile Qwen AI Layer (`io.meghastra.ai.*`)**: Production Profile `Qwen/Qwen3.6-35B-A3B` (`Apache-2.0`) + Local 6 GB GPU Profile `Qwen/Qwen3-4B-GGUF` (`Qwen3-4B-Q4_K_M.gguf`, `Apache-2.0`) via `llama.cpp` / OpenAI-compatible runtime, with strict JSON schema validation and repair retries.
- **Frontend (`src/`)**: React 18 · TypeScript · Vite 6 · Tailwind CSS · Zustand (wired to `/api/v1/platform/bootstrap` & domain REST APIs) · XYFlow / React Flow · Recharts · Lucide Icons.
- **Packaging**: Multi-stage `backend/Dockerfile` (`eclipse-temurin:21-jre-alpine`), `Dockerfile.frontend` (`nginx:1.27-alpine`), and `docker-compose.yml` (`postgres:16-alpine` + backend + frontend).

---

## Quick Start (Local Development)

### 1. Start the Spring Boot Backend (`http://localhost:8080`)
```powershell
mvn -f backend/pom.xml spring-boot:run
```

### 2. Start the Frontend (`http://localhost:5173`)
```powershell
npm install
npm run dev -- --host --port 5173
```

### 3. Fictional ABES Demonstration Accounts (`is_demo = true`)
> *Note: The ABES organization seeded on startup is a strictly fictional demonstration dataset for academic/ERP cloud modeling and is not an official ABES system.*

Password for all demo accounts: `Demo@Meghastra2026!`
- **Org Owner**: `owner@abes-demo.meghastra.local`
- **Cloud Architect**: `architect@abes-demo.meghastra.local`
- **Finance Manager**: `finops@abes-demo.meghastra.local`
- **Developer**: `developer@abes-demo.meghastra.local`
- **Read-Only Viewer**: `viewer@abes-demo.meghastra.local`

---

## Engineering Documentation Index

- [BACKEND_IMPLEMENTATION_AUDIT.md](BACKEND_IMPLEMENTATION_AUDIT.md) — Route-by-route repository audit & gap analysis.
- [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) — Modular monolith & Canonical IRM architecture.
- [BACKEND_IMPLEMENTATION_ROADMAP.md](BACKEND_IMPLEMENTATION_ROADMAP.md) — 12-phase engineering execution plan.
- [API_CONTRACT.md](API_CONTRACT.md) — Versioned `/api/v1/*` & public REST contracts.
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) — 33-table Flyway V1 + V2 PostgreSQL schema reference.
- [SECURITY.md](SECURITY.md) — Auth, 7-role RBAC, tenant isolation, webhook HMAC, and AI guardrails.
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — Local, PostgreSQL/Supabase, and Docker Compose instructions.
- [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) — Complete `.env.example` variable reference.
- [INTEGRATION_STATUS.md](INTEGRATION_STATUS.md) — Honest feature-by-feature implementation & credential status matrix.
- [TESTING_GUIDE.md](TESTING_GUIDE.md) — Unit, integration, security, and build verification guide.
- [WEBSITE_INTELLIGENCE_GUIDE.md](WEBSITE_INTELLIGENCE_GUIDE.md) — Complete 19-section Website Intelligence Engine architecture, Qwen hardware preflight, SSRF guard, normalized evidence, adaptive questionnaire, and 20-section PDF report guide.
- [WEBSITE_INTELLIGENCE_E2E_AUDIT.md](WEBSITE_INTELLIGENCE_E2E_AUDIT.md) — End-to-end functionality audit, 5-website live verification (including `erp.abes.ac.in`), Qwen GPU inference logs, Reverse Canonical IRM, 3Y/5Y TCO, stress simulations, and `/calculator` integration report.
- [SIMULATION_ENGINE_ARCHITECTURE.md](SIMULATION_ENGINE_ARCHITECTURE.md) — Canonical IRM dependency map, Mode A G/G/c queueing equations, Mode B Grafana k6 worker architecture, Prometheus/OTel telemetry design, and Flyway V5 schema.
- [SIMULATION_ENGINE_IMPLEMENTATION.md](SIMULATION_ENGINE_IMPLEMENTATION.md) — Complete backend service/entity/API reference, 8 workload profiles, 9 k6 executors, 12 What-If presets, and 6-phase `/calculator` UI architecture.
- [SIMULATION_ENGINE_SECURITY_AUDIT.md](SIMULATION_ENGINE_SECURITY_AUDIT.md) — 8-layer defense-in-depth audit: target ownership proof, SSRF/DNS-rebinding protection, secret redaction, worker sandboxing, RBAC/tenant isolation, and Emergency STOP.
- [SIMULATION_ENGINE_TEST_REPORT.md](SIMULATION_ENGINE_TEST_REPORT.md) — Unit, security, JUnit 5, pytest, and 10-scenario live E2E verification report (real k6, SSE, Prometheus, Qwen3-4B GPU, and Headless Chrome reload recovery).
- [SIMULATION_ENGINE_DEPLOYMENT_GUIDE.md](SIMULATION_ENGINE_DEPLOYMENT_GUIDE.md) — Local PowerShell and containerized Docker Compose deployment commands.
