# MEGHASTRA — Local & Production Deployment Guide

## Prerequisites

- **Java**: JDK 17+ or Java 21 LTS (Docker image uses `eclipse-temurin:21-jre-alpine`)
- **Maven**: Apache Maven 3.9+
- **Node.js**: Node 20+ or 22+ & npm
- **Database**:
  - **Zero-config local mode**: Embedded H2 file database in PostgreSQL compatibility mode (`./backend/data/meghastra.mv.db`), migrated automatically by Flyway (`V1` + `V2`).
  - **Production / Docker mode**: PostgreSQL 16+ or Supabase PostgreSQL.

---

## 1. Local Development Startup

### Step A — Start the Spring Boot Backend (`http://localhost:8080`)
```powershell
mvn -f backend/pom.xml spring-boot:run
```
On startup, Flyway automatically validates and applies `V1__meghastra_schema.sql` and `V2__enterprise_irm_and_platform_domains.sql`, and `AbesDemoDataInitializer` idempotently seeds the fictional ABES demonstration organization (`is_demo = true`).

Verify health & readiness:
- Liveness: http://localhost:8080/health/live
- Readiness (JDBC probe): http://localhost:8080/health/ready
- Platform Health: http://localhost:8080/health
- OpenAPI Spec: http://localhost:8080/api/v1/openapi.json

### Step B — Start the React + Vite Frontend (`http://localhost:5173`)
```powershell
npm install
npm run dev -- --host --port 5173
```
Open http://localhost:5173:
- **Journey B (Public Cost Calculator & Simulator — No Login)**: http://localhost:5173/calculator
- **Journey A (Authenticated MEGHASTRA Platform)**: http://localhost:5173/auth/login

---

## 2. Full-Stack Docker Compose Deployment (PostgreSQL 16 + Java 21 + Nginx)

1. Copy `.env.example` to `.env` and set strong `POSTGRES_PASSWORD`, `MEGHASTRA_JWT_SECRET`, and `MEGHASTRA_WEBHOOK_SECRET` values.
2. Launch all three containers:
```bash
docker compose up --build -d
```
3. Services:
   - PostgreSQL 16: `localhost:5432`
   - Spring Boot API (Java 21 JRE, non-root): http://localhost:8080
   - Frontend SPA (Nginx): http://localhost:5173

---

## 3. Connecting to External PostgreSQL / Supabase

Set the following environment variables on the backend service:
```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://<host>:5432/<dbname>?sslmode=require
SPRING_DATASOURCE_DRIVER=org.postgresql.Driver
SPRING_DATASOURCE_USERNAME=<db_user>
SPRING_DATASOURCE_PASSWORD=<db_password>
HIBERNATE_DIALECT=org.hibernate.dialect.PostgreSQLDialect
```
Flyway automatically applies `V1` and `V2` schemas on boot.
