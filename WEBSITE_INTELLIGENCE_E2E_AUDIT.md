# MEGHASTRA — Website Intelligence End-to-End Audit & Public Calculator Integration Report

**Audit & Verification Timestamp**: `2026-12-19T22:33:00+05:30`  
**Primary Integrated Journey**: `/calculator` (`Entry A: Analyze an Existing Website` + `Entry B: Start with Manual Configuration`)  
**Backward-Compatible Routes**: `/website-intelligence` · `/platform/intelligence/website-audit`

---

## 1. Original Implementation Audit & Functionality Matrix

Before modifying any code, the entire repository (`src/`, `backend/`, `services/website-audit/`, Flyway migrations `V1`–`V3`, and runtime processes) was audited end-to-end.

### Key Defects & Gaps Discovered During Phase 1 Audit
1. **Disconnected Public Calculator (`/calculator`)**: `PublicCalculatorPage.tsx` only supported manual parameter entry; Website Intelligence lived on a separate standalone route (`/website-intelligence`) with zero state synchronization into `/calculator`.
2. **Dual-Stack TLS & Redirect Inspection Bug in Python Crawler (`services/website-audit/app/crawler.py`)**:
   - `measure_tcp_and_tls_timings(...)` connected only to the **first** address returned by `socket.getaddrinfo(...)` (frequently `AF_INET6` on dual-stack Cloudflare sites such as `example.com`), silently failing to `tcp_connect_ms = 0.0` and `tls_certificate_valid = false` on IPv4-only networks instead of falling back to IPv4, and used the Windows CryptoAPI store instead of `certifi.where()`.
   - Redirected entry paths (such as `https://erp.abes.ac.in/` → `/Login.aspx`) were not added to `importantRoutes`, leaving `hasAuthOrPortalRoutes = false`.
3. **Incomplete Public API Parity (`WebsiteIntelligenceController.java` & `websiteIntelligenceApi.ts`)**:
   - `/api/v1/public/website-intelligence/audits/{id}` lacked `/status`, `/findings`, `/questionnaire`, `/analysis`, and `/report` sub-routes, and `websiteIntelligenceApi.retryAiAnalysis(...)` hardcoded the JWT-protected `/api/v1/website-intelligence/...` path (`401 Unauthorized` for anonymous public users).
4. **Missing Reverse Canonical IRM, Multi-Year TCO & Linked Stress Simulations**:
   - Website Intelligence assessments did not synthesize an editable **Canonical Infrastructure Resource Model (IRM)** (`resources` with per-component `reason`, `relationships`, `openTofuHcl`), lacked **3-Year / 5-Year TCO** & managed-service cost breakdowns, and did not execute or persist stress/chaos simulations (`1x`, `5x`, `10x`, `20x`, `exam-day-spike`, `database-failure`, `az-failure`, `storage-growth`, `autoscaling`) under the assessment's `auditId`.

### Functionality Matrix (Before Audit Fixes vs. Verified Final State)

