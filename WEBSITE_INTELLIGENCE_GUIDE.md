# MEGHASTRA — Website Intelligence Engine Guide

Complete engineering reference for MEGHASTRA's end-to-end **Website Intelligence Engine** (`URL Audit -> Normalized Evidence -> Local/Production Qwen AI -> Adaptive Questionnaire -> Deterministic Cost Sizing -> 20-Section Intelligence Report & Binary PDF`).

---

## 1. Architecture Overview

The Website Intelligence Engine extends MEGHASTRA's modular Spring Boot monolith (`backend/`) with an isolated Python FastAPI passive auditing microservice (`services/website-audit/`) and an interchangeable, hardware-aware open-weight Qwen inference layer (`io.meghastra.ai.*`):

- **Frontend (`src/pages/intelligence/WebsiteIntelligencePage.tsx`)**: 6-screen workflow integrated into both the authenticated platform (`/platform/intelligence/website-audit`) and controlled public sandbox (`/website-intelligence`).
- **Spring Boot Orchestrator (`WebsiteIntelligenceController` + `WebsiteIntelligenceService`)**: Enforces JWT/RBAC and `organization_id` tenant isolation, performs pre-flight SSRF validation, dispatches asynchronous crawl jobs on `websiteAuditExecutor`, persists normalized findings across 10 Flyway `V3` tables, orchestrates Qwen JSON inference with schema validation/repair, generates conditional questionnaires, invokes `DeterministicCloudEngineService` when operator traffic metrics are supplied, and renders downloadable 20-section PDFs via `WebsiteReportPdfGenerator` (OpenPDF).
- **Isolated Audit Microservice (`services/website-audit/app/`)**: Performs DNS-pinned SSRF-guarded HTTP fetching, bounded BFS crawling, evidence-backed technology fingerprinting, `dnspython` DNS + CDN + X.509 TLS inspection, socket-level timing measurement, passive HTTP security header analysis, and epistemic normalization.
- **Open-Weight Qwen Runtime (`llama.cpp` / `vLLM` / `Ollama`)**: Runs outside the Git repository (`~/.meghastra-models/`) and serves OpenAI-compatible `/v1/chat/completions` and `/health` endpoints.

---

## 2. Complete End-to-End Pipeline

```text
USER ENTERS WEBSITE URL
        |
        v
[Stage 1] URL VALIDATION & SSRF GUARD (Spring Boot + FastAPI Dual Defense)
        |
        v
[Stage 2] BOUNDED WEBSITE CRAWLER (BFS depth <= 2, pages <= 8, 2 MiB body cap)
        |
        v
[Stage 3] EVIDENCE-BACKED TECHNOLOGY DETECTION (DOM, scripts, headers, cookies)
        |
        v
[Stage 4] DNS, CDN & TLS HOSTING INTELLIGENCE (A/AAAA/CNAME/NS/MX/TXT + X.509)
        |
        v
[Stage 5] SOCKET & ASSET PERFORMANCE ANALYSIS (DNS/TCP/TLS/TTFB ms + asset weights + optional Lighthouse)
        |
        v
[Stage 6] PASSIVE SECURITY CONFIGURATION AUDIT (HTTPS, HSTS, CSP, nosniff, Referrer/Permissions-Policy, cookies)
        |
        v
[Stage 7] EVIDENCE NORMALIZATION ENGINE (OBSERVED | INFERRED | USER_PROVIDED | UNKNOWN)
        |
        v
[Stage 8] INITIAL QWEN AI INTERPRETATION (Strict JSON Schema + Repair Retry)
        |
        v
[Stage 9] ADAPTIVE CONDITIONAL QUESTIONNAIRE (Base + E-Commerce / Edu / Dynamic / AI / Security branches)
        |
        v
[Stage 10] OPERATOR QUESTIONNAIRE RESPONSES (Supports explicit "Mark Unknown")
        |
        v
[Stage 11] FINAL QWEN INFRASTRUCTURE ANALYSIS + DETERMINISTIC COST ENGINE SIZING
        |
        v
[Stage 12] PERSISTED 20-SECTION WEBSITE INTELLIGENCE REPORT + BINARY PDF EXPORT
```

