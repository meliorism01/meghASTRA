package io.meghastra.web;

import io.meghastra.ai.ModelHealthService;
import io.meghastra.domain.ScenarioEntity;
import io.meghastra.repository.ScenarioRepository;
import io.meghastra.security.CryptoTokenService;
import io.meghastra.service.DeterministicCloudEngineService;
import io.meghastra.service.sim.LoadTestAuthorizationAndWorkerService;
import io.meghastra.service.webintel.WebsiteIntelligenceService;
import java.sql.Connection;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class HealthAndPublicCalculatorController {
  private final DeterministicCloudEngineService engineService;
  private final ScenarioRepository scenarioRepo;
  private final CryptoTokenService tokenService;
  private final DataSource dataSource;
  private final WebsiteIntelligenceService websiteIntelService;
  private final ModelHealthService modelHealthService;
  private final LoadTestAuthorizationAndWorkerService simWorkerService;

  public HealthAndPublicCalculatorController(
      DeterministicCloudEngineService engineService,
      ScenarioRepository scenarioRepo,
      CryptoTokenService tokenService,
      DataSource dataSource,
      WebsiteIntelligenceService websiteIntelService,
      ModelHealthService modelHealthService,
      LoadTestAuthorizationAndWorkerService simWorkerService) {
    this.engineService = engineService;
    this.scenarioRepo = scenarioRepo;
    this.tokenService = tokenService;
    this.dataSource = dataSource;
    this.websiteIntelService = websiteIntelService;
    this.modelHealthService = modelHealthService;
    this.simWorkerService = simWorkerService;
  }

  @GetMapping("/health")
  public Map<String, Object> health() {
    boolean dbValid = false;
    String dbProduct = "Unknown";
    try (Connection conn = dataSource.getConnection()) {
      dbValid = conn.isValid(2);
      dbProduct = conn.getMetaData().getDatabaseProductName();
    } catch (Exception ignored) {
    }
    boolean crawlerUp = websiteIntelService.isCrawlerServiceHealthy();
    Map<String, Object> modelStatus = modelHealthService.getComprehensiveModelStatus();
    boolean qwenUp = Boolean.TRUE.equals(modelStatus.get("available"));
    Map<String, Object> simCaps = simWorkerService.getEngineRuntimeCapabilities();

    Map<String, Object> resp = new LinkedHashMap<>();
    resp.put("status", dbValid ? "UP" : "DEGRADED");
    resp.put("service", "MEGHASTRA Dual-Entry Cloud Intelligence API");
    resp.put("version", "2.2.0");
    resp.put("database", dbValid ? dbProduct + " (Connected)" : "Disconnected");
    resp.put(
        "subsystems",
        Map.of(
            "database", dbValid ? "UP" : "DOWN",
            "websiteCrawler", crawlerUp ? "UP" : "UNAVAILABLE",
            "qwenAiModel", qwenUp ? "UP (" + modelStatus.get("activeModelId") + ")" : "UNAVAILABLE (Fallback Ready)",
            "grafanaK6Worker", Boolean.TRUE.equals(simCaps.get("k6Installed")) ? "READY" : "UNAVAILABLE (Mode A Only)",
            "prometheusTelemetry", Boolean.TRUE.equals(simCaps.get("prometheusAvailable")) ? "UP" : "UNAVAILABLE"));
    resp.put("timestamp", Instant.now().toString());
    return resp;
  }

  @PostMapping({"/api/estimate", "/api/public/calculate", "/api/v1/public/calculator/estimate"})
  public Map<String, Object> estimate(@RequestBody Map<String, Object> body) {
    int users = toInt(body.get("expectedUsers"), 0);
    int rps = toInt(body.get("peakRps"), 0);
    if (users <= 0 || rps <= 0) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "expectedUsers and peakRps must be greater than zero.");
    }
    return engineService.calculateEstimate(body);
  }

  @GetMapping({"/api/public/scenarios", "/api/v1/public/scenarios"})
  public List<Map<String, Object>> listAnonymousScenarios(
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    String ownerHash = requireOwnerHash(ownerKey);
    return scenarioRepo
        .findByAnonymousOwnerHashAndOrganizationIdIsNullOrderByUpdatedAtDesc(ownerHash)
        .stream()
        .map(this::toPublicScenarioDto)
        .toList();
  }

  @PostMapping({"/api/public/scenarios", "/api/v1/public/scenarios"})
  public Map<String, Object> saveAnonymousScenario(
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey,
      @RequestBody Map<String, Object> body) {
    String ownerHash = requireOwnerHash(ownerKey);
    String name = String.valueOf(body.getOrDefault("name", "")).trim();
    if (name.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Scenario name is required.");
    }

    ScenarioEntity entity = new ScenarioEntity();
    entity.setId("pub-scn-" + UUID.randomUUID().toString().substring(0, 8));
    entity.setName(name);
    entity.setDescription(String.valueOf(body.getOrDefault("description", "")));
    entity.setAnonymousOwnerHash(ownerHash);
    entity.setOrganizationId(null); // Strictly isolated from any enterprise tenant
    entity.setWorkspaceId(null);
    entity.setOwnerUserId(null);
    entity.setVisibility("PRIVATE");
    entity.setRecommendedModel(String.valueOf(body.getOrDefault("recommendedModel", "PaaS")));
    entity.setDeploymentModel(String.valueOf(body.getOrDefault("deploymentModel", "Public Cloud")));
    entity.setEstimatedMonthlyInr(toLong(body.get("estimatedMonthlyInr"), 0L));
    entity.setWorkloadJson(String.valueOf(body.getOrDefault("workloadJson", "{}")));
    if (body.get("architectureJson") != null) {
      entity.setArchitectureJson(String.valueOf(body.get("architectureJson")));
    }
    if (body.get("costSummaryJson") != null) {
      entity.setCostSummaryJson(String.valueOf(body.get("costSummaryJson")));
    }
    if (body.get("simulationSummaryJson") != null) {
      entity.setSimulationSummaryJson(String.valueOf(body.get("simulationSummaryJson")));
    }
    scenarioRepo.save(entity);
    return toPublicScenarioDto(entity);
  }

  @DeleteMapping({"/api/public/scenarios/{id}", "/api/v1/public/scenarios/{id}"})
  public Map<String, Object> deleteAnonymousScenario(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    ScenarioEntity sc = requireOwnedAnonymousScenario(id, ownerKey);
    scenarioRepo.delete(sc);
    return Map.of("deleted", true, "id", id);
  }

  @PostMapping({"/api/public/scenarios/{id}/share", "/api/v1/public/scenarios/{id}/share"})
  public Map<String, Object> createRevocableShareLink(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    ScenarioEntity sc = requireOwnedAnonymousScenario(id, ownerKey);
    if (sc.getShareToken() == null || sc.isShareRevoked()) {
      sc.setShareToken("shr_" + tokenService.generateOpaqueToken(18));
    }
    sc.setShareRevoked(false);
    sc.setVisibility("SHARED");
    sc.setUpdatedAt(Instant.now());
    scenarioRepo.save(sc);
    return Map.of(
        "id", sc.getId(),
        "shareToken", sc.getShareToken(),
        "shareRevoked", false);
  }

  @PostMapping({"/api/public/scenarios/{id}/revoke", "/api/v1/public/scenarios/{id}/revoke"})
  public Map<String, Object> revokeShareLink(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    ScenarioEntity sc = requireOwnedAnonymousScenario(id, ownerKey);
    sc.setShareRevoked(true);
    sc.setVisibility("PRIVATE");
    sc.setUpdatedAt(Instant.now());
    scenarioRepo.save(sc);
    return Map.of("id", sc.getId(), "shareRevoked", true);
  }

  @GetMapping({"/api/public/shared/{shareToken}", "/api/v1/public/scenarios/shared/{shareToken}"})
  public Map<String, Object> resolveSharedScenario(@PathVariable String shareToken) {
    ScenarioEntity sc =
        scenarioRepo
            .findByShareTokenAndShareRevokedFalse(shareToken)
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.GONE,
                        "This shared scenario link does not exist or has been revoked by its owner."));
    return toPublicScenarioDto(sc);
  }

  @PostMapping({"/api/public/reports/export", "/api/v1/public/calculator/reports/export"})
  public Map<String, Object> generateReport(@RequestBody Map<String, Object> payload) {
    Map<String, Object> calc = engineService.calculateEstimate(payload);
    String appName = String.valueOf(calc.get("applicationName"));
    String markdown =
        "# MEGHASTRA Infrastructure & Cloud TCO Report\n\n"
            + "- **Application**: " + appName + "\n"
            + "- **Generated At**: " + Instant.now() + "\n"
            + "- **Pricing Basis**: " + calc.get("pricingSource") + "\n"
            + "- **Recommended Service Model**: " + calc.get("recommendedServiceModel") + "\n"
            + "- **Recommended Deployment Model**: " + calc.get("recommendedDeploymentModel") + "\n"
            + "- **Estimated Monthly Cost**: INR " + calc.get("estimatedMonthlyCostINR") + "\n"
            + "- **Cost per User**: INR " + calc.get("costPerUserINR") + "\n"
            + "- **Cost per 1M Requests**: INR " + calc.get("costPerMillionRequestsINR") + "\n";

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("reportId", "rep-" + UUID.randomUUID().toString().substring(0, 8));
    out.put("generatedAt", Instant.now().toString());
    out.put("calculation", calc);
    out.put("markdownReport", markdown);
    return out;
  }

  private ScenarioEntity requireOwnedAnonymousScenario(String id, String ownerKey) {
    String ownerHash = requireOwnerHash(ownerKey);
    ScenarioEntity sc =
        scenarioRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scenario not found."));
    if (sc.getOrganizationId() != null || !ownerHash.equals(sc.getAnonymousOwnerHash())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Ownership verification failed for this scenario.");
    }
    return sc;
  }

  private String requireOwnerHash(String ownerKey) {
    if (ownerKey == null || ownerKey.trim().length() < 16) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST,
          "Valid X-Anonymous-Owner-Key header (min 16 chars) is required for anonymous scenario persistence.");
    }
    return tokenService.sha256Hex(ownerKey.trim());
  }

  private Map<String, Object> toPublicScenarioDto(ScenarioEntity sc) {
    Map<String, Object> dto = new LinkedHashMap<>();
    dto.put("id", sc.getId());
    dto.put("name", sc.getName());
    dto.put("description", sc.getDescription());
    dto.put("visibility", sc.getVisibility());
    dto.put("shareToken", sc.isShareRevoked() ? null : sc.getShareToken());
    dto.put("shareRevoked", sc.isShareRevoked());
    dto.put("recommendedModel", sc.getRecommendedModel());
    dto.put("deploymentModel", sc.getDeploymentModel());
    dto.put("estimatedMonthlyInr", sc.getEstimatedMonthlyInr());
    dto.put("workloadJson", sc.getWorkloadJson());
    dto.put("architectureJson", sc.getArchitectureJson());
    dto.put("costSummaryJson", sc.getCostSummaryJson());
    dto.put("simulationSummaryJson", sc.getSimulationSummaryJson());
    dto.put("createdAt", sc.getCreatedAt().toString());
    dto.put("updatedAt", sc.getUpdatedAt().toString());
    return dto;
  }

  private int toInt(Object val, int fallback) {
    if (val instanceof Number n) return n.intValue();
    try {
      return val != null ? Integer.parseInt(String.valueOf(val)) : fallback;
    } catch (Exception ex) {
      return fallback;
    }
  }

  private long toLong(Object val, long fallback) {
    if (val instanceof Number n) return n.longValue();
    try {
      return val != null ? Long.parseLong(String.valueOf(val)) : fallback;
    } catch (Exception ex) {
      return fallback;
    }
  }
}
