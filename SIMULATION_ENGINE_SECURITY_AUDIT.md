# MEGHASTRA — Simulation & Load-Testing Security, Governance & Abuse-Prevention Audit

## 1. Threat Model & Core Security Principle

Mode B (`REAL_HTTP_K6`) is capable of generating concurrent HTTP traffic using official Grafana `k6`. Without strict technical controls, any public load-testing surface could be abused as an involuntary Denial-of-Service amplifier, an SSRF pivot into internal infrastructure, or an arbitrary code-execution vector.

MEGHASTRA enforces **defense-in-depth across 8 independent security layers** before and during every simulation run.

---

## 2. Eight-Layer Security & Governance Matrix

| Security Control | Implementation Location | Enforcement Mechanism | Verified HTTP Outcome |
|---|---|---|---|
| **1. Public External Target Prohibition** | `LoadTestAuthorizationAndWorkerService.java` | Unauthenticated `/calculator` visitors (`organizationId == null`) CANNOT authorize or run Mode B k6 traffic against external domains. They are strictly restricted to Mode A (`THEORETICAL`) or the loopback `LOCAL_CONTROLLED_SANDBOX`. | `403 Forbidden` |
| **2. Domain Ownership Verification** | `LoadTestAuthorizationAndWorkerService.java` | Authenticated organizations must prove domain ownership via cryptographic DNS `TXT` (`_meghastra-loadtest.<domain>`) or HTTPS `/.well-known/meghastra-verify.txt` challenge tokens before Mode B executes. Academic/government domains (`*.abes.ac.in`, `*.edu`, `*.gov`) strictly forbid admin bypass without DNS `TXT` proof. | `403 Forbidden` / `400 Bad Request` |
| **3. Comprehensive SSRF & DNS-Rebinding Guard** | `validateExternalPublicIpSafety(...)` + worker pre-start re-check | Rejects non-HTTP(S) schemes (`file://`, `ftp://`, `gopher://`), embedded credentials, restricted ports (`5432`, `6379`, `8085`, `9090`), internal hostnames (`*.internal`, `*.local`, `metadata.google.internal`), RFC1918 private ranges, loopback, link-local, CGNAT (`100.64.0.0/10`), and cloud IMDS (`169.254.169.254`), **re-resolving DNS immediately prior to `k6` worker launch** and setting `maxRedirects: 0`. | `400 Bad Request` |
| **4. Zero Arbitrary Code / Shell Execution** | `generateValidatedK6Script(...)` + `ProcessBuilder` | Users cannot upload raw JavaScript or shell flags. `ProcessBuilder` invokes the fixed `k6` binary path with argument arrays (never `cmd /c` or `sh -c`) against a server-compiled ES6 script restricted to `GET` and `POST`. | Immune to RCE / command injection |
| **5. Runtime Secret Redaction** | `createAndStartSimulationJob(...)` | Optional staging auth header values (`authHeaderValue`) are stripped before persisting `traffic_params_json` to PostgreSQL/H2 and passed exclusively via ephemeral worker process environment variables (`MEGHASTRA_AUTH_HDR_VAL`). | `0` secrets stored in DB or PDF/JSON exports |
| **6. Concurrency, VU, RPS & Duration Caps** | `application.yml` + `validateAuthorizedLoadTestTarget(...)` | Enforces global concurrent worker pool ceiling (`max-concurrent-jobs: 2`), public sandbox caps (`15 VUs`, `60 RPS`, `20s`), org caps (`100 VUs`, `400 RPS`, `90s`), and a hard OS-level process kill timeout (`durationSec + 18s`). | `400 Bad Request` / `429 Too Many Requests` / `TIMED_OUT` |
| **7. Container & Network Isolation** | `docker-compose.yml` (`k6-worker`) | Runs `grafana/k6:0.54.0` as non-root UID `12345:12345`, `read_only: true`, `cpus: 1.0`, `mem_limit: 512m`, `pids_limit: 128`, `no-new-privileges:true`, `cap_drop: [ALL]`, on an isolated `meghastra-loadtest-egress` network disconnected from `postgres` and `prometheus`. | Prevents lateral pivot |
| **8. Multi-Tenant, RBAC & Anonymous Session Isolation** | `ProductionSimulationController.java` + `SecurityConfig.java` | Enforces JWT authentication on `/api/v1/simulations/**`, blocks `VIEWER` role from starting/stopping simulations (`403`), isolates Organization A from Organization B (`403`), and isolates anonymous calculator sessions via SHA-256 `X-Anonymous-Owner-Key` hashes (`403`). | `401` / `403 Forbidden` |

---

## 3. Emergency Stop & Compliance Audit Trail

1. **Immediate Operator Kill-Switch**: `POST /api/v1/{public/}simulations/jobs/{jobId}/stop` sets `cancelledFlags[jobId] = true`, terminates descendant handles and the `k6` worker process via `destroyForcibly()`, transitions the job to `CANCELLED`, closes active SSE emitters cleanly, and deletes temporary worker files.
2. **Append-Only Audit Logging**: Every target authorization challenge, admin approval, k6 job queue, completion, timeout, and emergency stop writes an immutable record to `simulation_audit_events` (and `audit_logs` for organization actions).
3. **Automated Data Retention**: `enforceSimulationDataRetention()` (`@Scheduled`) purges expired simulation records older than `meghastra.simulation.retention-days` (`30` days default).
