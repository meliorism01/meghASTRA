package io.meghastra.web;

import io.meghastra.ai.ModelHealthService;
import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.webintel.WebsiteAuditEntity;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.repository.webintel.WebsiteAuditRepository;
import io.meghastra.security.AuthenticatedPrincipal;
import io.meghastra.security.CryptoTokenService;
import io.meghastra.service.webintel.WebsiteIntelligenceService;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.MDC;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class WebsiteIntelligenceController {
  private final WebsiteIntelligenceService intelligenceService;
  private final WebsiteAuditRepository auditRepo;
  private final ModelHealthService modelHealthService;
  private final CryptoTokenService tokenService;
  private final AuditLogRepository auditRepoRef;

  public WebsiteIntelligenceController(
      WebsiteIntelligenceService intelligenceService,
      WebsiteAuditRepository auditRepo,
      ModelHealthService modelHealthService,
      CryptoTokenService tokenService,
      AuditLogRepository auditRepoRef) {
    this.intelligenceService = intelligenceService;
    this.auditRepo = auditRepo;
    this.modelHealthService = modelHealthService;
    this.tokenService = tokenService;
    this.auditRepoRef = auditRepoRef;
  }

  // --- Model Runtime & Hardware Profile Status ---

  @GetMapping({
    "/api/v1/website-intelligence/model-status",
    "/api/v1/public/website-intelligence/model-status"
  })
  public Map<String, Object> getModelStatus() {
    return modelHealthService.getComprehensiveModelStatus();
  }

  // --- Authenticated Organization-Scoped Website Intelligence Endpoints ---

  @PostMapping("/api/v1/website-intelligence/audits")
  public Map<String, Object> createOrgAudit(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body) {
    requirePrincipal(principal);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role has read-only access and cannot initiate website audits.");
    }
    String url = String.valueOf(body.getOrDefault("url", ""));
    int maxPages = body.get("maxPages") instanceof Number n ? n.intValue() : 5;
    boolean async = body.get("async") == null || Boolean.TRUE.equals(body.get("async"));
    String projectId = body.get("projectId") != null ? String.valueOf(body.get("projectId")) : null;

    Map<String, Object> status =
        intelligenceService.startAudit(
            url,
            maxPages,
            principal.organizationId(),
            principal.defaultWorkspaceId(),
            projectId,
            principal.email(),
            null,
            MDC.get("correlationId"),
            async);

    auditRepoRef.save(
        new AuditLogRecordEntity(
            "aud-" + UUID.randomUUID().toString().substring(0, 8),
            principal.organizationId(),
            principal.defaultWorkspaceId(),
            principal.email(),
            principal.role().name(),
            "Architecture",
            "Started Website Intelligence Audit for " + url,
            String.valueOf(status.get("auditId")),
            "Success"));
    return status;
  }

  @GetMapping("/api/v1/website-intelligence/audits")
  public List<Map<String, Object>> listOrgAudits(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    requirePrincipal(principal);
    return auditRepo.findTop50ByOrganizationIdOrderByCreatedAtDesc(principal.organizationId()).stream()
        .map(intelligenceService::toStatusDto)
        .toList();
  }

  @GetMapping("/api/v1/website-intelligence/audits/{id}")
  public Map<String, Object> getOrgAudit(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    return intelligenceService.getFullAuditDetails(audit);
  }

  @GetMapping("/api/v1/website-intelligence/audits/{id}/status")
  public Map<String, Object> getOrgAuditStatus(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    return intelligenceService.toStatusDto(audit);
  }

  @GetMapping("/api/v1/website-intelligence/audits/{id}/findings")
  public Map<String, Object> getOrgAuditFindings(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    return intelligenceService.getAuditFindingsDto(audit);
  }

  @GetMapping("/api/v1/website-intelligence/audits/{id}/questionnaire")
  public Map<String, Object> getOrgAuditQuestionnaire(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    return intelligenceService.getQuestionnaireDto(audit);
  }

  @SuppressWarnings("unchecked")
  @PostMapping("/api/v1/website-intelligence/audits/{id}/questionnaire/responses")
  public Map<String, Object> submitOrgQuestionnaireResponses(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String id,
      @RequestBody Map<String, Object> body) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role cannot submit questionnaire responses.");
    }
    List<Map<String, Object>> responses =
        body.get("responses") instanceof List<?> l ? (List<Map<String, Object>>) l : List.of();
    return intelligenceService.submitQuestionnaireAndGenerateReport(
        audit, responses, principal.email());
  }

  @PostMapping("/api/v1/website-intelligence/audits/{id}/analysis")
  public Map<String, Object> retryOrRunAiAnalysis(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String id,
      @RequestBody(required = false) Map<String, Object> body) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role cannot trigger AI analysis retries.");
    }
    audit.setRetryCount(audit.getRetryCount() + 1);
    auditRepo.save(audit);
    return intelligenceService.runInitialAiAndGenerateQuestionnaire(audit.getId());
  }

  @GetMapping("/api/v1/website-intelligence/audits/{id}/report")
  public Map<String, Object> getOrgReport(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    return intelligenceService.getReportDto(audit);
  }

  @GetMapping("/api/v1/website-intelligence/audits/{id}/architecture")
  public Map<String, Object> getOrgReverseArchitecture(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    return intelligenceService.getReverseArchitectureDto(audit);
  }

  @PutMapping("/api/v1/website-intelligence/audits/{id}/architecture")
  public Map<String, Object> updateOrgReverseArchitecture(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String id,
      @RequestBody Map<String, Object> body) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role cannot modify reverse IRM architecture.");
    }
    return intelligenceService.updateReverseArchitecture(audit, body, principal.email());
  }

  @PostMapping("/api/v1/website-intelligence/audits/{id}/simulations")
  public Map<String, Object> runOrgAuditSimulation(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String id,
      @RequestBody Map<String, Object> body) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    if (principal.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role cannot execute simulations.");
    }
    return intelligenceService.runAuditSimulationPreset(audit, body, principal.email());
  }

  @GetMapping("/api/v1/website-intelligence/audits/{id}/simulations")
  public List<Map<String, Object>> listOrgAuditSimulations(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    return intelligenceService.listAuditSimulations(audit);
  }

  @GetMapping("/api/v1/website-intelligence/audits/{id}/report/pdf")
  public ResponseEntity<byte[]> downloadOrgReportPdf(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String id) {
    WebsiteAuditEntity audit = requireOrgAudit(principal, id);
    byte[] pdfBytes = intelligenceService.exportReportPdf(audit);
    HttpHeaders headers = new HttpHeaders();
    headers.setContentType(MediaType.APPLICATION_PDF);
    headers.setContentDisposition(
        ContentDisposition.attachment()
            .filename("meghastra-website-intelligence-" + audit.getId() + ".pdf")
            .build());
    return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
  }

  // --- Controlled Rate-Limited Public Website Intelligence Workflow ---

  @PostMapping("/api/v1/public/website-intelligence/audits")
  public Map<String, Object> createPublicAudit(
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey,
      @RequestBody Map<String, Object> body) {
    String ownerHash = requireAnonymousOwnerHash(ownerKey);
    String url = String.valueOf(body.getOrDefault("url", ""));
    boolean async = body.get("async") == null || Boolean.TRUE.equals(body.get("async"));
    return intelligenceService.startAudit(
        url, 3, null, null, null, "public-visitor", ownerHash, MDC.get("correlationId"), async);
  }

  @GetMapping("/api/v1/public/website-intelligence/audits")
  public List<Map<String, Object>> listPublicAudits(
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    String ownerHash = requireAnonymousOwnerHash(ownerKey);
    return auditRepo
        .findTop25ByAnonymousOwnerHashAndOrganizationIdIsNullOrderByCreatedAtDesc(ownerHash)
        .stream()
        .map(intelligenceService::toStatusDto)
        .toList();
  }

  @GetMapping("/api/v1/public/website-intelligence/audits/{id}")
  public Map<String, Object> getPublicAudit(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    return intelligenceService.getFullAuditDetails(audit);
  }

  @GetMapping("/api/v1/public/website-intelligence/audits/{id}/status")
  public Map<String, Object> getPublicAuditStatus(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    return intelligenceService.toStatusDto(audit);
  }

  @GetMapping("/api/v1/public/website-intelligence/audits/{id}/findings")
  public Map<String, Object> getPublicAuditFindings(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    return intelligenceService.getAuditFindingsDto(audit);
  }

  @GetMapping("/api/v1/public/website-intelligence/audits/{id}/questionnaire")
  public Map<String, Object> getPublicAuditQuestionnaire(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    return intelligenceService.getQuestionnaireDto(audit);
  }

  @PostMapping("/api/v1/public/website-intelligence/audits/{id}/analysis")
  public Map<String, Object> retryPublicAiAnalysis(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    audit.setRetryCount(audit.getRetryCount() + 1);
    auditRepo.save(audit);
    return intelligenceService.runInitialAiAndGenerateQuestionnaire(audit.getId());
  }

  @GetMapping("/api/v1/public/website-intelligence/audits/{id}/report")
  public Map<String, Object> getPublicAuditReport(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    return intelligenceService.getReportDto(audit);
  }

  @GetMapping("/api/v1/public/website-intelligence/audits/{id}/architecture")
  public Map<String, Object> getPublicReverseArchitecture(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    return intelligenceService.getReverseArchitectureDto(audit);
  }

  @PutMapping("/api/v1/public/website-intelligence/audits/{id}/architecture")
  public Map<String, Object> updatePublicReverseArchitecture(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey,
      @RequestBody Map<String, Object> body) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    return intelligenceService.updateReverseArchitecture(audit, body, "public-visitor");
  }

  @PostMapping("/api/v1/public/website-intelligence/audits/{id}/simulations")
  public Map<String, Object> runPublicAuditSimulation(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey,
      @RequestBody Map<String, Object> body) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    return intelligenceService.runAuditSimulationPreset(audit, body, "public-visitor");
  }

  @GetMapping("/api/v1/public/website-intelligence/audits/{id}/simulations")
  public List<Map<String, Object>> listPublicAuditSimulations(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    return intelligenceService.listAuditSimulations(audit);
  }

  @SuppressWarnings("unchecked")
  @PostMapping("/api/v1/public/website-intelligence/audits/{id}/questionnaire/responses")
  public Map<String, Object> submitPublicQuestionnaire(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey,
      @RequestBody Map<String, Object> body) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    List<Map<String, Object>> responses =
        body.get("responses") instanceof List<?> l ? (List<Map<String, Object>>) l : List.of();
    return intelligenceService.submitQuestionnaireAndGenerateReport(
        audit, responses, "public-visitor");
  }

  @GetMapping("/api/v1/public/website-intelligence/audits/{id}/report/pdf")
  public ResponseEntity<byte[]> downloadPublicReportPdf(
      @PathVariable String id,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String ownerKey) {
    WebsiteAuditEntity audit = requireOwnedPublicAudit(id, ownerKey);
    byte[] pdfBytes = intelligenceService.exportReportPdf(audit);
    HttpHeaders headers = new HttpHeaders();
    headers.setContentType(MediaType.APPLICATION_PDF);
    headers.setContentDisposition(
        ContentDisposition.attachment()
            .filename("meghastra-website-intelligence-" + audit.getId() + ".pdf")
            .build());
    return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
  }

  // --- Tenant & Anonymous Ownership Guards ---

  private WebsiteAuditEntity requireOrgAudit(AuthenticatedPrincipal principal, String id) {
    requirePrincipal(principal);
    WebsiteAuditEntity audit =
        auditRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Website audit not found."));
    if (audit.getOrganizationId() == null || !principal.organizationId().equals(audit.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Cross-tenant website audit access is strictly prohibited.");
    }
    return audit;
  }

  private WebsiteAuditEntity requireOwnedPublicAudit(String id, String ownerKey) {
    String ownerHash = requireAnonymousOwnerHash(ownerKey);
    WebsiteAuditEntity audit =
        auditRepo
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Website audit not found."));
    if (audit.getOrganizationId() != null || !ownerHash.equals(audit.getAnonymousOwnerHash())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Ownership verification failed for this public website audit.");
    }
    return audit;
  }

  private String requireAnonymousOwnerHash(String ownerKey) {
    if (ownerKey == null || ownerKey.trim().length() < 16) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Valid X-Anonymous-Owner-Key header (min 16 chars) is required.");
    }
    return tokenService.sha256Hex(ownerKey.trim());
  }

  private void requirePrincipal(AuthenticatedPrincipal p) {
    if (p == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
    }
  }
}
