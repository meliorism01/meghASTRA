package io.meghastra.web;

import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.sim.SimulationJobEntity;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.repository.sim.SimulationJobRepository;
import io.meghastra.security.AuthenticatedPrincipal;
import io.meghastra.security.CryptoTokenService;
import io.meghastra.service.sim.AnalyticalSimulationAndComparisonService;
import io.meghastra.service.sim.CombinedSimulationReportPdfGenerator;
import io.meghastra.service.sim.LoadTestAuthorizationAndWorkerService;
import io.meghastra.service.sim.PlatformWorkloadProfileService;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.slf4j.MDC;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * REST + SSE Controller for MEGHASTRA Production-Grade Workload Simulation,
 * Real-Time Grafana k6 Load Testing, Multi-Cloud Comparison & AI Optimization Engine.
 * Exposes both Organization-Authenticated (/api/v1/simulations/...) and
 * Public No-Login Calculator (/api/v1/public/simulations/...) journeys.
 */
@RestController
public class ProductionSimulationController {
  private final PlatformWorkloadProfileService profileService;
  private final AnalyticalSimulationAndComparisonService analyticalService;
  private final LoadTestAuthorizationAndWorkerService workerService;
  private final CombinedSimulationReportPdfGenerator pdfGenerator;
  private final SimulationJobRepository jobRepo;
  private final CryptoTokenService tokenService;
  private final AuditLogRepository orgAuditRepo;
  private final JdbcTemplate jdbcTemplate;

  public ProductionSimulationController(
      PlatformWorkloadProfileService profileService,
      AnalyticalSimulationAndComparisonService analyticalService,
      LoadTestAuthorizationAndWorkerService workerService,
      CombinedSimulationReportPdfGenerator pdfGenerator,
      SimulationJobRepository jobRepo,
      CryptoTokenService tokenService,
      AuditLogRepository orgAuditRepo,
      JdbcTemplate jdbcTemplate) {
    this.profileService = profileService;
    this.analyticalService = analyticalService;
    this.workerService = workerService;
    this.pdfGenerator = pdfGenerator;
    this.jobRepo = jobRepo;
    this.tokenService = tokenService;
    this.orgAuditRepo = orgAuditRepo;
    this.jdbcTemplate = jdbcTemplate;
  }

  // ===========================================================================
  // 0. CONTROLLED INSTRUMENTED SANDBOX TARGET (FOR SAFE REPEATABLE k6 TESTING)
  // ===========================================================================

  @RequestMapping(
      value = {
        "/api/v1/public/sandbox-target/{profile}",
        "/api/v1/public/sandbox-target/{profile}/**"
      },
      method = {RequestMethod.GET, RequestMethod.POST})
  public ResponseEntity<Map<String, Object>> handleControlledSandboxTarget(
      @PathVariable String profile,
      @RequestParam(defaultValue = "8") int delayMs,
      @RequestHeader(value = "X-Meghastra-Job", required = false) String jobHeader,
      HttpServletRequest request) {
    long t0 = System.nanoTime();
    int boundedDelay = Math.max(0, Math.min(250, delayMs));
    if (boundedDelay > 0) {
      try {
        Thread.sleep(boundedDelay);
      } catch (InterruptedException ignored) {
        Thread.currentThread().interrupt();
      }
    }
    // Execute lightweight real JDBC query so HikariCP active connections register in Prometheus!
    Integer dbCheck = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
    double serviceTimeMs = Math.round(((System.nanoTime() - t0) / 1_000_000.0) * 100.0) / 100.0;

    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("sandbox", "MEGHASTRA_CONTROLLED_TARGET_V2");
    payload.put("profile", profile);
    payload.put("method", request.getMethod());
    payload.put("path", request.getRequestURI());
    payload.put("dbProbe", dbCheck);
    payload.put("serviceTimeMs", serviceTimeMs);
    payload.put("jobId", jobHeader != null ? jobHeader : "direct-probe");
    payload.put("traceId", MDC.get("traceId") != null ? MDC.get("traceId") : UUID.randomUUID().toString().replace("-", ""));
    payload.put("timestamp", Instant.now().toString());
    return ResponseEntity.ok(payload);
  }

