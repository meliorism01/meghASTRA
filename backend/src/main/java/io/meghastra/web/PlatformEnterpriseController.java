package io.meghastra.web;

import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.DepartmentEntity;
import io.meghastra.domain.OrganizationEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.ScenarioEntity;
import io.meghastra.domain.UserAccountEntity;
import io.meghastra.domain.WorkspaceRecordEntity;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.repository.DepartmentRepository;
import io.meghastra.repository.OrganizationRepository;
import io.meghastra.repository.ScenarioRepository;
import io.meghastra.repository.UserAccountRepository;
import io.meghastra.repository.WorkspaceRepository;
import io.meghastra.security.AuthenticatedPrincipal;
import io.meghastra.security.CryptoTokenService;
import io.meghastra.service.DeterministicCloudEngineService;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class PlatformEnterpriseController {
  private final OrganizationRepository orgRepo;
  private final DepartmentRepository deptRepo;
  private final WorkspaceRepository wsRepo;
  private final UserAccountRepository userRepo;
  private final ScenarioRepository scenarioRepo;
  private final AuditLogRepository auditRepo;
  private final CryptoTokenService tokenService;
  private final DeterministicCloudEngineService engineService;

  public PlatformEnterpriseController(
      OrganizationRepository orgRepo,
      DepartmentRepository deptRepo,
      WorkspaceRepository wsRepo,
      UserAccountRepository userRepo,
      ScenarioRepository scenarioRepo,
      AuditLogRepository auditRepo,
      CryptoTokenService tokenService,
      DeterministicCloudEngineService engineService) {
    this.orgRepo = orgRepo;
    this.deptRepo = deptRepo;
    this.wsRepo = wsRepo;
    this.userRepo = userRepo;
    this.scenarioRepo = scenarioRepo;
    this.auditRepo = auditRepo;
    this.tokenService = tokenService;
    this.engineService = engineService;
  }

  @GetMapping("/api/v1/organizations/current")
  public Map<String, Object> getCurrentOrganization(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    OrganizationEntity org =
        orgRepo
            .findById(principal.organizationId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Organization not found"));
    List<DepartmentEntity> departments =
        deptRepo.findByOrganizationIdOrderByNameAsc(principal.organizationId());
    List<WorkspaceRecordEntity> workspaces =
        wsRepo.findByOrganizationIdOrderByCreatedAtAsc(principal.organizationId());
    List<Map<String, Object>> members =
        userRepo.findByOrganizationIdOrderByCreatedAtAsc(principal.organizationId()).stream()
            .map(this::toSafeUserDto)
            .toList();
    List<ScenarioEntity> scenarios =
        scenarioRepo.findByOrganizationIdOrderByUpdatedAtDesc(principal.organizationId());

    long totalBudget = departments.stream().mapToLong(DepartmentEntity::getMonthlyBudgetInr).sum();
    long totalSpend = departments.stream().mapToLong(DepartmentEntity::getCurrentSpendInr).sum();

    Map<String, Object> resp = new LinkedHashMap<>();
    resp.put("organization", org);
    resp.put("departments", departments);
    resp.put("workspaces", workspaces);
    resp.put("members", members);
    resp.put("scenarioCount", scenarios.size());
    resp.put("totalDepartmentBudgetInr", totalBudget);
    resp.put("totalDepartmentSpendInr", totalSpend);
    return resp;
  }

  @PostMapping("/api/v1/organizations/current/departments")
  public DepartmentEntity createDepartment(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (!principal.role().canManageOrganization()) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN,
          "Role " + principal.role() + " is not permitted to create organization departments.");
    }
    String name = String.valueOf(body.getOrDefault("name", "")).trim();
    String code = String.valueOf(body.getOrDefault("code", "DEPT")).trim().toUpperCase(Locale.ROOT);
    String head = String.valueOf(body.getOrDefault("headName", principal.fullName())).trim();
    long budget = body.get("monthlyBudgetInr") instanceof Number n ? n.longValue() : 35_000L;
    if (name.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Department name is required.");
    }

    DepartmentEntity dept =
        new DepartmentEntity(
            "dept-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            name,
            code,
            head,
            budget,
            0L,
            1);
    deptRepo.save(dept);

    recordAudit(
        principal,
        "Organization",
        "Created ERP Department: " + name + " (" + code + ")",
        dept.getId(),
        "Success");
    return dept;
  }

  @PostMapping("/api/v1/organizations/current/members/role")
  public Map<String, Object> updateMemberRole(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (!principal.role().canManageOrganization()) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Only Organization Owners/Admins can modify member roles.");
    }
    String targetUserId = String.valueOf(body.getOrDefault("userId", ""));
    String newRoleRaw = String.valueOf(body.getOrDefault("role", "VIEWER"));
    UserAccountEntity target =
        userRepo
            .findById(targetUserId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Member not found."));

    // Strict Multi-Tenant Isolation Check
    if (!principal.organizationId().equals(target.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Cross-organization member access is strictly prohibited.");
    }

    PlatformRole nextRole = PlatformRole.valueOf(newRoleRaw.trim().toUpperCase(Locale.ROOT));
    if (nextRole == PlatformRole.SUPER_ADMIN && principal.role() != PlatformRole.SUPER_ADMIN) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cannot escalate to SUPER_ADMIN.");
    }

    target.setRole(nextRole);
    userRepo.save(target);

    recordAudit(
        principal,
        "Security",
        "Updated RBAC role to " + nextRole.name(),
        target.getEmail(),
        "Success");
    return toSafeUserDto(target);
  }

  @GetMapping("/api/v1/workspaces")
  public List<WorkspaceRecordEntity> listWorkspaces(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return wsRepo.findByOrganizationIdOrderByCreatedAtAsc(principal.organizationId());
  }

  @PostMapping("/api/v1/workspaces")
  public WorkspaceRecordEntity createWorkspace(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (!principal.role().canManageOrganization()) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Role " + principal.role() + " cannot create workspaces.");
    }
    String name = String.valueOf(body.getOrDefault("name", "")).trim();
    if (name.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Workspace name is required.");
    }
    String slug = name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-");
    WorkspaceRecordEntity ws =
        new WorkspaceRecordEntity(
            "ws-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            name,
            slug,
            String.valueOf(body.getOrDefault("environment", "Production")),
            "Strict Org + RLS Tenant Boundary");
    wsRepo.save(ws);
    recordAudit(principal, "Organization", "Created Workspace: " + name, ws.getId(), "Success");
    return ws;
  }

  @GetMapping("/api/v1/scenarios")
  public List<ScenarioEntity> listOrgScenarios(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return scenarioRepo.findByOrganizationIdOrderByUpdatedAtDesc(principal.organizationId());
  }

  @PostMapping("/api/v1/scenarios")
  public ScenarioEntity saveOrgScenario(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Viewer role has read-only scenario permissions.");
    }
    ScenarioEntity sc = new ScenarioEntity();
    sc.setId("scn-" + UUID.randomUUID().toString().substring(0, 8));
    sc.setName(String.valueOf(body.getOrDefault("name", "Enterprise Scenario")));
    sc.setDescription(String.valueOf(body.getOrDefault("description", "")));
    sc.setOwnerUserId(principal.userId());
    sc.setOrganizationId(principal.organizationId());
    sc.setWorkspaceId(
        String.valueOf(body.getOrDefault("workspaceId", principal.defaultWorkspaceId())));
    sc.setVisibility("ORG");
    sc.setRecommendedModel(String.valueOf(body.getOrDefault("recommendedModel", "PaaS")));
    sc.setDeploymentModel(String.valueOf(body.getOrDefault("deploymentModel", "Public Cloud")));
    Object est = body.get("estimatedMonthlyInr");
    sc.setEstimatedMonthlyInr(est instanceof Number n ? n.longValue() : 0L);
    sc.setWorkloadJson(String.valueOf(body.getOrDefault("workloadJson", "{}")));
    if (body.get("architectureJson") != null) {
      sc.setArchitectureJson(String.valueOf(body.get("architectureJson")));
    }
    scenarioRepo.save(sc);
    recordAudit(principal, "Architecture", "Saved workspace scenario: " + sc.getName(), sc.getId(), "Success");
    return sc;
  }

  @PostMapping("/api/v1/scenarios/{id}/share")
  public Map<String, Object> shareOrgScenario(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    ScenarioEntity sc = requireOrgScenario(principal, id);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewer cannot modify share settings.");
    }
    if (sc.getShareToken() == null || sc.isShareRevoked()) {
      sc.setShareToken("shr_" + tokenService.generateOpaqueToken(18));
    }
    sc.setShareRevoked(false);
    sc.setVisibility("SHARED");
    scenarioRepo.save(sc);
    recordAudit(principal, "Security", "Issued revocable share link for scenario", sc.getName(), "Success");
    return Map.of("id", sc.getId(), "shareToken", sc.getShareToken(), "shareRevoked", false);
  }

  @PostMapping("/api/v1/scenarios/{id}/revoke")
  public Map<String, Object> revokeOrgScenario(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    ScenarioEntity sc = requireOrgScenario(principal, id);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewer cannot revoke share links.");
    }
    sc.setShareRevoked(true);
    sc.setVisibility("ORG");
    scenarioRepo.save(sc);
    recordAudit(principal, "Security", "Revoked public share link for scenario", sc.getName(), "Success");
    return Map.of("id", sc.getId(), "shareRevoked", true);
  }

  @DeleteMapping("/api/v1/scenarios/{id}")
  public Map<String, Object> deleteOrgScenario(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    ScenarioEntity sc = requireOrgScenario(principal, id);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewer cannot delete scenarios.");
    }
    scenarioRepo.delete(sc);
    recordAudit(principal, "Architecture", "Deleted scenario", sc.getName(), "Success");
    return Map.of("deleted", true, "id", id);
  }

  @GetMapping("/api/v1/audit-logs")
  public List<AuditLogRecordEntity> listAuditLogs(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return auditRepo.findTop100ByOrganizationIdOrderByCreatedAtDesc(principal.organizationId());
  }

  @PostMapping("/api/v1/operations/execute")
  public Map<String, Object> executeGuardedOperation(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (!principal.role().canExecuteOperations()) {
      recordAudit(
          principal,
          "Orchestration",
          "Blocked unauthorized operation attempt",
          String.valueOf(body.getOrDefault("target", "cluster")),
          "Blocked");
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN,
          "Role " + principal.role() + " is not authorized to execute cloud infrastructure operations.");
    }

    String actionTitle = String.valueOf(body.getOrDefault("title", "Controlled Infrastructure Operation"));
    String target = String.valueOf(body.getOrDefault("target", "asg-app-compute-01"));
    recordAudit(principal, "Orchestration", actionTitle, target, "Success");

    return Map.of(
        "operationId", "op-" + UUID.randomUUID().toString().substring(0, 8),
        "status", "EXECUTED_IN_SANDBOX",
        "executedBy", principal.email(),
        "role", principal.role().name(),
        "timestamp", Instant.now().toString());
  }

  @SuppressWarnings("unchecked")
  @PostMapping("/ai/v1/chat")
  public Map<String, Object> aiChat(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    String prompt = String.valueOf(body.getOrDefault("prompt", ""));
    Map<String, Object> wl =
        body.get("workload") instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
    Map<String, Object> calc = engineService.calculateEstimate(wl);

    String summary =
        "MEGHASTRA Backend Advisory Synthesis for "
            + calc.get("applicationName")
            + " (Tenant: "
            + principal.organizationId()
            + "):";

    List<Map<String, String>> blocks =
        List.of(
            Map.of(
                "source", "connected-api",
                "heading", "Verified Backend Deterministic TCO (" + calc.get("pricingSource") + ")",
                "body",
                    "Recommended "
                        + calc.get("recommendedServiceModel")
                        + " on "
                        + calc.get("recommendedDeploymentModel")
                        + " at INR "
                        + calc.get("estimatedMonthlyCostINR")
                        + "/mo (INR "
                        + calc.get("costPerUserINR")
                        + "/user)."),
            Map.of(
                "source", "ai-advisory",
                "heading", "Operational Guidance for Query: \"" + prompt + "\"",
                "body",
                    "Pre-warm +1 compute node 60 minutes prior to diurnal traffic spikes to offset VM boot latency, and convert steady 24x7 baseline capacity to 40%-discounted Reserved IaaS."));

    return Map.of("summary", summary, "blocks", blocks);
  }

  private ScenarioEntity requireOrgScenario(AuthenticatedPrincipal principal, String id) {
    requirePrincipal(principal);
    ScenarioEntity sc =
        scenarioRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scenario not found"));
    if (!principal.organizationId().equals(sc.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Tenant isolation boundary violation blocked.");
    }
    return sc;
  }

  private void requirePrincipal(AuthenticatedPrincipal principal) {
    if (principal == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
    }
  }

  private void recordAudit(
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

  private Map<String, Object> toSafeUserDto(UserAccountEntity u) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", u.getId());
    m.put("email", u.getEmail());
    m.put("fullName", u.getFullName());
    m.put("role", u.getRole().name());
    m.put("departmentName", u.getDepartmentName());
    m.put("active", u.isActive());
    m.put("createdAt", u.getCreatedAt().toString());
    return m;
  }
}
