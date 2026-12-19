# AI Tools & Runtime AI Models Declaration

## 1. Purpose of This Declaration

This document provides a transparent, factual record of:
1. **AI-assisted software engineering tools** used during the design, implementation, testing, and documentation of the **MEGHASTRA** platform; and
2. **Runtime AI models** integrated inside MEGHASTRA's product architecture, including their strict architectural boundaries.

---

## 2. Development-Time AI Assistance

- **Tool Used**: Google DeepMind **Antigravity** (AI coding & engineering assistant).
- **Role in Development**:
  - Assisted with repository-wide architectural auditing across the React + TypeScript frontend, Spring Boot 3.4 modular monolith, Flyway SQL schema migrations (`V1`–`V5`), and Python FastAPI Website Audit service.
  - Assisted in scaffolding boilerplate JPA entities, DTOs, REST/SSE controllers, TypeScript API clients, automated JUnit 5 / `pytest` / Headless Chrome CDP regression scripts, and technical Markdown documentation.
  - Assisted in identifying security edge cases (SSRF private/IMDS IP filtering, DNS-rebinding re-validation, CORS origin externalization, secret header redaction, and RBAC/tenant isolation).

---

## 3. Runtime AI Models Integrated Inside MEGHASTRA

MEGHASTRA integrates open-weight **Qwen** language models (`Apache-2.0` license) strictly for **evidence interpretation, adaptive questionnaire generation, and architectural/FinOps narrative recommendations**:

| Runtime Profile | Model Identifier | Official Source | License | Role in Product |
|---|---|---|---|---|
| **Profile A (Production)** | `Qwen/Qwen3.6-35B-A3B` | https://huggingface.co/Qwen/Qwen3.6-35B-A3B | `Apache-2.0` | Configured production model for GPU servers (`>= 24 GB VRAM`) |
| **Profile B (Local Development)** | `Qwen/Qwen3-4B-Q4_K_M` | https://huggingface.co/Qwen/Qwen3-4B-GGUF | `Apache-2.0` | Verified local inference model running via `llama.cpp` CUDA on `6 GB VRAM` development hardware |

### Strict Architectural Guardrails on Runtime AI
1. **Never Authoritative for Financial Calculations**: All monthly costs, reserved discounts, break-even timelines, and 3-year/5-year TCO figures are computed exclusively by deterministic Java/TypeScript engines (`DeterministicCloudEngineService`, `AnalyticalSimulationAndComparisonService`) backed by `PricingCatalogRepository` (`v2026.12`).
2. **Strict JSON Schema Validation & No Fabricated Fallbacks**: Every model response is sanitized and validated by `InferenceService` against required schema keys. When the AI runtime is offline, the API returns `MODEL_UNAVAILABLE` honestly rather than substituting fake "AI-generated" prose.
3. **Model Weights Excluded from Git**: All `.gguf` / `.safetensors` weights are stored outside the repository and excluded via `.gitignore`.

---

## 4. Human Review, Verification & Responsibility

All product requirements, architectural decisions, rate-card parameters, security boundaries, database schemas, test executions, and final Git submissions remain under human engineering oversight and responsibility (**Manik Mehra**, repository owner of https://github.com/meliorism01/meghASTRA.git). Every subsystem was verified against live compiler builds, automated JUnit/`pytest` suites, and live end-to-end execution rather than accepted unverified.