  // ===========================================================================
  // 1. ENGINE RUNTIME CAPABILITIES & WORKLOAD PROFILES (8 BUILT-IN + CUSTOM)
  // ===========================================================================

  @GetMapping({
    "/api/v1/simulations/capabilities",
    "/api/v1/public/simulations/capabilities"
  })
  public Map<String, Object> getCapabilities() {
    return workerService.getEngineRuntimeCapabilities();
  }

  @GetMapping("/api/v1/simulations/profiles")
  public List<Map<String, Object>> listOrgProfiles(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return profileService.listProfiles(principal.organizationId());
  }

  @GetMapping("/api/v1/public/simulations/profiles")
  public List<Map<String, Object>> listPublicProfiles() {
    return profileService.listProfiles(null);
  }

  @GetMapping("/api/v1/simulations/profiles/{code}")
  public Map<String, Object> getOrgProfile(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String code) {
    requirePrincipal(principal);
    return profileService.getProfileByCode(code, principal.organizationId());
  }

  @GetMapping("/api/v1/public/simulations/profiles/{code}")
  public Map<String, Object> getPublicProfile(@PathVariable String code) {
    return profileService.getProfileByCode(code, null);
  }

  @PutMapping("/api/v1/simulations/profiles/{code}")
  public Map<String, Object> customizeOrgProfile(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String code,
      @RequestBody Map<String, Object> body) {
    requireWritablePrincipal(principal);
    return profileService.saveCustomProfile(code, body, principal.organizationId());
  }

  @PutMapping("/api/v1/public/simulations/profiles/{code}")
  public Map<String, Object> customizePublicProfile(
      @PathVariable String code, @RequestBody Map<String, Object> body) {
    return profileService.saveCustomProfile(code, body, null);
  }

  // ===========================================================================
  // 2. TARGET OWNERSHIP AUTHORIZATION FOR MODE B REAL HTTP LOAD TESTS
  // ===========================================================================

  @PostMapping("/api/v1/simulations/load-tests/authorizations")
  public Map<String, Object> createOrgAuthorization(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requireWritablePrincipal(principal);
    boolean isAdmin =
        Set.of(PlatformRole.SUPER_ADMIN, PlatformRole.ORG_OWNER, PlatformRole.ORG_ADMIN)
            .contains(principal.role());
    return workerService.createOrVerifyTargetAuthorization(
        body, principal.organizationId(), null, principal.email(), isAdmin);
  }

  @PostMapping("/api/v1/simulations/load-tests/authorizations/{authId}/verify")
  public Map<String, Object> verifyOrgAuthorization(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String authId) {
    requireWritablePrincipal(principal);
    return workerService.verifyPendingAuthorization(
        authId, principal.organizationId(), principal.email());
  }

  @GetMapping("/api/v1/simulations/load-tests/authorizations")
  public List<Map<String, Object>> listOrgAuthorizations(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return workerService.listAuthorizations(principal.organizationId(), null);
  }

  @PostMapping("/api/v1/public/simulations/load-tests/authorizations")
  public Map<String, Object> createPublicSandboxAuthorization(
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey,
      @RequestBody Map<String, Object> body) {
    String ownerHash = requireAnonymousOwnerHash(ownerKey);
    return workerService.createOrVerifyTargetAuthorization(
        body, null, ownerHash, "public-calculator-visitor", false);
  }

  @GetMapping("/api/v1/public/simulations/load-tests/authorizations")
  public List<Map<String, Object>> listPublicAuthorizations(
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    String ownerHash = requireAnonymousOwnerHash(ownerKey);
    return workerService.listAuthorizations(null, ownerHash);
  }

  // ===========================================================================
  // 3. SIMULATION JOBS (MODE A THEORETICAL + MODE B k6) & LIVE SSE STREAMING
  // ===========================================================================

  @PostMapping("/api/v1/simulations/jobs")
  public Map<String, Object> createOrgSimulationJob(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requireWritablePrincipal(principal);
    String projectId = body.get("projectId") != null ? String.valueOf(body.get("projectId")) : null;
    Map<String, Object> dto =
        workerService.createAndStartSimulationJob(
            body,
            principal.organizationId(),
            principal.defaultWorkspaceId(),
            projectId,
            null,
            principal.email());
    orgAuditRepo.save(
        new AuditLogRecordEntity(
            "aud-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            principal.defaultWorkspaceId(),
            principal.email(),
            principal.role().name(),
            "Simulation",
            "Started " + dto.get("simulationMode") + " simulation (" + dto.get("profileCode") + ")",
            String.valueOf(dto.get("jobId")),
            "Success"));
    return dto;
  }