Every stage persists its output independently so a downstream AI timeout or schema failure **never** destroys collected crawl, DNS, performance, or security evidence.

---

## 3. Microservice Communication

- The browser **never** calls `services/website-audit` (`:8091`) directly.
- All user requests enter Spring Boot (`:8080`), which authenticates the caller (or hashes `X-Anonymous-Owner-Key` on rate-limited public routes), runs `preValidateUrlSafety(...)`, creates a `website_audits` row, and calls `POST http://127.0.0.1:8091/api/audit` with:
  - `X-Meghastra-Internal-Key` shared secret header (when configured via `MEGHASTRA_CRAWLER_INTERNAL_KEY`).
  - `correlation_id` propagated from `RequestCorrelationFilter` (`X-Correlation-Id`) for end-to-end distributed log correlation.

---

## 4. Model Selection & Licensing

| Profile | Model Identifier | Repository | License | Intended Target |
|---|---|---|---|---|
| **PROFILE A — `PRODUCTION`** | `Qwen/Qwen3.6-35B-A3B` | https://huggingface.co/Qwen/Qwen3.6-35B-A3B · https://github.com/AlibabaCloud-Official/Qwen3.6 | `Apache-2.0` | Dedicated GPU server (`>= 24 GB` VRAM for 4-bit / `>= 48 GB` VRAM for higher precision + long context) |
| **PROFILE B — `LOCAL_DEV`** | `Qwen/Qwen3-4B-GGUF` (`Qwen3-4B-Q4_K_M.gguf`) | https://huggingface.co/Qwen/Qwen3-4B-GGUF | `Apache-2.0` | Local developer laptop GPU (`6 GB` VRAM RTX 4050) |

Both `QwenModelProvider` (`PRODUCTION`) and `LocalModelProvider` (`LOCAL_DEV`) implement `io.meghastra.ai.ModelProvider` and enforce the exact same JSON schema contract. Switching from `LOCAL_DEV` to `PRODUCTION` requires only setting `MEGHASTRA_MODEL_PROFILE=PRODUCTION` and `MEGHASTRA_QWEN_PROD_ENDPOINT`—zero code changes.

---

## 5. Mandatory Hardware Preflight Findings

Before downloading weights or running inference, hardware inspection was executed on the development host:

- **CPU**: `13th Gen Intel(R) Core(TM) i5-13420H` (`8` physical cores / `12` logical processors)
- **System RAM**: `15.65 GB` total (`~2.59 GB` free during active IDE + browser workload)
- **GPU**: `NVIDIA GeForce RTX 4050 Laptop GPU` — `6141 MiB` (`6.0 GB`) total VRAM (`5540 MiB` free), Driver `610.91`, CUDA `13.3`
- **Disk (`C:`)**: `475.77 GB` total SSD, `135.93 GB` free

### Why `Qwen/Qwen3.6-35B-A3B` Cannot Load Locally on This Machine
Even as a 35B MoE (`A3B` active parameters per token), all 35B total expert weights must reside in memory during token routing:
- `Q4_K_M` quantized weights alone require **~20.5 GB**, plus **2–4 GB** for KV cache and runtime compute buffers (**~23–25 GB total**).
- Loading ~23 GB onto a machine with **6 GB VRAM** and **15.65 GB total system RAM** would immediately exhaust physical memory, trigger severe SSD pagefile thrashing, or crash the GPU/OS.
- Therefore, in strict compliance with Part 1 rules, `PROFILE A (PRODUCTION)` is configured for `Qwen/Qwen3.6-35B-A3B` without attempting an unstable local load, while `PROFILE B (LOCAL_DEV)` runs `Qwen3-4B-Q4_K_M.gguf` (`2.38 GB`), fitting comfortably inside the RTX 4050's `6 GB` VRAM with full GPU layer offload (`-ngl 99`).

---

## 6. Model Download & Startup Commands (Outside Git Repository)

Model binaries are stored strictly outside the repository at `C:\Users\MANIK MEHRA\.meghastra-models\` and must **never** be committed to Git.

### Local Development (`PROFILE B` — `Qwen3-4B-Q4_K_M` via `llama.cpp`)
```powershell
# 1. Create external model directory outside the repository
New-Item -ItemType Directory -Force -Path "$HOME\.meghastra-models\weights"

