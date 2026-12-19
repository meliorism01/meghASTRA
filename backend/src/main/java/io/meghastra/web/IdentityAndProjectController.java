package io.meghastra.web;

import io.meghastra.domain.ApiKeyEntity;
import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.InvitationEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.ProjectEntity;
import io.meghastra.domain.UserAccountEntity;
import io.meghastra.domain.UserSessionEntity;
import io.meghastra.domain.WorkspaceRecordEntity;
import io.meghastra.repository.ApiKeyRepository;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.repository.InvitationRepository;
import io.meghastra.repository.ProjectRepository;
import io.meghastra.repository.UserAccountRepository;
import io.meghastra.repository.UserSessionRepository;
import io.meghastra.repository.WorkspaceRepository;
import io.meghastra.security.AuthenticatedPrincipal;
import io.meghastra.security.CryptoTokenService;
import io.meghastra.service.CanonicalIrmService;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class IdentityAndProjectController {
  private final UserAccountRepository userRepo;
  private final InvitationRepository invitationRepo;
  private final ApiKeyRepository apiKeyRepo;
  private final UserSessionRepository sessionRepo;
  private final ProjectRepository projectRepo;
  private final WorkspaceRepository workspaceRepo;
  private final AuditLogRepository auditRepo;
  private final CryptoTokenService tokenService;
  private final CanonicalIrmService irmService;

  public IdentityAndProjectController(
      UserAccountRepository userRepo,
      InvitationRepository invitationRepo,
      ApiKeyRepository apiKeyRepo,
      UserSessionRepository sessionRepo,
      ProjectRepository projectRepo,
      WorkspaceRepository workspaceRepo,
      AuditLogRepository auditRepo,
      CryptoTokenService tokenService,
      CanonicalIrmService irmService) {
    this.userRepo = userRepo;
    this.invitationRepo = invitationRepo;
    this.apiKeyRepo = apiKeyRepo;
    this.sessionRepo = sessionRepo;
    this.projectRepo = projectRepo;
    this.workspaceRepo = workspaceRepo;
    this.auditRepo = auditRepo;
    this.tokenService = tokenService;
    this.irmService = irmService;
  }

  @GetMapping("/api/v1/users/members")
  public Map<String, Object> listMembersAndInvitations(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    List<Map<String, Object>> members =
        userRepo.findByOrganizationIdOrderByCreatedAtAsc(principal.organizationId()).stream()
            .map(this::toMemberDto)
            .toList();
    List<Map<String, Object>> invitations =
        invitationRepo.findByOrganizationIdOrderByCreatedAtDesc(principal.organizationId()).stream()
            .map(this::toInvitationDto)
            .toList();

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("members", members);
    out.put("invitations", invitations);
    return out;
  }

  @PostMapping("/api/v1/users/invitations")
  public Map<String, Object> inviteMember(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (!principal.role().canManageOrganization()) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN,
          "Only Organization Owners or Admins can invite new team members.");
    }
    String email = String.valueOf(body.getOrDefault("email", "")).trim().toLowerCase(Locale.ROOT);
    String fullName = String.valueOf(body.getOrDefault("name", body.getOrDefault("fullName", ""))).trim();
    String roleRaw = String.valueOf(body.getOrDefault("role", "DEVELOPER")).trim().toUpperCase(Locale.ROOT);
    if (email.isBlank() || !email.contains("@") || fullName.isBlank()) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Valid member name and email are required.");
    }

    PlatformRole role;
    try {
      role = PlatformRole.valueOf(roleRaw);
    } catch (IllegalArgumentException ex) {
      role = PlatformRole.DEVELOPER;
    }
    if (role == PlatformRole.SUPER_ADMIN && principal.role() != PlatformRole.SUPER_ADMIN) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cannot invite SUPER_ADMIN role.");
    }

    String workspaceId =
        String.valueOf(body.getOrDefault("workspaceId", principal.defaultWorkspaceId()));
    WorkspaceRecordEntity ws =
        workspaceRepo
            .findById(workspaceId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Workspace not found."));
    if (!principal.organizationId().equals(ws.getOrganizationId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-tenant workspace reference blocked.");
    }

    String rawToken = "inv_" + tokenService.generateOpaqueToken(20);
    InvitationEntity inv =
        new InvitationEntity(
            "inv-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            workspaceId,
            email,
            fullName,
            role.name(),
            principal.email(),
            tokenService.sha256Hex(rawToken),
            Instant.now().plusSeconds(7 * 86400L));
    invitationRepo.save(inv);

    audit(
        principal,
        "Security",
        "Invited " + email + " as " + role.name(),
        inv.getId(),
        "Success");

    Map<String, Object> resp = toInvitationDto(inv);
    resp.put("sandboxInviteToken", rawToken);
    resp.put("deliveryMode", "LOCAL_SANDBOX_PREVIEW");
    return resp;
  }

  @DeleteMapping("/api/v1/users/invitations/{id}")
  public Map<String, Object> revokeInvitation(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    requirePrincipal(principal);
    if (!principal.role().canManageOrganization()) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Insufficient permissions to revoke invitations.");
    }
    InvitationEntity inv =
        invitationRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found."));
    if (!principal.organizationId().equals(inv.getOrganizationId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-tenant invitation access denied.");
    }
    inv.setStatus("REVOKED");
    invitationRepo.save(inv);
    audit(principal, "Security", "Revoked pending invitation for " + inv.getEmail(), inv.getId(), "Success");
    return Map.of("revoked", true, "id", inv.getId());
  }

  @GetMapping("/api/v1/users/sessions")
  public List<UserSessionEntity> listActiveSessions(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return sessionRepo.findByUserIdAndActiveTrueOrderByCreatedAtDesc(principal.userId());
  }

  @GetMapping("/api/v1/users/api-keys")
  public List<Map<String, Object>> listApiKeys(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return apiKeyRepo.findByOrganizationIdOrderByCreatedAtDesc(principal.organizationId()).stream()
        .map(this::toSafeApiKeyDto)
        .toList();
  }

  @PostMapping("/api/v1/users/api-keys")
  public Map<String, Object> createApiKey(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role is not permitted to mint programmatic API keys.");
    }
    String name = String.valueOf(body.getOrDefault("name", "")).trim();
    if (name.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "API key label/name is required.");
    }
    String scopes = String.valueOf(body.getOrDefault("scopes", "read:irm,read:cost,write:simulations"));
    String rawKey = "mgh_live_" + tokenService.generateOpaqueToken(24);
    String prefix = rawKey.substring(0, Math.min(rawKey.length(), 16)) + "...";

    ApiKeyEntity entity =
        new ApiKeyEntity(
            "key-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            principal.userId(),
            name,
            prefix,
            tokenService.sha256Hex(rawKey),
            scopes);
    apiKeyRepo.save(entity);

    audit(principal, "Security", "Minted programmatic API key: " + name, entity.getId(), "Success");

    Map<String, Object> dto = toSafeApiKeyDto(entity);
    // Secret value returned strictly once at creation time; only SHA-256 digest is persisted.
    dto.put("rawSecretOnce", rawKey);
    return dto;
  }

  @DeleteMapping("/api/v1/users/api-keys/{id}")
  public Map<String, Object> revokeApiKey(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "VIEWER role cannot revoke API keys.");
    }
    ApiKeyEntity key =
        apiKeyRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "API key not found."));
    if (!principal.organizationId().equals(key.getOrganizationId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-tenant API key access blocked.");
    }
    key.setRevoked(true);
    apiKeyRepo.save(key);
    audit(principal, "Security", "Revoked programmatic API key: " + key.getName(), key.getId(), "Success");
    return Map.of("revoked", true, "id", key.getId());
  }

  @GetMapping("/api/v1/projects")
  public List<ProjectEntity> listProjects(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestParam(required = false) String workspaceId) {
    requirePrincipal(principal);
    if (workspaceId != null && !workspaceId.isBlank()) {
      return projectRepo.findByOrganizationIdAndWorkspaceIdAndArchivedFalseOrderByCreatedAtAsc(
          principal.organizationId(), workspaceId);
    }
    return projectRepo.findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(
        principal.organizationId());
  }

  @PostMapping("/api/v1/projects")
  public ProjectEntity createProject(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role has read-only access and cannot create projects.");
    }
    String name = String.valueOf(body.getOrDefault("name", "")).trim();
    if (name.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project name is required.");
    }
    String workspaceId =
        String.valueOf(body.getOrDefault("workspaceId", principal.defaultWorkspaceId())).trim();
    WorkspaceRecordEntity ws =
        workspaceRepo
            .findById(workspaceId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Workspace not found."));
    if (!principal.organizationId().equals(ws.getOrganizationId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-tenant workspace access blocked.");
    }

    String slug = name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-");
    String env = String.valueOf(body.getOrDefault("environment", "Production"));
    String region = String.valueOf(body.getOrDefault("region", "ap-south-1 (Mumbai)"));
    long budget = body.get("monthlyBudgetInr") instanceof Number n ? n.longValue() : 50_000L;
    String desc =
        String.valueOf(
            body.getOrDefault("description", "Cloud infrastructure project managed in MEGHASTRA"));

    ProjectEntity project =
        new ProjectEntity(
            "proj-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            workspaceId,
            name,
            slug,
            env,
            region,
            budget,
            0L,
            0,
            desc);
    projectRepo.save(project);
    irmService.ensureProjectIrm(project, principal.email());

    audit(principal, "Organization", "Created project: " + name + " (" + env + ")", project.getId(), "Success");
    return project;
  }

  @PutMapping("/api/v1/projects/{id}")
  public ProjectEntity updateProject(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String id,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "VIEWER role cannot modify projects.");
    }
    ProjectEntity project = requireOrgProject(principal, id);
    if (body.get("name") != null && !String.valueOf(body.get("name")).isBlank()) {
      project.setName(String.valueOf(body.get("name")).trim());
    }
    if (body.get("environment") != null) {
      project.setEnvironment(String.valueOf(body.get("environment")).trim());
    }
    if (body.get("region") != null) {
      project.setRegion(String.valueOf(body.get("region")).trim());
    }
    if (body.get("monthlyBudgetInr") instanceof Number n) {
      project.setMonthlyBudgetInr(Math.max(1000L, n.longValue()));
    }
    if (body.get("description") != null) {
      project.setDescription(String.valueOf(body.get("description")));
    }
    project.setUpdatedAt(Instant.now());
    projectRepo.save(project);
    irmService.ensureProjectIrm(project, principal.email());
    audit(principal, "Organization", "Updated project configuration: " + project.getName(), project.getId(), "Success");
    return project;
  }

  @DeleteMapping("/api/v1/projects/{id}")
  public Map<String, Object> archiveProject(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    requirePrincipal(principal);
    if (!principal.role().canManageOrganization()) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Only Organization Owners/Admins can archive projects.");
    }
    ProjectEntity project = requireOrgProject(principal, id);
    project.setArchived(true);
    project.setUpdatedAt(Instant.now());
    projectRepo.save(project);
    irmService.ensureProjectIrm(project, principal.email());
    audit(principal, "Organization", "Archived project: " + project.getName(), project.getId(), "Success");
    return Map.of("archived", true, "id", project.getId());
  }

  private ProjectEntity requireOrgProject(AuthenticatedPrincipal principal, String id) {
    ProjectEntity p =
        projectRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found."));
    if (!principal.organizationId().equals(p.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Cross-organization project access is strictly prohibited.");
    }
    return p;
  }

  private Map<String, Object> toMemberDto(UserAccountEntity u) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", u.getId());
    m.put("name", u.getFullName());
    m.put("fullName", u.getFullName());
    m.put("email", u.getEmail());
    m.put("role", u.getRole().name());
    m.put("departmentName", u.getDepartmentName());
    m.put("status", u.isActive() ? "Active" : "Disabled");
    m.put("lastActive", u.getCreatedAt().toString());
    return m;
  }

  private Map<String, Object> toInvitationDto(InvitationEntity inv) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", inv.getId());
    m.put("workspaceId", inv.getWorkspaceId());
    m.put("email", inv.getEmail());
    m.put("name", inv.getFullName());
    m.put("role", inv.getRole());
    m.put("invitedByEmail", inv.getInvitedByEmail());
    m.put("status", inv.getStatus());
    m.put("expiresAt", inv.getExpiresAt().toString());
    m.put("createdAt", inv.getCreatedAt().toString());
    return m;
  }

  private Map<String, Object> toSafeApiKeyDto(ApiKeyEntity k) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", k.getId());
    m.put("name", k.getName());
    m.put("keyPrefix", k.getKeyPrefix());
    m.put("scopes", k.getScopes());
    m.put("revoked", k.isRevoked());
    m.put("lastUsedAt", k.getLastUsedAt() != null ? k.getLastUsedAt().toString() : null);
    m.put("createdAt", k.getCreatedAt().toString());
    return m;
  }

  private void requirePrincipal(AuthenticatedPrincipal p) {
    if (p == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
    }
  }

  private void audit(
      AuthenticatedPrincipal p, String category, String action, String target, String outcome) {
    auditRepo.save(
        new AuditLogRecordEntity(
            "aud-" + UUID.randomUUID().toString().substring(0, 8),
            p.organizationId(),
            p.defaultWorkspaceId(),
            p.email(),
            p.role().name(),
            category,
            action,
            target,
            outcome));
  }
}
