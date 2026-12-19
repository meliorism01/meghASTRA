package io.meghastra.web;

import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.PricingCatalogEntity;
import io.meghastra.domain.RecommendationEntity;
import io.meghastra.domain.SimulationRecordEntity;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.repository.RecommendationRepository;
import io.meghastra.repository.SimulationRecordRepository;
import io.meghastra.security.AuthenticatedPrincipal;
import io.meghastra.service.DeterministicCloudEngineService;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class IntelligenceCostSimulationController {
  private final DeterministicCloudEngineService engineService;
  private final RecommendationRepository recommendationRepo;
  private final SimulationRecordRepository simulationRepo;
  private final AuditLogRepository auditRepo;

  public IntelligenceCostSimulationController(
      DeterministicCloudEngineService engineService,
      RecommendationRepository recommendationRepo,
      SimulationRecordRepository simulationRepo,
      AuditLogRepository auditRepo) {
    this.engineService = engineService;
    this.recommendationRepo = recommendationRepo;
    this.simulationRepo = simulationRepo;
    this.auditRepo = auditRepo;
  }

  // --- Public Decision Transparency & Public Calculator v1 Endpoints ---

  @GetMapping({"/api/v1/public/how-we-decide", "/how-we-decide"})
  public Map<String, Object> howWeDecide() {
    return engineService.getHowWeDecideMethodology();
  }

  @PostMapping("/api/v1/public/calculator/recommend")
  public Map<String, Object> publicRecommend(@RequestBody Map<String, Object> body) {
    validatePositiveWorkload(body);
    return engineService.evaluateRecommendations(body);
  }

  @PostMapping("/api/v1/public/calculator/simulate/{type}")
  public Map<String, Object> publicSimulate(
      @PathVariable String type, @RequestBody Map<String, Object> body) {
    return engineService.runSimulation(type, body, null, null, "public-calculator");
  }

  // --- Authenticated Intelligence, Cost & Simulation Endpoints ---

  @GetMapping("/api/v1/cost/catalog")
  public List<PricingCatalogEntity> listPricingCatalog(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return engineService.ensureAndListPricingCatalog();
  }

  @PostMapping({"/api/v1/cost/estimate", "/api/v1/cost/compare"})
  public Map<String, Object> authenticatedCostEstimate(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    validatePositiveWorkload(body);
    return engineService.calculateEstimate(body);
  }

  @PostMapping("/api/v1/recommendations/evaluate")
  public Map<String, Object> evaluateRecommendations(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    validatePositiveWorkload(body);
    return engineService.evaluateRecommendations(body);
  }

  @GetMapping("/api/v1/recommendations")
  public List<Map<String, Object>> listTenantRecommendations(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestParam(required = false) String projectId) {
    requirePrincipal(principal);
    List<RecommendationEntity> rows =
        (projectId != null && !projectId.isBlank())
            ? recommendationRepo.findByOrganizationIdAndProjectIdOrderByCreatedAtDesc(
                principal.organizationId(), projectId)
            : recommendationRepo.findByOrganizationIdOrderByCreatedAtDesc(
                principal.organizationId());
    return rows.stream().map(this::toRecDto).toList();
  }

  @PostMapping("/api/v1/recommendations/{id}/status")
  public Map<String, Object> updateRecommendationStatus(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String id,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role cannot mutate recommendation workflow status.");
    }
    RecommendationEntity rec =
        recommendationRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recommendation not found."));
    if (!principal.organizationId().equals(rec.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Cross-tenant recommendation access blocked.");
    }
    String nextStatus = String.valueOf(body.getOrDefault("status", "queued-approval"));
    rec.setStatus(nextStatus);
    rec.setUpdatedAt(Instant.now());
    recommendationRepo.save(rec);

    auditRepo.save(
        new AuditLogRecordEntity(
            "aud-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            principal.defaultWorkspaceId(),
            principal.email(),
            principal.role().name(),
            "FinOps",
            "Updated recommendation status to " + nextStatus,
            rec.getTitle(),
            "Success"));
    return toRecDto(rec);
  }

  @PostMapping("/api/v1/simulations/{type}")
  public Map<String, Object> runAuthenticatedSimulation(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String type,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    String projectId = body.get("projectId") != null ? String.valueOf(body.get("projectId")) : null;
    Map<String, Object> res =
        engineService.runSimulation(
            type, body, principal.organizationId(), projectId, principal.email());
    auditRepo.save(
        new AuditLogRecordEntity(
            "aud-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            principal.defaultWorkspaceId(),
            principal.email(),
            principal.role().name(),
            "Simulation",
            "Executed " + type.toUpperCase() + " simulation (" + res.get("simulationId") + ")",
            projectId != null ? projectId : "workspace",
            "Success"));
    return res;
  }

  @GetMapping("/api/v1/simulations/history")
  public List<SimulationRecordEntity> listSimulationHistory(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return simulationRepo.findTop30ByOrganizationIdOrderByCreatedAtDesc(principal.organizationId());
  }

  private Map<String, Object> toRecDto(RecommendationEntity r) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", r.getId());
    m.put("workspaceId", r.getWorkspaceId());
    m.put("projectId", r.getProjectId());
    m.put("category", r.getCategory());
    m.put("title", r.getTitle());
    m.put("detected", r.getDetected());
    m.put("whyItMatters", r.getWhyItMatters());
    m.put("expectedImpact", r.getExpectedImpact());
    m.put("recommendedAction", r.getRecommendedAction());
    m.put("estimatedSavingsMonthlyINR", r.getEstimatedSavingsInr());
    m.put("performanceImprovement", r.getPerformanceImprovement());
    m.put("confidencePct", r.getConfidencePct());
    m.put("riskLevel", r.getRiskLevel());
    m.put("approvalRequired", r.isApprovalRequired());
    m.put("status", r.getStatus());
    if (r.getCurrentCostInr() != null) m.put("currentCostINR", r.getCurrentCostInr());
    if (r.getOptimizedCostInr() != null) m.put("optimizedCostINR", r.getOptimizedCostInr());
    return m;
  }

  private void validatePositiveWorkload(Map<String, Object> body) {
    Object u = body.get("expectedUsers");
    Object r = body.get("peakRps");
    if (u instanceof Number nu && nu.intValue() <= 0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "expectedUsers must be > 0.");
    }
    if (r instanceof Number nr && nr.intValue() <= 0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "peakRps must be > 0.");
    }
  }

  private void requirePrincipal(AuthenticatedPrincipal p) {
    if (p == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
    }
  }
}