# 2. Download Apache-2.0 Qwen3-4B Q4_K_M GGUF weights (~2.38 GB)
curl.exe -L "https://huggingface.co/Qwen/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q4_K_M.gguf" `
  -o "$HOME\.meghastra-models\weights\Qwen3-4B-Q4_K_M.gguf"

# 3. Start OpenAI-compatible llama-server on port 8085 with GPU offload and thinking disabled for fast JSON
& "$HOME\.meghastra-models\llama-cpp\llama-server.exe" `
  -m "$HOME\.meghastra-models\weights\Qwen3-4B-Q4_K_M.gguf" `
  --alias "Qwen/Qwen3-4B-Q4_K_M" `
  --host 127.0.0.1 --port 8085 -ngl 99 -c 8192 --reasoning-budget 0
```

### Production (`PROFILE A` — `Qwen/Qwen3.6-35B-A3B` on `>= 24–48 GB` GPU Server via `vLLM` or `llama.cpp`)
```bash
# Option 1: vLLM OpenAI-compatible server on multi-GPU / 48GB+ GPU node
vllm serve Qwen/Qwen3.6-35B-A3B \
  --host 0.0.0.0 --port 8000 \
  --max-model-len 16384 \
  --enable-prefix-caching

# Option 2: Quantized GGUF on 24GB–32GB GPU node via llama-server
./llama-server \
  -m /opt/meghastra-models/Qwen3.6-35B-A3B-Q4_K_M.gguf \
  --alias "Qwen/Qwen3.6-35B-A3B" \
  --host 0.0.0.0 --port 8000 -ngl 99 -c 16384 --reasoning-budget 0
```

---

## 7. Environment Variables

| Variable | Default | Description |
|---|---|---|
| `MEGHASTRA_CRAWLER_URL` | `http://127.0.0.1:8091` | Internal URL of the Python FastAPI Website Audit microservice |
| `MEGHASTRA_CRAWLER_INTERNAL_KEY` | *(empty in local dev)* | Optional shared secret verified via `X-Meghastra-Internal-Key` |
| `MEGHASTRA_CRAWLER_TIMEOUT_MS` | `22000` | HTTP timeout from Spring Boot to FastAPI crawler |
| `MEGHASTRA_MODEL_PROFILE` | `LOCAL_DEV` | `PRODUCTION` (`Qwen/Qwen3.6-35B-A3B`) or `LOCAL_DEV` (`Qwen/Qwen3-4B-Q4_K_M`) |
| `MEGHASTRA_AI_TIMEOUT_MS` | `60000` | Per-call Qwen inference HTTP timeout |
| `MEGHASTRA_AI_MAX_TOKENS` | `1500` | Maximum completion tokens per structured JSON stage |
| `MEGHASTRA_AI_TEMPERATURE` | `0.15` | Low temperature for deterministic JSON adherence |
| `MEGHASTRA_AI_MAX_RETRIES` | `1` | Controlled schema-repair retry count |
| `MEGHASTRA_QWEN_PROD_MODEL` | `Qwen/Qwen3.6-35B-A3B` | Production model identifier |
| `MEGHASTRA_QWEN_PROD_ENDPOINT` | `http://127.0.0.1:8000` | Production OpenAI-compatible inference base URL |
| `MEGHASTRA_QWEN_PROD_API_KEY` | *(empty)* | Optional bearer key for remote vLLM/gateway |
| `MEGHASTRA_QWEN_LOCAL_MODEL` | `Qwen/Qwen3-4B-Q4_K_M` | Local development model identifier |
| `MEGHASTRA_QWEN_LOCAL_ENDPOINT` | `http://127.0.0.1:8085` | Local `llama-server` / `Ollama` base URL |

---

## 8. API Contracts

