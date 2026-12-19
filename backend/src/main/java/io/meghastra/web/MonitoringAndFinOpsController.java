package io.meghastra.web;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.AlertRuleEntity;
import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.BudgetEntity;
import io.meghastra.domain.IncidentEntity;
import io.meghastra.domain.InfrastructureResourceEntity;
import io.meghastra.domain.MonitoringMetricEntity;
import io.meghastra.domain.OptimizationHistoryEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.ProjectEntity;
import io.meghastra.repository.AlertRuleRepository;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.repository.BudgetRepository;
import io.meghastra.repository.IncidentRepository;
import io.meghastra.repository.InfrastructureResourceRepository;
import io.meghastra.repository.MonitoringMetricRepository;
import io.meghastra.repository.OptimizationHistoryRepository;
import io.meghastra.repository.ProjectRepository;
import io.meghastra.security.AuthenticatedPrincipal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class MonitoringAndFinOpsController {
  private final MonitoringMetricRepository metricRepo;
  private final AlertRuleRepository alertRuleRepo;
  private final IncidentRepository incidentRepo;
  private final BudgetRepository budgetRepo;
  private final OptimizationHistoryRepository optHistoryRepo;
  private final InfrastructureResourceRepository resourceRepo;
  private final ProjectRepository projectRepo;
  private final AuditLogRepository auditRepo;
  private final ObjectMapper objectMapper;

  public MonitoringAndFinOpsController(
      MonitoringMetricRepository metricRepo,
      AlertRuleRepository alertRuleRepo,
      IncidentRepository incidentRepo,
      BudgetRepository budgetRepo,
      OptimizationHistoryRepository optHistoryRepo,
      InfrastructureResourceRepository resourceRepo,
      ProjectRepository projectRepo,
      AuditLogRepository auditRepo,
      ObjectMapper objectMapper) {
    this.metricRepo = metricRepo;
    this.alertRuleRepo = alertRuleRepo;
    this.incidentRepo = incidentRepo;
    this.budgetRepo = budgetRepo;
    this.optHistoryRepo = optHistoryRepo;
    this.resourceRepo = resourceRepo;
    this.projectRepo = projectRepo;
    this.auditRepo = auditRepo;
    this.objectMapper = objectMapper;
  }

  // --- Phase 9A: Monitoring, Provenance-Tagged Metrics & Incidents ---

  @GetMapping("/api/v1/monitoring/metrics")
  public Map<String, Object> listMetrics(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestParam(required = false) String projectId) {
    requirePrincipal(principal);
    List<MonitoringMetricEntity> series =
        (projectId != null && !projectId.isBlank())
            ? metricRepo.findTop48ByOrganizationIdAndProjectIdOrderByRecordedAtAsc(
                principal.organizationId(), projectId)
            : metricRepo.findTop48ByOrganizationIdOrderByRecordedAtAsc(principal.organizationId());

    String primaryProvenance =
        series.stream()
            .anyMatch(m -> "ACTUAL_INGESTED".equals(m.getProvenance()))
            ? "ACTUAL_INGESTED"
            : (series.isEmpty() ? "EMPTY" : series.get(0).getProvenance());

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("provenance", primaryProvenance);
    out.put(
        "telemetryNotice",
        "ACTUAL_INGESTED".equals(primaryProvenance)
            ? "Includes ingested telemetry points via OpenTelemetry/REST ingestion endpoint."
            : "Displaying explicitly tagged " + primaryProvenance + " telemetry (no live cloud agent connected).");
    out.put("points", series);
    return out;
  }

  @Transactional
  @PostMapping("/api/v1/monitoring/metrics/ingest")
  public Map<String, Object> ingestTelemetryMetric(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "VIEWER role cannot ingest metrics.");
    }
    ProjectEntity project = resolveProject(principal, body.get("projectId"));
    int cpu = Math.min(100, Math.max(0, toInt(body.get("cpuPct"), 52)));
    int mem = Math.min(100, Math.max(0, toInt(body.get("memoryPct"), 61)));
    int disk = Math.max(0, toInt(body.get("diskIops"), 420));
    int net = Math.max(0, toInt(body.get("networkMbps"), 185));
    int rps = Math.max(0, toInt(body.get("requestRps"), 310));
    double err = Math.max(0.0, toDouble(body.get("errorRatePct"), 0.12));
    int p95 = Math.max(1, toInt(body.get("p95LatencyMs"), 118));
    String label =
        String.valueOf(
            body.getOrDefault("metricTimeLabel", Instant.now().toString().substring(11, 16)));

    MonitoringMetricEntity saved =
        metricRepo.save(
            new MonitoringMetricEntity(
                "met-" + UUID.randomUUID().toString().substring(0, 8),
                principal.organizationId(),
                project.getId(),
                label,
                cpu,
                mem,
                disk,
                net,
                rps,
                err,
                p95,
                "ACTUAL_INGESTED"));

    // Evaluate active alert rules automatically on ingestion
    List<String> triggeredAlerts = new ArrayList<>();
    for (AlertRuleEntity rule :
        alertRuleRepo.findByOrganizationIdOrderByCreatedAtDesc(principal.organizationId())) {
      if (!rule.isEnabled()) continue;
      boolean breached =
          ("cpu_pct".equals(rule.getMetricKey()) && cpu > rule.getThresholdValue())
              || ("p95_latency_ms".equals(rule.getMetricKey()) && p95 > rule.getThresholdValue())
              || ("error_rate_pct".equals(rule.getMetricKey()) && err > rule.getThresholdValue());
      if (breached) {
        triggeredAlerts.add(rule.getName());
      }
    }

    return Map.of(
        "metric", saved,
        "provenance", "ACTUAL_INGESTED",
        "triggeredAlerts", triggeredAlerts);
  }

  @GetMapping("/api/v1/monitoring/service-health")
  public List<Map<String, Object>> getServiceHealthSummary(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestParam(required = false) String projectId) {
    requirePrincipal(principal);
    List<InfrastructureResourceEntity> resources =
        (projectId != null && !projectId.isBlank())
            ? resourceRepo.findByOrganizationIdAndProjectIdOrderByPosXAsc(
                principal.organizationId(), projectId)
            : resourceRepo.findByOrganizationIdOrderByProjectIdAscPosXAsc(principal.organizationId());
    return resources.stream()
        .filter(r -> !"users".equals(r.getCategory()))
        .map(
            r ->
                Map.<String, Object>of(
                    "id", r.getId(),
                    "name", r.getName(),
                    "category", r.getCategory(),
                    "health", r.getHealth(),
                    "utilizationPct", r.getUtilizationPct(),
                    "isSimulated", r.isSimulated(),
                    "driftStatus", r.getDriftStatus()))
        .toList();
  }

  @GetMapping("/api/v1/monitoring/alert-rules")
  public List<AlertRuleEntity> listAlertRules(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return alertRuleRepo.findByOrganizationIdOrderByCreatedAtDesc(principal.organizationId());
  }

  @PostMapping("/api/v1/monitoring/alert-rules")
  public AlertRuleEntity createAlertRule(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "VIEWER role cannot create alert rules.");
    }
    ProjectEntity project = resolveProject(principal, body.get("projectId"));
    AlertRuleEntity rule =
        new AlertRuleEntity(
            "alr-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            project.getId(),
            String.valueOf(body.getOrDefault("name", "High CPU Utilization Alert")),
            String.valueOf(body.getOrDefault("metricKey", "cpu_pct")),
            toDouble(body.get("thresholdValue"), 85.0),
            String.valueOf(body.getOrDefault("severity", "SEV-2")));
    return alertRuleRepo.save(rule);
  }

  @GetMapping("/api/v1/incidents")
  public List<Map<String, Object>> listIncidents(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return incidentRepo.findByOrganizationIdOrderByUpdatedAtDesc(principal.organizationId()).stream()
        .map(this::toIncidentDto)
        .toList();
  }

  @PostMapping("/api/v1/incidents")
  public Map<String, Object> createIncident(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "VIEWER role cannot declare incidents.");
    }
    ProjectEntity project = resolveProject(principal, body.get("projectId"));
    String title = String.valueOf(body.getOrDefault("title", "")).trim();
    if (title.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Incident title is required.");
    }
    IncidentEntity inc = new IncidentEntity();
    inc.setId("inc-" + UUID.randomUUID().toString().substring(0, 8));
    inc.setOrganizationId(principal.organizationId());
    inc.setProjectId(project.getId());
    inc.setTitle(title);
    inc.setSeverity(String.valueOf(body.getOrDefault("severity", "SEV-2")));
    inc.setStatus("Investigating");
    inc.setAssignee(principal.fullName());
    inc.setStartedAt(Instant.now().toString());
    inc.setAffectedServicesJson(
        writeJson(
            body.get("affectedServices") instanceof List<?> l
                ? l
                : List.of("App Runtime Cluster")));
    inc.setRootCauseHypothesis(
        String.valueOf(
            body.getOrDefault("rootCauseHypothesis", "Under active engineering investigation.")));
    inc.setRecommendedActionsJson(
        writeJson(
            body.get("recommendedActions") instanceof List<?> rl
                ? rl
                : List.of("Inspect service logs and recent deployment changes.")));
    inc.setRelatedDeployment(String.valueOf(body.getOrDefault("relatedDeployment", "v1.0.0")));
    inc.setTimelineJson(
        writeJson(
            List.of(
                Map.of(
                    "time", Instant.now().toString().substring(11, 16) + " UTC",
                    "message", "Incident declared by " + principal.email()))));
    inc.setUpdatedAt(Instant.now());
    incidentRepo.save(inc);

    audit(principal, "Orchestration", "Declared incident: " + title, inc.getId(), "Warning");
    return toIncidentDto(inc);
  }

  @PutMapping("/api/v1/incidents/{id}")
  public Map<String, Object> updateIncident(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String id,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "VIEWER role cannot modify incidents.");
    }
    IncidentEntity inc =
        incidentRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Incident not found."));
    if (!principal.organizationId().equals(inc.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Cross-tenant incident mutation blocked.");
    }

    if (body.get("status") != null) {
      String nextStatus = String.valueOf(body.get("status"));
      inc.setStatus(nextStatus);
      List<Map<String, String>> timeline = parseTimeline(inc.getTimelineJson());
      timeline.add(
          Map.of(
              "time", Instant.now().toString().substring(11, 16) + " UTC",
              "message", "Status transitioned to " + nextStatus + " by " + principal.email()));
      inc.setTimelineJson(writeJson(timeline));
    }
    if (body.get("assignee") != null) {
      inc.setAssignee(String.valueOf(body.get("assignee")));
    }
    inc.setUpdatedAt(Instant.now());
    incidentRepo.save(inc);

    audit(
        principal,
        "Orchestration",
        "Updated incident " + inc.getId() + " -> " + inc.getStatus(),
        inc.getTitle(),
        "Success");
    return toIncidentDto(inc);
  }

  // --- Phase 9B: FinOps Budgets, Anomalies, Forecasting & Optimization History ---

  @GetMapping("/api/v1/finops/overview")
  public Map<String, Object> getFinOpsOverview(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    List<ProjectEntity> projects =
        projectRepo.findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(principal.organizationId());
    List<BudgetEntity> budgets =
        budgetRepo.findByOrganizationIdOrderByUpdatedAtDesc(principal.organizationId());
    List<InfrastructureResourceEntity> resources =
        resourceRepo.findByOrganizationIdOrderByProjectIdAscPosXAsc(principal.organizationId());

    long currentMonthlyInr = projects.stream().mapToLong(ProjectEntity::getMonthlySpendInr).sum();
    long totalBudgetInr =
        budgets.isEmpty()
            ? projects.stream().mapToLong(ProjectEntity::getMonthlyBudgetInr).sum()
            : budgets.stream().mapToLong(BudgetEntity::getMonthlyLimitInr).sum();

    List<Map<String, Object>> idleOrUnderutilized =
        resources.stream()
            .filter(r -> r.getMonthlyCostInr() > 0 && r.getUtilizationPct() < 35)
            .map(
                r ->
                    Map.<String, Object>of(
                        "resourceId", r.getId(),
                        "name", r.getName(),
                        "utilizationPct", r.getUtilizationPct(),
                        "monthlyCostINR", r.getMonthlyCostInr(),
                        "potentialMonthlySavingsINR", Math.round(r.getMonthlyCostInr() * 0.40)))
            .toList();

    long potentialSavings =
        idleOrUnderutilized.stream()
            .mapToLong(m -> ((Number) m.get("potentialMonthlySavingsINR")).longValue())
            .sum();

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("currentMonthlySpendINR", currentMonthlyInr);
    out.put("totalMonthlyBudgetINR", totalBudgetInr);
    out.put("projectedMonthlySpendINR", Math.round(currentMonthlyInr * 1.06));
    out.put("budgetConsumptionPct", totalBudgetInr > 0 ? Math.round((currentMonthlyInr * 1000.0) / totalBudgetInr) / 10.0 : 0.0);
    out.put("potentialMonthlySavingsINR", potentialSavings);
    out.put("underutilizedResources", idleOrUnderutilized);
    return out;
  }

  @GetMapping("/api/v1/finops/budgets")
  public List<Map<String, Object>> listBudgets(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return budgetRepo.findByOrganizationIdOrderByUpdatedAtDesc(principal.organizationId()).stream()
        .map(this::toBudgetDto)
        .toList();
  }

  @Transactional
  @PostMapping("/api/v1/finops/budgets")
  public Map<String, Object> upsertBudget(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (!principal.role().canManageFinOps()) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN,
          "Role " + principal.role() + " is not authorized to modify FinOps budgets.");
    }
    ProjectEntity project = resolveProject(principal, body.get("projectId"));
    String maybeId = body.get("id") != null ? String.valueOf(body.get("id")).trim() : "";

    BudgetEntity entity =
        (!maybeId.isBlank())
            ? budgetRepo.findById(maybeId).orElseGet(BudgetEntity::new)
            : new BudgetEntity();
    if (entity.getOrganizationId() != null
        && !principal.organizationId().equals(entity.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Cross-tenant budget modification blocked.");
    }

    if (entity.getId() == null) {
      entity.setId("bdg-" + UUID.randomUUID().toString().substring(0, 8));
    }
    entity.setOrganizationId(principal.organizationId());
    entity.setWorkspaceId(
        body.get("workspaceId") != null
            ? String.valueOf(body.get("workspaceId"))
            : project.getWorkspaceId());
    entity.setProjectId(project.getId());
    entity.setName(
        String.valueOf(body.getOrDefault("name", project.getName() + " Monthly Cloud Budget")));
    long limit = Math.max(1000L, toLong(body.get("monthlyLimitINR"), 45_000L));
    entity.setMonthlyLimitInr(limit);
    entity.setCurrentSpendInr(
        toLong(body.get("currentSpendINR"), project.getMonthlySpendInr()));
    entity.setProjectedSpendInr(
        toLong(body.get("projectedSpendINR"), Math.round(entity.getCurrentSpendInr() * 1.05)));
    entity.setWarningThresholdPct(toInt(body.get("warningThresholdPct"), 80));
    entity.setCriticalThresholdPct(toInt(body.get("criticalThresholdPct"), 95));
    entity.setAlertEmail(String.valueOf(body.getOrDefault("alertEmail", principal.email())));
    entity.setSlackWebhookConfigured(Boolean.TRUE.equals(body.get("slackWebhookConfigured")));
    entity.setUpdatedAt(Instant.now());
    budgetRepo.save(entity);

    audit(
        principal,
        "FinOps",
        "Upserted FinOps budget: " + entity.getName() + " (Cap: ₹" + limit + ")",
        entity.getId(),
        "Success");
    return toBudgetDto(entity);
  }

  @GetMapping("/api/v1/finops/forecast")
  public List<Map<String, Object>> getCostForecast(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    long base =
        projectRepo
            .findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(principal.organizationId())
            .stream()
            .mapToLong(ProjectEntity::getMonthlySpendInr)
            .sum();
    if (base <= 0) base = 20_560L;

    List<Map<String, Object>> months = new ArrayList<>();
    for (int i = 1; i <= 6; i++) {
      long unoptimized = Math.round(base * Math.pow(1.06, i));
      long optimized = Math.round(unoptimized * 0.74);
      months.add(
          Map.of(
              "monthOffset", i,
              "label", "Month +" + i,
              "projectedUnoptimizedINR", unoptimized,
              "projectedOptimizedINR", optimized,
              "estimatedSavingsINR", unoptimized - optimized));
    }
    return months;
  }

  @GetMapping("/api/v1/finops/anomalies")
  public List<Map<String, Object>> getCostAnomalies(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    List<BudgetEntity> budgets =
        budgetRepo.findByOrganizationIdOrderByUpdatedAtDesc(principal.organizationId());
    List<Map<String, Object>> anomalies = new ArrayList<>();
    for (BudgetEntity b : budgets) {
      double pct =
          b.getMonthlyLimitInr() > 0
              ? (b.getProjectedSpendInr() * 100.0) / b.getMonthlyLimitInr()
              : 0.0;
      if (pct >= b.getWarningThresholdPct()) {
        anomalies.add(
            Map.of(
                "budgetId", b.getId(),
                "budgetName", b.getName(),
                "severity", pct >= b.getCriticalThresholdPct() ? "CRITICAL" : "WARNING",
                "projectedConsumptionPct", Math.round(pct * 10.0) / 10.0,
                "reason", "Projected monthly spend (₹" + b.getProjectedSpendInr() + ") exceeds " + b.getWarningThresholdPct() + "% warning threshold."));
      }
    }
    return anomalies;
  }

  @GetMapping("/api/v1/finops/optimization-history")
  public List<Map<String, Object>> listOptimizationHistory(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return optHistoryRepo.findByOrganizationIdOrderByCreatedAtDesc(principal.organizationId()).stream()
        .map(this::toOptHistoryDto)
        .toList();
  }

  public Map<String, Object> toIncidentDto(IncidentEntity i) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", i.getId());
    m.put("projectId", i.getProjectId());
    m.put("title", i.getTitle());
    m.put("severity", i.getSeverity());
    m.put("status", i.getStatus());
    m.put("assignee", i.getAssignee());
    m.put("startedAt", i.getStartedAt());
    m.put("affectedServices", parseStringList(i.getAffectedServicesJson()));
    m.put("rootCauseHypothesis", i.getRootCauseHypothesis());
    m.put("recommendedActions", parseStringList(i.getRecommendedActionsJson()));
    m.put("relatedDeployment", i.getRelatedDeployment());
    m.put("timeline", parseTimeline(i.getTimelineJson()));
    return m;
  }

  public Map<String, Object> toBudgetDto(BudgetEntity b) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", b.getId());
    m.put("workspaceId", b.getWorkspaceId());
    m.put("projectId", b.getProjectId());
    m.put("name", b.getName());
    m.put("monthlyLimitINR", b.getMonthlyLimitInr());
    m.put("currentSpendINR", b.getCurrentSpendInr());
    m.put("projectedSpendINR", b.getProjectedSpendInr());
    m.put("warningThresholdPct", b.getWarningThresholdPct());
    m.put("criticalThresholdPct", b.getCriticalThresholdPct());
    m.put("alertEmail", b.getAlertEmail());
    m.put("slackWebhookConfigured", b.isSlackWebhookConfigured());
    return m;
  }

  public Map<String, Object> toOptHistoryDto(OptimizationHistoryEntity o) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", o.getId());
    m.put("projectId", o.getProjectId());
    m.put("appliedDate", o.getAppliedDate());
    m.put("actionTitle", o.getActionTitle());
    m.put("resourceTarget", o.getResourceTarget());
    m.put("expectedMonthlySavingsINR", o.getExpectedSavingsInr());
    m.put("realizedMonthlySavingsINR", o.getRealizedSavingsInr());
    m.put("verificationStatus", o.getVerificationStatus());
    return m;
  }

  private ProjectEntity resolveProject(AuthenticatedPrincipal p, Object projectIdObj) {
    List<ProjectEntity> list =
        projectRepo.findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(p.organizationId());
    if (list.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No active project in organization.");
    }
    if (projectIdObj != null) {
      String reqId = String.valueOf(projectIdObj);
      return list.stream().filter(pr -> pr.getId().equals(reqId)).findFirst().orElse(list.get(0));
    }
    return list.get(0);
  }

  private void requirePrincipal(AuthenticatedPrincipal p) {
    if (p == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
    }
  }

  private void audit(
      AuthenticatedPrincipal p, String cat, String action, String target, String outcome) {
    auditRepo.save(
        new AuditLogRecordEntity(
            "aud-" + UUID.randomUUID().toString().substring(0, 8),
            p.organizationId(),
            p.defaultWorkspaceId(),
            p.email(),
            p.role().name(),
            cat,
            action,
            target,
            outcome));
  }

  private String writeJson(Object v) {
    try {
      return objectMapper.writeValueAsString(v);
    } catch (Exception e) {
      return "[]";
    }
  }

  private List<String> parseStringList(String json) {
    try {
      return objectMapper.readValue(json, new TypeReference<List<String>>() {});
    } catch (Exception e) {
      return List.of();
    }
  }

  private List<Map<String, String>> parseTimeline(String json) {
    try {
      return objectMapper.readValue(json, new TypeReference<ArrayList<Map<String, String>>>() {});
    } catch (Exception e) {
      return new ArrayList<>();
    }
  }

  private int toInt(Object val, int fallback) {
    if (val instanceof Number n) return n.intValue();
    try {
      return val != null ? Integer.parseInt(String.valueOf(val)) : fallback;
    } catch (Exception e) {
      return fallback;
    }
  }

  private long toLong(Object val, long fallback) {
    if (val instanceof Number n) return n.longValue();
    try {
      return val != null ? Long.parseLong(String.valueOf(val)) : fallback;
    } catch (Exception e) {
      return fallback;
    }
  }

  private double toDouble(Object val, double fallback) {
    if (val instanceof Number n) return n.doubleValue();
    try {
      return val != null ? Double.parseDouble(String.valueOf(val)) : fallback;
    } catch (Exception e) {
      return fallback;
    }
  }
}
