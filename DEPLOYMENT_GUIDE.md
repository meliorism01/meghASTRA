# MEGHASTRA (मेघास्त्र) — Comprehensive Deployment, Supabase PostgreSQL & Render Operations Guide

## 1. Hosting Architecture Overview

MEGHASTRA is composed of **five cooperating runtime tiers**. Two tiers (**Frontend SPA** and **Spring Boot Backend + Supabase PostgreSQL**) form the mandatory core platform; three companion tiers (**FastAPI Website Crawler**, **Qwen AI Inference Server**, and **Grafana `k6` + Prometheus Telemetry**) unlock live URL crawling, open-weight LLM interpretation, and active HTTP load testing.

```mermaid
flowchart LR
    Browser["User Browser (Public /calculator & Enterprise /platform/*)"]
    SPA["React 18 + Vite Static SPA (Vercel / Cloudflare Pages / Render Static)"]
    API["Spring Boot 3.4.3 Modular Monolith (:8080 on Render)"]
    POOL["Supabase Supavisor Session Pooler (:5432 · TLSv1.3)"]
    DB[("Supabase PostgreSQL 17.12 (public schema · 51 Flyway Tables)")]
    CRW["FastAPI Website Crawler (:8091)"]
    QWEN["Qwen Inference Service (:8085 Local / :8000 GPU Cloud)"]
    PROM["Prometheus v2.53.3 (:9090) + Isolated k6 v0.54 Worker"]

    Browser --> SPA
    Browser -->|HTTPS REST + SSE + CORS| API
    API -->|pgjdbc 42.7.5 · sslmode=require · HikariCP max=5| POOL
    POOL -->|Internal AWS eu-west-1 VPC| DB
    API -->|Internal HTTP + X-Meghastra-Internal-Key| CRW
    API -->|OpenAI-Compatible /v1/chat/completions| QWEN
    API -->|Subprocess / Isolated Worker| PROM
```

> [!IMPORTANT]
> **Critical Network Topology Rule for Cloud Deployment**:
> Services bound to `127.0.0.1:8085` (local Qwen `llama-server`) or `127.0.0.1:8091` (local FastAPI crawler) on a developer laptop are **not reachable** from a remotely hosted Spring Boot container on Render, Railway, AWS ECS, or Google Cloud Run. Never expose a personal development machine via insecure public tunnels. Instead:
> - Deploy `services/website-audit` as an internal Render private/web service and set `CRAWLER_SERVICE_URL` to its internal URL.
> - Host Qwen on dedicated GPU infrastructure (`vLLM` / `llama.cpp` / `Ollama`) and set `QWEN_SERVICE_URL` (`MEGHASTRA_QWEN_PROD_ENDPOINT`), **or** leave it unconfigured—MEGHASTRA automatically detects unavailability via `/health` and degrades gracefully without fabricating AI outputs or breaking deterministic cost/IRM/simulation workflows.

---

## 2. Supabase PostgreSQL Architecture & Connection Pooling

### 2.1 Why Session Pooler (`:5432`) Is Used
- **IPv4 + IPv6 Cloud Compatibility**: Supabase's direct database hostname resolves to IPv6 by default, whereas managed container hosts such as Render Web Services frequently route outbound traffic over IPv4. Supabase's regional **Supavisor Session Pooler** (`aws-1-eu-west-1.pooler.supabase.com:5432`) provides dual-stack IPv4/IPv6 connectivity with low-latency connection multiplexing.
- **Full Session Semantics for Flyway & Hibernate**: Unlike Transaction Pooler (`:6543`), Session Pooler (`:5432`) preserves PostgreSQL session state, server-side prepared statements, and session-level advisory locks required by **Flyway `10.20.1`** during startup schema migrations (`V1`–`V5`).
- **Strict `public` Schema Isolation**: Supabase manages internal schemas (`auth`, `extensions`, `graphql`, `graphql_public`, `pgbouncer`, `realtime`, `storage`, `vault`). [application-prod.yml](backend/src/main/resources/application-prod.yml) pins both Flyway (`schemas: public`, `default-schema: public`, `create-schemas: false`) and Hibernate (`hibernate.default_schema: public`, `ddl-auto: validate`) strictly to `public`, leaving all Supabase-managed schemas untouched.
- **Zero Synthetic Demo Seeding in Production**: Fictional ABES demonstration seeding in [AbesDemoDataInitializer.java](backend/src/main/java/io/meghastra/service/AbesDemoDataInitializer.java) is gated behind `meghastra.demo.seed-enabled` and disabled by default in `prod` (`MEGHASTRA_SEED_DEMO_ORG=false`). Only deterministic reference catalogs (`pricing_catalog` and built-in `simulation_profiles`) are populated idempotently.

