package io.meghastra.service;

import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.DepartmentEntity;
import io.meghastra.domain.OrganizationEntity;
import io.meghastra.domain.PasswordResetTokenEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.ProjectEntity;
import io.meghastra.domain.RefreshTokenEntity;
import io.meghastra.domain.ScenarioEntity;
import io.meghastra.domain.UserAccountEntity;
import io.meghastra.domain.UserSessionEntity;
import io.meghastra.domain.WorkspaceRecordEntity;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.repository.DepartmentRepository;
import io.meghastra.repository.OrganizationRepository;
import io.meghastra.repository.PasswordResetTokenRepository;
import io.meghastra.repository.ProjectRepository;
import io.meghastra.repository.RefreshTokenRepository;
import io.meghastra.repository.ScenarioRepository;
import io.meghastra.repository.UserAccountRepository;
import io.meghastra.repository.UserSessionRepository;
import io.meghastra.repository.WorkspaceRepository;
import io.meghastra.security.CryptoTokenService;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
  private final UserAccountRepository userRepo;
  private final OrganizationRepository orgRepo;
  private final DepartmentRepository deptRepo;
  private final WorkspaceRepository workspaceRepo;
  private final ProjectRepository projectRepo;
  private final UserSessionRepository sessionRepo;
  private final RefreshTokenRepository refreshRepo;
  private final PasswordResetTokenRepository resetRepo;
  private final ScenarioRepository scenarioRepo;
  private final AuditLogRepository auditRepo;
  private final PasswordEncoder passwordEncoder;
  private final CryptoTokenService tokenService;
  private final CanonicalIrmService irmService;

  public AuthService(
      UserAccountRepository userRepo,
      OrganizationRepository orgRepo,
      DepartmentRepository deptRepo,
      WorkspaceRepository workspaceRepo,
      ProjectRepository projectRepo,
      UserSessionRepository sessionRepo,
      RefreshTokenRepository refreshRepo,
      PasswordResetTokenRepository resetRepo,
      ScenarioRepository scenarioRepo,
      AuditLogRepository auditRepo,
      PasswordEncoder passwordEncoder,
      CryptoTokenService tokenService,
      CanonicalIrmService irmService) {
    this.userRepo = userRepo;
    this.orgRepo = orgRepo;
    this.deptRepo = deptRepo;
    this.workspaceRepo = workspaceRepo;
    this.projectRepo = projectRepo;
    this.sessionRepo = sessionRepo;
    this.refreshRepo = refreshRepo;
    this.resetRepo = resetRepo;
    this.scenarioRepo = scenarioRepo;
    this.auditRepo = auditRepo;
    this.passwordEncoder = passwordEncoder;
    this.tokenService = tokenService;
    this.irmService = irmService;
  }

  @Transactional
  public Map<String, Object> register(
      String fullName,
      String email,
      String password,
      String organizationName,
      String requestedRole,
      String anonymousOwnerKey,
      Map<String, Object> draftScenario) {
    String cleanEmail = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    if (cleanEmail.isBlank() || !cleanEmail.contains("@")) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid email address is required.");
    }
    if (password == null || password.length() < 8) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Password must be at least 8 characters.");
    }
    if (userRepo.existsByEmailIgnoreCase(cleanEmail)) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT, "An account with this email already exists.");
    }

    String orgTitle =
        (organizationName == null || organizationName.isBlank())
            ? (fullName + " Cloud Organization")
            : organizationName.trim();
    String baseSlug =
        orgTitle
            .toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("(^-|-$)", "");
    String orgSlug = baseSlug + "-" + UUID.randomUUID().toString().substring(0, 6);
    String orgId = "org-" + UUID.randomUUID().toString().substring(0, 8);
    String wsId = "ws-" + UUID.randomUUID().toString().substring(0, 8);
    String projId = "proj-" + UUID.randomUUID().toString().substring(0, 8);
    String userId = "usr-" + UUID.randomUUID().toString().substring(0, 8);

    OrganizationEntity org = new OrganizationEntity(orgId, orgTitle, orgSlug, "Enterprise", false);
    orgRepo.save(org);

    WorkspaceRecordEntity ws =
        new WorkspaceRecordEntity(
            wsId, orgId, "Primary Cloud Workspace", "primary-cloud", "Production", "Strict Org + Workspace RLS");
    workspaceRepo.save(ws);

    ProjectEntity defaultProject =
        projectRepo.save(
            new ProjectEntity(
                projId,
                orgId,
                wsId,
                "Primary Cloud Application",
                "primary-cloud-app",
                "Production",
                "ap-south-1 (Mumbai)",
                60_000L,
                20_560L,
                10,
                "Default enterprise project initialized on tenant registration."));
    irmService.ensureProjectIrm(defaultProject, cleanEmail);

    deptRepo.save(
        new DepartmentEntity(
            "dept-" + UUID.randomUUID().toString().substring(0, 8),
            orgId,
            "Platform Engineering & Cloud Architecture",
            "CLOUD-ENG",
            fullName,
            120_000L,
            20_560L,
            1));

    PlatformRole assignedRole = PlatformRole.ORG_OWNER;
    if (requestedRole != null && !requestedRole.isBlank()) {
      try {
        PlatformRole parsed = PlatformRole.valueOf(requestedRole.trim().toUpperCase(Locale.ROOT));
        if (parsed != PlatformRole.SUPER_ADMIN) {
          assignedRole = parsed;
        }
      } catch (IllegalArgumentException ignored) {
      }
    }

    UserAccountEntity user =
        new UserAccountEntity(
            userId,
            cleanEmail,
            fullName == null || fullName.isBlank() ? "Cloud Engineer" : fullName.trim(),
            passwordEncoder.encode(password),
            assignedRole,
            orgId,
            wsId,
            "Platform Engineering & Cloud Architecture");
    userRepo.save(user);

    int transferredCount = claimAnonymousArtifacts(user, anonymousOwnerKey, draftScenario);

    auditRepo.save(
        new AuditLogRecordEntity(
            "aud-" + UUID.randomUUID().toString().substring(0, 8),
            orgId,
            wsId,
            user.getEmail(),
            user.getRole().name(),
            "Security",
            "Registered MEGHASTRA Organization & Account (Transferred " + transferredCount + " scenario(s))",
            org.getName(),
            "Success"));

    return issueSessionPayload(user, UUID.randomUUID().toString(), transferredCount);
  }

  @Transactional
  public Map<String, Object> login(
      String email,
      String password,
      String anonymousOwnerKey,
      Map<String, Object> draftScenario) {
    String cleanEmail = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    UserAccountEntity user =
        userRepo
            .findByEmailIgnoreCase(cleanEmail)
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Invalid email or password."));

    if (!user.isActive() || !passwordEncoder.matches(password == null ? "" : password, user.getPasswordHash())) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
    }

    int transferredCount = claimAnonymousArtifacts(user, anonymousOwnerKey, draftScenario);

    auditRepo.save(
        new AuditLogRecordEntity(
            "aud-" + UUID.randomUUID().toString().substring(0, 8),
            user.getOrganizationId(),
            user.getDefaultWorkspaceId(),
            user.getEmail(),
            user.getRole().name(),
            "Security",
            "Authenticated into MEGHASTRA Platform"
                + (transferredCount > 0 ? " (Claimed " + transferredCount + " calculator scenario(s))" : ""),
            user.getEmail(),
            "Success"));

    return issueSessionPayload(user, UUID.randomUUID().toString(), transferredCount);
  }

  @Transactional
  public Map<String, Object> refreshSession(String rawRefreshToken) {
    if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token is required.");
    }
    String hash = tokenService.sha256Hex(rawRefreshToken.trim());
    RefreshTokenEntity stored =
        refreshRepo
            .findByTokenHash(hash)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token."));

    // Refresh-token reuse detection: revoke entire token family if an already-revoked token is replayed!
    if (stored.isRevoked()) {
      List<RefreshTokenEntity> family = refreshRepo.findByFamilyId(stored.getFamilyId());
      family.forEach(rt -> rt.setRevoked(true));
      refreshRepo.saveAll(family);
      throw new ResponseStatusException(
          HttpStatus.UNAUTHORIZED, "Refresh token reuse detected. Session family revoked.");
    }

    if (Instant.now().isAfter(stored.getExpiresAt())) {
      stored.setRevoked(true);
      refreshRepo.save(stored);
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token expired.");
    }

    // Rotate: revoke current token and mint a new refresh token in the same family
    stored.setRevoked(true);
    refreshRepo.save(stored);

    UserAccountEntity user =
        userRepo
            .findById(stored.getUserId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));

    return issueSessionPayload(user, stored.getFamilyId(), 0);
  }

  @Transactional
  public void logout(String rawRefreshToken) {
    if (rawRefreshToken == null || rawRefreshToken.isBlank()) return;
    String hash = tokenService.sha256Hex(rawRefreshToken.trim());
    refreshRepo
        .findByTokenHash(hash)
        .ifPresent(
            stored -> {
              List<RefreshTokenEntity> family = refreshRepo.findByFamilyId(stored.getFamilyId());
              family.forEach(rt -> rt.setRevoked(true));
              refreshRepo.saveAll(family);

              List<UserSessionEntity> sessions = sessionRepo.findByUserId(stored.getUserId());
              sessions.forEach(s -> s.setActive(false));
              sessionRepo.saveAll(sessions);
            });
  }

  @Transactional
  public Map<String, Object> requestPasswordReset(String email) {
    String cleanEmail = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    var maybeUser = userRepo.findByEmailIgnoreCase(cleanEmail);

    Map<String, Object> resp = new LinkedHashMap<>();
    resp.put(
        "message",
        "If an account exists for " + cleanEmail + ", a time-limited password reset token has been generated.");

    maybeUser.ifPresent(
        user -> {
          String rawReset = tokenService.generateOpaqueToken(24);
          PasswordResetTokenEntity entity =
              new PasswordResetTokenEntity(
                  "rst-" + UUID.randomUUID().toString().substring(0, 8),
                  tokenService.sha256Hex(rawReset),
                  user.getId(),
                  Instant.now().plusSeconds(1800));
          resetRepo.save(entity);
          // Returned transparently for local/demo verification when no external SMTP relay is configured
          resp.put("demoResetToken", rawReset);
          resp.put("deliveryMode", "LOCAL_SANDBOX_PREVIEW");
        });
    return resp;
  }

  @Transactional
  public Map<String, Object> confirmPasswordReset(String rawResetToken, String newPassword) {
    if (rawResetToken == null || rawResetToken.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset token is required.");
    }
    if (newPassword == null || newPassword.length() < 8) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "New password must be at least 8 characters.");
    }

    PasswordResetTokenEntity reset =
        resetRepo
            .findByTokenHash(tokenService.sha256Hex(rawResetToken.trim()))
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid reset token."));

    if (reset.isUsed() || Instant.now().isAfter(reset.getExpiresAt())) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Reset token has expired or already been used.");
    }

    UserAccountEntity user =
        userRepo
            .findById(reset.getUserId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Account not found."));

    user.setPasswordHash(passwordEncoder.encode(newPassword));
    userRepo.save(user);

    reset.setUsed(true);
    resetRepo.save(reset);

    // Revoke all active refresh tokens and sessions on password reset
    List<RefreshTokenEntity> userTokens = refreshRepo.findByUserId(user.getId());
    userTokens.forEach(rt -> rt.setRevoked(true));
    refreshRepo.saveAll(userTokens);

    List<UserSessionEntity> sessions = sessionRepo.findByUserId(user.getId());
    sessions.forEach(s -> s.setActive(false));
    sessionRepo.saveAll(sessions);

    return Map.of("status", "PASSWORD_UPDATED", "email", user.getEmail());
  }

  @Transactional
  public int claimAnonymousArtifacts(
      UserAccountEntity user, String anonymousOwnerKey, Map<String, Object> draftScenario) {
    int count = 0;
    if (anonymousOwnerKey != null && !anonymousOwnerKey.isBlank()) {
      String ownerHash = tokenService.sha256Hex(anonymousOwnerKey.trim());
      List<ScenarioEntity> anonList =
          scenarioRepo.findByAnonymousOwnerHashAndOrganizationIdIsNullOrderByUpdatedAtDesc(ownerHash);
      for (ScenarioEntity sc : anonList) {
        sc.setOwnerUserId(user.getId());
        sc.setOrganizationId(user.getOrganizationId());
        sc.setWorkspaceId(user.getDefaultWorkspaceId());
        sc.setAnonymousOwnerHash(null);
        sc.setUpdatedAt(Instant.now());
        scenarioRepo.save(sc);
        count++;
      }
    }

    if (draftScenario != null && draftScenario.get("workloadJson") != null) {
      ScenarioEntity draft = new ScenarioEntity();
      draft.setId("scn-" + UUID.randomUUID().toString().substring(0, 8));
      draft.setName(
          String.valueOf(
              draftScenario.getOrDefault("name", "Transferred Calculator Evaluation")));
      draft.setDescription(
          String.valueOf(
              draftScenario.getOrDefault(
                  "description",
                  "Automatically transferred from MEGHASTRA Public Calculator into authenticated workspace.")));
      draft.setOwnerUserId(user.getId());
      draft.setOrganizationId(user.getOrganizationId());
      draft.setWorkspaceId(user.getDefaultWorkspaceId());
      draft.setVisibility("PRIVATE");
      draft.setRecommendedModel(
          String.valueOf(draftScenario.getOrDefault("recommendedModel", "PaaS")));
      draft.setDeploymentModel(
          String.valueOf(draftScenario.getOrDefault("deploymentModel", "Public Cloud")));
      Object est = draftScenario.get("estimatedMonthlyInr");
      draft.setEstimatedMonthlyInr(est instanceof Number n ? n.longValue() : 20560L);
      draft.setWorkloadJson(String.valueOf(draftScenario.get("workloadJson")));
      if (draftScenario.get("architectureJson") != null) {
        draft.setArchitectureJson(String.valueOf(draftScenario.get("architectureJson")));
      }
      if (draftScenario.get("costSummaryJson") != null) {
        draft.setCostSummaryJson(String.valueOf(draftScenario.get("costSummaryJson")));
      }
      if (draftScenario.get("simulationSummaryJson") != null) {
        draft.setSimulationSummaryJson(String.valueOf(draftScenario.get("simulationSummaryJson")));
      }
      scenarioRepo.save(draft);
      count++;
    }
    return count;
  }

  public Map<String, Object> buildUserProfilePayload(UserAccountEntity user) {
    OrganizationEntity org = orgRepo.findById(user.getOrganizationId()).orElse(null);
    List<WorkspaceRecordEntity> workspaces =
        workspaceRepo.findByOrganizationIdOrderByCreatedAtAsc(user.getOrganizationId());
    List<ProjectEntity> projects =
        projectRepo.findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(user.getOrganizationId());

    Map<String, Object> userMap = new LinkedHashMap<>();
    userMap.put("id", user.getId());
    userMap.put("email", user.getEmail());
    userMap.put("fullName", user.getFullName());
    userMap.put("role", user.getRole().name());
    userMap.put("departmentName", user.getDepartmentName());
    userMap.put("organizationId", user.getOrganizationId());
    userMap.put("defaultWorkspaceId", user.getDefaultWorkspaceId());
    userMap.put(
        "permissions",
        Map.of(
            "canManageOrganization", user.getRole().canManageOrganization(),
            "canExecuteOperations", user.getRole().canExecuteOperations(),
            "canManageFinOps", user.getRole().canManageFinOps()));

    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("user", userMap);
    payload.put("organization", org);
    payload.put("workspaces", workspaces);
    payload.put("projects", projects);
    return payload;
  }

  private Map<String, Object> issueSessionPayload(
      UserAccountEntity user, String familyId, int transferredScenariosCount) {
    CryptoTokenService.IssuedAccessToken access = tokenService.createAccessToken(user);
    String rawRefresh = tokenService.generateOpaqueToken(32);
    Instant refreshExpiry = Instant.now().plusSeconds(tokenService.getRefreshTokenTtlSeconds());
    RefreshTokenEntity refreshEntity =
        new RefreshTokenEntity(
            "rt-" + UUID.randomUUID().toString().substring(0, 10),
            tokenService.sha256Hex(rawRefresh),
            user.getId(),
            familyId,
            refreshExpiry);
    refreshRepo.save(refreshEntity);

    UserSessionEntity session =
        new UserSessionEntity(
            "ses-" + UUID.randomUUID().toString().substring(0, 10),
            user.getId(),
            user.getOrganizationId(),
            "127.0.0.1",
            "MEGHASTRA-Client/2.1",
            refreshExpiry);
    sessionRepo.save(session);

    Map<String, Object> resp = buildUserProfilePayload(user);
    resp.put("accessToken", access.token());
    resp.put("accessTokenExpiresAt", access.expiresAtEpochSec());
    resp.put("refreshToken", rawRefresh);
    resp.put("sessionId", session.getId());
    resp.put("transferredScenariosCount", transferredScenariosCount);
    return resp;
  }
}