| Feature | Frontend | Backend API | Database | Real Execution | Pre-Audit Status | Post-Fix Verified Status |
|---|---|---|---|---|---|---|
| **Website URL submission** | `PublicCalculatorPage` + `WebsiteUrlAssessmentPanel` | `POST /api/v1/{public/}website-intelligence/audits` | `website_audits` | Dual Java + Python SSRF & DNS guard | `PARTIALLY WORKING` *(absent on `/calculator`)* | **`WORKING`** |
| **Website crawling** | Live 8-stage telemetry bar |Spring Boot → FastAPI `POST /api/audit` | `website_audit_pages` | Real HTTPX bounded BFS crawl (`2 MiB` cap) | `WORKING` *(redirect route minor gap)* | **`WORKING`** |
| **Technology detection** | Evidence-tagged stack cards | `WebsiteIntelligenceService` + `detectors.py` | `website_technology_findings` | Real DOM, script, cookie & header fingerprinting | `WORKING` | **`WORKING`** |
| **DNS/TLS analysis** | DNS IPs, CDN & X.509 expiry panel | `inspect_dns_and_hosting` + `measure_tcp_and_tls_timings` | `website_infrastructure_findings` | `dnspython` + `certifi` X.509 socket handshake | `PARTIALLY WORKING` *(IPv6 first-candidate bug)* | **`WORKING`** |
| **Performance measurements** | Recharts socket timing bar chart | `analyze_performance` | `website_performance_findings` | Real socket DNS/TCP/TLS/TTFB `ms` + HEAD byte sampling | `WORKING` | **`WORKING`** |
| **Security observations** | Passive hygiene score & header list | `audit_passive_security` | `website_security_findings` | Passive HSTS/CSP/nosniff/Referrer/Cookie flag check | `PARTIALLY WORKING` *(affected by TLS bug)* | **`WORKING`** |
| **AI interpretation** | Initial & Final Qwen cards | `InferenceService` + `LocalModelProvider` (`:8085`) | `website_ai_analyses` (`raw_model_output` stored) | Real `Qwen/Qwen3-4B-Q4_K_M` on RTX 4050 GPU | `PARTIALLY WORKING` *(public retry `401`)* | **`WORKING`** |
| **Adaptive questionnaire** | Dynamic form + `Why asked` + `Unknown` | `GET .../questionnaire` + `POST .../responses` | `website_questionnaires`, `website_questionnaire_responses` | Conditional E-Commerce / Edu / Portal / AI + Qwen questions | `WORKING` | **`WORKING`** |
| **Infrastructure assessment** | 20-Section Report + Epistemic Ledger | `submitQuestionnaireAndGenerateReport` | `website_audit_reports` | Combines `OBSERVED` + `USER_PROVIDED` + `UNKNOWN` | `WORKING` | **`WORKING`** |
| **Cost calculation** | Monthly, Annual, 3Y/5Y TCO & 8-Model grid | `DeterministicCloudEngineService` | `pricing_catalog`, `website_audit_reports` | Deterministic ABES rate card (`720 hrs/mo`, non-LLM) | `PARTIALLY WORKING` *(missing 3Y/5Y TCO & `/calculator` sync)* | **`WORKING`** |
| **Architecture generation** | Interactive Reverse IRM editor + HCL | `GET/PUT .../audits/{id}/architecture` | `website_audit_reports.reverse_irm_json` + `CanonicalIrmService` | Generates 8–11 IRM nodes with explicit `reason` + OpenTofu HCL | `NOT IMPLEMENTED` *(in Website Intelligence)* | **`WORKING`** |
| **Simulation** | 9-Preset Stress & Chaos Lab + Manual Sync | `POST/GET .../audits/{id}/simulations` | `simulations` (`audit_id` FK index in `V4`) | `1x/5x/10x/20x`, `exam-day-spike`, `db-failure`, `az-failure`, `storage-growth`, `autoscaling` | `NOT IMPLEMENTED` *(unlinked to `auditId`)* | **`WORKING`** |
| **PDF report** | Binary download button | `GET .../audits/{id}/report/pdf` | `website_audit_reports` | Multi-page OpenPDF (`%PDF-1.5`, `9.6–10.8 KB`) | `WORKING` | **`WORKING`** |

---

## 2. Frontend-to-Backend Integration Map

```text
[Browser: http://localhost:5173/calculator?mode=website&auditId=waud-...]
   |-- Entry A: WebsiteUrlAssessmentPanel.tsx (No login required; X-Anonymous-Owner-Key -> SHA-256)
   |-- Entry B: PublicCalculatorPage.tsx Manual Suite (Zero-data-loss Zustand store sync)
   v
[Spring Boot Orchestrator: http://127.0.0.1:8080 (WebsiteIntelligenceController + WebsiteIntelligenceService)]
   |-- Dual SSRF Pre-Validation -> Async websiteAuditExecutor
   |-- Calls FastAPI Microservice ---------> [http://127.0.0.1:8091 POST /api/audit]
   |                                            |-- ssrf_guard.py (IPv4/IPv6/IMDS/Redirect re-check)
   |                                            |-- crawler.py + detectors.py + normalizer.py
   |-- Calls Open-Weight Qwen Runtime -----> [http://127.0.0.1:8085 POST /v1/chat/completions]
   |                                            |-- llama-server.exe (Qwen3-4B-Q4_K_M.gguf on RTX 4050)
   |                                            |-- Strict JSON Schema Validation + Controlled Repair Retry
   |-- Calls Deterministic Engines --------> [DeterministicCloudEngineService + CanonicalIrmService]
   |-- Persists All Entities --------------> [Flyway V1–V4 SQL Schema (43 Tables)]
   |-- Exports Binary PDF -----------------> [WebsiteReportPdfGenerator (OpenPDF %PDF-1.5)]
```

---

## 3. APIs Verified Live

