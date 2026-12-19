# MEGHASTRA (मेघास्त्र) — Comprehensive Deployment & Operations Guide

## 1. Hosting Architecture Overview

MEGHASTRA is composed of **five cooperating runtime tiers**. Two tiers (**Frontend SPA** and **Spring Boot Backend + PostgreSQL**) form the mandatory core platform; three companion tiers (**FastAPI Website Crawler**, **Qwen AI Inference Server**, and **Grafana `k6` + Prometheus Telemetry**) unlock live URL crawling, open-weight LLM interpretation, and active HTTP load testing.

```mermaid
flowchart LR
    Browser["User Browser (Public /calculator & Enterprise /platform/*)"]
    SPA["React 18 + Vite Static SPA (Nginx / Vercel / Cloudflare Pages)"]
    API["Spring Boot 3.4.3 Modular Monolith (:8080)"]
    DB[("Supabase PostgreSQL / PostgreSQL 16 (51 Flyway Tables)")]
    CRW["FastAPI Website Crawler (:8091)"]
    QWEN["Qwen Inference Service (:8085 Local / :8000 GPU Cloud)"]
    PROM["Prometheus v2.53.3 (:9090) + Isolated k6 v0.54 Worker"]

    Browser --> SPA
    Browser -->|HTTPS REST + SSE + CORS| API
    API -->|JDBC + HikariCP + Flyway V1–V5| DB
    API -->|Internal HTTP + X-Meghastra-Internal-Key| CRW
    API -->|OpenAI-Compatible /v1/chat/completions| QWEN
    API -->|Subprocess / Isolated Worker| PROM
```

> [!IMPORTANT]
> **Critical Network Topology Rule for Cloud Deployment**:
> Services bound to `127.0.0.1:8085` (local Qwen `llama-server`) or `127.0.0.1:8091` (local FastAPI crawler) on a developer laptop are **not reachable** from a remotely hosted Spring Boot container (e.g., Render, Railway, AWS ECS, Google Cloud Run). Never expose a personal development machine via insecure public tunnels. Instead:
> - Deploy `services/website-audit` as an internal container/service and set `CRAWLER_SERVICE_URL` to its internal DNS/HTTPS URL.
> - Host Qwen on dedicated GPU infrastructure (`vLLM` / `llama.cpp` / `Ollama`) and set `QWEN_SERVICE_URL` (`MEGHASTRA_QWEN_PROD_ENDPOINT`), **or** leave it unconfigured—MEGHASTRA automatically detects unavailability via `/health` and degrades gracefully without fabricating AI outputs or breaking deterministic cost/IRM/simulation workflows.

---

## 2. Required Services & Runtime Matrix

| Service | Directory / Artifact | Required in Production? | Fallback Behavior When Unconfigured / Offline |
|---|---|---|---|
| **React + TypeScript SPA** | Root (`dist/`, `Dockerfile.frontend`) | **Yes** | N/A (Primary UI) |
| **Spring Boot API (`v2.2.0`)** | `backend/` (`meghastra-backend-2.0.0.jar`) | **Yes** | N/A (Core API, Auth, IRM, Cost, Mode A Simulator, FinOps) |
| **PostgreSQL 16 / Supabase** | `backend/src/main/resources/db/migration/V1..V5` | **Yes** (H2 file mode in local dev) | Backend `/health/ready` returns `503 NOT_READY` if DB is unreachable |
| **FastAPI Website Crawler** | `services/website-audit/` | Recommended for Entry A URL Audits | Audit status transitions cleanly to `FAILED_CRAWL` with explicit diagnostic; Entry B Manual Calculator remains 100% operational |
| **Qwen AI Inference Service** | External weights (`Qwen3.6-35B-A3B` or `Qwen3-4B`) | Optional (Recommended) | Returns `MODEL_UNAVAILABLE` status badge; deterministic recommendations, Reverse IRM, costs, and bottlenecks remain 100% operational |
| **Grafana `k6` + Prometheus** | `k6` v0.54+ & `prom/prometheus:v2.53.3` | Optional (Required for Mode B Live HTTP) | `/api/v1/public/simulations/capabilities` reports `k6Installed: false`; Mode B returns `503` while Mode A Analytical Simulation remains 100% operational |

