# MEGHASTRA — Dual-Entry Cloud Infrastructure Intelligence Platform

**MEGHASTRA** is a full-stack cloud infrastructure cost calculation, multi-engine workload simulation, architecture design, FinOps, observability, and human-gated cloud orchestration platform built around **two distinct product journeys**:

1. **Journey A — Public Cloud Cost Calculator & Simulator (`/calculator`)**:
   - **Zero account or login required.**
   - Editable workload & 24-hour request curve modeling (`College ERP`, `Food Delivery`, `E-Commerce`, `SaaS`, `CMS`, `AI/ML`, `Custom`).
   - **8-Model Comparison**: `IaaS`, `PaaS`, `SaaS`, `Public Cloud`, `Private Cloud`, `Hybrid Cloud`, `Community Cloud`, and `On-Premise Infrastructure`.
   - **Deterministic Cost & Break-Even Engine**: Monthly compute, storage (`₹2/GB/mo`), egress (`₹5/GB`), 40% Reserved IaaS, 36-month On-Premise amortization (`₹2,40,000` upfront + `₹3,000/mo` upkeep), cost per user, and cost per 1M requests across `720 hours/month`.
   - **5 Specialized Simulators**: Autoscaling (`1-hour` boot delay), Performance, Workload Burst, Failure Chaos, and 12/24-Month Capacity Planning.
   - **Anonymous Database Persistence & Revocable Sharing**: Cryptographically isolated `X-Anonymous-Owner-Key` scenarios in SQL, side-by-side comparisons, revocable `/share/:shareToken` URLs, Markdown/JSON report export, and **zero-loss transfer into an authenticated workspace**.

2. **Journey B — Full Authenticated MEGHASTRA Platform (`/platform/*`)**:
   - Protected by **BCrypt (cost 12)** password hashing, **HS256 JWT** access tokens, **Refresh-Token Rotation** with token-family reuse revocation, and time-limited password reset tokens.
   - **7 Granular Enterprise Roles**: `SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, `CLOUD_ARCHITECT`, `DEVELOPER`, `FINANCE_MANAGER`, and `VIEWER`.
   - **39 Integrated Platform Modules** across Overview, Infrastructure Intelligence (Interactive React Flow Designer + OpenTofu HCL), Simulation, Cloud Operations (Provisioning + 9-Stage Approval Center), Monitoring, FinOps, DevOps CI/CD & GPU Canary Intelligence, AI Operations Assistant, and Enterprise / ERP Department Governance.
   - Includes a pre-seeded **ABES Fictional Demonstration Organization** (fictional records & credentials only; no claim of official affiliation).

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite 6, Tailwind CSS v4, Zustand, `@xyflow/react`, Recharts, Lucide Icons
- **Backend (`backend/`)**: Java 17+, Spring Boot 3.4, Spring Security, Spring Data JPA, Flyway SQL Migrations, PostgreSQL / Embedded Persistent H2 (`MODE=PostgreSQL`), Bucket Rate Limiter

---

## Running Locally

### 1. Start the Spring Boot Backend (`http://localhost:8080`)
```bash
cd backend
mvn test
mvn spring-boot:run
```

### 2. Start the Frontend (`http://localhost:5173`)
```bash
npm install
npm run dev
```

### Fictional Demo Accounts (Password: `Demo@Meghastra2026!`)
- `owner@abes-demo.meghastra.local` (`ORG_OWNER`)
- `architect@abes-demo.meghastra.local` (`CLOUD_ARCHITECT`)
- `admin@abes-demo.meghastra.local` (`ORG_ADMIN`)
- `developer@abes-demo.meghastra.local` (`DEVELOPER`)
- `finops@abes-demo.meghastra.local` (`FINANCE_MANAGER`)
- `viewer@abes-demo.meghastra.local` (`VIEWER` — read-only)