All endpoints below were exercised via real HTTP calls and headless Chrome CDP (`57` captured browser API requests, `0` failed requests, `0` uncaught page errors; anonymous owner header redacted as `<REDACTED_OWNER_KEY>`):

- `GET /health` → `200 OK` (`{"status":"UP"}`)
- `GET /api/v1/public/website-intelligence/model-status` → `200 OK` (`activeProfile="LOCAL_DEV"`, `activeModelId="Qwen/Qwen3-4B-Q4_K_M"`, `available=true`)
- `POST /api/v1/public/website-intelligence/audits` → `200 OK` (initiates async audit; `400 Bad Request` verified on `127.0.0.1`, `169.254.169.254`, `10.0.0.15`, `file://`, `ftp://`)
- `GET /api/v1/public/website-intelligence/audits/{id}/status` → `200 OK` (`QUEUED` → `CRAWLING` → `RUNNING_INITIAL_AI` → `AWAITING_QUESTIONNAIRE` → `REPORT_READY`)
- `GET /api/v1/public/website-intelligence/audits/{id}` & `/findings` & `/questionnaire` → `200 OK` (`403 Forbidden` verified when accessed with a different `X-Anonymous-Owner-Key` or cross-tenant JWT)
- `POST /api/v1/public/website-intelligence/audits/{id}/questionnaire/responses` → `200 OK`
- `GET /api/v1/public/website-intelligence/audits/{id}/architecture` & `PUT .../architecture` → `200 OK`
- `POST /api/v1/public/website-intelligence/audits/{id}/simulations` & `GET .../simulations` → `200 OK`
- `GET /api/v1/public/website-intelligence/audits/{id}/report` → `200 OK` (`20` sections)
- `GET /api/v1/public/website-intelligence/audits/{id}/report/pdf` → `200 OK` (`Content-Type: application/pdf`, `%PDF-1.5`)

---

## 4. Python Crawler Multi-Site Verification (Phase 2)

Five real websites spanning all requested categories were audited end-to-end through Spring Boot (`:8080`) → FastAPI (`:8091`) → Qwen3-4B (`:8085`):

| Category | Target URL | Audit ID | Pages | Observed Tech Stack | CDN / DNS | Valid TLS | Measured TTFB |
|---|---|---|---:|---|---|---|---|
| **Official ABES ERP** | https://erp.abes.ac.in | `waud-e1d4ec1d-0` | `2` (`/` → `/Login.aspx`) | `ASP.NET / .NET` (`OBSERVED`, `0.97`), `jQuery` (`0.95`), `Bootstrap` (`0.94`) | Cloudflare (`104.26.0.97`, `172.67.70.21`) | `true` (`TLSv1.3`, Let's Encrypt) | `131.02 ms` |
| **Static Website** | https://example.com | `waud-bed294b8-9` | `1` | None *(zero false backend claims)* | Cloudflare (`104.20.23.154`) | `true` (`TLSv1.3`) | `190.28 ms` |
| **Dynamic Web App** | https://react.dev | `waud-a62ffe2c-d` | `3` | `Next.js` (`0.99`), `React` (`0.98`), `GTM` (`0.99`), `GA` (`0.98`), `Tailwind` (`INFERRED`, `0.78`) | Vercel / Edge | `true` (`TLSv1.3`) | `123.93 ms` |
| **E-Commerce** | https://www.shopify.com | `waud-b9f48746-1` | `3` | `Utility-First CSS` (`INFERRED`, `0.78`) | Cloudflare | `true` (`TLSv1.3`) | `91.37 ms` |
| **Content-Heavy** | https://www.python.org | `waud-2d9ed8aa-3` | `3` | `jQuery` (`OBSERVED`, `0.95`) | Fastly CDN | `true` (`TLSv1.3`) | `19.12 ms` |

FastAPI `uvicorn` service log excerpt (`:8091`):
```text
INFO:     Uvicorn running on http://127.0.0.1:8091 (Press CTRL+C to quit)
INFO:     127.0.0.1:59231 - "POST /api/audit HTTP/1.1" 200 OK
INFO:     127.0.0.1:53350 - "POST /api/audit HTTP/1.1" 200 OK
INFO:     127.0.0.1:53366 - "POST /api/audit HTTP/1.1" 200 OK
INFO:     127.0.0.1:53903 - "POST /api/audit HTTP/1.1" 200 OK
INFO:     127.0.0.1:52972 - "POST /api/audit HTTP/1.1" 200 OK
```