### Spring Boot Authenticated Platform Endpoints (`Bearer JWT`, Tenant-Isolated)
- `GET /api/v1/website-intelligence/model-status` — Active Qwen profile, health probe latency, and hardware notes.
- `POST /api/v1/website-intelligence/audits` — Validate URL & launch website audit (`VIEWER` blocked `403`).
- `GET /api/v1/website-intelligence/audits` — List organization's recent audits.
- `GET /api/v1/website-intelligence/audits/{id}` — Full audit bundle (status, findings, initial AI, questionnaire, final AI, report).
- `GET /api/v1/website-intelligence/audits/{id}/status` — Live stage status & stage timings (`ms`).
- `GET /api/v1/website-intelligence/audits/{id}/findings` — Crawled pages, technologies, DNS/hosting, performance, security, and normalized evidence ledger.
- `GET /api/v1/website-intelligence/audits/{id}/questionnaire` — Adaptive conditional questionnaire & saved answers.
- `POST /api/v1/website-intelligence/audits/{id}/questionnaire/responses` — Submit answers (`unknown` supported), run Final Qwen Analysis + Deterministic Cost sizing, and persist 20-section report.
- `POST /api/v1/website-intelligence/audits/{id}/analysis` — Retry AI interpretation without re-crawling preserved website evidence.
- `GET /api/v1/website-intelligence/audits/{id}/report` — Retrieve persisted 20-section Website Intelligence Report JSON.
- `GET /api/v1/website-intelligence/audits/{id}/report/pdf` — Download binary `application/pdf` Website Intelligence Report.

### Controlled Rate-Limited Public Endpoints (`X-Anonymous-Owner-Key`, `SHA-256` Ownership Guard)
- `GET /api/v1/public/website-intelligence/model-status`
- `POST /api/v1/public/website-intelligence/audits`
- `GET /api/v1/public/website-intelligence/audits`
- `GET /api/v1/public/website-intelligence/audits/{id}`
- `POST /api/v1/public/website-intelligence/audits/{id}/questionnaire/responses`
- `GET /api/v1/public/website-intelligence/audits/{id}/report/pdf`

### Internal Python FastAPI Microservice Endpoints (`services/website-audit`, Port `8091`)
- `POST /api/audit` · `GET /api/audit/{audit_id}` · `GET /api/audit/{audit_id}/status` · `GET /health` · `GET /ready`

---

## 9. Database Schema (`V3__website_intelligence_engine.sql`)

Flyway migration `V3` adds **10 normalized tables** (bringing MEGHASTRA to **43 total tables**):
1. `website_audits` — Lifecycle status, current stage, target/final URL, hostname, `organization_id` / `anonymous_owner_hash`, stage timings, overview, and normalized evidence JSON.
2. `website_audit_pages` — Per-page status code, title, meta description, canonical URL, HTML bytes, TTFB, response time, and DOM asset counts.
3. `website_technology_findings` — Detected stack items with category, classification (`OBSERVED` / `INFERRED`), confidence, and exact evidence pointers.
4. `website_infrastructure_findings` — Resolved IPs, DNS (`A`, `AAAA`, `CNAME`, `NS`, `MX`, `TXT`), HTTP protocol, CDN/proxy headers, compression, cache headers, and X.509 TLS metadata.
5. `website_performance_findings` — Measurement environment, `dns_lookup_ms`, `tcp_connect_ms`, `tls_handshake_ms`, `ttfb_ms`, `total_response_ms`, sampled JS/CSS/image transfer bytes, and optional Lighthouse JSON.
6. `website_security_findings` — HTTPS/TLS validity, HSTS, CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, mixed content, cookie `Secure`/`HttpOnly`/`SameSite` flags, and hygiene score.
7. `website_ai_analyses` — Phase (`INITIAL_AUDIT`, `FINAL_INFRASTRUCTURE`), model profile/ID, validation status (`VALIDATED`, `REPAIRED`, `FAILED_SCHEMA`, `MODEL_UNAVAILABLE`), structured JSON, **preserved `raw_model_output`**, token counts, latency, and retries.
8. `website_questionnaires` — Dynamically generated conditional question definitions and completion status.
9. `website_questionnaire_responses` — Operator-submitted answers, explicit `unknown` flags, actor, and timestamp.
10. `website_audit_reports` — Persisted 20-section report JSON, deterministic cost summary JSON, report status, and timestamps.

