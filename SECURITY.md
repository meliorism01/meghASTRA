# MEGHASTRA — Security Architecture & Governance

MEGHASTRA enforces defense-in-depth across authentication, authorization, multi-tenant data isolation, provisioning approvals, webhook ingestion, and AI guardrails.

---

## 1. Credential & Token Security
- **Password Hashing**: Passwords are hashed exclusively with Spring Security `BCryptPasswordEncoder` (adaptive work factor). Plaintext passwords are never logged or persisted.
- **Access Tokens**: Signed HMAC-SHA256 (`HS256`) JWTs carrying `sub` (`userId`), `email`, `role`, `orgId`, `wsId`, and short-lived `exp` (`1800s` default), verified using constant-time `MessageDigest.isEqual` MAC comparison in `CryptoTokenService`.
- **Refresh Token Rotation & Replay Detection**: Refresh tokens are 256-bit cryptographically random opaque tokens stored only as `SHA-256` digests in `refresh_tokens` with a `family_id`. Every `/api/v1/auth/refresh` rotates the token; replaying an already-used refresh token immediately revokes the entire `family_id` session tree!
- **Programmatic API Keys**: Scoped `mgh_live_...` keys are displayed once at creation time; only `SHA-256(rawKey)` is persisted in `api_keys`. Revoking a key immediately invalidates `X-API-Key` / `Bearer mgh_live_...` requests.

## 2. 7-Role RBAC Matrix (`PlatformRole`)

| Role | Manage Org / Depts / Members | Execute Cloud / IaC Operations | Manage FinOps Budgets | Mutate Workloads & IRM | Read Platform |
|---|:---:|:---:|:---:|:---:|:---:|
| `SUPER_ADMIN` | Yes | Yes | Yes | Yes | Yes |
| `ORG_OWNER` | Yes | Yes | Yes | Yes | Yes |
| `ORG_ADMIN` | Yes | Yes | Yes | Yes | Yes |
| `CLOUD_ARCHITECT` | No | Yes | No | Yes | Yes |
| `DEVELOPER` | No | Yes | No | Yes | Yes |
| `FINANCE_MANAGER` | No | No | Yes | Yes | Yes |
| `VIEWER` | No | No | No | No (`403`) | Yes |

Privilege escalation to `SUPER_ADMIN` via member invitation or role-update endpoints is strictly blocked (`403 Forbidden`).

## 3. Multi-Tenant Isolation & Anonymous Journey Boundary
- Every authenticated query and mutation enforces `principal.organizationId().equals(entity.getOrganizationId())` at the service/repository boundary (`403 Forbidden` on any cross-tenant ID reference).
- Public Calculator scenarios (`organization_id IS NULL`) are isolated by `SHA-256(X-Anonymous-Owner-Key)` (`anonymous_owner_hash`) and can never read or mutate enterprise organization records.

## 4. Provisioning Safety & AI Guardrails
- **Mandatory Human Approval Gate**: Infrastructure provisioning plans (`approvals`) always initialize in `pending` state. `Destructive` operations cannot skip `approved` to `executed` (`409 Conflict`).
- **Idempotency & Deployment Locks**: `Idempotency-Key` prevents duplicate provisioning requests; `deployments.lock_acquired` prevents concurrent conflicting applies on the same project.
- **AI Non-Bypass Guarantee**: Authoritative TCO, sizing, and simulation outputs always come from `DeterministicCloudEngineService`. AI outputs are structured, logged in `ai_requests`, and never permitted to execute cloud changes or override RBAC/policy checks.

## 5. Network, Rate Limiting & Webhook Verification
- **Public API Rate Limiting**: `PublicRateLimitFilter` enforces sliding-window IP rate limits (`120 req/min`, `429 Too Many Requests` + `X-RateLimit-*` headers) across `/api/estimate`, `/api/public/**`, and `/api/v1/public/**`.
- **HMAC-SHA256 Webhook Verification**: `/api/v1/devops/webhooks/{provider}` verifies `X-Hub-Signature-256` using constant-time `HmacSHA256` comparison before ingesting CI/CD events (`401 Unauthorized` on mismatch).
- **Correlation & Auditability**: `RequestCorrelationFilter` attaches `X-Correlation-Id` to every HTTP request/response and SLF4J MDC; security and operational actions write immutable rows to `audit_logs`.
