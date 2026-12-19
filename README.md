# CloudWise — Intelligent Cloud Infrastructure Design, Optimization & Orchestration Platform

**Design. Simulate. Deploy. Monitor. Optimize.**

CloudWise is an enterprise-grade cloud infrastructure design, FinOps cost intelligence, deterministic workload simulation, and controlled orchestration frontend built with **React 18, TypeScript, Vite, Tailwind CSS, Zustand, React Flow (`@xyflow/react`), Recharts, and Lucide Icons**.

---

## Core Capabilities

1. **CloudWise Design** — Workload Intelligence form with 7 domain presets, interactive 24-hour RPS curve editor, React Flow Architecture Graph Generator powered by a single Central Infrastructure Resource Model, and explainable `IaaS / PaaS / SaaS` + `Public / Private / Hybrid / Community` recommendations.
2. **CloudWise Simulate** — Deterministic 24-hour Autoscaling Simulator (`ceil(RPS / (instanceCapacity × 0.70))`, minimum 1 instance, 1-hour scale-up provisioning delay, SLA breach detection, fixed vs dynamic cost savings), queueing Performance Simulator, Failure Blast-Radius Simulator, and Two-Scenario Side-by-Side Comparison.
3. **CloudWise FinOps** — Exact CloudWise / ABES rate-card 5-option Cost Comparison Engine (`On-Demand IaaS`, `Reserved IaaS 40% Off`, `PaaS`, `SaaS`, `On-Premise` amortized over 36 months + ₹3,000/mo upkeep), 60-month Break-Even Analysis, Cost Explorer, Budgets, Forecasting, and Optimization History.
4. **CloudWise Operate & Monitor** — Resource Inventory, 10-step OpenTofu Provisioning Wizard, Closed-Loop Deployment Orchestration (`Monitor → Detect → Recommend → Simulate → Validate Policy → Request Approval → Execute → Verify → Audit/Rollback`), Human Approval Center, Service Health Map, and Incident Correlation.
5. **DevOps & AI Operations Intelligence** — CI/CD Pipeline telemetry, Failure Analysis, AI Model GPU/VRAM Canary Monitoring, and an epistemically grounded AI Operations Assistant.

---

## Backend API Integration

Configure `.env` (or override at runtime in **Workspace → Settings → Application & API**):

```env
VITE_API_BASE_URL=http://localhost:8080
```

- `GET /health` — Live connectivity probe driving the Top Bar Operating Environment indicator (`Connected` vs `Simulation`).
- `POST /api/estimate` — Dispatches typed workload parameters to the Java 21 + Spring Boot backend with full loading, validation (`400`/`422`), server error, empty body, and network timeout handling (never substituting fake API data on failure).

---

## Quickstart

```bash
npm install
npm run dev
npm run build
```
