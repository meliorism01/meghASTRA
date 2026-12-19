# MEGHASTRA — Simulation Engine Local & Production Deployment Guide

## 1. Prerequisites & External Binary Layout

All large AI model weights and portable observability/load-testing binaries are stored **outside the Git repository** under `C:\Users\MANIK MEHRA\.meghastra-models\` (never committed to Git):

- **Grafana k6 (`v0.54.0`)**: `C:\Users\MANIK MEHRA\.meghastra-models\tools\k6\k6.exe`
- **Prometheus (`v2.53.3`)**: `C:\Users\MANIK MEHRA\.meghastra-models\tools\prometheus\prometheus.exe`
- **llama.cpp CUDA Server + Qwen3-4B Weights (Profile B Local Dev)**:
  - Binary: `C:\Users\MANIK MEHRA\.meghastra-models\llama-cpp\...\llama-server.exe`
  - Weights: `C:\Users\MANIK MEHRA\.meghastra-models\weights\Qwen3-4B-Q4_K_M.gguf`

---

## 2. Exact Local Development Startup Commands (Windows PowerShell)

Start each service in its own terminal from the repository root (`c:\Users\MANIK MEHRA\OneDrive\Desktop\site-export-1795499094148`):

### Terminal 1 — Local Qwen3-4B Inference Server on RTX 4050 (`:8085`)
```powershell
$exe = Get-ChildItem -Path "$HOME\.meghastra-models\llama-cpp" -Filter "llama-server.exe" -Recurse | Select-Object -First 1 -ExpandProperty FullName
& $exe -m "$HOME\.meghastra-models\weights\Qwen3-4B-Q4_K_M.gguf" --alias "Qwen/Qwen3-4B-Q4_K_M" --host 127.0.0.1 --port 8085 -ngl 99 -c 8192 --reasoning-budget 0
```

### Terminal 2 — FastAPI Website Intelligence Crawler (`:8091`)
```powershell
Push-Location services/website-audit
$env:PYTHONPATH = "."
python -m uvicorn app.main:app --host 127.0.0.1 --port 8091
```

### Terminal 3 — Prometheus Time-Series Server (`:9090`)
```powershell
& "$HOME\.meghastra-models\tools\prometheus\prometheus.exe" `
  --config.file="$HOME\.meghastra-models\tools\prometheus\meghastra-prometheus.yml" `
  --storage.tsdb.path="$HOME\.meghastra-models\tools\prometheus\data" `
  --storage.tsdb.retention.time=7d `
  --web.listen-address="127.0.0.1:9090"
```

### Terminal 4 — Spring Boot Backend with Flyway V1–V5 & OTel/Prometheus (`:8080`)
```powershell
$env:MEGHASTRA_MODEL_PROFILE = "LOCAL_DEV"
mvn -f backend/pom.xml spring-boot:run -B
```

### Terminal 5 — React 19 + Vite Frontend (`:5173`)
```powershell
npm run dev -- --host --port 5173
```

---

## 3. Production Containerized Deployment (`docker-compose.yml`)

For multi-node or single-host Docker Compose deployment with PostgreSQL 16, Prometheus, Website Audit microservice, and isolated non-root `k6` workers:

```powershell
# 1. Set production secrets and Production AI Profile A (Qwen/Qwen3.6-35B-A3B on GPU server)
$env:POSTGRES_PASSWORD = "<strong-random-db-password>"
$env:MEGHASTRA_JWT_SECRET = "<at-least-32-byte-hmac-secret>"
$env:MEGHASTRA_MODEL_PROFILE = "PRODUCTION"
$env:MEGHASTRA_QWEN_PROD_MODEL = "Qwen/Qwen3.6-35B-A3B"
$env:MEGHASTRA_QWEN_PROD_ENDPOINT = "https://your-gpu-inference-cluster.internal:8000"

# 2. Launch stack
docker compose up -d --build
```

---

## 4. Operational Readiness Verification Endpoints

- **Backend Health**: http://127.0.0.1:8080/health and http://127.0.0.1:8080/actuator/health
- **Prometheus Scrape Metrics**: http://127.0.0.1:8080/actuator/prometheus
- **Prometheus Server Health**: http://127.0.0.1:9090/-/healthy
- **Simulation Capabilities Probe**: http://127.0.0.1:8080/api/v1/public/simulations/capabilities
- **Qwen Model Status**: http://127.0.0.1:8080/api/v1/public/website-intelligence/model-status
- **Public 6-Phase Calculator & Simulation Command Center**: http://localhost:5173/calculator