---

## 10. Crawling Methodology

- **Bounded & Polite**: Configurable page limit (`1..8` pages, `<= 3` on public endpoints), max BFS link depth `2`, same-hostname scope, `2 MiB` streaming body limit per response, safe `text/html` / `application/xhtml+xml` content-type gating, and inspect-only `robots.txt` / `sitemap.xml` checks.
- **No False Backend Claims**: Frontend scripts (`React`, `Vue`, `Angular`, `Tailwind`, `jQuery`) are strictly categorized as frontend/UI technologies; backend runtimes (`Java/Spring`, `PHP`, `Python/Django`, `ASP.NET`, `Express`) are reported **only** when server headers, framework session cookies (`JSESSIONID`, `PHPSESSID`, `csrftoken`), or server signatures provide direct evidence.

---

## 11. SSRF & DNS-Rebinding Security Protections

Defense-in-depth validation runs in **both** `WebsiteIntelligenceService.preValidateUrlSafety` (Java) and `services/website-audit/app/ssrf_guard.py` (Python):
- Permits **only** `http://` and `https://` schemes on standard web ports (`80, 443, 8080, 8443`); blocks credentials in URLs (`user:pass@host`).
- Blocks `localhost`, `*.localhost`, `*.local`, `*.internal`, `metadata.google.internal`, and cloud instance metadata endpoints (`169.254.169.254`, `100.100.100.200`).
- Resolves all `A` and `AAAA` records via `socket.getaddrinfo` and rejects **every** non-global IP (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `100.64.0.0/10` CGNAT, `::1`, `fc00::/7`, `fe80::/10`, multicast, reserved, and IPv4-mapped IPv6 addresses).
- Disables automatic HTTP client redirects (`follow_redirects=False`) and **re-validates every redirect `Location` URL and its newly resolved IP addresses** on each hop (max `5` hops) to defeat redirect-to-IMDS and DNS-rebinding attacks.

---

## 12. Evidence Normalization & Epistemic Classification

Every normalized finding in `normalizer.py` and `WebsiteIntelligenceService` follows a single canonical schema:
- `OBSERVED` (`confidence: 0.90–1.00`): Directly measured from DNS records, TLS handshakes, HTTP headers, or HTML DOM.
- `INFERRED` (`confidence: 0.50–0.85`): Derived from indirect edge/header patterns without direct origin visibility.
- `USER_PROVIDED` (`confidence: 1.00`): Explicitly entered by the operator in the Adaptive Questionnaire.
- `UNKNOWN` (`confidence: 0.00`): Unobservable from public HTTP probing (e.g., internal CPU/RAM utilization, database engine behind reverse proxy, daily active users, monthly cloud bill) or explicitly marked `Unknown` by the operator. **`UNKNOWN` values are never converted into assumed facts.**

---

## 13. AI JSON Schemas, Sanitization & Repair Logic

- `InferenceService` strips `<think>...</think>` blocks and markdown code fences, parses the JSON object, and verifies all required top-level keys (`8` keys for `INITIAL_AUDIT`, `9` keys for `FINAL_INFRASTRUCTURE`).
- If parsing fails or a required key is missing, `InferenceService` issues a controlled repair prompt specifying the exact validation error (`validationStatus = "REPAIRED"` on recovery).
- If validation still fails or the inference server is unreachable, `raw_model_output` and `error_message` are saved in `website_ai_analyses` for diagnostics while all collected crawl evidence and fallback deterministic sections remain intact.

---

## 14. Adaptive Conditional Questionnaire Logic

After initial audit analysis, `buildAdaptiveQuestions(...)` combines core unobservable sizing questions with **conditional domain branches** triggered by audit evidence:
- **E-Commerce / Checkout Trigger** (Stripe, Razorpay, Shopify, WooCommerce, or `/cart` `/checkout` routes) -> Appends flash-sale peak multiplier question (`ecom_peak_multiplier`).
- **Educational / Campus ERP Trigger** (`.edu`, `.ac.*`, or Educational classification) -> Appends exam/admission surge concurrency question (`edu_exam_spike`).
- **Dynamic App / SSR / Auth Trigger** (interactive forms, `/login`, Next.js/Django/Spring/Laravel) -> Appends session-state & background worker questions.
- **AI / Inference Trigger** -> Appends GPU VRAM & model-serving question (`ai_gpu_inference`).
- **Missing CDN or Missing CSP/HSTS Triggers** -> Appends targeted edge-cache and WAF/CSP posture questions.
- Plus up to 3 deduplicated AI-generated follow-up questions from Qwen's `suggestedQuestions`. Every question explains **why** it is asked and includes a **Mark Unknown** toggle.

