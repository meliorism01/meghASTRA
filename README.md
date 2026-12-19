<div align="center">

# **MEGHASTRA · मेघास्त्र**

### **The Intelligence Behind Your Infrastructure.**

*Intelligent Cloud Infrastructure Design · Passive Website Intelligence · Deterministic FinOps Cost Engineering · Governed Grafana k6 Load Testing · Multi-Cloud Comparison · Dual-Profile Open-Weight Qwen AI · Enterprise Cloud Orchestration*

<br />

[![Platform Version](https://img.shields.io/badge/MEGHASTRA-v2.2.0-0A2540?style=for-the-badge)](https://github.com/meliorism01/meghASTRA)
[![Backend](https://img.shields.io/badge/Spring_Boot-3.4.3_%7C_Java_21-2459C9?style=for-the-badge&logo=springboot&logoColor=white)](#9-backend-architecture)
[![Frontend](https://img.shields.io/badge/React_18-TypeScript_5.7_%7C_Vite_6-0F172A?style=for-the-badge&logo=react&logoColor=61DAFB)](#8-frontend-architecture)
[![Website Audit](https://img.shields.io/badge/Crawler-FastAPI_%7C_Python_3.12-059669?style=for-the-badge&logo=fastapi&logoColor=white)](#11-website-intelligence--epistemic-evidence-engine)
[![Database](https://img.shields.io/badge/PostgreSQL_16-51_Flyway_Tables_(V1--V5)-336791?style=for-the-badge&logo=postgresql&logoColor=white)](#15-database-architecture-51-tables--flyway-v1v5)
[![AI Models](https://img.shields.io/badge/Qwen_AI-35B--A3B_%26_4B_(Apache_2.0)-4C35B5?style=for-the-badge)](#10-dual-profile-open-weight-qwen-ai-architecture)
[![Load Testing](https://img.shields.io/badge/Load_Engine-Grafana_k6_v0.54_%2B_Prometheus-FF6C37?style=for-the-badge&logo=k6&logoColor=white)](#14-production-simulation--authorized-grafana-k6-engine)
[![Tests](https://img.shields.io/badge/Automated_Tests-27%2F27_Passing_%7C_0_Vulns-10B981?style=for-the-badge)](#20-testing--verification-matrix)

<br />

[**Visual Tour**](#-2-visual-product-tour) ·
[**Dual-Entry Architecture**](#-4-dual-entry-product-journeys) ·
[**System Diagrams**](#-7-system--component-architecture) ·
[**Canonical IRM**](#-12-canonical-infrastructure-resource-model-irm-v100) ·
[**Cost & TCO Math**](#-13-deterministic-cost--multi-cloud-finops-engine) ·
[**k6 & Queueing Engine**](#-14-production-simulation--authorized-grafana-k6-engine) ·
[**API Reference**](#-16-rest--sse-api-architecture) ·
[**Quick Start & Docker**](#-18-local-installation--startup-guide) ·
[**Engineering Docs**](#-23-complete-engineering-documentation-library)

</div>

---

## 1. Executive Overview

**MEGHASTRA (मेघास्त्र)** is a full-stack cloud infrastructure intelligence and orchestration platform built to eliminate architectural guesswork before—and after—workloads go to production.

Most cloud teams today stitch together disconnected tools: static vendor pricing calculators that ignore diurnal traffic bursts, diagramming whiteboards that never recalculate TCO when nodes change, raw load-testing scripts disconnected from infrastructure topology, and generic LLM chatbots that hallucinate cloud prices.

**MEGHASTRA unifies the entire infrastructure lifecycle (`DESIGN → RECOMMEND → CALCULATE → SIMULATE → COMPARE → OPTIMIZE → GOVERN`) on top of one Canonical Infrastructure Resource Model (`IRM v1.0.0`) and one Deterministic Cloud Economics & Queueing Engine:**

- **Frictionless Public Entry (`/calculator` — Zero Login Required)**: Anyone can paste an existing live website URL for a passive **8-stage Website Intelligence audit**—or configure workloads manually—and progress seamlessly through **8-model cloud suitability analysis**, **1-month / 3-year / 5-year deterministic TCO**, an **editable IRM blueprint**, **Mode A G/G/c analytical simulations**, **Mode B governed Grafana `k6` HTTP load tests** with live **Server-Sent Events (`SSE`)** & **Prometheus** scraping, **side-by-side AWS / Azure / GCP / Private Cloud comparisons**, **Qwen AI bottleneck insights**, and **Combined PDF/JSON engineering reports**.
- **Enterprise Multi-Tenant Control Plane (`/auth/login` → `/platform/*`)**: Registered organizations unlock **38 integrated modules** featuring interactive **XYFlow / React Flow** topology design, desired-vs-observed drift tracking, **OpenTofu HCL** generation, policy-enforced multi-stage approvals & rollbacks, provenance-tagged observability, FinOps budgets & anomaly alerts, CI/CD HMAC webhook analysis, **7-role RBAC**, and immutable audit trails.

---

## 2. Visual Product Tour

Every screenshot below was captured directly from the live running MEGHASTRA stack (`React 18 + Vite` · `Spring Boot 3.4.3` · `FastAPI Crawler` · `Local Qwen3-4B CUDA` · `Grafana k6 v0.54` · `Prometheus v2.53`):

### A. Dual-Entry Product Landing Page (`/`)
Splits immediately into two purpose-built product journeys—**Journey B: Authenticated Enterprise Suite** (left) and **Journey A: Instant Public Calculator & Simulation Sandbox** (right)—without forcing anonymous evaluators through registration.

![MEGHASTRA Dual-Entry Landing Page](docs/screenshots/01-dual-entry-landing.png)

---

### B. Entry A — Live Website Intelligence & Epistemic Evidence Audit (`/calculator?mode=website`)
Performs SSRF-guarded passive crawling, framework fingerprinting (`OBSERVED`), DNS/CDN/X.509 TLS inspection, socket-level DNS/TCP/TLS/TTFB timing probes, passive security header hygiene scoring, and schema-validated **Qwen** interpretation before generating an adaptive questionnaire and Reverse IRM.

![Website Intelligence Live Audit & Evidence Explorer](docs/screenshots/02-website-intelligence-audit.png)

---

### C. Phase 5 — Simulation Command Center & Live Grafana `k6` Telemetry (`/calculator?mode=manual&tab=simulate`)
Supports **8 built-in platform workload profiles** (`College ERP`, `E-Commerce`, `Food Delivery`, `B2B SaaS`, `Social Media`, `Video Streaming`, `AI/ML`, `CMS`), switching seamlessly between **Mode A Theoretical Queueing (`SIMULATED_THEORETICAL_ESTIMATE`)** and **Mode B Authorized Grafana `k6` Live HTTP Traffic (`ACTUAL_MEASURED`)** enriched with live **Prometheus** JVM/HikariCP telemetry and an instant **Emergency STOP** kill-switch.

![Phase 5 Simulation Command Center & Grafana k6 Live Telemetry](docs/screenshots/03-simulation-command-center.png)

---

### D. Side-by-Side Multi-Cloud Cost, Latency & TCO Comparison Lab
Evaluates `Configuration A (AWS Baseline)`, `Configuration B (Azure)`, `Configuration C (Google Cloud)`, and `Configuration D (Private Cloud / On-Premise)` under **identical workload inputs**, recalculating monthly spend, `₹` / `%` deltas, 3-year/5-year TCO, and tail latency immediately as sizing or pricing models (`On-Demand`, `Savings Plan`, `1-Year Reserved`) change.

![Multi-Cloud Side-by-Side Architecture & TCO Comparison Lab](docs/screenshots/04-multicloud-comparison-lab.png)

---

### E. Enterprise Multi-Tenant Command Center (`/platform/overview/command-center`)
Hydrates SQL-verified organization posture, active FinOps optimization opportunities, autoscaling boot-lag verification, and approval-gated operational streams across isolated workspaces and projects.

![Enterprise Multi-Tenant Command Center](docs/screenshots/05-enterprise-command-center.png)

---

### F. Interactive React Flow Cloud Architecture Designer & OpenTofu Generator (`/platform/design/architecture`)
Renders and mutates the live **Canonical IRM (`11 Nodes · 12 Streams`)** with per-node vCPU/RAM/replica configuration, live monthly rollup (`₹/mo`), automated topology policy guardrails (`Multi-AZ`, `WAF`, `Ingress LB`), and one-click **OpenTofu HCL** & JSON blueprint export.

![Interactive React Flow Architecture Designer & IRM Graph](docs/screenshots/06-architecture-designer-irm.png)

---

## 3. Problem Statement & Why MEGHASTRA Is Different

| Engineering Challenge | Conventional Point Tools | How MEGHASTRA Solves It |
|---|---|---|
| **Architecture vs. Cost Drift** | Lucidchart/Draw.io diagrams are static pictures; changing nodes never updates cloud bills or capacity ceilings. | **Single Canonical IRM (`v1.0.0`)**: Adding a Redis cluster, toggling Multi-AZ, or scaling `2 → 5` nodes immediately updates monthly/5-year TCO, G/G/c latency, and OpenTofu HCL. |
| **LLM Financial Hallucinations** | Generic AI copilots guess monthly AWS/Azure/GCP bills with unverified token arithmetic. | **Strict Deterministic FinOps Boundary**: Authoritative INR totals, reserved discounts, and amortization are computed 100% deterministically from `PricingCatalogRepository` (`v2026.12`). AI is strictly restricted to evidence-grounded narrative advisory. |
| **Cold-Start Autoscaling Blindness** | Standard calculators assume instant infinite elasticity during flash spikes. | **1-Hour Provisioning Lag Simulation**: Explicitly models cold VM spin-up delay (`scaleUpDelayHours = 1`) against 24-hour request curves to expose real SLA breach windows before launch. |
| **Opaque Website Assessments** | Black-box scanners mix observed headers with guessed backend frameworks and invented traffic numbers. | **4-State Epistemic Tagging**: Every datum carries an explicit classification (`OBSERVED`, `INFERRED`, `USER_PROVIDED`, `UNKNOWN`) + confidence score + raw source evidence. Unknown private metrics stay `UNKNOWN` until answered in the adaptive questionnaire. |
| **Uncontextualized Load Testing** | Raw CLI load tests output HTTP durations without linking failures to infrastructure tiers or cost trade-offs. | **Governed Grafana `k6` + Bottleneck & Cost Bridge**: Compiles validated ES6 `k6` scripts across 9 executors, streams live `SSE` ticks + `Prometheus` metrics, flags saturated IRM tiers (`Compute`, `DB Pool`, `Cache`, `Network`, `App`), and quantifies remediation cost deltas. |

---

## 4. Dual-Entry Product Journeys

MEGHASTRA enforces clean UX and security boundaries between anonymous pre-deployment evaluation and authenticated enterprise operations:

| Capability | Journey A · Public Calculator & Simulator (`/calculator`) | Journey B · Full Enterprise Platform (`/platform/*`) |
|---|:---:|:---:|
| **Authentication Required** | **No** (Optional account upgrade) | **Yes** (`BCrypt` + `HS256` JWT + Refresh Rotation) |
| **Website URL Intelligence Audit** | **Yes** (Bounded passive crawl + Qwen + Reverse IRM) | **Yes** (Org/Project-scoped audit history) |
| **Manual Workload & 24h Traffic Curve** | **Yes** (7 editable application templates) | **Yes** (Versioned `workloads` + `workload_versions` history) |
| **8-Model & Multi-Cloud Cost Comparison** | **Yes** (`IaaS`, `PaaS`, `SaaS`, `Public`, `Private`, `Hybrid`, `Community`, `On-Premise`) | **Yes** (+ Full FinOps Budgets, Forecasts & Anomaly Detection) |
| **Mode A Analytical Queueing Simulation** | **Yes** (`SIMULATED_THEORETICAL_ESTIMATE` + 12 What-If presets) | **Yes** (+ Historical project baseline tracking) |
| **Mode B Live Grafana `k6` HTTP Load Testing** | **Controlled Local Sandbox Only** (`<=15 VUs`, `<=60 RPS`, `<=20s`; external domains blocked `403`) | **Yes** (Verified org domains via `DNS_TXT` / `.well-known`, up to `100 VUs` / `400 RPS`) |
| **Canonical IRM Blueprint** | Editable Phase 4 summary & live Phase 5 flow | Full drag-and-drop **React Flow** designer + version diffing |
| **Scenario Persistence & Sharing** | Anonymous DB persistence (`SHA-256` owner key) + revocable `/share/:token` | Workspace-shared scenarios + seamless registration claim |
| **Cloud Provisioning, Approvals & CI/CD** | **No** (Strictly isolated from anonymous visitors) | **Yes** (OpenTofu HCL plans, policy gates, approvals, rollbacks, webhooks) |
| **Multi-Tenant RBAC & Audit Logs** | Session-isolated | **7 Enterprise Roles** + Organization/Department ERP + Immutable Audit Trail |

---

## 5. Target Users & Core Use Cases

1. **Higher-Education & Enterprise ERP Architects**: Modeling synchronized morning login surges and examination result spikes (`8x–20x` burst multipliers), comparing 36-month amortized on-premise racks against hybrid/public cloud autoscaling.
2. **Startup CTOs & Product Engineers**: Entering an existing staging/MVP URL on `/calculator` to obtain passive security hygiene findings, a recommended cloud architecture, 3-year/5-year TCO, and bottleneck remediation steps in under two minutes.
3. **Cloud FinOps & Platform Engineering Teams**: Enforcing department/project cloud budgets, evaluating On-Demand vs. 1-Year Reserved (`40%` discount) vs. Savings Plan (`28%` discount) commitments, and gating infrastructure changes behind multi-stage approvals.
4. **Performance & SRE Engineers**: Running repeatable, governed Grafana `k6` smoke, spike, stress, soak, and breakpoint tests while correlating HTTP tail latency (`P95`/`P99`) with Prometheus JVM/database pool saturation.

---

## 6. Complete Technology Stack

| Tier | Technology | Version | Engineering Purpose |
|---|---|---:|---|
| **Frontend SPA** | React + TypeScript + Vite | `18.3` / `5.7` / `6.4` | Typed component architecture & sub-5s production bundle |
| **Styling & Motion** | Tailwind CSS + Custom Undertone Design System | `4.0` | High-contrast architectural cards, tabular numerals & `SoundFieldCanvas` |
| **Routing & State** | React Router + Zustand | `7.18.8` / `5.0.3` | Protected/public route boundaries, URL state sync & API hydration |
| **Data & Graph Viz** | XYFlow (`@xyflow/react`) + Recharts | `12.4` / `2.15` | Interactive IRM dependency graph & synchronized latency/TCO charts |
| **Primary Backend** | Java + Spring Boot (Modular Monolith) | `17/21` / `3.4.3` | REST + `SseEmitter` APIs, orchestration, deterministic math & RBAC |
| **Security** | Spring Security + BCrypt + HMAC-SHA256 JWT | `6.4` | Stateless auth, rotating refresh families, rate limiting & CORS guard |
| **Persistence & Migrations** | Spring Data JPA / Hibernate + Flyway | `V1`–`V5` | `51` normalized tables validated via `ddl-auto: validate` |
| **Relational Database** | PostgreSQL / Supabase (Prod) · H2 `MODE=PostgreSQL` (Local) | `16` / `2.3` | Zero-config local file persistence + enterprise cloud PostgreSQL |
| **Website Crawler** | Python + FastAPI + HTTPX + BeautifulSoup4 + `dnspython` + `cryptography` | `3.12` / `0.115+` | SSRF-safe bounded crawl, tech detection, DNS/X.509 TLS & socket probes |
| **AI Inference Layer** | `Qwen/Qwen3.6-35B-A3B` (Prod) & `Qwen/Qwen3-4B-Q4_K_M` (Local GPU) | `Apache-2.0` | Open-weight structured JSON analysis via `llama.cpp` / `vLLM` |
| **Load & Telemetry** | Grafana `k6` + Prometheus + Micrometer OpenTelemetry | `0.54.0` / `2.53.3` | Controlled HTTP traffic generation, OTel trace IDs & host/DB metrics |
| **Report Engine** | LibrePDF / OpenPDF | `1.3.35` | Multi-page binary PDF generation (`20`-section & combined reports) |

---

## 7. System & Component Architecture

### 7.1 High-Level Multi-Tier Architecture

```mermaid
flowchart TB
    subgraph Browser["Client Tier (React 18 + TypeScript + Vite)"]
        LP["Dual-Entry Landing (/)"]
        PC["6-Phase Public Calculator (/calculator)"]
        EP["38-Module Enterprise Workspace (/platform/*)"]
    end

    subgraph Backend["Spring Boot 3.4 Modular Monolith (:8080)"]
        direction TB
        Filter["SecurityChain: CorsConfig + PublicRateLimitFilter + JwtAuthenticationFilter"]
        Ctrl["11 REST + SSE Controllers + ApiErrorAdvice"]
        IRM["CanonicalIrmService (IRM v1.0.0 + OpenTofu HCL)"]
        Cost["DeterministicCloudEngineService (Pricing v2026.12 + 8-Model TCO)"]
        WebSvc["WebsiteIntelligenceService (Evidence + Adaptive Q&A + PDF)"]
        SimSvc["AnalyticalSimulation + LoadTestWorkerService (G/G/c + k6 + SSE)"]
        AiOrch["InferenceService (Dual-Profile Qwen Schema Validator & Repair)"]
    end

    subgraph Workers["Companion Services & Isolated Workers"]
        Py["FastAPI Website Audit (:8091)\nSSRF Guard + DNS/TLS/DOM Probe"]
        Qwen["Qwen Inference Server\n:8085 Local Qwen3-4B | :8000 Prod Qwen3.6-35B"]
        K6["Isolated Grafana k6 v0.54 Worker\n9 Executors · maxRedirects=0 · Kill-Switch"]
        Prom["Prometheus v2.53.3 (:9090)\nScrapes /actuator/prometheus"]
    end

    subgraph Data["Persistence Tier"]
        DB[("PostgreSQL 16 / Supabase\n51 Flyway Tables (V1–V5)")]
    end

    LP --> PC
    LP --> EP
    PC -->|REST + EventSource SSE| Filter
    EP -->|Bearer JWT + Tenant Headers| Filter
    Filter --> Ctrl
    Ctrl --> IRM & Cost & WebSvc & SimSvc
    WebSvc -->|X-Meghastra-Internal-Key| Py
    WebSvc --> AiOrch
    SimSvc --> AiOrch
    AiOrch -->|OpenAI-Compatible JSON| Qwen
    SimSvc -->|Validated ES6 Script| K6
    Prom -->|2s/5s Scrape| Backend
    SimSvc -->|PromQL /api/v1/query| Prom
    IRM & Cost & WebSvc & SimSvc --> DB
```

### 7.2 Website Intelligence → Reverse IRM → Simulation Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as Visitor / Architect
    participant UI as /calculator (Entry A)
    participant SB as Spring Boot (:8080)
    participant PY as FastAPI Crawler (:8091)
    participant QW as Qwen Model (:8085 / :8000)
    participant DB as PostgreSQL (V1–V5)

    User->>UI: Submit Website URL (e.g., https://erp.abes.ac.in)
    UI->>SB: POST /api/v1/public/website-intelligence/audits
    SB->>SB: Layer-1 URL & SSRF Pre-Validation (Block Private/IMDS/Loopback)
    SB->>PY: POST /api/audit (X-Meghastra-Internal-Key)
    PY->>PY: Layer-2 DNS/Redirect SSRF Check + Crawl + Tech + DNS/TLS + Socket Probe
    PY-->>SB: Normalized Evidence (OBSERVED / INFERRED / UNKNOWN)
    SB->>DB: Persist Pages, Tech, Hosting, Perf & Security Findings
    SB->>QW: Stage-1 Structured JSON Prompt (Evidence Only)
    QW-->>SB: Classification, Infra Needs & Missing Operational Parameters
    SB->>DB: Save Validated AI Output + Adaptive Questionnaire
    UI->>SB: POST .../questionnaire/responses (USER_PROVIDED Users, RPS, Residency)
    SB->>QW: Stage-2 Final Synthesis Prompt
    SB->>SB: Generate Canonical Reverse IRM (11 Nodes) + Deterministic 3Y/5Y TCO
    SB->>DB: Persist 20-Section Report + Reverse IRM
    User->>UI: Click "Proceed to Phase 5 Simulation"
    UI->>SB: POST /api/v1/public/simulations/jobs (Inherits Reverse IRM Baseline)
```

### 7.3 Mode B Authorized Grafana `k6` + Live SSE + Emergency Kill-Switch Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Op as Operator
    participant UI as SimulationCommandCenterPanel
    participant SB as LoadTestWorkerService (:8080)
    participant K6 as Grafana k6 Process
    participant PR as Prometheus (:9090)

    Op->>UI: Select Mode B (k6), Executor (ramping-vus) & Target URL
    UI->>SB: POST /api/v1/{public/}simulations/jobs
    SB->>SB: Verify Target Ownership + Re-Resolve DNS (Anti-Rebinding) + Redact Secrets
    SB->>K6: Spawn k6 run --out json=stream.jsonl compiled_script.js
    UI->>SB: Subscribe GET .../jobs/{jobId}/stream (SSE)
    loop Every 650ms while k6 is alive
        SB->>K6: Tail stream.jsonl delta bytes
        SB->>PR: Query process_cpu_usage & hikaricp_connections_active (if instrumented)
        SB-->>UI: SSE event: tick (RPS, VUs, Avg/P95/P99 ms, Error %, CPU %)
    end
    alt Normal Completion
        K6-->>SB: Write k6_summary.json & exit 0
        SB->>SB: Run 5-Domain Bottleneck Detector + Persist ACTUAL_MEASURED Results
        SB-->>UI: SSE event: complete (Full Job + Bottlenecks + Cost Breakdown)
    else Operator Clicks EMERGENCY STOP
        Op->>UI: Click red EMERGENCY STOP button
        UI->>SB: POST .../jobs/{jobId}/stop
        SB->>K6: ProcessHandle.descendants().destroyForcibly() + destroyForcibly()
        SB-->>UI: Status = CANCELLED + Audit Event Recorded
    end
```

---

## 8. Repository Directory Structure

```text
meghASTRA/
├── src/                                      # React 18 + TypeScript 5.7 Frontend SPA
│   ├── components/
│   │   ├── auth/                             # ProtectedPlatformRoute & RBAC guards
│   │   ├── calculator/                       # WebsiteUrlAssessmentPanel (Entry A 8-stage UI)
│   │   ├── charts/                           # Recharts primitives & interactive 24h TrafficCurveEditor
│   │   ├── common/                           # UIPrimitives, EpistemicBadge, SoundFieldCanvas
│   │   ├── layout/                           # AppShell (38-route collapsible sidebar + command palette)
│   │   └── simulation/                       # SimulationCommandCenterPanel (Mode A/B k6, IRM, Multi-Cloud, Qwen)
│   ├── constants/                            # Benchmark rate card, 24h traffic curves & demo seed catalog
│   ├── pages/
│   │   ├── auth/                             # Login, Register (with scenario claim) & Password Reset
│   │   ├── public/                           # LandingPage, PublicCalculatorPage (6 phases), SharedScenarioView
│   │   └── {overview,design,simulate,operate,monitor,finops,devops,intelligence,enterprise,workspace}/
│   ├── services/
│   │   ├── api/                              # cloudwiseApi.ts, websiteIntelligenceApi.ts, simulationEngineApi.ts
│   │   └── auth/                             # meghastraAuthApi.ts & SHA-256 X-Anonymous-Owner-Key manager
│   ├── store/                                # Zustand stores (useCloudWiseStore.ts, useAuthStore.ts)
│   └── utils/                                # Deterministic client-side TCO, break-even & curve math
│
├── backend/                                  # Java 17/21 + Spring Boot 3.4.3 Modular Monolith
│   ├── src/main/java/io/meghastra/
│   │   ├── ai/                               # ModelProvider, LocalModelProvider, QwenModelProvider, InferenceService
│   │   ├── common/                           # RequestCorrelationFilter (X-Correlation-Id + MDC)
│   │   ├── domain/                           # 51 JPA Entities (core, webintel/*, sim/*)
│   │   ├── repository/                       # 51 Spring Data JPA Repositories
│   │   ├── security/                         # SecurityConfig, JwtAuthenticationFilter, PublicRateLimitFilter
│   │   ├── service/                          # CanonicalIrmService, DeterministicCloudEngineService, Auth, Cloud
│   │   │   ├── webintel/                     # WebsiteIntelligenceService & WebsiteReportPdfGenerator
│   │   │   └── sim/                          # Profiles, Analytical/Multi-Cloud/What-If, k6 Worker & Combined PDF
│   │   └── web/                              # 11 Domain REST/SSE Controllers + ApiErrorAdvice
│   ├── src/main/resources/
│   │   ├── application.yml                   # Default zero-config dev profile + Actuator/Prometheus/OTel
│   │   ├── application-prod.yml              # Hardened PostgreSQL/Supabase + explicit JWT_SECRET profile
│   │   └── db/migration/                     # Flyway V1..V5 SQL migrations (51 tables)
│   └── src/test/java/io/meghastra/           # 5 JUnit 5 Test Suites (22 unit, security, crawler & live k6 tests)
│
├── services/website-audit/                   # Isolated Python 3.12 FastAPI Website Crawler
│   ├── app/                                  # main.py, ssrf_guard.py, crawler.py, detectors.py, normalizer.py
│   ├── tests/                                # pytest SSRF, redirect, TLS & fingerprinting suite
│   └── Dockerfile                            # Hardened non-root Python 3.12 container
│
├── infra/prometheus/prometheus.yml           # Prometheus scrape config for /actuator/prometheus
├── docs/screenshots/                         # Verified live retina product screenshots
├── docker-compose.yml                        # Full stack: Postgres 16 + Crawler + Prometheus + k6 + API + Nginx
├── Dockerfile.frontend                       # Multi-stage Node 22 build -> Nginx 1.27 SPA container
└── .env.example                              # Clean environment variable template (zero secrets)
```

---

## 9. Backend Architecture

The Spring Boot application (`io.meghastra`) follows a **Modular Monolith** design—avoiding distributed microservice overhead for core transactional domains while isolating untrusted network crawling (`services/website-audit`) and load generation (`k6` subprocess/worker container) behind strict boundaries:

- **Stateless Security & Correlation**: Every request passes through `RequestCorrelationFilter` (`X-Correlation-Id`), `PublicRateLimitFilter` (`120 req/min` per IP on public control-plane endpoints; dedicated loopback sandbox cap on `/api/v1/public/sandbox-target/**`), and `JwtAuthenticationFilter`.
- **Transactional Integrity**: `spring.jpa.open-in-view=false` and `spring.jpa.hibernate.ddl-auto=validate` ensure every JPA entity matches the exact Flyway SQL schema at startup with zero lazy-loading leaks.
- **Observability Native**: Exposes `/actuator/health`, `/actuator/prometheus`, Micrometer OpenTelemetry trace/span IDs, HikariCP connection pool metrics, and custom real-time load-testing gauges (`meghastra_sim_active_workers`, `meghastra_sim_live_vus`, `meghastra_sim_live_rps`, `meghastra_sim_live_p95_ms`).

---

## 10. Dual-Profile Open-Weight Qwen AI Architecture

MEGHASTRA's AI layer (`io.meghastra.ai.*`) uses open-weight **Apache-2.0 Qwen models** behind a provider-agnostic `ModelProvider` interface so production GPU clusters and local developer laptops share the **exact same Java contract and JSON schema validation**:

| Profile | Config Value | Model Identifier | Official Repository | License | Target Hardware | Status |
|---|---|---|---|---|---|---|
| **Profile A · Production** | `PRODUCTION` | `Qwen/Qwen3.6-35B-A3B` | https://huggingface.co/Qwen/Qwen3.6-35B-A3B | `Apache-2.0` | Server GPU (`>= 24 GB VRAM`, e.g. A10G / L4 / A100; `Q4_K_M` ~`20.5 GB` + KV cache) | Pre-configured via `QWEN_SERVICE_URL` |
| **Profile B · Local Dev** | `LOCAL_DEV` | `Qwen/Qwen3-4B-Q4_K_M` | https://huggingface.co/Qwen/Qwen3-4B-GGUF | `Apache-2.0` | Laptop/Workstation GPU (`>= 6 GB VRAM`, ~`2.6 GB` GGUF) | **Verified Live** on RTX 4050 (`:8085`) |

### Non-Hallucination & Schema Validation Pipeline
1. **Sanitization**: `InferenceService.extractJsonObjectString(...)` strips `<think>...</think>` reasoning blocks and Markdown code fences automatically.
2. **Required-Key Schema Check**: Every response is parsed into a typed `Map<String, Object>` and verified against mandatory top-level keys (`classifications`, `infrastructureRequirements`, `missingInformation` for Website Intelligence; `summary`, `detected_bottlenecks`, `evidence`, `recommendations`, `cost_impact`, `performance_tradeoffs`, `confidence`, `limitations` for Simulation Optimization).
3. **Controlled Repair Retry**: Malformed JSON triggers a targeted repair prompt appending the exact validation error; both raw model output and `validationStatus` (`VALIDATED`, `REPAIRED`, `FAILED_SCHEMA`, `MODEL_UNAVAILABLE`) are persisted for auditability.
4. **Honest Offline Fallback**: When the model server is unreachable, MEGHASTRA never fabricates fake AI text—it reports `MODEL_UNAVAILABLE` while keeping all deterministic recommendations, Reverse IRM generation, cost tables, and bottleneck diagnostics 100% functional.

---

## 11. Website Intelligence & Epistemic Evidence Engine

When a user enters a URL in Entry A (`/calculator?mode=website`), MEGHASTRA runs an **8-stage passive inspection pipeline**:

1. **Dual-Layer SSRF & DNS-Rebinding Guard**: Blocks non-HTTP(S) schemes, embedded credentials, non-web ports, internal hostnames (`localhost`, `*.internal`, `*.local`), RFC1918 private IPs, loopback, link-local, CGNAT (`100.64.0.0/10`), and cloud metadata endpoints (`169.254.169.254`, `fd00:ec2::254`) in **both** Spring Boot and Python (`ssrf_guard.py`), re-validating every redirect hop.
2. **Bounded Passive Crawling**: Crawls up to the configured page cap (`3` public / `8` org), recording status codes, HTML byte sizes, script/stylesheet/image/form counts, `robots.txt`, and `sitemap.xml` presence.
3. **Evidence-Backed Technology Detection**: Identifies frontend/backend/CMS/CDN/analytics markers only when supported by concrete HTTP header, cookie, or DOM script evidence—never claiming a backend framework from a frontend bundle alone.
4. **DNS, Hosting & X.509 TLS Inspection**: Resolves `A`, `AAAA`, `CNAME`, `NS`, `MX`, `TXT` records, inspects TLS protocol/cipher/issuer/expiry days, and detects edge proxies (`Cloudflare`, `CloudFront`, `Fastly`, `Akamai`, `Vercel`).
5. **Socket-Level Performance Probe**: Measures real `DNS lookup`, `TCP connect`, `TLS handshake`, `TTFB`, and total transfer time without fabricating browser Core Web Vitals when Lighthouse is disabled.
6. **Passive Security Header Hygiene**: Audits `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, cookie flags (`Secure`, `HttpOnly`, `SameSite`), and mixed-content references.
7. **Normalized Evidence Contract**:

```json
{
  "parameter": "cdn_detected",
  "value": true,
  "classification": "OBSERVED",
  "confidence": 0.98,
  "collectionMethod": "http_response_headers",
  "evidence": [
    { "source": "server_header", "detail": "server: cloudflare, cf-ray present" }
  ],
  "measuredAt": "2026-12-19T18:54:12Z"
}
```

8. **Adaptive Questionnaire → Reverse IRM → 20-Section PDF**: Because public crawling cannot observe private daily active users, peak RPS, or database size, MEGHASTRA asks targeted follow-up questions (`USER_PROVIDED` / `UNKNOWN`) before synthesizing a 11-node **Reverse Canonical IRM** and a downloadable **20-section OpenPDF report**.

---

## 12. Canonical Infrastructure Resource Model (`IRM v1.0.0`)

`CanonicalIrmService` maintains a single versioned graph schema shared across all 6 public calculator phases and all 38 enterprise platform modules:

- **Core Nodes**: `Client Ingress`, `Authoritative DNS`, `Edge CDN`, `L7 WAF & Shield`, `Multi-AZ Load Balancer`, `Stateless Compute / PaaS App Cluster`, `Redis Session & Query Cache`, `Primary + Standby Relational DB`, `Encrypted Object Storage`, `Immutable PITR Backup Vault`, and `OpenTelemetry Collector`.
- **Desired vs. Observed Separation**: Every `InfrastructureResourceEntity` stores `desired_state_json`, `observed_state_json`, `drift_status` (`IN_SYNC`, `DRIFTED`, `PROVISIONING`), `is_simulated`, capacity RPS, and monthly INR cost.
- **Infrastructure-as-Code Synthesis**: Generates deterministic **OpenTofu / Terraform HCL** directly from the active IRM resource graph.

---

## 13. Deterministic Cost & Multi-Cloud FinOps Engine

All financial outputs are computed deterministically (`720 hours/month` standard billing month, `36-month` hardware amortization) from `PricingCatalogRepository` (`PRICING_VERSION = v2026.12`):

### Benchmark Rate Card (Preserved Exact Values)

| Resource / Deployment Option | Deterministic Rate | Calculation Rule |
|---|---:|---|
| **IaaS Small** (`2 vCPU · 4 GB · 120 RPS`) | `₹4 / hour` | `instances × ₹4 × 720 hrs/mo` |
| **IaaS Medium** (`4 vCPU · 8 GB · 280 RPS`) | `₹8 / hour` | `instances × ₹8 × 720 hrs/mo` |
| **IaaS Large** (`8 vCPU · 16 GB · 620 RPS`) | `₹16 / hour` | `instances × ₹16 × 720 hrs/mo` |
| **Reserved IaaS Commitment** | `40% discount` | Applied to baseline compute commit |
| **Managed PaaS Unit** | `₹6 / hour` | `instances × ₹6 × 720 hrs/mo` |
| **Managed SaaS Seat** | `₹150 / user / month` | `expectedUsers × ₹150` |
| **On-Premise Server CapEx** | `₹2,40,000 upfront` | Amortized over `36 months` (`₹6,667/mo/server`) |
| **On-Premise Power & Upkeep** | `₹3,000 / server / month` | Recurring monthly OpEx per physical server |
| **Persistent Block/Object Storage** | `₹2 / GB / month` | `storageGB × ₹2` |
| **Outbound Data Transfer (Egress)** | `₹5 / GB` | `monthlyTransferGB × ₹5` (`32%` origin offload when CDN active) |

### Multi-Cloud Reference Catalog (`v2026.12`)
In addition to the benchmark rate card, `AnalyticalSimulationAndComparisonService` seeds versioned reference entries for **AWS (`ap-south-1`)**, **Microsoft Azure (`centralindia`)**, **Google Cloud (`asia-south1`)**, and **Private Cloud (`isolated-vpc`)**, computing 1-month, 1-year, 3-year, and 5-year TCO (accounting for full CapEx payoff after month `36` on on-premise hardware).

---

## 14. Production Simulation & Authorized Grafana `k6` Engine

### Mode A — Theoretical Analytical Queueing Model (`SIMULATED_THEORETICAL_ESTIMATE`)
Models latency, queue accumulation, and resource utilization mathematically without generating external traffic:

1. **Database Read Offload**:
   $$R_{\text{db}} = R_{\text{eff}} \cdot \left(1.35 f_{\text{write}} + (1 - f_{\text{write}})(1 - h_{\text{cache}})\right)$$
2. **Kingman's G/G/c VUT Queueing Approximation**:
   $$W_q \approx \left(\frac{c_a^2 + c_s^2}{2}\right) \cdot \left(\frac{\rho^{\sqrt{2(c+1)}-1}}{c(1-\rho)}\right) \cdot S_{\text{base}}$$
   where $c_a^2$ reflects the arrival burstiness (`1.0` Poisson, `1.35` Diurnal Wave, `1.9` Bursty Pareto, `2.4` Synchronized Academic Spike) and $\rho$ is bounded cluster/DB utilization.
3. **Outputs**: Monotonic `Min / P50 / Avg / P90 / P95 / P99 / Max` latency, active concurrent sessions via Little's Law ($L = \lambda W$), `CPU %`, `Memory %`, `DB %`, `DB Connection Pool %`, `Queue Depth`, `Error Probability %`, `Max Sustainable RPS`, and SLO status (`HEALTHY`, `DEGRADED`, `NEAR_CAPACITY`, `SATURATED`, `FAILED`).

### Mode B — Governed Real HTTP Load Testing via Grafana `k6` (`ACTUAL_MEASURED`)
- **9 Supported `k6` Execution Strategies**: `ramping-vus`, `constant-vus`, `constant-arrival-rate`, `ramping-arrival-rate`, `spike`, `stress`, `soak`, `smoke`, and `breakpoint` (with automatic threshold abort).
- **8 Built-In Customizable Platform Profiles**:
  1. `college-erp` — Synchronized login, timetable, exam registration & transcript bursts (`68:32` R/W)
  2. `ecommerce` — Catalog browse, faceted search, cart & sandbox-only order validation (`78:22` R/W; never sends real payment requests)
  3. `food-delivery` — Geospatial discovery, surge menus, dispatch & live status polling (`72:28` R/W)
  4. `saas` — Multi-tenant JWT exchange, analytics dashboard, CRUD & async exports (`70:30` R/W)
  5. `social-media` — Fan-out timeline feeds, high-velocity likes/comments & media presign (`84:16` R/W)
  6. `video-streaming` — Session init, HLS `.m3u8` manifests & `.ts` chunk delivery (`94:6` R/W; explicitly notes HTTP delivery vs client decoder QoE)
  7. `ai-ml` — Token generation completions, vector embeddings & RAG retrieval (`60:40` R/W, `COMPUTE_GPU_HEAVY`)
  8. `cms` — Cached articles, category listings, search & editorial publish cache purges (`90:10` R/W)
- **12 Infrastructure & Chaos What-If Presets**: `2x`, `5x`, `10x`, `20x` traffic surges, `Database Failure`, `Single-AZ Loss`, `4x Storage Growth`, `Geo Edge Expansion`, `Cache Disabled`, `Autoscaling Off`, `Instance Crash (-1)`, and `Baseline`.
- **5-Domain Deterministic Bottleneck Detector**: Automatically pinpoints `COMPUTE`, `DATABASE`, `CACHE`, `NETWORK`, and `APPLICATION` bottlenecks with root-cause hypotheses, concrete remediations, architectural trade-offs, and monthly INR cost impact.

---

## 15. Database Architecture (`51` Tables · Flyway `V1`–`V5`)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ WORKSPACES : owns
    ORGANIZATIONS ||--o{ USERS : employs
    WORKSPACES ||--o{ PROJECTS : contains
    PROJECTS ||--|| WORKLOADS : defines
    PROJECTS ||--|| ARCHITECTURES : models
    ARCHITECTURES ||--o{ INFRASTRUCTURE_RESOURCES : comprises
    ARCHITECTURES ||--o{ RESOURCE_RELATIONSHIPS : connects
    ORGANIZATIONS ||--o{ WEBSITE_AUDITS : runs
    WEBSITE_AUDITS ||--o{ WEBSITE_AUDIT_PAGES : crawls
    WEBSITE_AUDITS ||--|| WEBSITE_AUDIT_REPORTS : generates
    ORGANIZATIONS ||--o{ SIMULATION_JOBS : executes
    SIMULATION_JOBS ||--|| SIMULATION_RESULTS : records
    SIMULATION_JOBS ||--o{ SIMULATION_BOTTLENECKS : detects
    SIMULATION_JOBS ||--o{ SIMULATION_AI_RECOMMENDATIONS : advises
```

| Migration Version | SQL File | Tables Added | Domain Coverage |
|---|---|---|---|
| **V1** | [V1__meghastra_schema.sql](backend/src/main/resources/db/migration/V1__meghastra_schema.sql) | `8` | Multi-tenant organizations, departments, workspaces, users, refresh & reset tokens, scenarios, audit logs |
| **V2** | [V2__enterprise_irm_and_platform_domains.sql](backend/src/main/resources/db/migration/V2__enterprise_irm_and_platform_domains.sql) | `25` | Sessions, invitations, API keys, projects, versioned workloads & IRM architectures, pricing catalog, FinOps budgets, approvals, deployments, telemetry, incidents, CI/CD, AI logs |
| **V3** | [V3__website_intelligence_engine.sql](backend/src/main/resources/db/migration/V3__website_intelligence_engine.sql) | `10` | Website audits, crawled pages, tech/hosting/performance/security findings, Qwen analyses, adaptive questionnaires, 20-section reports |
| **V4** | [V4__website_intelligence_irm_and_simulations.sql](backend/src/main/resources/db/migration/V4__website_intelligence_irm_and_simulations.sql) | `ALTER` | Reverse Canonical IRM JSON, workload profile snapshots & audit-to-simulation foreign links |
| **V5** | [V5__production_simulation_engine.sql](backend/src/main/resources/db/migration/V5__production_simulation_engine.sql) | `8` | 8 workload profiles, load-test target authorizations, simulation jobs, results, 5-domain bottlenecks, multi-cloud comparisons, Qwen simulation recs, compliance audit events |

---

## 16. REST & SSE API Architecture

<details>
<summary><strong>Click to expand key API endpoints & live curl examples</strong></summary>

### Core Endpoint Summary

| Method | Path | Auth / Isolation | Description |
|---|---|---|---|
| `GET` | `/health` · `/health/ready` · `/actuator/prometheus` | Public | Subsystem health (`DB`, `Crawler`, `Qwen`, `k6`, `Prometheus`), JDBC readiness & metrics |
| `POST` | `/api/estimate` · `/api/v1/public/calculator/estimate` | Public (`120/min`) | Deterministic 5-option & 8-model cloud cost calculation |
| `POST` | `/api/v1/{public/}website-intelligence/audits` | `X-Anonymous-Owner-Key` or JWT | Launch 8-stage SSRF-guarded website audit |
| `POST` | `/api/v1/{public/}website-intelligence/audits/{id}/questionnaire/responses` | Owner Key or JWT | Submit adaptive questionnaire & generate Reverse IRM + 20-section report |
| `GET` | `/api/v1/{public/}website-intelligence/audits/{id}/report/pdf` | Owner Key or JWT | Download binary Website Intelligence PDF report |
| `GET` | `/api/v1/{public/}simulations/profiles` | Public or JWT | List all 8 built-in platform workload profiles |
| `POST` | `/api/v1/{public/}simulations/jobs` | Owner Key or JWT | Start Mode A (`THEORETICAL`) or Mode B (`REAL_HTTP_K6`) simulation job |
| `GET` | `/api/v1/{public/}simulations/jobs/{jobId}/stream` | Owner Key or JWT | Subscribe to real-time `text/event-stream` (`status`, `tick`, `complete`) |
| `POST` | `/api/v1/{public/}simulations/jobs/{jobId}/stop` | Owner Key or JWT | **Emergency STOP**: terminate active `k6` worker process immediately |
| `POST` | `/api/v1/{public/}simulations/comparisons` | Owner Key or JWT | Side-by-side multi-cloud evaluation under identical workload inputs |
| `POST` | `/api/v1/{public/}simulations/jobs/{jobId}/ai-analysis` | Owner Key or JWT | Run schema-validated Qwen bottleneck & FinOps optimization analysis |
| `POST` | `/api/v1/{public/}simulations/reports/combined-pdf` | Owner Key or JWT | Export unified multi-phase OpenPDF report |
| `POST` | `/api/v1/auth/{register,login,refresh,logout}` | Public / Refresh Token | Account registration (with scenario claim), BCrypt login & token rotation |
| `GET` | `/api/v1/platform/bootstrap` | Bearer JWT | Hydrate complete tenant-isolated enterprise workspace state |

### Example: Run a Mode A Simulation via `curl`
```bash
curl -s -X POST http://localhost:8080/api/v1/public/simulations/jobs \
  -H "Content-Type: application/json" \
  -H "X-Anonymous-Owner-Key: mgh_anon_demo_session_key_1234567890" \
  -d '{
    "simulationMode": "THEORETICAL",
    "profileCode": "college-erp",
    "trafficParams": { "virtualUsers": 600, "expectedUsers": 8000, "targetRps": 420, "durationSec": 60 },
    "irmConfig": { "provider": "aws", "serviceModel": "PaaS", "instanceTier": "medium", "instances": 3, "multiAz": true, "cacheEnabled": true, "cdnEnabled": true }
  }'
```

</details>

---

## 17. Security, 7-Role RBAC & Load-Testing Governance

### 8-Layer Defense-in-Depth Matrix
1. **Unauthenticated External Load-Test Block (`403`)**: Public `/calculator` visitors can run Mode B `k6` **only** against the built-in loopback sandbox (`/api/v1/public/sandbox-target/{profile}`); external targets are rejected with `403 Forbidden`.
2. **Cryptographic Domain Ownership Proof**: Authenticated organizations must verify external staging/owned domains via DNS `TXT` (`_meghastra-loadtest.<domain>`) or HTTPS `/.well-known/meghastra-verify.txt` tokens. Academic/government domains (`*.abes.ac.in`, `*.edu`, `*.gov`) forbid admin bypass without DNS `TXT` proof.
3. **Dual-Layer SSRF & Pre-Spawn Anti-Rebinding**: Re-resolves DNS immediately prior to `k6` launch and enforces `maxRedirects: 0` inside generated `k6` scripts.
4. **Zero Arbitrary Script / Shell Execution**: Server compiles structured JSON into validated ES6 `k6` scripts (`GET`/`POST` only) executed via argument-array `ProcessBuilder`—never `sh -c` or user-supplied JS.
5. **Runtime Secret Header Redaction**: Optional staging auth headers (`authHeaderValue`) are stripped before database persistence and injected solely via ephemeral worker environment variables.
6. **Hard Resource & Concurrency Caps**: Enforces global worker pool ceilings, VU/RPS/duration limits (`15 VUs / 60 RPS / 20s` public; `100 VUs / 400 RPS / 90s` org), and OS-level hard timeouts.
7. **Container Isolation (`docker-compose.yml`)**: `k6-worker` runs as non-root `12345:12345`, `read_only: true`, `cpus: 1.0`, `mem_limit: 512m`, `no-new-privileges:true`, `cap_drop: [ALL]` on an isolated egress bridge.
8. **7-Role Enterprise RBAC & Strict Tenant Isolation**:
   - Roles: `SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, `CLOUD_ARCHITECT`, `DEVELOPER`, `FINANCE_MANAGER`, `VIEWER` (strictly read-only; write attempts return `403`).
   - Cross-organization or cross-anonymous-key queries return `403 Forbidden`.

---

## 18. Local Installation & Startup Guide

### Prerequisites
- **Java**: JDK `17+` or `21` LTS & **Apache Maven** `3.9+`
- **Node.js**: Node `20+` or `22+` & `npm`
- **Python**: Python `3.11+` (for `services/website-audit`)
- **Optional Companions**: PostgreSQL `16+` (auto-falls back to embedded H2 file DB `./backend/data/meghastra` if omitted), `llama.cpp` / `Ollama` (for local Qwen inference), Grafana `k6` `v0.54+`, and Prometheus `v2.53+`.

### Step 1 — Configure Environment Variables (Optional for Local Dev)
Copy [.env.example](.env.example) to `.env` (gitignored). Never commit real passwords, API keys, or JWT secrets:

```ini
VITE_API_BASE_URL=http://localhost:8080
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

# Leave blank in local dev for automatic H2 PostgreSQL-mode file persistence; set in production:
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

### Step 2 — Launch Services

```bash
# Terminal 1 — FastAPI Website Intelligence Crawler (:8091)
cd services/website-audit
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8091
```

```bash
# Terminal 2 — Optional Local Qwen3-4B GPU Inference Server (:8085, weights stored outside Git)
llama-server -m ~/.meghastra-models/weights/Qwen3-4B-Q4_K_M.gguf \
  --alias "Qwen/Qwen3-4B-Q4_K_M" --host 127.0.0.1 --port 8085 -ngl 99 -c 8192
```

```bash
# Terminal 3 — Spring Boot Backend (:8080 — runs Flyway V1..V5 automatically)
mvn -f backend/pom.xml spring-boot:run -B
```

```bash
# Terminal 4 — React + TypeScript Frontend (:5173)
npm install
npm run dev -- --host --port 5173
```

Open:
- **Dual-Entry Landing Page**: http://localhost:5173
- **6-Phase Public Calculator & Simulation Command Center**: http://localhost:5173/calculator
- **Enterprise Login / Registration**: http://localhost:5173/auth/login (or create a fresh evaluator organization via `/auth/register`)

---

## 19. Supabase PostgreSQL, Render Cloud & Docker Deployment

### 19.1 Supabase PostgreSQL (`v17.12`) Production Architecture
MEGHASTRA's `prod` profile ([application-prod.yml](backend/src/main/resources/application-prod.yml)) is engineered specifically for **Supabase Session Pooler (`Supavisor :5432`)** and zero-downtime cloud rolling deployments:
- **Encrypted Session Pooler Connectivity**: Connects over `TLSv1.3` (`ssl=true`, `sslmode=require`) using `PostgreSQL JDBC Driver 42.7.5` (`postgres.<project-ref>`), providing IPv4/IPv6 compatibility for Render containers while preserving PostgreSQL session advisory locks for **Flyway `10.20.1`** (`flyway-database-postgresql`).
- **Rolling-Deploy HikariCP Sizing (`MeghastraSupabasePool`)**: Configured with `maximum-pool-size: 5` and `minimum-idle: 1` (`max-lifetime: 540000`, `keepalive-time: 60000`, `open-in-view: false`) so two overlapping containers during a Render rolling deploy (`2 × 5 = 10` connections) remain safely within Supabase Session Pooler's `15`-client ceiling.
- **Strict `public` Schema & Zero-Demo Guard**: Pins Flyway (`schemas: public`, `create-schemas: false`) and Hibernate (`default_schema: public`, `ddl-auto: validate`) strictly to `public` (`51` application tables + `flyway_schema_history`), leaving Supabase internal schemas (`auth`, `storage`, `realtime`, `vault`, `extensions`) untouched and disabling synthetic demo seeding (`MEGHASTRA_SEED_DEMO_ORG=false`).
- **Backup, Recovery & Credential Hygiene**: Supply `SPRING_DATASOURCE_PASSWORD` strictly via platform secret stores (never embedded in `SPRING_DATASOURCE_URL` or committed to Git), enable Supabase automated backups / PITR for production RPO protection, and apply schema updates strictly via forward-only `V6+` Flyway SQL scripts.

### 19.2 Render Production Environment Variables (Spring Boot Web Service)
| Variable | Production Value / Source |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://aws-1-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=require&ApplicationName=meghastra-backend` |
| `SPRING_DATASOURCE_USERNAME` | `postgres.<project-ref>` |
| `SPRING_DATASOURCE_PASSWORD` | *Render Secret (never committed)* |
| `PG_SSLMODE` · `HIKARI_MAX_POOL_SIZE` · `MEGHASTRA_SEED_DEMO_ORG` | `require` · `5` · `false` |
| `JWT_SECRET` | *Render Secret (≥256-bit random hex via `openssl rand -hex 32`)* |
| `CORS_ALLOWED_ORIGINS` | `https://<your-deployed-frontend-domain>` |
| `MEGHASTRA_MODEL_PROFILE` | `PRODUCTION` (gracefully degrades if `QWEN_SERVICE_URL` is offline) |

### 19.3 Full-Stack Docker Compose (Self-Hosted VM)
Launch the complete containerized topology (`postgres:16-alpine`, `website-audit`, `prometheus`, `backend`, `frontend`, plus isolated `k6-worker` profile):

```bash
cp .env.example .env
# Populate strong POSTGRES_PASSWORD, JWT_SECRET, MEGHASTRA_CRAWLER_INTERNAL_KEY, and CORS_ALLOWED_ORIGINS
docker compose up -d --build
```

> [!IMPORTANT]
> **Remote Cloud Deployment Note**:
> When deploying to cloud platforms (e.g., Vercel/Cloudflare Pages for the SPA + Render/Railway/ECS/Cloud Run for Spring Boot + Supabase PostgreSQL), remember that `127.0.0.1:8085` and `127.0.0.1:8091` on a developer laptop are not reachable from remote cloud containers. Deploy `services/website-audit` as an internal companion service (`CRAWLER_SERVICE_URL`) and point `QWEN_SERVICE_URL` at a hosted GPU endpoint—or leave optional companions unconfigured to use MEGHASTRA's transparent `UNAVAILABLE` / Mode A deterministic fallbacks. Complete setup, pooling, backup, and troubleshooting details are in [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) and [SUPABASE_PRODUCTION_INTEGRATION_REPORT.md](SUPABASE_PRODUCTION_INTEGRATION_REPORT.md).

---

## 20. Testing & Verification Matrix

Run every automated verification gate locally:

```bash
# 1. Clean Backend Compile + Flyway V1–V5 Validation + 22 JUnit 5 Tests + Fat JAR Package
mvn -f backend/pom.xml clean test package -B

# 2. FastAPI Website Crawler & SSRF Security Suite (5 Pytest Tests)
cd services/website-audit && python -m pytest -v

# 3. Frontend Production Dependency Audit & TypeScript + Vite Bundle
npm audit --omit=dev
npm run build
```

| Verification Suite | Scope Covered | Latest Verified Result |
|---|---|---|
| **Spring Boot JUnit 5 (`22` tests)** | Rate-card math, 8-model suitability, 1h boot-lag autoscaling, RBAC & cross-tenant isolation, Website Intelligence E2E, 8 simulation profiles, Mode A G/G/c + bottlenecks, Multi-Cloud + 12 What-Ifs, live `k6` execution, secret redaction, Emergency `STOP`, CORS & malformed-JSON guards | **`22 / 22` PASS** (`0` failures) |
| **FastAPI Crawler `pytest` (`5` tests)** | SSRF/IMDS/private-IP/scheme blocking, redirect re-validation, non-fabricated framework detection, TLS/timeout handling | **`5 / 5` PASS** |
| **Frontend Build & Security Audit** | Strict `tsc -b`, Vite production bundle (`2104` modules), `npm audit --omit=dev` | **`0` Errors · `0` Vulnerabilities** |
| **Live Full-Stack & Headless Chrome E2E** | `14` public & enterprise routes, `9 / 9` Website Intelligence presets, `10 / 10` simulation & `k6` SSE/Prometheus scenarios, `F5` reload recovery, binary `%PDF-` exports | **`100%` PASS** (`0` console/5xx errors) |
| **Supabase PostgreSQL `17.12` Prod Integration** | `TLSv1.3` Session Pooler (`:5432`), Flyway `V1`–`V5` (`51` tables + `flyway_schema_history`), Hibernate `ddl-auto: validate`, CRUD, `403` tenant isolation, `0` demo rows & full JVM restart survival ([Report](SUPABASE_PRODUCTION_INTEGRATION_REPORT.md)) | **`VERIFIED`** (`100%` PASS) |

---

## 21. Health-Check Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/health` | `GET` | Overall status (`UP`/`DEGRADED`), version (`2.2.0`), and live subsystem map (`database`, `websiteCrawler`, `qwenAiModel`, `grafanaK6Worker`, `prometheusTelemetry`) |
| `/health/live` | `GET` | Lightweight container liveness probe |
| `/health/ready` | `GET` | Executes `Connection.isValid(2)` JDBC readiness check (`200 READY` / `503 NOT_READY`) |
| `/actuator/prometheus` | `GET` | Prometheus text-format JVM, HikariCP, HTTP, and active `k6` simulation metrics |
| `/api/v1/openapi.json` | `GET` | Built-in OpenAPI `3.0.3` specification |

---

## 22. Known Limitations & Future Roadmap

### Honest Operational Limitations
1. **Companion Service Hosting**: Deploying only the SPA + Spring Boot JAR without hosting `services/website-audit`, a GPU Qwen server, and `k6` causes `/health` to report those optional subsystems as `UNAVAILABLE` and fall back cleanly to deterministic Mode A / Manual Configuration.
2. **GPU Memory Profile**: `Qwen/Qwen3.6-35B-A3B` (`Profile A`) requires `>= 24 GB VRAM` datacenter GPUs; `6 GB VRAM` development hardware runs `Qwen/Qwen3-4B-Q4_K_M` (`Profile B`) under the identical schema contract.
3. **Reference Catalog vs. Live Cloud Billing**: Multi-cloud cost comparisons use MEGHASTRA's versioned reference catalog (`v2026.12`) rather than live AWS/Azure/GCP billing account credentials, and OpenTofu defaults to safe plan/approval mode (`OPENTOFU_EXECUTION_ENABLED=false`) until cloud credentials are configured.
4. **Synthetic Demo Tenant**: The seeded ABES workspace (`is_demo = true`) uses fictional demonstration records and is not affiliated with official institutional infrastructure.

### Future Roadmap
- Geo-distributed Kubernetes `k6-operator` worker pools for multi-region latency testing.
- Optional read-only AWS Cost Explorer, Azure Cost Management, and GCP BigQuery Billing sync connectors.
- Remote OpenTofu state locking (S3/DynamoDB & GCS) behind multi-approver cryptographic sign-off.

---

## 23. Complete Engineering Documentation Library

| Document | Contents |
|---|---|
| [MEGHASTRA_FINAL_AUDIT_REPORT.md](MEGHASTRA_FINAL_AUDIT_REPORT.md) | Pre-release repository audit, component inventory, 6 bugs fixed, test ledger & readiness classification |
| [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) | Cloud & Docker Compose hosting architecture, Supabase JDBC setup, env vars & troubleshooting |
| [AI_TOOLS_DECLARATION.md](AI_TOOLS_DECLARATION.md) | Development AI tools, runtime Qwen models, non-hallucination guardrails & human responsibility |
| [ORIGINAL_WORK_DECLARATION.md](ORIGINAL_WORK_DECLARATION.md) | Original engineering ownership & complete open-source software/model attributions |
| [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) | Modular monolith package boundaries & Canonical IRM design |
| [API_CONTRACT.md](API_CONTRACT.md) | REST request/response contracts across public & authenticated domains |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | Normalized PostgreSQL relational schema reference |
| [SECURITY.md](SECURITY.md) | Authentication cryptography, 7-role RBAC, tenant isolation & webhook HMAC verification |
| [WEBSITE_INTELLIGENCE_GUIDE.md](WEBSITE_INTELLIGENCE_GUIDE.md) | 8-stage crawler, SSRF defense, normalized evidence & Qwen hardware preflight |
| [WEBSITE_INTELLIGENCE_E2E_AUDIT.md](WEBSITE_INTELLIGENCE_E2E_AUDIT.md) | Multi-site live crawl, Qwen GPU inference & Reverse IRM verification report |
| [SIMULATION_ENGINE_ARCHITECTURE.md](SIMULATION_ENGINE_ARCHITECTURE.md) | G/G/c queueing equations, Grafana `k6` worker isolation, Prometheus/OTel & V5 schema |
| [SIMULATION_ENGINE_IMPLEMENTATION.md](SIMULATION_ENGINE_IMPLEMENTATION.md) | Simulation services, 8 workload profiles, 9 `k6` executors & 6-phase `/calculator` integration |
| [SIMULATION_ENGINE_SECURITY_AUDIT.md](SIMULATION_ENGINE_SECURITY_AUDIT.md) | 8-layer load-testing governance, ownership verification, secret redaction & kill-switch |
| [SIMULATION_ENGINE_TEST_REPORT.md](SIMULATION_ENGINE_TEST_REPORT.md) | 10-scenario live `k6`, SSE, Prometheus, Qwen GPU & Headless Chrome verification evidence |

---

## 24. Maintainer, Support & License Status

- **Author & Maintainer**: **Manik Mehra**
- **Repository & Issue Tracker**: https://github.com/meliorism01/meghASTRA.git
- **License Note**: No standalone open-source `LICENSE` file is currently present in the root repository (default copyright applies until a license file is added by the repository owner). All third-party open-source frameworks and `Apache-2.0` Qwen models remain governed by their respective upstream licenses as detailed in [ORIGINAL_WORK_DECLARATION.md](ORIGINAL_WORK_DECLARATION.md).