### 2.2 HikariCP Pool Sizing (`MeghastraSupabasePool`)
Supabase Session Pooler defaults to a **15-client session ceiling** on Free/Starter plans. [application-prod.yml](backend/src/main/resources/application-prod.yml) configures:

| HikariCP Parameter | Production Default | Engineering Rationale |
|---|---|---|
| `maximum-pool-size` | `5` (`HIKARI_MAX_POOL_SIZE`) | During Render zero-downtime rolling deploys, old + new containers overlap (`2 × 5 = 10` max connections), staying safely under Supavisor's `15`-session ceiling while leaving 5 slots for Supabase Studio / admin CLI |
| `minimum-idle` | `1` (`HIKARI_MIN_IDLE`) | Releases idle sessions promptly back to Supavisor |
| `connection-timeout` | `20000` ms (`20s`) | Bounds thread wait time during regional network jitter |
| `validation-timeout` | `5000` ms (`5s`) | Fast JDBC4 `Connection.isValid()` probe before borrowing |
| `idle-timeout` | `180000` ms (`3m`) | Prevents stale idle pool sockets |
| `max-lifetime` | `540000` ms (`9m`) | Rotates connections cleanly before cloud NAT or pooler 10-minute idle eviction |
| `keepalive-time` | `60000` ms (`60s`) | Periodic keepalive ping across cross-region cloud firewalls |
| `leak-detection-threshold` | `60000` ms (`60s`) | Logs stack traces if any transaction holds a connection > 60s (`open-in-view: false` is enforced) |

---

## 3. Exact Render Production Environment Variables

Configure the following variables in **Render Dashboard → Web Service → Environment** (mark secret items as **Secret** / masked variables; never commit secrets to Git):

| Variable Name | Value for Render Deployment | Secret? | Notes |
|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `prod` | No | Activates [application-prod.yml](backend/src/main/resources/application-prod.yml) |
| `PORT` | `8080` | No | Render automatically routes HTTP traffic to `$PORT` |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://aws-1-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=require&ApplicationName=meghastra-backend` | No | **Never** embed the password in the JDBC URL query string |
| `SPRING_DATASOURCE_USERNAME` | `postgres.xwbmmbblmoncbkewzdre` | No | Supabase Session Pooler tenant-qualified username |
| `SPRING_DATASOURCE_PASSWORD` | `<enter-in-render-secret-store>` | **Yes** | Supplied strictly via Render encrypted environment variable |
| `PG_SSLMODE` | `require` | No | Enforces `TLSv1.3` encrypted transport to Supabase Session Pooler |
| `HIKARI_MAX_POOL_SIZE` | `5` | No | Safe rolling-deploy concurrency budget (`2 × 5 = 10 < 15`) |
| `HIKARI_MIN_IDLE` | `1` | No | Minimal idle pool footprint |
| `SPRING_FLYWAY_ENABLED` | `true` | No | Runs forward-only migrations `V1`–`V5` on `public` at startup |
| `MEGHASTRA_SEED_DEMO_ORG` | `false` | No | Prevents seeding synthetic ABES demo accounts in production |
| `JWT_SECRET` | `<generate-64-hex-char-random-secret>` | **Yes** | Generate via `openssl rand -hex 32` (minimum 256-bit HMAC key) |
| `CORS_ALLOWED_ORIGINS` | `https://<your-frontend-domain>` | No | Exact frontend origin(s), comma-separated, no trailing slash |
| `MEGHASTRA_MODEL_PROFILE` | `PRODUCTION` | No | Uses `Qwen/Qwen3.6-35B-A3B` when `QWEN_SERVICE_URL` is reachable; gracefully falls back when offline |
| `CRAWLER_SERVICE_URL` | `https://<your-crawler-service>` *(optional)* | No | Internal/HTTPS URL of `services/website-audit` |
| `MEGHASTRA_CRAWLER_INTERNAL_KEY` | `<generate-random-shared-secret>` *(optional)* | **Yes** | Shared `X-Meghastra-Internal-Key` between Spring Boot and FastAPI crawler |
| `QWEN_SERVICE_URL` | `https://<your-gpu-qwen-endpoint>` *(optional)* | No | OpenAI-compatible Qwen inference endpoint |

