# MEGHASTRA — Intelligent Cloud Infrastructure Design, Simulation, FinOps & Orchestration Platform

**Design. Simulate. Deploy. Monitor. Optimize.**

MEGHASTRA is a dual-entry, full-stack cloud infrastructure intelligence platform combining **deterministic cloud engineering & cost mathematics** with **Canonical Infrastructure Resource Model (IRM)** persistence, multi-tenant RBAC governance, policy-guarded OpenTofu orchestration, provenance-tagged observability, and SQL-grounded AI operations advisory.

---

## Dual-Entry Product Architecture

1. **Journey A — Authenticated MEGHASTRA Enterprise Platform (`/auth/login` -> `/platform/*`)**
   - Protected by `HS256` JWTs, rotating refresh-token families, scoped SHA-256 `mgh_live_...` API keys, 7-role RBAC (`SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, `CLOUD_ARCHITECT`, `DEVELOPER`, `FINANCE_MANAGER`, `VIEWER`), and strict `organization_id` tenant isolation across **38 platform modules**.
2. **Journey B — Public Cloud Cost Calculator & Simulator (`/calculator`)**
   - Frictionless pre-deployment evaluation without requiring login: 8-model cloud suitability matrix (`IaaS`, `PaaS`, `SaaS`, `Public`, `Private`, `Hybrid`, `Community`, `On-Premise`), 5-way TCO & break-even calculator, 5 interactive simulators, `SHA-256(X-Anonymous-Owner-Key)` scenario persistence, revocable share links (`/share/:shareToken`), markdown TCO export, and zero-data-loss transfer into a new enterprise workspace upon registration!

---

## Technology Stack

- **Backend (`backend/`)**: Java 17/21 · Spring Boot 3.4.3 · Spring Security · Spring Data JPA / Hibernate · Flyway SQL Migrations (`43` normalized tables across `V1`, `V2`, and `V3`) · OpenPDF (`1.3.35`) · PostgreSQL / Supabase PostgreSQL (with zero-config H2 PostgreSQL-mode local persistence).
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
