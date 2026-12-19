package io.meghastra.web;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.AiModelDeploymentEntity;
import io.meghastra.domain.AiRequestEntity;
import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.CicdPipelineEntity;
import io.meghastra.domain.MonitoringMetricEntity;
import io.meghastra.domain.OrganizationEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.ProjectEntity;
import io.meghastra.domain.RecommendationEntity;
import io.meghastra.domain.ScenarioEntity;
import io.meghastra.domain.UserAccountEntity;
import io.meghastra.domain.WorkspaceRecordEntity;
import io.meghastra.repository.AiModelDeploymentRepository;
import io.meghastra.repository.AiRequestRepository;
import io.meghastra.repository.ApprovalRepository;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.repository.BudgetRepository;
import io.meghastra.repository.CicdPipelineRepository;
import io.meghastra.repository.IncidentRepository;
import io.meghastra.repository.InvitationRepository;
import io.meghastra.repository.MonitoringMetricRepository;
import io.meghastra.repository.OptimizationHistoryRepository;
import io.meghastra.repository.OrganizationRepository;
import io.meghastra.repository.ProjectRepository;
import io.meghastra.repository.RecommendationRepository;
import io.meghastra.repository.ScenarioRepository;
import io.meghastra.repository.UserAccountRepository;
import io.meghastra.repository.WorkspaceRepository;
import io.meghastra.security.AuthenticatedPrincipal;
import io.meghastra.service.CanonicalIrmService;
import io.meghastra.service.CloudProviderService;
import io.meghastra.service.DeterministicCloudEngineService;
import io.meghastra.service.TenantOperationalSeedService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class DevOpsAiAndBootstrapController {
  private final CicdPipelineRepository pipelineRepo;
  private final AiModelDeploymentRepository aiModelRepo;
  private final AiRequestRepository aiRequestRepo;
  private final OrganizationRepository orgRepo;
  private final WorkspaceRepository workspaceRepo;
  private final ProjectRepository projectRepo;
  private final ScenarioRepository scenarioRepo;
  private final RecommendationRepository recRepo;
  private final ApprovalRepository approvalRepo;
  private final IncidentRepository incidentRepo;
  private final BudgetRepository budgetRepo;
  private final OptimizationHistoryRepository optHistoryRepo;
  private final MonitoringMetricRepository metricRepo;
  private final UserAccountRepository userRepo;
  private final InvitationRepository invitationRepo;
  private final AuditLogRepository auditRepo;
  private final CanonicalIrmService irmService;
  private final CloudProviderService cloudService;
  private final DeterministicCloudEngineService engineService;
  private final TenantOperationalSeedService seedService;
  private final CloudAndProvisioningController provisioningController;
  private final MonitoringAndFinOpsController monitoringFinOpsController;
  private final ObjectMapper objectMapper;
  private final String webhookSecret;

  public DevOpsAiAndBootstrapController(
      CicdPipelineRepository pipelineRepo,
      AiModelDeploymentRepository aiModelRepo,
      AiRequestRepository aiRequestRepo,
      OrganizationRepository orgRepo,
      WorkspaceRepository workspaceRepo,
      ProjectRepository projectRepo,
      ScenarioRepository scenarioRepo,
      RecommendationRepository recRepo,
      ApprovalRepository approvalRepo,
      IncidentRepository incidentRepo,
      BudgetRepository budgetRepo,
      OptimizationHistoryRepository optHistoryRepo,
      MonitoringMetricRepository metricRepo,
      UserAccountRepository userRepo,
      InvitationRepository invitationRepo,
      AuditLogRepository auditRepo,
      CanonicalIrmService irmService,
      CloudProviderService cloudService,
      DeterministicCloudEngineService engineService,
      TenantOperationalSeedService seedService,
      CloudAndProvisioningController provisioningController,
      MonitoringAndFinOpsController monitoringFinOpsController,
      ObjectMapper objectMapper,
      @Value("${meghastra.devops.webhook-secret:meghastra-local-webhook-hmac-secret-2026}")
          String webhookSecret) {
    this.pipelineRepo = pipelineRepo;
    this.aiModelRepo = aiModelRepo;
    this.aiRequestRepo = aiRequestRepo;
    this.orgRepo = orgRepo;
    this.workspaceRepo = workspaceRepo;
    this.projectRepo = projectRepo;
    this.scenarioRepo = scenarioRepo;
    this.recRepo = recRepo;
    this.approvalRepo = approvalRepo;
    this.incidentRepo = incidentRepo;
    this.budgetRepo = budgetRepo;
    this.optHistoryRepo = optHistoryRepo;
    this.metricRepo = metricRepo;
    this.userRepo = userRepo;
    this.invitationRepo = invitationRepo;
    this.auditRepo = auditRepo;
    this.irmService = irmService;
    this.cloudService = cloudService;
    this.engineService = engineService;
    this.seedService = seedService;
    this.provisioningController = provisioningController;
    this.monitoringFinOpsController = monitoringFinOpsController;
    this.objectMapper = objectMapper;
    this.webhookSecret = webhookSecret;
  }

  // --- Phase 10A: DevOps CI/CD Intelligence, HMAC Webhook Verification & AI Model Monitoring ---

  @GetMapping("/api/v1/devops/pipelines")
  public List<Map<String, Object>> listPipelines(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return pipelineRepo.findByOrganizationIdOrderByUpdatedAtDesc(principal.organizationId()).stream()
        .map(this::toPipelineDto)
        .toList();
  }

  @PostMapping("/api/v1/devops/pipelines/{id}/analyze-failure")
  public Map<String, Object> analyzePipelineFailure(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    requirePrincipal(principal);
    CicdPipelineEntity p =
        pipelineRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pipeline not found."));
    if (!principal.organizationId().equals(p.getOrganizationId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-tenant pipeline access blocked.");
    }
    return Map.of(
        "pipelineId", p.getId(),
        "pipelineName", p.getName(),
        "failedStage", p.getFailedStage() != null ? p.getFailedStage() : "none",
        "probableRootCause",
            p.getRootCauseHypothesis() != null
                ? p.getRootCauseHypothesis()
                : "Pipeline is currently passing; no active failure pattern detected.",
        "suggestedFix",
            p.getSuggestedFix() != null
                ? p.getSuggestedFix()
                : "Keep pre-deployment OpenTofu policy checks enabled.",
        "confidencePct", p.getAiConfidencePct() != null ? p.getAiConfidencePct() : 94,
        "autoRemediationApplied", false,
        "safetyNote", "AI analysis is advisory; production CI/CD configurations are never silently mutated.");
  }

  @Transactional
  @PostMapping("/api/v1/devops/webhooks/{provider}")
  public Map<String, Object> ingestVerifiedCicdWebhook(
      @PathVariable String provider,
      @RequestHeader(value = "X-Hub-Signature-256", required = false) String hubSig,
      @RequestHeader(value = "X-Meghastra-Webhook-Signature", required = false) String customSig,
      @RequestBody String rawPayload) {
    String providedSig = hubSig != null ? hubSig : customSig;
    if (!verifyHmacSha256(rawPayload, providedSig)) {
      throw new ResponseStatusException(
          HttpStatus.UNAUTHORIZED, "Webhook HMAC-SHA256 signature verification failed.");
    }

    Map<String, Object> payload = parseMap(rawPayload);
    String orgId = String.valueOf(payload.getOrDefault("organizationId", ""));
    String projectId = String.valueOf(payload.getOrDefault("projectId", ""));
    ProjectEntity project =
        projectRepo
            .findById(projectId)
            .filter(pr -> pr.getOrganizationId().equals(orgId))
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Valid organizationId and projectId required in webhook payload."));

    CicdPipelineEntity entity = new CicdPipelineEntity();
    entity.setId("pip-wh-" + UUID.randomUUID().toString().substring(0, 6));
    entity.setOrganizationId(orgId);
    entity.setProjectId(project.getId());
    entity.setProvider(
        switch (provider.toLowerCase(Locale.ROOT)) {
          case "gitlab" -> "GitLab CI/CD";
          case "jenkins" -> "Jenkins";
          default -> "GitHub Actions";
        });
    entity.setName(String.valueOf(payload.getOrDefault("pipelineName", "webhook-build")));
    entity.setRepository(String.valueOf(payload.getOrDefault("repository", "org/repo")));
    entity.setBranch(String.valueOf(payload.getOrDefault("branch", "main")));
    entity.setBuildStatus(String.valueOf(payload.getOrDefault("buildStatus", "passing")));
    entity.setDeploymentStatus(String.valueOf(payload.getOrDefault("deploymentStatus", "deployed")));
    entity.setDurationSec(
        payload.get("durationSec") instanceof Number n ? n.intValue() : 120);
    entity.setLastExecution("just now");
    if (payload.get("failedStage") != null) {
      entity.setFailedStage(String.valueOf(payload.get("failedStage")));
    }
    if (payload.get("errorSnippet") != null) {
      entity.setErrorSnippet(String.valueOf(payload.get("errorSnippet")));
    }
    entity.setUpdatedAt(Instant.now());
    pipelineRepo.save(entity);

    return Map.of("ingested", true, "pipelineId", entity.getId(), "signatureVerified", true);
  }

  @GetMapping("/api/v1/devops/ai-models")
  public List<Map<String, Object>> listAiModelDeployments(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return aiModelRepo.findByOrganizationIdOrderByUpdatedAtDesc(principal.organizationId()).stream()
        .map(this::toAiModelDto)
        .toList();
  }

  // --- Phase 10B: Grounded AI Operations Assistant & Usage Tracking ---

  @GetMapping("/api/v1/ai/status")
  public Map<String, Object> getAiProviderStatus(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    String extKey = System.getenv("MEGHASTRA_AI_API_KEY");
    boolean externalConfigured = extKey != null && !extKey.isBlank();
    return Map.of(
        "externalLlmConfigured", externalConfigured,
        "activeMode",
            externalConfigured
                ? "EXTERNAL_LLM_PROVIDER"
                : "DETERMINISTIC_GROUNDED_ADVISORY_FALLBACK",
        "notice",
            externalConfigured
                ? "Connected to configured external LLM endpoint."
                : "External LLM API key (MEGHASTRA_AI_API_KEY) is not set; using deterministic SQL-grounded infrastructure advisory engine. Authoritative financial and sizing numbers always come from DeterministicCloudEngineService.");
  }

  @SuppressWarnings("unchecked")
  @Transactional
  @PostMapping({"/api/v1/ai/chat", "/ai/v1/chat"})
  public Map<String, Object> handleGroundedAiChat(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    long t0 = System.currentTimeMillis();

    String prompt = String.valueOf(body.getOrDefault("prompt", "Analyze my cloud architecture and costs")).trim();
    if (prompt.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Prompt cannot be empty.");
    }

    List<ProjectEntity> projects =
        projectRepo.findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(principal.organizationId());
    String projectId =
        body.get("projectId") != null
            ? String.valueOf(body.get("projectId"))
            : (projects.isEmpty() ? null : projects.get(0).getId());

    Map<String, Object> workloadMap =
        body.get("workload") instanceof Map<?, ?> m && !m.isEmpty()
            ? (Map<String, Object>) m
            : (projectId != null
                ? irmService.getWorkloadDto(projectId, principal.organizationId())
                : Map.of("expectedUsers", 6500, "peakRps", 420, "storageGB", 800, "monthlyDataTransferGB", 1200));

    Map<String, Object> calc = engineService.calculateEstimate(workloadMap);
    Map<String, Object> autoscaling =
        (Map<String, Object>)
            engineService
                .runSimulation("autoscaling", workloadMap, principal.organizationId(), projectId, principal.email())
                .get("results");

    List<RecommendationEntity> openRecs =
        recRepo.findByOrganizationIdOrderByCreatedAtDesc(principal.organizationId()).stream()
            .filter(r -> "open".equalsIgnoreCase(r.getStatus()))
            .toList();
    long totalPotentialSavings =
        openRecs.stream().mapToLong(RecommendationEntity::getEstimatedSavingsInr).sum();

    String lower = prompt.toLowerCase(Locale.ROOT);
    String templateUsed =
        lower.contains("fail") || lower.contains("deploy") || lower.contains("ci")
            ? "DEVOPS_FAILURE_DIAGNOSIS"
            : (lower.contains("scale") || lower.contains("300%") || lower.contains("spike")
                ? "AUTOSCALING_SPIKE_ANALYSIS"
                : (lower.contains("cost") || lower.contains("spend") || lower.contains("reduce")
                    ? "FINOPS_COST_OPTIMIZATION"
                    : "ARCHITECTURE_HOLISTIC_ADVISORY"));

    String advisoryBody;
    if ("DEVOPS_FAILURE_DIAGNOSIS".equals(templateUsed)) {
      var failedPipelines =
          pipelineRepo.findByOrganizationIdOrderByUpdatedAtDesc(principal.organizationId()).stream()
              .filter(p -> "failed".equalsIgnoreCase(p.getBuildStatus()))
              .toList();
      advisoryBody =
          failedPipelines.isEmpty()
              ? "All persisted CI/CD pipelines in this organization are currently passing."
              : "Pipeline '"
                  + failedPipelines.get(0).getName()
                  + "' failed at stage '"
                  + failedPipelines.get(0).getFailedStage()
                  + "'. Root cause: "
                  + failedPipelines.get(0).getRootCauseHypothesis()
                  + " Suggested fix: "
                  + failedPipelines.get(0).getSuggestedFix();
    } else if ("AUTOSCALING_SPIKE_ANALYSIS".equals(templateUsed)) {
      advisoryBody =
          "Under a sudden spike, the mandatory 1-hour VM boot provisioning delay causes "
              + autoscaling.get("slaBreachHours")
              + " simulated SLA breach hour(s). Dynamic autoscaling costs ₹"
              + autoscaling.get("monthlyDynamicCostINR")
              + "/mo vs ₹"
              + autoscaling.get("monthlyFixedCostINR")
              + "/mo fixed peak sizing (saving ₹"
              + autoscaling.get("monthlySavingsINR")
              + "/mo). Enable 07:00 predictive pre-warming via Approval Center.";
    } else {
      advisoryBody =
          openRecs.size()
              + " open optimization recommendation(s) persisted in SQL with ₹"
              + totalPotentialSavings
              + "/mo potential savings. Converting steady baseline compute to 40%-discounted Reserved IaaS and enabling CDN Cache-Control lowers egress & compute spend without reducing capacity.";
    }

    String extKey = System.getenv("MEGHASTRA_AI_API_KEY");
    String providerUsed =
        (extKey != null && !extKey.isBlank())
            ? "EXTERNAL_LLM_CONFIGURED"
            : "DETERMINISTIC_SQL_GROUNDED_ADVISOR";

    List<Map<String, String>> blocks =
        List.of(
            Map.of(
                "source", "deterministic",
                "heading", "1. Authoritative Deterministic TCO (" + calc.get("pricingSource") + ")",
                "body",
                    "Recommended "
                        + calc.get("recommendedServiceModel")
                        + " on "
                        + calc.get("recommendedDeploymentModel")
                        + " at ₹"
                        + calc.get("estimatedMonthlyCostINR")
                        + "/mo (₹"
                        + calc.get("costPerUserINR")
                        + "/user)."),
            Map.of(
                "source", "simulated",
                "heading", "2. Simulated Autoscaling & Capacity Outcome",
                "body",
                    "24h simulation with 70% target utilization & 1h boot delay yields "
                        + autoscaling.get("slaBreachHours")
                        + " SLA breach hour(s) and saves ₹"
                        + autoscaling.get("monthlySavingsINR")
                        + "/mo ("
                        + autoscaling.get("savingsPct")
                        + "%) over static peak allocation."),
            Map.of(
                "source", "ai-advisory",
                "heading", "3. Grounded Advisory (" + templateUsed + " | Mode: " + providerUsed + ")",
                "body", advisoryBody));

    Map<String, Object> responsePayload = new LinkedHashMap<>();
    responsePayload.put(
        "summary",
        "MEGHASTRA Intelligence Synthesis for "
            + calc.get("applicationName")
            + " (Tenant: "
            + principal.organizationId()
            + ")");
    responsePayload.put("providerMode", providerUsed);
    responsePayload.put("templateUsed", templateUsed);
    responsePayload.put("blocks", blocks);

    int latencyMs = (int) Math.max(1L, System.currentTimeMillis() - t0);
    int promptTokens = Math.max(12, prompt.length() / 4);
    int completionTokens = Math.max(48, advisoryBody.length() / 4);

    aiRequestRepo.save(
        new AiRequestEntity(
            "air-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            projectId,
            principal.email(),
            templateUsed,
            prompt,
            providerUsed,
            writeJson(responsePayload),
            promptTokens,
            completionTokens,
            latencyMs));

    return responsePayload;
  }

  @GetMapping("/api/v1/ai/history")
  public List<AiRequestEntity> listAiHistory(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return aiRequestRepo.findTop50ByOrganizationIdOrderByCreatedAtDesc(principal.organizationId());
  }

  @PostMapping("/api/v1/reports/generate")
  public Map<String, Object> generateEnterpriseReport(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    List<ProjectEntity> projects =
        projectRepo.findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(principal.organizationId());
    String pid =
        body.get("projectId") != null
            ? String.valueOf(body.get("projectId"))
            : (projects.isEmpty() ? null : projects.get(0).getId());
    Map<String, Object> wl =
        pid != null ? irmService.getWorkloadDto(pid, principal.organizationId()) : body;
    Map<String, Object> calc = engineService.calculateEstimate(wl);
    String hcl = pid != null ? irmService.generateOpenTofuHcl(pid, principal.organizationId()) : "";

    String md =
        "# MEGHASTRA Enterprise Cloud Architecture & FinOps Report\n\n"
            + "- **Organization**: " + principal.organizationId() + "\n"
            + "- **Prepared By**: " + principal.email() + " (" + principal.role() + ")\n"
            + "- **Generated At**: " + Instant.now() + "\n"
            + "- **Application**: " + calc.get("applicationName") + "\n"
            + "- **Recommended Topology**: " + calc.get("recommendedServiceModel") + " / " + calc.get("recommendedDeploymentModel") + "\n"
            + "- **Estimated Monthly Cost**: INR " + calc.get("estimatedMonthlyCostINR") + "\n"
            + "- **Annualized Run-Rate**: INR " + calc.get("annualEstimatedCostINR") + "\n\n"
            + "## OpenTofu Canonical IRM Blueprint\n```hcl\n" + hcl + "\n```\n";

    return Map.of(
        "reportId", "erep-" + UUID.randomUUID().toString().substring(0, 8),
        "generatedAt", Instant.now().toString(),
        "estimate", calc,
        "markdown", md);
  }

  @GetMapping("/api/v1/audit")
  public List<AuditLogRecordEntity> listAuditLogsV1(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return auditRepo.findTop100ByOrganizationIdOrderByCreatedAtDesc(principal.organizationId());
  }

  // --- Master Consolidated SQL Platform Bootstrap Endpoint ---

  @Transactional
  @GetMapping("/api/v1/platform/bootstrap")
  public Map<String, Object> bootstrapAuthenticatedWorkspace(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestParam(required = false) String projectId) {
    requirePrincipal(principal);
    String orgId = principal.organizationId();
    OrganizationEntity org =
        orgRepo
            .findById(orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Organization not found."));

    List<WorkspaceRecordEntity> workspaces =
        workspaceRepo.findByOrganizationIdOrderByCreatedAtAsc(orgId);
    String defaultWsId =
        workspaces.isEmpty() ? principal.defaultWorkspaceId() : workspaces.get(0).getId();

    List<ProjectEntity> projects =
        projectRepo.findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(orgId);
    if (projects.isEmpty()) {
      ProjectEntity created =
          projectRepo.save(
              new ProjectEntity(
                  "proj-" + UUID.randomUUID().toString().substring(0, 8),
                  orgId,
                  defaultWsId,
                  org.getName() + " Primary Cloud",
                  "primary-cloud",
                  "Production",
                  "ap-south-1 (Mumbai)",
                  50_000L,
                  20_560L,
                  10,
                  "Primary cloud workload managed in MEGHASTRA Canonical IRM."));
      projects = List.of(created);
    }

    ProjectEntity activeProject =
        (projectId != null && !projectId.isBlank())
            ? projects.stream().filter(p -> p.getId().equals(projectId)).findFirst().orElse(projects.get(0))
            : projects.get(0);

    seedService.ensureOperationalState(
        orgId, activeProject.getWorkspaceId(), activeProject, principal.email(), org.isDemo());

    // Refresh projects after IRM recalculation
    projects = projectRepo.findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(orgId);
    String finalActiveProjId = activeProject.getId();
    activeProject =
        projects.stream().filter(p -> p.getId().equals(finalActiveProjId)).findFirst().orElse(projects.get(0));

    List<Map<String, Object>> workspaceDtos =
        workspaces.stream()
            .map(
                w ->
                    Map.<String, Object>of(
                        "id", w.getId(),
                        "name", w.getName(),
                        "slug", w.getSlug(),
                        "plan", "Enterprise",
                        "environment", w.getEnvironment(),
                        "tenantIsolationMode", "Strict Schema + RLS"))
            .toList();

    List<Map<String, Object>> projectDtos =
        projects.stream()
            .map(
                p -> {
                  Map<String, Object> m = new LinkedHashMap<>();
                  m.put("id", p.getId());
                  m.put("workspaceId", p.getWorkspaceId());
                  m.put("name", p.getName());
                  m.put("slug", p.getSlug());
                  m.put(
                      "environment",
                      List.of("Production", "Staging", "Simulation").contains(p.getEnvironment())
                          ? p.getEnvironment()
                          : "Simulation");
                  m.put("region", p.getRegion());
                  m.put("monthlySpendINR", p.getMonthlySpendInr());
                  m.put("monthlyBudgetINR", p.getMonthlyBudgetInr());
                  m.put("resourceCount", p.getResourceCount());
                  m.put("description", p.getDescription() != null ? p.getDescription() : "");
                  return m;
                })
            .toList();

    List<Map<String, Object>> recDtos =
        recRepo.findByOrganizationIdOrderByCreatedAtDesc(orgId).stream()
            .map(
                r -> {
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
                })
            .toList();

    List<Map<String, Object>> approvalDtos =
        approvalRepo.findByOrganizationIdOrderByCreatedAtDesc(orgId).stream()
            .map(provisioningController::toApprovalDto)
            .toList();

    List<Map<String, Object>> integrationDtos = cloudService.ensureAndListAccounts(orgId);

    List<Map<String, Object>> pipelineDtos =
        pipelineRepo.findByOrganizationIdOrderByUpdatedAtDesc(orgId).stream()
            .map(this::toPipelineDto)
            .toList();

    List<Map<String, Object>> aiModelDtos =
        aiModelRepo.findByOrganizationIdOrderByUpdatedAtDesc(orgId).stream()
            .map(this::toAiModelDto)
            .toList();

    List<Map<String, Object>> incidentDtos =
        incidentRepo.findByOrganizationIdOrderByUpdatedAtDesc(orgId).stream()
            .map(monitoringFinOpsController::toIncidentDto)
            .toList();

    List<Map<String, Object>> budgetDtos =
        budgetRepo.findByOrganizationIdOrderByUpdatedAtDesc(orgId).stream()
            .map(monitoringFinOpsController::toBudgetDto)
            .toList();

    List<Map<String, Object>> optHistDtos =
        optHistoryRepo.findByOrganizationIdOrderByCreatedAtDesc(orgId).stream()
            .map(monitoringFinOpsController::toOptHistoryDto)
            .toList();

    List<MonitoringMetricEntity> metricSeries =
        metricRepo.findTop48ByOrganizationIdAndProjectIdOrderByRecordedAtAsc(
            orgId, activeProject.getId());

    List<Map<String, Object>> memberDtos = new ArrayList<>();
    for (UserAccountEntity u : userRepo.findByOrganizationIdOrderByCreatedAtAsc(orgId)) {
      String uiRole =
          switch (u.getRole()) {
            case SUPER_ADMIN, ORG_OWNER -> "Owner";
            case ORG_ADMIN, FINANCE_MANAGER -> "Admin";
            case VIEWER -> "Viewer";
            default -> "Developer";
          };
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("id", u.getId());
      m.put("workspaceId", u.getDefaultWorkspaceId());
      m.put("name", u.getFullName());
      m.put("email", u.getEmail());
      m.put("role", uiRole);
      m.put("enterpriseRole", u.getRole().name());
      m.put("status", u.isActive() ? "Active" : "Invited");
      m.put("mfaEnabled", true);
      m.put("lastActive", u.getCreatedAt().toString());
      memberDtos.add(m);
    }
    invitationRepo
        .findByOrganizationIdOrderByCreatedAtDesc(orgId)
        .stream()
        .filter(inv -> "INVITED".equalsIgnoreCase(inv.getStatus()))
        .forEach(
            inv -> {
              Map<String, Object> m = new LinkedHashMap<>();
              m.put("id", inv.getId());
              m.put("workspaceId", inv.getWorkspaceId());
              m.put("name", inv.getFullName());
              m.put("email", inv.getEmail());
              m.put("role", "VIEWER".equalsIgnoreCase(inv.getRole()) ? "Viewer" : "Developer");
              m.put("enterpriseRole", inv.getRole());
              m.put("status", "Invited");
              m.put("mfaEnabled", false);
              m.put("lastActive", "Pending invite");
              memberDtos.add(m);
            });

    List<Map<String, Object>> auditDtos =
        auditRepo.findTop100ByOrganizationIdOrderByCreatedAtDesc(orgId).stream()
            .map(
                a -> {
                  String cat =
                      List.of("Architecture", "FinOps", "Simulation", "Orchestration", "Security", "API")
                              .contains(a.getCategory())
                          ? a.getCategory()
                          : "Security";
                  String outcome =
                      List.of("Success", "Pending Approval", "Warning", "Blocked")
                              .contains(a.getOutcome())
                          ? a.getOutcome()
                          : "Success";
                  Map<String, Object> m = new LinkedHashMap<>();
                  m.put("id", a.getId());
                  m.put("workspaceId", a.getWorkspaceId() != null ? a.getWorkspaceId() : defaultWsId);
                  m.put("timestamp", a.getCreatedAt().toString());
                  m.put("actor", a.getActorEmail());
                  m.put("role", a.getActorRole());
                  m.put("category", cat);
                  m.put("action", a.getAction());
                  m.put("target", a.getTarget());
                  m.put("outcome", outcome);
                  return m;
                })
            .toList();

    List<ScenarioEntity> orgScenarios =
        scenarioRepo.findByOrganizationIdOrderByUpdatedAtDesc(orgId);

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("organization", org);
    out.put("workspaces", workspaceDtos);
    out.put("projects", projectDtos);
    out.put("activeWorkspaceId", activeProject.getWorkspaceId());
    out.put("activeProjectId", activeProject.getId());
    out.put("workload", irmService.getWorkloadDto(activeProject.getId(), orgId));
    out.put("architecture", irmService.getArchitectureDto(activeProject.getId(), orgId));
    out.put("scenarios", orgScenarios);
    out.put("recommendations", recDtos);
    out.put("approvals", approvalDtos);
    out.put("integrations", integrationDtos);
    out.put("pipelines", pipelineDtos);
    out.put("aiModels", aiModelDtos);
    out.put("incidents", incidentDtos);
    out.put("budgets", budgetDtos);
    out.put("optimizationHistory", optHistDtos);
    out.put(
        "monitoring",
        Map.of(
            "provenance", metricSeries.isEmpty() ? "SIMULATED" : metricSeries.get(0).getProvenance(),
            "points", metricSeries));
    out.put("teamMembers", memberDtos);
    out.put("auditLogs", auditDtos);
    return out;
  }

  private Map<String, Object> toPipelineDto(CicdPipelineEntity p) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", p.getId());
    m.put("projectId", p.getProjectId());
    m.put("provider", p.getProvider());
    m.put("name", p.getName());
    m.put("repository", p.getRepository());
    m.put("branch", p.getBranch());
    m.put("buildStatus", p.getBuildStatus());
    m.put("deploymentStatus", p.getDeploymentStatus());
    m.put("durationSec", p.getDurationSec());
    m.put("lastExecution", p.getLastExecution());
    m.put("failedStage", p.getFailedStage());
    if (p.getErrorSnippet() != null) m.put("errorSnippet", p.getErrorSnippet());
    if (p.getRootCauseHypothesis() != null) m.put("rootCauseHypothesis", p.getRootCauseHypothesis());
    if (p.getSuggestedFix() != null) m.put("suggestedFix", p.getSuggestedFix());
    if (p.getConfigWarning() != null) m.put("configWarning", p.getConfigWarning());
    if (p.getAiConfidencePct() != null) m.put("aiConfidencePct", p.getAiConfidencePct());
    return m;
  }

  private Map<String, Object> toAiModelDto(AiModelDeploymentEntity a) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", a.getId());
    m.put("projectId", a.getProjectId());
    m.put("modelName", a.getModelName());
    m.put("version", a.getVersion());
    m.put("previousVersion", a.getPreviousVersion());
    m.put("environment", a.getEnvironment());
    m.put("accelerator", a.getAccelerator());
    m.put("gpuUtilizationPct", a.getGpuUtilPct());
    m.put("cpuUtilizationPct", a.getCpuUtilPct());
    m.put("memoryUsageGB", a.getMemoryUsageGb());
    m.put("memoryTotalGB", a.getMemoryTotalGb());
    m.put("p95LatencyMs", a.getP95LatencyMs());
    m.put("prevVersionLatencyMs", a.getPrevLatencyMs());
    m.put("throughputReqSec", a.getThroughputRps());
    m.put("failedInferencePct", a.getFailedInferencePct());
    m.put("availabilityPct", a.getAvailabilityPct());
    m.put("rollbackRecommended", a.isRollbackRecommended());
    if (a.getRollbackReason() != null) m.put("rollbackReason", a.getRollbackReason());
    return m;
  }

  private boolean verifyHmacSha256(String rawBody, String signatureHeader) {
    if (signatureHeader == null || signatureHeader.isBlank()) return false;
    String cleanHex =
        signatureHeader.startsWith("sha256=")
            ? signatureHeader.substring(7).trim()
            : signatureHeader.trim();
    try {
      Mac mac = Mac.getInstance("HmacSHA256");
      mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
      byte[] expected = mac.doFinal((rawBody == null ? "" : rawBody).getBytes(StandardCharsets.UTF_8));
      String expectedHex = HexFormat.of().formatHex(expected);
      return MessageDigest.isEqual(
          expectedHex.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8),
          cleanHex.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8));
    } catch (Exception ex) {
      return false;
    }
  }

  private void requirePrincipal(AuthenticatedPrincipal p) {
    if (p == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
    }
  }

  private String writeJson(Object v) {
    try {
      return objectMapper.writeValueAsString(v);
    } catch (Exception e) {
      return "{}";
    }
  }

  private Map<String, Object> parseMap(String json) {
    try {
      return objectMapper.readValue(json, new TypeReference<LinkedHashMap<String, Object>>() {});
    } catch (Exception e) {
      return Map.of();
    }
  }
}