### Render Health Check & Build Settings (`backend/`)
- **Root Directory**: `backend` (or repository root using `Dockerfile.backend`)
- **Build Command**: `./mvnw clean package -DskipTests -B` (or `mvn -f backend/pom.xml clean package -DskipTests -B`)
- **Start Command**: `java -XX:MaxRAMPercentage=75.0 -jar target/meghastra-backend-2.0.0.jar`
- **Health Check Path**: `/health/ready` (returns `200 READY` only after Flyway `V1`–`V5` complete and `Connection.isValid(2)` succeeds against Supabase PostgreSQL)

---

## 4. Flyway Migration Lifecycle (`V1`–`V5`)

MEGHASTRA uses **Flyway `10.20.1`** (`flyway-core` + `flyway-database-postgresql`) with strict Hibernate validation (`spring.jpa.hibernate.ddl-auto=validate`):

| Version | Script | Tables Added / Altered | Purpose |
|---|---|---|---|
| `V1` | [V1__meghastra_schema.sql](backend/src/main/resources/db/migration/V1__meghastra_schema.sql) | `8` tables | Organizations, departments, workspaces, users, refresh/reset tokens, scenarios, audit logs |
| `V2` | [V2__enterprise_irm_and_platform_domains.sql](backend/src/main/resources/db/migration/V2__enterprise_irm_and_platform_domains.sql) | `25` tables | Sessions, invitations, API keys, projects, workloads, Canonical IRM (`architectures`, `infrastructure_resources`, `resource_relationships`), pricing catalog, recommendations, budgets, simulations, cloud accounts, policies, approvals, deployments, telemetry, incidents, CI/CD, AI deployments |
| `V3` | [V3__website_intelligence_engine.sql](backend/src/main/resources/db/migration/V3__website_intelligence_engine.sql) | `10` tables | Website audits, crawled pages, technology/hosting/performance/security findings, AI analyses, adaptive questionnaires & reports |
| `V4` | [V4__website_intelligence_irm_and_simulations.sql](backend/src/main/resources/db/migration/V4__website_intelligence_irm_and_simulations.sql) | `ALTER TABLE` (`0` new tables) | Adds `reverse_irm_json` & `workload_profile_json` to `website_audit_reports` and links `simulations.audit_id` |
| `V5` | [V5__production_simulation_engine.sql](backend/src/main/resources/db/migration/V5__production_simulation_engine.sql) | `8` tables | Workload profiles, load-test authorizations, simulation jobs, results, bottlenecks, multi-cloud comparisons, AI optimization recs & audit events |

**Total Schema Footprint in `public`**: **`51` application tables + `flyway_schema_history` (`52` tables total), `77` foreign keys, `109` indexes, `0` destructive statements.**

### Safe Schema Evolution Rules
1. **Never edit an already-applied `V1`–`V5` SQL file**—Flyway checksum verification (`validate-on-migrate: true`) will block startup to protect data integrity.
2. Add new schema changes strictly as forward-only `V6__<description>.sql` migrations.
3. **Never** run `flyway clean`, `DROP DATABASE`, `TRUNCATE`, or `ddl-auto=update` against production Supabase.

---

## 5. Local vs Production Database Setup

### Local Development Mode (`SPRING_PROFILES_ACTIVE=default`)
- When `SPRING_DATASOURCE_URL` is omitted, MEGHASTRA automatically uses embedded **H2 in PostgreSQL compatibility mode** (`./backend/data/meghastra.mv.db`), runs the exact same `V1`–`V5` Flyway migrations, and seeds the local ABES demonstration workspace for offline testing.

