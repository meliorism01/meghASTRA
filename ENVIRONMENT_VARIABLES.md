# MEGHASTRA — Environment Variables Reference

All configuration secrets and external provider endpoints are injected via environment variables. Never hardcode secrets in source files or frontend bundles.

| Variable | Scope | Default (Local Dev) | Required in Prod | Description |
|---|---|---|---|---|
| `VITE_API_BASE_URL` | Frontend | `http://localhost:8080` | Yes | Base URL of the MEGHASTRA Spring Boot API. |
| `VITE_AI_SERVICE_URL` | Frontend | `http://localhost:8080` | No | Base URL for AI Operations Assistant endpoint (`/api/v1/ai/chat`). |
| `PORT` | Backend | `8080` | No | HTTP port for Embedded Tomcat. |
| `CORS_ALLOWED_ORIGINS` | Backend | `http://localhost:5173,http://127.0.0.1:5173` | Yes | Comma-separated allowed browser origins. |
| `SPRING_DATASOURCE_URL` | Backend | `jdbc:h2:file:./data/meghastra;MODE=PostgreSQL...` | Yes | PostgreSQL / Supabase JDBC connection string. |
| `SPRING_DATASOURCE_DRIVER` | Backend | `org.h2.Driver` | Yes | Set to `org.postgresql.Driver` for PostgreSQL. |
| `SPRING_DATASOURCE_USERNAME` | Backend | `sa` | Yes | Database username. |
| `SPRING_DATASOURCE_PASSWORD` | Backend | *(empty)* | Yes | Database password. |
| `HIBERNATE_DIALECT` | Backend | `org.hibernate.dialect.H2Dialect` | Yes | Set to `org.hibernate.dialect.PostgreSQLDialect` for PostgreSQL. |
| `MEGHASTRA_JWT_SECRET` | Backend | *(local dev fallback)* | **Yes** | Minimum 256-bit secret key for HS256 JWT signing. |
| `JWT_ACCESS_TTL_SECONDS` | Backend | `1800` | No | Access token lifetime in seconds (30 minutes). |
| `JWT_REFRESH_TTL_SECONDS` | Backend | `604800` | No | Refresh token lifetime in seconds (7 days). |
| `MEGHASTRA_WEBHOOK_SECRET` | Backend | *(local dev fallback)* | **Yes** | Shared HMAC-SHA256 secret for `/api/v1/devops/webhooks/{provider}`. |
| `AWS_ACCESS_KEY_ID` | Backend | *(unset)* | Optional | AWS IAM credential for live AWS resource discovery. |
| `AWS_SECRET_ACCESS_KEY` | Backend | *(unset)* | Optional | AWS IAM secret key (backend-only). |
| `AZURE_CLIENT_ID` | Backend | *(unset)* | Optional | Microsoft Entra ID client ID for Azure adapter. |
| `AZURE_TENANT_ID` | Backend | *(unset)* | Optional | Microsoft Entra ID tenant ID. |
| `AZURE_CLIENT_SECRET` | Backend | *(unset)* | Optional | Microsoft Entra ID client secret. |
| `GOOGLE_APPLICATION_CREDENTIALS` | Backend | *(unset)* | Optional | Path to GCP Workload Identity / Service Account JSON. |
| `SUPABASE_URL` | Backend | *(unset)* | Optional | Supabase project URL for connector health verification. |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend | *(unset)* | Optional | Supabase backend key (never exposed to browser). |
| `GITHUB_TOKEN` | Backend | *(unset)* | Optional | GitHub Actions connector token. |
| `GITLAB_TOKEN` | Backend | *(unset)* | Optional | GitLab CI/CD connector token. |
| `JENKINS_URL` / `JENKINS_API_TOKEN` | Backend | *(unset)* | Optional | Jenkins pipeline connector credentials. |
| `OPENTOFU_EXECUTION_ENABLED` | Backend | `false` | Optional | Keep `false` unless running inside an authorized IaC runner. |
| `MEGHASTRA_AI_API_KEY` | Backend | *(unset)* | Optional | External LLM API key; falls back to SQL-grounded deterministic advisor when unset. |
| `MEGHASTRA_AI_BASE_URL` | Backend | *(unset)* | Optional | External OpenAI/Gemini-compatible endpoint URL. |