---

## 5. Local Qwen3-4B GPU Inference & Repair Verification

`llama-server.exe` (`Qwen3-4B-Q4_K_M.gguf`, `Apache-2.0`, `2.38 GB`, RTX 4050 `6 GB` VRAM, `-ngl 99`) executed real inference for every audit stage:

- **Verbatim `llama-server` GPU Timing Log (`:8085`)**:
  ```text
  slot print_timing: id 0 | prompt eval time =   599.97 ms / 1445 tokens (0.42 ms per token, 2408.45 tokens per second)
  slot print_timing: id 0 |        eval time = 17706.86 ms /  975 tokens (18.18 ms per token,   55.01 tokens per second)
  slot print_timing: id 0 |       total time = 18306.83 ms / 2420 tokens
  slot      release: id 0 | stop processing: n_tokens = 2419, truncated = 0
  ```
- **Schema Validation & Live Controlled Repair Proof**:
  - `https://erp.abes.ac.in` (`waud-e1d4ec1d-0`): Initial AI `VALIDATED` (`9,709 ms`), Final AI `VALIDATED`.
  - `https://react.dev` (`waud-a62ffe2c-d`): Initial AI triggered `InferenceService` controlled schema-repair retry and succeeded as **`REPAIRED`** (`39,799 ms`), proving live repair works against real LLM output.
  - **Model Downtime Resilience**: Verified in `WebsiteIntelligenceIntegrationTests.unknownTrafficResponsesDoNotFabricateMonthlyCostsAndModelDowntimePreservesEvidence` — when `:8085` returns `503`, crawl findings & adaptive questionnaire remain intact (`status = FAILED_AI`), and `POST .../analysis` recovers without re-crawling.

---

## 6. Database Persistence & Single-ID Lineage Verification

- **Database Engine Note**: Local Windows `postgresql-x64-18` (`:5432`) requires an unconfigured local password (`fe_sendauth: no password supplied`); therefore, local execution persists to `./backend/data/meghastra.mv.db` (H2 in `MODE=PostgreSQL` with `ddl-auto: validate` and **4 Flyway migrations `V1`–`V4` validated**, `43` JPA repositories). Production PostgreSQL (`postgres:16-alpine`) uses the exact same Flyway DDL via `SPRING_DATASOURCE_URL` in `docker-compose.yml`.
- **End-to-End Lineage for ABES ERP (`auditId = waud-e1d4ec1d-0` & UI run `waud-cf38f12b-1`)**:
  - `website_audits.id = 'waud-e1d4ec1d-0'` → `website_audit_pages` (`2` rows) → `website_technology_findings` (`3` rows) → `website_infrastructure_findings` (`1` row) → `website_performance_findings` (`1` row) → `website_security_findings` (`1` row) → `website_ai_analyses` (`2` rows: `INITIAL_AUDIT` + `FINAL_INFRASTRUCTURE` with `raw_model_output`) → `website_questionnaires` (`1` row) → `website_questionnaire_responses` (`1` row) → `website_audit_reports` (`id = 'wrpt-9e280675'`, storing `deterministic_cost_json`, `reverse_irm_json`, `workload_profile_json`, `sections_json`) → `simulations` (`9` rows with `audit_id = 'waud-e1d4ec1d-0'`).
- **Browser Page Reload (`F5`) Verification**: Headless Chrome reloaded `http://127.0.0.1:5173/calculator?mode=website&auditId=waud-cf38f12b-1` (`ignoreCache: true`) and recovered the complete persisted report, Reverse IRM, TCO table, and simulation state from the database.

---

## 7. Deterministic Cost Engine Verification

All financial calculations are executed exclusively by `DeterministicCloudEngineService` (never by Qwen):
- **ABES ERP (`waud-e1d4ec1d-0`, `6,500` DAU, `420` peak RPS, `800 GB` storage)**:
  - Recommended: **`PaaS` on `Community Cloud`** at **`₹21,060/month`** (`₹2,52,720/year`, **3-Year TCO: `₹7,58,160`**, **5-Year TCO: `₹12,63,600`**, plus `managedServicesBreakdown` and 8-model suitability matrix).
