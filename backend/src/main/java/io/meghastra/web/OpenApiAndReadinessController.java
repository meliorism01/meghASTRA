package io.meghastra.web;

import java.sql.Connection;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class OpenApiAndReadinessController {
  private final DataSource dataSource;

  public OpenApiAndReadinessController(DataSource dataSource) {
    this.dataSource = dataSource;
  }

  @GetMapping("/health/live")
  public Map<String, Object> liveness() {
    return Map.of(
        "status", "UP",
        "check", "LIVENESS",
        "timestamp", Instant.now().toString());
  }

  @GetMapping("/health/ready")
  public ResponseEntity<Map<String, Object>> readiness() {
    Map<String, Object> body = new LinkedHashMap<>();
    try (Connection conn = dataSource.getConnection()) {
      boolean valid = conn.isValid(2);
      body.put("status", valid ? "READY" : "NOT_READY");
      body.put("databaseProduct", conn.getMetaData().getDatabaseProductName());
      body.put("databaseValid", valid);
      body.put("timestamp", Instant.now().toString());
      return valid
          ? ResponseEntity.ok(body)
          : ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
    } catch (Exception ex) {
      body.put("status", "NOT_READY");
      body.put("databaseValid", false);
      body.put("error", "Database connection unavailable");
      body.put("timestamp", Instant.now().toString());
      return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
    }
  }

  @GetMapping("/api/v1/openapi.json")
  public Map<String, Object> openApiSpec() {
    Map<String, Object> info =
        Map.of(
            "title", "MEGHASTRA Cloud Infrastructure Intelligence Platform API",
            "version", "2.2.0",
            "description",
                "Production-grade modular monolith REST + SSE API powering Journey A (6-Phase Public Cost Calculator, Website Intelligence, Multi-Cloud Comparison & Simulation Engine) and Journey B (Authenticated Multi-Tenant IRM, FinOps, Provisioning, Monitoring, DevOps & AI Platform).");

    Map<String, Object> spec = new LinkedHashMap<>();
    spec.put("openapi", "3.0.3");
    spec.put("info", info);
    spec.put(
        "tags",
        List.of(
            Map.of("name", "Public Calculator", "description", "Rate-limited unauthenticated TCO & simulator endpoints"),
            Map.of("name", "Authentication", "description", "BCrypt, HS256 JWT, refresh rotation & sessions"),
            Map.of("name", "Canonical IRM", "description", "Workloads, versioned architectures & desired/observed resources"),
            Map.of("name", "Cost & FinOps", "description", "Pricing catalog, 8-model TCO, budgets, forecasts & anomalies"),
            Map.of("name", "Simulation", "description", "Workload, Autoscaling, Performance, Failure, Capacity & Compare"),
            Map.of("name", "Cloud & Provisioning", "description", "Provider adapters, OpenTofu HCL, policy checks & approvals"),
            Map.of("name", "Monitoring & Incidents", "description", "Provenance-tagged telemetry, alerts, service health & incidents"),
            Map.of("name", "DevOps & AI", "description", "CI/CD pipelines, HMAC webhooks, GPU models & AI Operations Assistant")));
    spec.put(
        "paths",
        Map.ofEntries(
            Map.entry("/health", Map.of("get", Map.of("summary", "Application and JDBC health probe"))),
            Map.entry("/health/ready", Map.of("get", Map.of("summary", "Readiness JDBC check"))),
            Map.entry("/api/v1/public/how-we-decide", Map.of("get", Map.of("summary", "Explainable deterministic rule catalog"))),
            Map.entry("/api/v1/public/calculator/estimate", Map.of("post", Map.of("summary", "Public 5-option & 8-model cost estimate"))),
            Map.entry("/api/v1/public/calculator/simulate/{type}", Map.of("post", Map.of("summary", "Public simulator execution"))),
            Map.entry("/api/v1/public/scenarios", Map.of("get", Map.of("summary", "List owned anonymous scenarios"), "post", Map.of("summary", "Save anonymous scenario"))),
            Map.entry("/api/v1/auth/register", Map.of("post", Map.of("summary", "Register account, tenant & transfer scenarios"))),
            Map.entry("/api/v1/auth/login", Map.of("post", Map.of("summary", "Authenticate & issue JWT + refresh token"))),
            Map.entry("/api/v1/auth/refresh", Map.of("post", Map.of("summary", "Rotate refresh token"))),
            Map.entry("/api/v1/platform/bootstrap", Map.of("get", Map.of("summary", "Hydrate complete authenticated workspace state"))),
            Map.entry("/api/v1/workloads/{projectId}", Map.of("get", Map.of("summary", "Get project workload"), "put", Map.of("summary", "Update & version workload"))),
            Map.entry("/api/v1/architectures/{projectId}", Map.of("get", Map.of("summary", "Get Canonical IRM graph"), "put", Map.of("summary", "Save & version Canonical IRM graph"))),
            Map.entry("/api/v1/recommendations/evaluate", Map.of("post", Map.of("summary", "Evaluate deterministic recommendations"))),
            Map.entry("/api/v1/simulations/{type}", Map.of("post", Map.of("summary", "Run & persist simulation"))),
            Map.entry("/api/v1/provisioning/plan", Map.of("post", Map.of("summary", "Generate policy-checked OpenTofu plan"))),
            Map.entry("/api/v1/approvals/{id}/decision", Map.of("post", Map.of("summary", "Approve, reject, or execute guarded operation"))),
            Map.entry("/api/v1/monitoring/telemetry", Map.of("get", Map.of("summary", "Query provenance-tagged telemetry"))),
            Map.entry("/api/v1/incidents", Map.of("get", Map.of("summary", "List incidents"), "post", Map.of("summary", "Create incident"))),
            Map.entry("/api/v1/finops/budgets", Map.of("get", Map.of("summary", "List budgets"), "post", Map.of("summary", "Upsert budget"))),
            Map.entry("/api/v1/devops/webhooks/{provider}", Map.of("post", Map.of("summary", "Ingest HMAC-verified CI/CD webhook"))),
            Map.entry("/api/v1/ai/chat", Map.of("post", Map.of("summary", "Context-grounded AI Operations Assistant"))),
            Map.entry("/api/v1/public/website-intelligence/audits", Map.of("get", Map.of("summary", "List public website audits"), "post", Map.of("summary", "Start SSRF-guarded website audit"))),
            Map.entry("/api/v1/public/simulations/profiles", Map.of("get", Map.of("summary", "List 8 built-in workload profiles"))),
            Map.entry("/api/v1/public/simulations/jobs", Map.of("get", Map.of("summary", "List simulation jobs"), "post", Map.of("summary", "Create Mode A or Mode B k6 simulation job"))),
            Map.entry("/api/v1/public/simulations/jobs/{jobId}/stream", Map.of("get", Map.of("summary", "Live SSE simulation telemetry stream"))),
            Map.entry("/api/v1/public/simulations/jobs/{jobId}/stop", Map.of("post", Map.of("summary", "Emergency STOP active k6 worker"))),
            Map.entry("/api/v1/public/simulations/comparisons", Map.of("post", Map.of("summary", "Side-by-side multi-cloud comparison"))),
            Map.entry("/api/v1/public/simulations/reports/combined-pdf", Map.of("post", Map.of("summary", "Export combined multi-phase PDF report")))));
    return spec;
  }
}
