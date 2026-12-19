# MEGHASTRA — Automated Testing & Verification Guide

MEGHASTRA includes unit tests, Spring Boot + Flyway SQL integration tests, RBAC/cross-tenant security tests, and production TypeScript/Vite build verification. Automated tests never connect to or mutate real external cloud infrastructure.

---

## 1. Run Backend Unit, Integration & Security Test Suites

```powershell
mvn -f backend/pom.xml test -B
```

### Test Suites Included (`backend/src/test/java/io/meghastra/`)

1. **`MeghastraEngineUnitTests`** (`4` test methods):
   - Verifies exact deterministic outputs of the ABES Rate Card (`720 hrs/mo`, `₹20,560/mo` PaaS ERP baseline, `₹9,75,000/mo` SaaS, `₹24,880/mo` On-Demand IaaS, `₹17,968/mo` 40%-discounted Reserved IaaS, `₹2,40,000` / `36m` On-Premise amortization + `₹3,000/mo` upkeep).
   - Verifies 8-Model Recommendation selection (`IaaS` for OS control, `SaaS` for compact workloads, `Community Cloud` for Education residency).
   - Verifies the 1-hour VM boot provisioning delay (`pendingInstances`, `slaBreach` during cold-start surge, and `predictivePrewarm` breach elimination).
   - Verifies all 6 simulators (`workload`, `autoscaling`, `performance`, `failure`, `capacity`, `compare`) emit `SIMULATED_THEORETICAL_ESTIMATE` provenance.

2. **`MeghastraBackendIntegrationTests`** (`3` end-to-end lifecycle test methods):
   - Verifies `/health`, unauthenticated `/api/estimate` + `X-RateLimit-Limit`, and `401` blocking on `/api/v1/organizations/current`.
   - Verifies anonymous `X-Anonymous-Owner-Key` scenario isolation, revocable `/share` & `/revoke` (`410 Gone`), atomic scenario transfer into authenticated workspace on `/api/v1/auth/register`, and refresh-token rotation + replay family revocation (`401`).
   - Verifies ABES Fictional Demo RBAC (`VIEWER` blocked with `403`, `CLOUD_ARCHITECT` permitted) and password reset token flow.

3. **`MeghastraSecurityAndIsolationTests`** (`4` multi-vector security test methods):
   - **Unauthorized & Tampered JWT (`401`)**: Rejects missing tokens and tampered HS256 signatures.
   - **Cross-Tenant Isolation (`403`)**: Proves Tenant B cannot read or mutate Tenant A (`proj-campus-erp`) workloads or Canonical IRM architectures.
   - **Privilege Escalation & Destructive Approval Gate (`403` / `409`)**: Blocks `VIEWER` writes across workloads, budgets, and API keys; blocks `ORG_ADMIN` -> `SUPER_ADMIN` escalation; verifies `Idempotency-Key` deduplication; proves `Destructive` approvals cannot skip human `approved` state (`409 Conflict`).
   - **API Key Lifecycle, HMAC Webhook & IRM Validation**: Verifies `mgh_live_...` `X-API-Key` auth and revocation (`401`), rejects forged GitHub webhook signatures (`401`) while accepting valid `HmacSHA256` signatures (`200`), validates Canonical IRM (`100` score), generates OpenTofu HCL, ingests `ACTUAL_INGESTED` OTel metrics, logs AI requests, and rejects invalid negative/zero inputs (`400`).

---

## 2. Run Frontend Type-Checking & Production Bundle Build

```powershell
npm run build
```
Executes strict `tsc -b` across all TypeScript modules followed by `vite build`.