- **Static Site (`waud-bed294b8-9`, `1,500` DAU, `45` RPS, Stateless)**: **`₹5,920/month`** (`3-Year TCO: ₹2,13,120`, `5-Year TCO: ₹3,55,200`).
- **Epistemic Non-Fabrication Guard**: Verified that when traffic answers are marked `unknown: true`, `sufficientEvidence` is `false` and **no** `estimatedMonthlyCostINR` is fabricated.

---

## 8. Reverse Canonical IRM Architecture Verification

- For `https://erp.abes.ac.in` (`waud-e1d4ec1d-0`), `synthesizeReverseIrmArchitecture(...)` generated **11 Canonical IRM nodes** (`users`, `dns`, `cdn` Cloudflare Edge, `security` L7 WAF remediating missing HSTS/CSP, `load-balancer`, `app-server` Managed PaaS Runtime — ASP.NET / .NET + jQuery, `cache` Redis externalizing observed `MyAuth` cookie, `database` SQL Server / Oracle Multi-AZ, `storage`, `backup` PITR, `monitoring` OTel) — every single component carrying an explicit evidence-backed `reason` plus generated OpenTofu HCL.
- For stateless `https://example.com` (`waud-bed294b8-9`, `database_engine = None`), `database` and `backup` nodes were automatically omitted (`8` nodes).
- Interactive `PUT /api/v1/public/website-intelligence/audits/{id}/architecture` and one-click sync into `/calculator` Entry B (`Synced Manual Configurator Application Name: erp.abes.ac.in (Login Form)`) were both verified live.

---

## 9. Workload, Spike & Chaos Simulator Verification

All **9 presets** were executed via `POST /api/v1/public/website-intelligence/audits/waud-e1d4ec1d-0/simulations` and persisted in `simulations` (`audit_id = 'waud-e1d4ec1d-0'`), each explicitly labeled `provenance = "SIMULATED_THEORETICAL_ESTIMATE"`:
1. `normal` (`WORKLOAD`) · 2. `traffic-5x` (`PERFORMANCE`) · 3. `traffic-10x` (`PERFORMANCE`) · 4. `traffic-20x` (`PERFORMANCE`) · 5. `exam-day-spike` (`AUTOSCALING` 8x morning exam surge + 1-hour VM boot lag) · 6. `database-failure` (`FAILURE`) · 7. `az-failure` (`FAILURE`) · 8. `storage-growth` (`CAPACITY_PLANNING` 24-month horizon) · 9. `autoscaling` (`AUTOSCALING`).

---

## 10. PDF Report Generation Verification

All 5 live website audits generated valid multi-page binary `%PDF-1.5` files via `WebsiteReportPdfGenerator` (OpenPDF `1.3.35`):
- `report-waud-e1d4ec1d-0.pdf` (`10,306 bytes`, 5 pages — visually inspected: includes all `20` numbered sections, 3Y/5Y TCO, all 10 Reverse IRM component reasons in Section 17, and the 33-row `OBSERVED` / `USER_PROVIDED` / `UNKNOWN` Evidence Ledger).
- `report-waud-bed294b8-9.pdf` (`9,652 bytes`) · `report-waud-a62ffe2c-d.pdf` (`10,802 bytes`) · `report-waud-b9f48746-1.pdf` (`10,507 bytes`) · `report-waud-2d9ed8aa-3.pdf` (`10,004 bytes`).

---

## 11. Automated Test Suite Results

| Suite | Command | Result |
|---|---|---|
| **Python Crawler, Detectors, Normalizer & SSRF** | `cd services/website-audit && python -m pytest -q` | **`5 passed`** (`0` failures) |
| **Spring Boot Unit, Integration, RBAC, SSRF, IRM & PDF** | `mvn -f backend/pom.xml test -B` | **`16/16 passed`** (`BUILD SUCCESS`, 4 Flyway migrations validated) |
| **TypeScript & Vite Production Bundle** | `npm run build` | **`0` errors** (`2,094` modules built in `6.27s`) |
| **Live 5-Website Pipeline + Chrome CDP UI E2E** | `verify_phase2_and_phase6_live.mjs` + `verify_chrome_cdp_react_e2e.mjs` | **`PASSED`** (`5/5` live sites, `57` browser API calls, `0` page errors) |

---

## 12. Remaining Limitations