---

## 3. Environment Variables Reference

Configure environment variables via platform secrets (Render/Railway/ECS/Kubernetes) or a local untracked `.env` file copied from [.env.example](.env.example).

### Frontend Build-Time Variables
| Variable | Example / Placeholder | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `https://api.meghastra.example.com` | Base URL for Spring Boot REST & SSE endpoints (defaults to `http://localhost:8080` in local dev) |
| `VITE_AI_SERVICE_URL` | `https://api.meghastra.example.com` | Optional override for AI assistant route (defaults to `VITE_API_BASE_URL`) |

### Backend Runtime Variables (`Spring Boot`)
| Variable | Example / Placeholder | Purpose |
|---|---|---|
| `PORT` | `8080` | HTTP listen port |
| `SPRING_PROFILES_ACTIVE` | `prod` (or `default` for local dev) | Activates [application-prod.yml](backend/src/main/resources/application-prod.yml) |
| `CORS_ALLOWED_ORIGINS` | `https://meghastra.example.com` | Comma-separated allowed browser origins enforced by `SecurityConfig` |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://<host>:5432/postgres?sslmode=require` | PostgreSQL / Supabase JDBC URL |
| `SPRING_DATASOURCE_USERNAME` | `postgres.<project-ref>` | Database username |
| `SPRING_DATASOURCE_PASSWORD` / `SUPABASE_DB_PASSWORD` | `<strong-secret>` | Database password |
| `JWT_SECRET` / `MEGHASTRA_JWT_SECRET` | `<minimum-32-byte-random-secret>` | HMAC-SHA256 signing key for access tokens |
| `JWT_ACCESS_TTL_SECONDS` | `1800` | Access token lifetime (`30` minutes) |
| `JWT_REFRESH_TTL_SECONDS` | `604800` | Refresh token lifetime (`7` days) |
| `CRAWLER_SERVICE_URL` / `MEGHASTRA_CRAWLER_URL` | `http://website-audit:8091` | Internal URL of FastAPI Website Crawler |
| `MEGHASTRA_CRAWLER_INTERNAL_KEY` | `<shared-internal-secret>` | Authenticates backend-to-crawler calls via `X-Meghastra-Internal-Key` |
| `MEGHASTRA_MODEL_PROFILE` | `PRODUCTION` or `LOCAL_DEV` | Selects Profile A (`Qwen3.6-35B-A3B`) vs Profile B (`Qwen3-4B-Q4_K_M`) |
| `QWEN_SERVICE_URL` / `MEGHASTRA_QWEN_PROD_ENDPOINT` | `http://gpu-inference.internal:8000` | OpenAI-compatible Qwen server base URL |
| `MEGHASTRA_QWEN_PROD_API_KEY` | `<optional-bearer-key>` | Bearer token if Qwen endpoint is behind an API gateway |
| `MEGHASTRA_K6_BINARY` | `/usr/local/bin/k6` | Optional explicit path to `k6` (auto-discovered on `PATH` and `~/.meghastra-models/tools/k6` when blank) |
| `MEGHASTRA_PROMETHEUS_URL` | `http://prometheus:9090` | Prometheus HTTP query endpoint |

---

## 4. Supabase PostgreSQL Setup (Non-Destructive)

1. In your Supabase project, open **Project Settings → Database → Connection string → JDBC**.
2. Prefer **Session mode (`:5432`)** or **Direct connection (`?sslmode=require`)** so Flyway advisory locks execute cleanly during startup migrations (`V1` through `V5`). If using Supavisor Transaction mode (`:6543`), append `?prepareThreshold=0&sslmode=require`.
3. MEGHASTRA configures `spring.jpa.hibernate.ddl-auto=validate` and non-destructive forward-only Flyway migrations (`V1`–`V5`, `51` tables). **It never drops, truncates, or resets existing tables.**