  @GetMapping("/api/v1/simulations/jobs")
  public List<Map<String, Object>> listOrgSimulationJobs(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return jobRepo.findTop40ByOrganizationIdOrderByCreatedAtDesc(principal.organizationId()).stream()
        .map(workerService::toJobSummaryDto)
        .toList();
  }

  @GetMapping("/api/v1/simulations/jobs/{jobId}")
  public Map<String, Object> getOrgSimulationJob(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String jobId) {
    SimulationJobEntity job = requireOrgJob(principal, jobId);
    return workerService.getFullSimulationJobDto(job);
  }

  @PostMapping("/api/v1/simulations/jobs/{jobId}/stop")
  public Map<String, Object> stopOrgSimulationJob(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String jobId) {
    requireWritablePrincipal(principal);
    SimulationJobEntity job = requireOrgJob(principal, jobId);
    return workerService.stopRunningJob(job.getId(), principal.email());
  }

  @GetMapping(
      value = "/api/v1/simulations/jobs/{jobId}/stream",
      produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  public SseEmitter streamOrgSimulationJob(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String jobId) {
    SimulationJobEntity job = requireOrgJob(principal, jobId);
    return workerService.subscribeJobStream(job);
  }

  @PostMapping("/api/v1/public/simulations/jobs")
  public Map<String, Object> createPublicSimulationJob(
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey,
      @RequestBody Map<String, Object> body) {
    String ownerHash = requireAnonymousOwnerHash(ownerKey);
    return workerService.createAndStartSimulationJob(
        body, null, null, null, ownerHash, "public-calculator-visitor");
  }

  @GetMapping("/api/v1/public/simulations/jobs")
  public List<Map<String, Object>> listPublicSimulationJobs(
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    String ownerHash = requireAnonymousOwnerHash(ownerKey);
    return jobRepo
        .findTop30ByAnonymousOwnerHashAndOrganizationIdIsNullOrderByCreatedAtDesc(ownerHash)
        .stream()
        .map(workerService::toJobSummaryDto)
        .toList();
  }

  @GetMapping("/api/v1/public/simulations/jobs/{jobId}")
  public Map<String, Object> getPublicSimulationJob(
      @PathVariable String jobId,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    SimulationJobEntity job = requireOwnedPublicJob(jobId, ownerKey);
    return workerService.getFullSimulationJobDto(job);
  }

  @PostMapping("/api/v1/public/simulations/jobs/{jobId}/stop")
  public Map<String, Object> stopPublicSimulationJob(
      @PathVariable String jobId,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    SimulationJobEntity job = requireOwnedPublicJob(jobId, ownerKey);
    return workerService.stopRunningJob(job.getId(), "public-calculator-visitor");
  }

  @GetMapping(
      value = "/api/v1/public/simulations/jobs/{jobId}/stream",
      produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  public SseEmitter streamPublicSimulationJob(
      @PathVariable String jobId,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String headerOwnerKey,
      @RequestParam(value = "ownerKey", required = false) String queryOwnerKey) {
    String effectiveKey =
        headerOwnerKey != null && !headerOwnerKey.isBlank() ? headerOwnerKey : queryOwnerKey;
    SimulationJobEntity job = requireOwnedPublicJob(jobId, effectiveKey);
    return workerService.subscribeJobStream(job);
  }

  // ===========================================================================
  // 4. MULTI-CLOUD COMPARISON, LIVE COST RECALCULATION, WHAT-IF & QWEN AI
  // ===========================================================================

  @PostMapping("/api/v1/simulations/comparisons")
  public Map<String, Object> compareOrgConfigurations(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    return analyticalService.compareMultiCloudConfigurations(body, principal.organizationId(), null);
  }

  @PostMapping("/api/v1/public/simulations/comparisons")
  public Map<String, Object> comparePublicConfigurations(
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey,
      @RequestBody Map<String, Object> body) {
    String ownerHash =
        ownerKey != null && ownerKey.trim().length() >= 16
            ? tokenService.sha256Hex(ownerKey.trim())
            : null;
    return analyticalService.compareMultiCloudConfigurations(body, null, ownerHash);
  }

  @PostMapping({
    "/api/v1/simulations/cost-recalculate",
    "/api/v1/public/simulations/cost-recalculate"
  })
  public Map<String, Object> recalculateConfigurationCost(@RequestBody Map<String, Object> body) {
    String provider = strOr(body.get("provider"), "aws");
    String serviceModel = strOr(body.get("serviceModel"), "PaaS");
    String deploymentModel = strOr(body.get("deploymentModel"), "Public Cloud");
    String pricingModel = strOr(body.get("pricingModel"), "ON_DEMAND");
    String instanceTier = strOr(body.get("instanceTier"), "medium");
    int instances = toInt(body.get("instances"), 2);
    boolean multiAz = body.get("multiAz") == null || Boolean.TRUE.equals(body.get("multiAz"));
    boolean cacheEnabled =
        body.get("cacheEnabled") == null || Boolean.TRUE.equals(body.get("cacheEnabled"));
    boolean cdnEnabled =
        body.get("cdnEnabled") == null || Boolean.TRUE.equals(body.get("cdnEnabled"));
    int storageGb = toInt(body.get("storageGB"), 400);
    int egressGb = toInt(body.get("monthlyDataTransferGB"), 600);
    int expectedUsers = toInt(body.get("expectedUsers"), 5000);
    double peakRps = toDouble(body.get("peakRps"), 320.0);

    return analyticalService.calculateDetailedConfigCost(
        provider,
        serviceModel,
        deploymentModel,
        pricingModel,
        instanceTier,
        instances,
        multiAz,
        cacheEnabled,
        cdnEnabled,
        storageGb,
        egressGb,
        expectedUsers,
        peakRps);
  }

  @SuppressWarnings("unchecked")
  @PostMapping({"/api/v1/simulations/what-if", "/api/v1/public/simulations/what-if"})
  public Map<String, Object> evaluateWhatIf(@RequestBody Map<String, Object> body) {
    String preset = strOr(body.get("preset"), "double-traffic");
    String profileCode = strOr(body.get("profileCode"), "college-erp");
    Map<String, Object> traffic =
        body.get("trafficParams") instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
    Map<String, Object> appParams =
        body.get("appParams") instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
    Map<String, Object> irmConfig =
        body.get("irmConfig") instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
    return analyticalService.evaluateWhatIfPreset(preset, profileCode, traffic, appParams, irmConfig);
  }

  @PostMapping("/api/v1/simulations/jobs/{jobId}/ai-analysis")
  public Map<String, Object> analyzeOrgSimulationWithQwen(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String jobId) {
    requireWritablePrincipal(principal);
    SimulationJobEntity job = requireOrgJob(principal, jobId);
    return workerService.runQwenSimulationOptimizationAnalysis(job);
  }

  @PostMapping("/api/v1/public/simulations/jobs/{jobId}/ai-analysis")
  public Map<String, Object> analyzePublicSimulationWithQwen(
      @PathVariable String jobId,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    SimulationJobEntity job = requireOwnedPublicJob(jobId, ownerKey);
    return workerService.runQwenSimulationOptimizationAnalysis(job);
  }

  // ===========================================================================
  // 5. PHASE 6 COMBINED INFRASTRUCTURE + COST + SIMULATION REPORT EXPORT
  // ===========================================================================

  @PostMapping({
    "/api/v1/simulations/reports/combined-pdf",
    "/api/v1/public/simulations/reports/combined-pdf"
  })
  public ResponseEntity<byte[]> exportCombinedPdf(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey,
      @RequestBody Map<String, Object> body) {
    Map<String, Object> bundle = buildVerifiedExportBundle(principal, ownerKey, body);
    byte[] pdfBytes = pdfGenerator.renderCombinedPdf(bundle);
    String jobId =
        bundle.get("simulationJob") instanceof Map<?, ?> jm && jm.get("jobId") != null
            ? String.valueOf(jm.get("jobId"))
            : "latest";
    HttpHeaders headers = new HttpHeaders();
    headers.setContentType(MediaType.APPLICATION_PDF);
    headers.setContentDisposition(
        ContentDisposition.attachment()
            .filename("meghastra-combined-simulation-report-" + jobId + ".pdf")
            .build());
    return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
  }

  @PostMapping({
    "/api/v1/simulations/reports/combined-json",
    "/api/v1/public/simulations/reports/combined-json"
  })
  public Map<String, Object> exportCombinedJson(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey,
      @RequestBody Map<String, Object> body) {
    return buildVerifiedExportBundle(principal, ownerKey, body);
  }

  private Map<String, Object> buildVerifiedExportBundle(
      AuthenticatedPrincipal principal, String ownerKey, Map<String, Object> body) {
    Map<String, Object> bundle = new LinkedHashMap<>();
    bundle.put("reportSchemaVersion", "meghastra-combined-report/v2.2");
    bundle.put("generatedAt", Instant.now().toString());

    String jobId = body.get("jobId") != null ? String.valueOf(body.get("jobId")).trim() : "";
    if (!jobId.isBlank()) {
      SimulationJobEntity job =
          principal != null ? requireOrgJob(principal, jobId) : requireOwnedPublicJob(jobId, ownerKey);
      bundle.put("simulationJob", workerService.getFullSimulationJobDto(job));
    } else if (body.get("simulationJob") instanceof Map<?, ?> inlineJob) {
      bundle.put("simulationJob", inlineJob);
    }

    if (body.get("multiCloudComparison") instanceof Map<?, ?> mc) {
      bundle.put("multiCloudComparison", mc);
    }
    if (body.get("websiteIntelligenceSummary") instanceof Map<?, ?> wi) {
      bundle.put("websiteIntelligenceSummary", wi);
    }
    if (body.get("irmBlueprint") instanceof Map<?, ?> irm) {
      bundle.put("irmBlueprint", irm);
    }
    return bundle;
  }

  // ===========================================================================
  // OWNERSHIP & TENANT ISOLATION GUARDS
  // ===========================================================================

  private SimulationJobEntity requireOrgJob(AuthenticatedPrincipal principal, String jobId) {
    requirePrincipal(principal);
    SimulationJobEntity job =
        jobRepo
            .findById(jobId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Simulation job not found."));
    if (job.getOrganizationId() == null || !principal.organizationId().equals(job.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Cross-tenant simulation job access is strictly prohibited.");
    }
    return job;
  }

  private SimulationJobEntity requireOwnedPublicJob(String jobId, String ownerKey) {
    String ownerHash = requireAnonymousOwnerHash(ownerKey);
    SimulationJobEntity job =
        jobRepo
            .findById(jobId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Simulation job not found."));
    if (job.getOrganizationId() != null || !ownerHash.equals(job.getAnonymousOwnerHash())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Ownership verification failed for this public simulation job.");
    }
    return job;
  }

  private String requireAnonymousOwnerHash(String ownerKey) {
    if (ownerKey == null || ownerKey.trim().length() < 16) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Valid X-Anonymous-Owner-Key (min 16 chars) is required.");
    }
    return tokenService.sha256Hex(ownerKey.trim());
  }

  private void requirePrincipal(AuthenticatedPrincipal p) {
    if (p == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
    }
  }

  private void requireWritablePrincipal(AuthenticatedPrincipal p) {
    requirePrincipal(p);
    if (p.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role has read-only access and cannot mutate or start simulations.");
    }
  }

  private static String strOr(Object v, String fb) {
    return v == null || String.valueOf(v).isBlank() ? fb : String.valueOf(v).trim();
  }

  private static int toInt(Object v, int fb) {
    if (v instanceof Number n) return n.intValue();
    if (v != null) {
      try {
        return Integer.parseInt(String.valueOf(v).trim());
      } catch (Exception ignored) {
      }
    }
    return fb;
  }

  private static double toDouble(Object v, double fb) {
    if (v instanceof Number n) return n.doubleValue();
    if (v != null) {
      try {
        return Double.parseDouble(String.valueOf(v).trim());
      } catch (Exception ignored) {
      }
    }
    return fb;
  }
}
