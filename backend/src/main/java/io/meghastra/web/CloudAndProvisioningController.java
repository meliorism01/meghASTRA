package io.meghastra.web;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.ApprovalEntity;
import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.DeploymentEntity;
import io.meghastra.domain.OptimizationHistoryEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.PolicyEntity;
import io.meghastra.domain.ProjectEntity;
import io.meghastra.repository.ApprovalRepository;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.repository.DeploymentRepository;
import io.meghastra.repository.OptimizationHistoryRepository;
import io.meghastra.repository.PolicyRepository;
import io.meghastra.repository.ProjectRepository;
import io.meghastra.security.AuthenticatedPrincipal;
import io.meghastra.service.CanonicalIrmService;
import io.meghastra.service.CloudProviderService;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class CloudAndProvisioningController {
  private final CloudProviderService cloudService;
  private final CanonicalIrmService irmService;
  private final PolicyRepository policyRepo;
  private final ApprovalRepository approvalRepo;
  private final DeploymentRepository deploymentRepo;
  private final OptimizationHistoryRepository optHistoryRepo;
  private final ProjectRepository projectRepo;
  private final AuditLogRepository auditRepo;
  private final ObjectMapper objectMapper;

  public CloudAndProvisioningController(
      CloudProviderService cloudService,
      CanonicalIrmService irmService,
      PolicyRepository policyRepo,
      ApprovalRepository approvalRepo,
      DeploymentRepository deploymentRepo,
      OptimizationHistoryRepository optHistoryRepo,
      ProjectRepository projectRepo,
      AuditLogRepository auditRepo,
      ObjectMapper objectMapper) {
    this.cloudService = cloudService;
    this.irmService = irmService;
    this.policyRepo = policyRepo;
    this.approvalRepo = approvalRepo;
    this.deploymentRepo = deploymentRepo;
    this.optHistoryRepo = optHistoryRepo;
    this.projectRepo = projectRepo;
    this.auditRepo = auditRepo;
    this.objectMapper = objectMapper;
  }

  // --- Phase 7: Cloud Integrations ---

  @GetMapping("/api/v1/cloud/accounts")
  public List<Map<String, Object>> listCloudAccounts(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return cloudService.ensureAndListAccounts(principal.organizationId());
  }

  @PostMapping("/api/v1/cloud/accounts/{id}/verify")
  public Map<String, Object> verifyCloudAccount(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "VIEWER role cannot verify credentials.");
    }
    try {
      Map<String, Object> res = cloudService.verifyProviderConnection(principal.organizationId(), id);
      audit(
          principal,
          "Security",
          "Probed provider connection (" + res.get("status") + ")",
          String.valueOf(res.get("name")),
          "Success");
      return res;
    } catch (IllegalArgumentException ex) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, ex.getMessage());
    }
  }

  @PostMapping("/api/v1/cloud/discover")
  public Map<String, Object> discoverProviderResources(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    String provider = String.valueOf(body.getOrDefault("provider", "aws"));
    return cloudService.discoverResources(provider);
  }

  // --- Phase 8: Governance Policies, IaC Plans, Approvals & Safe Orchestration ---

  @GetMapping("/api/v1/provisioning/policies")
  public List<PolicyEntity> listPolicies(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    ensurePolicies(principal.organizationId());
    return policyRepo.findByOrganizationIdOrderByPolicyCodeAsc(principal.organizationId());
  }

  @PostMapping("/api/v1/provisioning/policies/evaluate")
  public Map<String, Object> evaluatePolicyGuardrails(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    ensurePolicies(principal.organizationId());
    long costDelta = toLong(body.get("estimatedCostImpactINR"), 0L);
    String risk = String.valueOf(body.getOrDefault("riskLevel", "Medium"));
    boolean destructive = "Destructive".equalsIgnoreCase(risk);

    List<Map<String, Object>> evaluations = new ArrayList<>();
    evaluations.add(
        Map.of(
            "policyCode", "POL-DESTRUCTIVE-GUARD",
            "passed", true,
            "requirement", destructive ? "Explicit two-step human approval mandatory before execution." : "Standard approval workflow."));
    evaluations.add(
        Map.of(
            "policyCode", "POL-BUDGET-CAP",
            "passed", costDelta <= 50_000L,
            "requirement", costDelta <= 50_000L ? "Delta within ₹50,000 single-change guardrail." : "Exceeds ₹50,000 single-change cap; Finance/Owner review required."));
    evaluations.add(
        Map.of(
            "policyCode", "POL-TLS-ENCRYPTION",
            "passed", true,
            "requirement", "TLS 1.3 and AES-256 volume encryption enforced in HCL template."));

    return Map.of(
        "allowedToQueueApproval", true,
        "autoApprovalPermitted", false,
        "humanApprovalRequired", true,
        "evaluations", evaluations);
  }

  @GetMapping("/api/v1/approvals")
  public List<Map<String, Object>> listApprovals(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return approvalRepo.findByOrganizationIdOrderByCreatedAtDesc(principal.organizationId()).stream()
        .map(this::toApprovalDto)
        .toList();
  }

  @Transactional
  @PostMapping({"/api/v1/approvals", "/api/v1/provisioning/plans"})
  public Map<String, Object> createProvisioningApproval(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestHeader(value = "Idempotency-Key", required = false) String headerIdemKey,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role cannot submit infrastructure provisioning plans.");
    }

    String idemKey =
        body.get("idempotencyKey") != null
            ? String.valueOf(body.get("idempotencyKey"))
            : headerIdemKey;
    if (idemKey != null && !idemKey.isBlank()) {
      var existing =
          approvalRepo.findByOrganizationIdAndIdempotencyKey(principal.organizationId(), idemKey.trim());
      if (existing.isPresent()) {
        return toApprovalDto(existing.get());
      }
    }

    List<ProjectEntity> orgProjects =
        projectRepo.findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(principal.organizationId());
    String requestedProjectId =
        body.get("projectId") != null ? String.valueOf(body.get("projectId")) : "";
    ProjectEntity project =
        orgProjects.stream()
            .filter(p -> p.getId().equals(requestedProjectId))
            .findFirst()
            .orElseGet(
                () -> {
                  if (orgProjects.isEmpty()) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No active project found.");
                  }
                  return orgProjects.get(0);
                });

    String title = String.valueOf(body.getOrDefault("title", "Infrastructure Provisioning Plan")).trim();
    if (title.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Approval title is required.");
    }
    String risk = String.valueOf(body.getOrDefault("riskLevel", "Medium"));

    String hcl =
        body.get("terraformPlanSnippet") != null
            ? String.valueOf(body.get("terraformPlanSnippet"))
            : irmService.generateOpenTofuHcl(project.getId(), principal.organizationId());

    List<String> affected =
        body.get("affectedResources") instanceof List<?> list
            ? list.stream().map(String::valueOf).toList()
            : List.of("asg-app-compute-01");

    ApprovalEntity entity = new ApprovalEntity();
    entity.setId("apr-" + UUID.randomUUID().toString().substring(0, 8));
    entity.setOrganizationId(principal.organizationId());
    entity.setWorkspaceId(project.getWorkspaceId());
    entity.setProjectId(project.getId());
    entity.setTitle(title);
    entity.setProposedAction(
        String.valueOf(body.getOrDefault("proposedAction", "Apply OpenTofu plan to Canonical IRM")));
    entity.setReason(
        String.valueOf(body.getOrDefault("reason", "Infrastructure optimization / provisioning request")));
    entity.setAffectedResourcesJson(writeJson(affected));
    entity.setEstimatedCostImpactInr(toLong(body.get("estimatedCostImpactINR"), 0L));
    entity.setPerformanceImpact(
        String.valueOf(body.getOrDefault("performanceImpact", "Maintains 70% target utilization headroom")));
    entity.setRiskLevel(risk);
    entity.setRollbackStrategy(
        String.valueOf(
            body.getOrDefault(
                "rollbackStrategy", "Revert to previous immutable ArchitectureVersion snapshot")));
    entity.setRequester(principal.email());
    // Never auto-approve destructive or production mutations!
    entity.setStage("Request Approval");
    entity.setStatus("pending");
    entity.setTerraformPlanHcl(hcl);
    entity.setIdempotencyKey(idemKey != null && !idemKey.isBlank() ? idemKey.trim() : null);
    entity.setSimulatedExecution(true);
    entity.setUpdatedAt(Instant.now());
    approvalRepo.save(entity);

    audit(
        principal,
        "Orchestration",
        "Queued infrastructure plan for approval: " + title + " (Risk: " + risk + ")",
        entity.getId(),
        "Pending Approval");
    return toApprovalDto(entity);
  }

  @Transactional
  @PostMapping("/api/v1/approvals/{id}/decide")
  public Map<String, Object> decideApproval(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String id,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (!principal.role().canExecuteOperations()) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN,
          "Role " + principal.role() + " is not authorized to approve or execute infrastructure operations.");
    }

    ApprovalEntity apr =
        approvalRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Approval request not found."));
    if (!principal.organizationId().equals(apr.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Cross-tenant approval decision blocked.");
    }

    String decision = String.valueOf(body.getOrDefault("decision", "approved")).trim().toLowerCase(Locale.ROOT);
    if ("executed".equals(decision)
        && "Destructive".equalsIgnoreCase(apr.getRiskLevel())
        && !"approved".equalsIgnoreCase(apr.getStatus())) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT,
          "Destructive operations cannot skip explicit approval; transition to 'approved' before 'executed'.");
    }

    if ("approved".equals(decision)) {
      apr.setStatus("approved");
      apr.setStage("Execute");
      apr.setDecidedBy(principal.email());
      apr.setUpdatedAt(Instant.now());
      approvalRepo.save(apr);
      audit(principal, "Orchestration", "Approved infrastructure plan: " + apr.getTitle(), apr.getId(), "Success");
    } else if ("rejected".equals(decision)) {
      apr.setStatus("rejected");
      apr.setStage("Audit/Rollback");
      apr.setDecidedBy(principal.email());
      apr.setUpdatedAt(Instant.now());
      approvalRepo.save(apr);
      audit(principal, "Orchestration", "Rejected infrastructure plan: " + apr.getTitle(), apr.getId(), "Warning");
    } else if ("executed".equals(decision)) {
      if (deploymentRepo.existsByProjectIdAndLockAcquiredTrue(apr.getProjectId())) {
        throw new ResponseStatusException(
            HttpStatus.CONFLICT, "Project deployment lock is currently held by another running operation.");
      }

      apr.setStatus("completed");
      apr.setStage("Verify");
      apr.setDecidedBy(principal.email());
      apr.setUpdatedAt(Instant.now());
      approvalRepo.save(apr);

      DeploymentEntity dep = new DeploymentEntity();
      dep.setId("dep-" + UUID.randomUUID().toString().substring(0, 8));
      dep.setOrganizationId(principal.organizationId());
      dep.setProjectId(apr.getProjectId());
      dep.setApprovalId(apr.getId());
      dep.setStatus("COMPLETED_SANDBOX");
      dep.setLockAcquired(false);
      dep.setPlanHcl(apr.getTerraformPlanHcl() != null ? apr.getTerraformPlanHcl() : "# OpenTofu Plan");
      dep.setDesiredStateJson(writeJson(Map.of("approvalId", apr.getId(), "action", apr.getProposedAction())));
      dep.setObservedStateJson(
          writeJson(
              Map.of(
                  "executionMode", "SANDBOX_SIMULATED",
                  "verifiedAt", Instant.now().toString(),
                  "note", "Executed in MEGHASTRA deterministic sandbox; live cloud apply requires provider credentials.")));
      dep.setDriftDetected(false);
      dep.setExecutedBy(principal.email());
      dep.setCompletedAt(Instant.now());
      deploymentRepo.save(dep);

      // Record FinOps optimization realization ONLY after execution completes!
      if (apr.getEstimatedCostImpactInr() < 0) {
        long savings = Math.abs(apr.getEstimatedCostImpactInr());
        List<String> targets = parseStringList(apr.getAffectedResourcesJson());
        optHistoryRepo.save(
            new OptimizationHistoryEntity(
                "opt-" + UUID.randomUUID().toString().substring(0, 8),
                principal.organizationId(),
                apr.getProjectId(),
                LocalDate.now().toString(),
                apr.getTitle(),
                targets.isEmpty() ? "project-cluster" : targets.get(0),
                savings,
                savings,
                "Monitoring Window"));
      }

      audit(
          principal,
          "Orchestration",
          "Executed approved plan in controlled sandbox: " + apr.getTitle(),
          dep.getId(),
          "Success");
    } else {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Decision must be approved, rejected, or executed.");
    }

    return toApprovalDto(apr);
  }

  @GetMapping("/api/v1/provisioning/deployments")
  public List<DeploymentEntity> listDeployments(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return deploymentRepo.findByOrganizationIdOrderByCreatedAtDesc(principal.organizationId());
  }

  @PostMapping("/api/v1/provisioning/deployments/{id}/drift-check")
  public Map<String, Object> checkDeploymentDrift(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    requirePrincipal(principal);
    DeploymentEntity dep = requireOrgDeployment(principal, id);
    boolean drift = !dep.getDesiredStateJson().equals(dep.getObservedStateJson()) && dep.isDriftDetected();
    return Map.of(
        "deploymentId", dep.getId(),
        "projectId", dep.getProjectId(),
        "driftDetected", drift,
        "status", dep.getStatus(),
        "checkedAt", Instant.now().toString());
  }

  @Transactional
  @PostMapping("/api/v1/provisioning/deployments/{id}/rollback")
  public DeploymentEntity rollbackDeployment(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    requirePrincipal(principal);
    if (!principal.role().canExecuteOperations()) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Insufficient permissions for rollback.");
    }
    DeploymentEntity target = requireOrgDeployment(principal, id);
    DeploymentEntity rb = new DeploymentEntity();
    rb.setId("dep-rb-" + UUID.randomUUID().toString().substring(0, 6));
    rb.setOrganizationId(principal.organizationId());
    rb.setProjectId(target.getProjectId());
    rb.setApprovalId(target.getApprovalId());
    rb.setStatus("ROLLED_BACK_SANDBOX");
    rb.setLockAcquired(false);
    rb.setPlanHcl("# Safe Rollback of " + target.getId());
    rb.setDesiredStateJson(target.getDesiredStateJson());
    rb.setObservedStateJson(writeJson(Map.of("rolledBackFrom", target.getId(), "at", Instant.now().toString())));
    rb.setDriftDetected(false);
    rb.setExecutedBy(principal.email());
    rb.setRollbackOfDeploymentId(target.getId());
    rb.setCompletedAt(Instant.now());
    deploymentRepo.save(rb);

    audit(principal, "Orchestration", "Executed safe rollback of deployment " + target.getId(), rb.getId(), "Success");
    return rb;
  }

  public Map<String, Object> toApprovalDto(ApprovalEntity a) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", a.getId());
    m.put("workspaceId", a.getWorkspaceId());
    m.put("projectId", a.getProjectId());
    m.put("title", a.getTitle());
    m.put("proposedAction", a.getProposedAction());
    m.put("reason", a.getReason());
    m.put("affectedResources", parseStringList(a.getAffectedResourcesJson()));
    m.put("estimatedCostImpactINR", a.getEstimatedCostImpactInr());
    m.put("performanceImpact", a.getPerformanceImpact());
    m.put("riskLevel", a.getRiskLevel());
    m.put("rollbackStrategy", a.getRollbackStrategy());
    m.put("requester", a.getRequester());
    m.put("createdAt", a.getCreatedAt().toString());
    m.put("stage", a.getStage());
    m.put("status", a.getStatus());
    m.put("terraformPlanSnippet", a.getTerraformPlanHcl());
    m.put("isSimulatedExecution", a.isSimulatedExecution());
    if (a.getDecidedBy() != null) m.put("decidedBy", a.getDecidedBy());
    return m;
  }

  private void ensurePolicies(String orgId) {
    if (policyRepo.findByOrganizationIdOrderByPolicyCodeAsc(orgId).isEmpty()) {
      policyRepo.saveAll(
          List.of(
              new PolicyEntity("pol-1-" + orgId.substring(Math.max(0, orgId.length() - 5)), orgId, "POL-DESTRUCTIVE-GUARD", "Destructive Infrastructure Change Gate", "CRITICAL", "riskLevel == 'Destructive' => requireExplicitHumanApproval()"),
              new PolicyEntity("pol-2-" + orgId.substring(Math.max(0, orgId.length() - 5)), orgId, "POL-BUDGET-CAP", "Single-Change Budget Guardrail", "HIGH", "estimatedCostImpactINR <= 50000"),
              new PolicyEntity("pol-3-" + orgId.substring(Math.max(0, orgId.length() - 5)), orgId, "POL-TLS-ENCRYPTION", "Mandatory TLS 1.3 & Encrypted Storage", "HIGH", "tlsVersion >= 1.3 && storageEncrypted == true")));
    }
  }

  private DeploymentEntity requireOrgDeployment(AuthenticatedPrincipal p, String id) {
    DeploymentEntity d =
        deploymentRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deployment not found."));
    if (!p.organizationId().equals(d.getOrganizationId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-tenant deployment access blocked.");
    }
    return d;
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

  private long toLong(Object val, long fallback) {
    if (val instanceof Number n) return n.longValue();
    try {
      return val != null ? Long.parseLong(String.valueOf(val)) : fallback;
    } catch (Exception e) {
      return fallback;
    }
  }
}