1. **Passive Audit Boundary**: Public HTTP/DNS/TLS probing cannot observe private VPC origin CPU/RAM specs, internal database engines behind Cloudflare/Fastly, or real visitor traffic; these remain `UNKNOWN` until answered in the Adaptive Questionnaire.
2. **Optional Lighthouse CLI**: Socket-level DNS/TCP/TLS/TTFB timings are always measured; Core Web Vitals (`LCP`, `CLS`, `TBT`) remain `UNKNOWN` (never fabricated) unless the `lighthouse` CLI is installed on `PATH`.
3. **Hardware Profile for 35B Model**: `Qwen/Qwen3.6-35B-A3B` (`PROFILE A = PRODUCTION`) requires `>= 24 GB` GPU VRAM; local development on the `6 GB` RTX 4050 uses `Qwen/Qwen3-4B-Q4_K_M` (`PROFILE B = LOCAL_DEV`).
4. **Local PostgreSQL Password**: To switch local Spring Boot from H2 PostgreSQL-mode (`./backend/data/meghastra`) to the host's `postgresql-x64-18` service, set `SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/meghastra` and `SPRING_DATASOURCE_PASSWORD=<your_pg_password>`.

---

## 13. Files Created or Modified in This Audit & Integration

- **Created**:
  - `backend/src/main/resources/db/migration/V4__website_intelligence_irm_and_simulations.sql`
  - `src/components/calculator/WebsiteUrlAssessmentPanel.tsx`
  - `WEBSITE_INTELLIGENCE_E2E_AUDIT.md`
- **Modified**:
  - `services/website-audit/app/crawler.py` (IPv4-preferred Happy-Eyeballs socket/TLS loop, `certifi` CA bundle, post-redirect TLS re-measurement, entry route keyword capture)
  - `services/website-audit/app/detectors.py` (additional CMS/platform fingerprints)
  - `backend/src/main/java/io/meghastra/domain/SimulationRecordEntity.java` (`auditId` linkage)
  - `backend/src/main/java/io/meghastra/repository/SimulationRecordRepository.java` (`findTop30ByAuditIdOrderByCreatedAtDesc`)
  - `backend/src/main/java/io/meghastra/domain/webintel/WebsiteAuditReportEntity.java` (`reverseIrmJson`, `workloadProfileJson`)
  - `backend/src/main/java/io/meghastra/service/DeterministicCloudEngineService.java` (`threeYearTcoINR`, `fiveYearTcoINR`, `managedServicesBreakdown`, `runAuditLinkedSimulation`)
  - `backend/src/main/java/io/meghastra/service/webintel/WebsiteIntelligenceService.java` (Reverse Canonical IRM synthesis/editing, workload profile derivation, 9 simulation presets)
  - `backend/src/main/java/io/meghastra/web/WebsiteIntelligenceController.java` (complete public & authenticated endpoint parity)
  - `backend/src/test/java/io/meghastra/WebsiteIntelligenceIntegrationTests.java` (expanded IRM, TCO, simulation & public parity tests)
  - `src/services/api/websiteIntelligenceApi.ts` (public AI retry fix + IRM & simulation API methods)
  - `src/pages/public/PublicCalculatorPage.tsx` (integrated Entry A Website URL + Entry B Manual Configuration with zero-data-loss sync & URL reload state)
  - `src/pages/public/LandingPage.tsx` & `src/pages/intelligence/WebsiteIntelligencePage.tsx`

---

## 14. Exact Commands to Start All Services

```powershell
# 1. Local Qwen3-4B Inference Server (RTX 4050 GPU, Port 8085 — weights outside Git repo)
& "$HOME\.meghastra-models\llama-cpp\llama-server.exe" `
  -m "$HOME\.meghastra-models\weights\Qwen3-4B-Q4_K_M.gguf" `
  --alias "Qwen/Qwen3-4B-Q4_K_M" --host 127.0.0.1 --port 8085 -ngl 99 -c 8192 --reasoning-budget 0

# 2. Python FastAPI Website Audit Microservice (Port 8091)
cd services/website-audit
python -m uvicorn app.main:app --host 127.0.0.1 --port 8091

# 3. Spring Boot Backend Orchestrator (Port 8080)
mvn -f backend/pom.xml spring-boot:run

# 4. React + Vite Frontend (Port 5173 -> open http://localhost:5173/calculator)
npm run dev -- --host --port 5173
```

---

## 15. Git Commit Reference

- **Implementation & Automated Test Commit**: `33345b6b3de03c4f83be6f716292a3c1083b48e0` (`33345b6`)
- **Branch**: `main` (clean working tree; zero model weights, zero secrets, and zero repository permission/collaborator modifications).