### Local Verification Against Production/Staging Supabase (`SPRING_PROFILES_ACTIVE=prod`)
1. Copy [.env.example](.env.example) to `.env` (verified ignored by [.gitignore](.gitignore)).
2. Populate `SPRING_PROFILES_ACTIVE=prod`, `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and `JWT_SECRET` inside `.env`.
3. Package and launch:
   ```bash
   mvn -f backend/pom.xml clean package -DskipTests -B
   set -a && source .env && set +a
   java -jar backend/target/meghastra-backend-2.0.0.jar
   ```

### Full-Stack Docker Compose (Self-Hosted VM)
```bash
cp .env.example .env
# Populate POSTGRES_PASSWORD, JWT_SECRET, MEGHASTRA_CRAWLER_INTERNAL_KEY, and CORS_ALLOWED_ORIGINS
docker compose up -d --build
curl -s http://localhost:8080/health/ready
```

---

## 6. Backup, Recovery & Security Precautions

### Backup & Recovery Considerations
- **Automated Daily Backups & PITR**: Enable daily automated backups on Supabase Pro (and Point-in-Time Recovery / WAL archiving for RPO < 2 minutes on mission-critical workloads).
- **Pre-Release Logical Snapshot**: Before applying major future migrations (`V6+`), take an on-demand logical schema+data dump of `public` (`pg_dump --schema=public --no-owner --no-privileges`) from a secure CI/admin runner.
- **Connection Pool Exhaustion Recovery**: If runaway external scripts saturate Supavisor sessions, terminate idle sessions via `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name LIKE 'meghastra%' AND state = 'idle';` in the Supabase SQL Editor without restarting PostgreSQL.

### Security Precautions
1. **Zero Secrets in URLs or Git**: Supply `SPRING_DATASOURCE_PASSWORD` exclusively as a separate environment variable—never inside `SPRING_DATASOURCE_URL` where exception logs or APM traces might capture query parameters.
2. **Immediate Credential Rotation**: Rotate `SPRING_DATASOURCE_PASSWORD` in **Supabase Dashboard → Project Settings → Database** and `JWT_SECRET` in Render whenever credentials are rotated or shared during setup.
3. **Least-Privilege Service Role Separation**: The Spring Boot backend uses JDBC over TLS (`5432`) and never exposes `SUPABASE_SERVICE_ROLE_KEY` to browser clients.

---

## 7. Database & Platform Troubleshooting

| Symptom / Error | Root Cause | Resolution |
|---|---|---|
| `Unsupported Database: PostgreSQL 17.x` on startup | Missing `org.flywaydb:flyway-database-postgresql` module required by Flyway 10+ | Included in [pom.xml](backend/pom.xml); rebuild JAR via `mvn -f backend/pom.xml package` |
| `FATAL: Tenant or user not found` (`SQLSTATE XX000`) | Username missing `.project-ref` suffix required by Supabase Supavisor | Use `postgres.<project-ref>` (e.g., `postgres.xwbmmbblmoncbkewzdre`), not plain `postgres` |
| `MaxClientsInSessionMode: max clients reached` | Total connections across containers exceed Session Pooler limit (`15`) | Keep `HIKARI_MAX_POOL_SIZE=5` (or switch high-replica read workloads to Transaction Pooler `:6543` with `prepareThreshold=0` after Flyway completes) |
| `Network is unreachable` on IPv6 direct host `db.<ref>.supabase.co` | Hosting provider container lacks outbound IPv6 routing | Use the IPv4-compatible regional Session Pooler host (`aws-1-eu-west-1.pooler.supabase.com:5432`) |
| `GET /health/ready` returns `503 NOT_READY` | Supabase paused, network firewall blocked `:5432`, or invalid password | Check Supabase project status in dashboard and verify `SPRING_DATASOURCE_PASSWORD` in Render secrets |
| Browser CORS rejection on deployed SPA | Frontend domain missing from `CORS_ALLOWED_ORIGINS` | Set `CORS_ALLOWED_ORIGINS=https://your-spa-domain.com` (no trailing slash) |