---

## 5. Deployment Commands

### Option A — Full-Stack Docker Compose (Recommended Self-Hosted / VM Deployment)
```bash
# 1. Prepare environment secrets
cp .env.example .env
# Edit .env and set POSTGRES_PASSWORD, JWT_SECRET, MEGHASTRA_CRAWLER_INTERNAL_KEY, CORS_ALLOWED_ORIGINS

# 2. Build and launch PostgreSQL 16, FastAPI Crawler, Prometheus, Spring Boot API, and Nginx Frontend
docker compose up -d --build

# 3. Verify container health
docker compose ps
curl -s http://localhost:8080/health
curl -s http://localhost:8080/health/ready
```

### Option B — Local Multi-Terminal Development (Windows PowerShell)
```powershell
# 1. Optional Local Qwen3-4B GPU Inference Server (:8085)
$exe = Get-ChildItem -Path "$HOME\.meghastra-models\llama-cpp" -Filter "llama-server.exe" -Recurse | Select-Object -First 1 -ExpandProperty FullName
& $exe -m "$HOME\.meghastra-models\weights\Qwen3-4B-Q4_K_M.gguf" --alias "Qwen/Qwen3-4B-Q4_K_M" --host 127.0.0.1 --port 8085 -ngl 99 -c 8192 --reasoning-budget 0

# 2. FastAPI Website Crawler (:8091)
Push-Location services/website-audit
$env:PYTHONPATH = "."
python -m uvicorn app.main:app --host 127.0.0.1 --port 8091

# 3. Optional Prometheus Server (:9090)
& "$HOME\.meghastra-models\tools\prometheus\prometheus.exe" --config.file="infra/prometheus/prometheus.yml" --web.listen-address="127.0.0.1:9090"

# 4. Spring Boot Backend (:8080)
mvn -f backend/pom.xml spring-boot:run -B

# 5. React + Vite Frontend (:5173)
npm install
npm run dev -- --host --port 5173
```

---

## 6. Health Checks & Troubleshooting

| Endpoint | Expected HTTP Status | Purpose |
|---|---:|---|
| `GET /health` | `200 OK` | Returns overall status, version (`2.2.0`), and live `subsystems` map (`database`, `websiteCrawler`, `qwenAiModel`, `grafanaK6Worker`, `prometheusTelemetry`) |
| `GET /health/live` | `200 OK` | Container liveness probe |
| `GET /health/ready` | `200 OK` / `503` | Executes `Connection.isValid(2)` JDBC readiness check |
| `GET /actuator/prometheus` | `200 OK` | Prometheus scrape endpoint (JVM, HikariCP, HTTP, and active `k6` gauges) |
| `GET http://localhost:8091/health` | `200 OK` | FastAPI Website Audit crawler health check |

### Common Troubleshooting
1. **Browser CORS error after deploying frontend to a custom domain**: Ensure `CORS_ALLOWED_ORIGINS` on the Spring Boot service includes the exact frontend origin (e.g., `https://meghastra.yourdomain.com`) with no trailing slash.
2. **Website URL audit shows `FAILED_CRAWL`**: Check `GET /health` → `subsystems.websiteCrawler`. If `UNAVAILABLE`, start `services/website-audit` or update `CRAWLER_SERVICE_URL`.
3. **AI insights badge shows `MODEL_UNAVAILABLE`**: Check `GET /api/v1/public/website-intelligence/model-status`. Verify `QWEN_SERVICE_URL` points to a reachable `llama.cpp` / `vLLM` / `Ollama` OpenAI-compatible endpoint.
4. **Mode B Live HTTP Load Test returns `403` or `503`**:
   - `403`: Public unauthenticated visitors can only run Mode B against the built-in loopback sandbox; external domains require an authenticated organization workspace + DNS `TXT` / `.well-known` ownership verification.
   - `503`: `k6` binary is not installed on the backend host (`subsystems.grafanaK6Worker == UNAVAILABLE`); install Grafana `k6` v0.54+ or use Mode A Theoretical Simulation.