---

## 15. Deterministic Cost Intelligence Integration

- AI models **never** calculate monthly cloud expenditure in MEGHASTRA.
- When the operator provides numeric traffic (`expected_daily_users`, `concurrent_users`, or `peak_rps`), `WebsiteIntelligenceService` maps those `USER_PROVIDED` inputs into `DeterministicCloudEngineService` (official ABES rate card: `720 hrs/month`, `70%` target utilization, `1-hour` scale-up delay, `36-month` on-prem amortization) to compute exact deterministic comparisons across IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise.
- When the operator marks all traffic inputs `Unknown`, `sufficientEvidence` is `false` and **no monthly cloud cost figure is fabricated**.

---

## 16. 20-Section Website Intelligence Report & PDF Generation

Every completed report persists all **20 required numbered sections** (`01. Executive Summary` through `20. Evidence and Confidence Appendix`) in PostgreSQL and exports a styled multi-page A4 PDF via `WebsiteReportPdfGenerator` (`com.github.librepdf:openpdf:1.3.35`) featuring a navy masthead, audit metadata grid, deterministic cost summary box (or explicit insufficient-traffic notice), structured metric tables, bullet lists, and page footers.

---

## 17. Local Development Setup

```powershell
# Terminal 1 — Local Qwen3-4B Inference Server (RTX 4050 6GB VRAM, Port 8085)
& "$HOME\.meghastra-models\llama-cpp\llama-server.exe" `
  -m "$HOME\.meghastra-models\weights\Qwen3-4B-Q4_K_M.gguf" `
  --alias "Qwen/Qwen3-4B-Q4_K_M" --host 127.0.0.1 --port 8085 -ngl 99 -c 8192 --reasoning-budget 0

# Terminal 2 — Python FastAPI Website Audit Microservice (Port 8091)
cd services/website-audit
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8091

# Terminal 3 — Spring Boot Backend (Port 8080)
mvn -f backend/pom.xml spring-boot:run

# Terminal 4 — React + Vite Frontend (Port 5173)
npm run dev -- --host --port 5173
```

---

## 18. Production Deployment

1. Provision a GPU inference instance (`NVIDIA A10G / L4 / L40S / A100`, `>= 24–48 GB VRAM`) running `Qwen/Qwen3.6-35B-A3B` via `vLLM` or `llama-server`.
2. Set `MEGHASTRA_MODEL_PROFILE=PRODUCTION`, `MEGHASTRA_QWEN_PROD_ENDPOINT`, `MEGHASTRA_CRAWLER_INTERNAL_KEY`, PostgreSQL credentials, and `MEGHASTRA_JWT_SECRET`.
3. Launch the stack with `docker compose up --build -d` (starts `postgres`, `website-audit`, `backend`, and `frontend`).

---

## 19. Known Limitations & Passive Audit Boundaries

- **Strictly Passive & Non-Intrusive**: Does not perform vulnerability exploitation, port scanning, brute-force testing, or authenticated crawling behind login walls.
- **Origin Opacity Behind CDNs/Reverse Proxies**: When a target sits behind Cloudflare/CloudFront/Akamai, public DNS and TLS reflect the edge network; origin compute specs and internal databases remain `UNKNOWN` until supplied via the Adaptive Questionnaire.
- **Core Web Vitals Availability**: Socket-level DNS/TCP/TLS/TTFB timings are always measured; full Lighthouse Core Web Vitals (`LCP`, `CLS`, `TBT`) are populated only when Lighthouse CLI + Chromium are installed in the crawler runtime, and are explicitly marked unavailable otherwise—never simulated or fabricated.
