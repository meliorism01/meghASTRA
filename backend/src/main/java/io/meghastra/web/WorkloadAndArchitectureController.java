package io.meghastra.web;

import io.meghastra.domain.ArchitectureVersionEntity;
import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.WorkloadVersionEntity;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.security.AuthenticatedPrincipal;
import io.meghastra.service.CanonicalIrmService;
import java.util.LinkedHashMap;
import java.util.List;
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
public class WorkloadAndArchitectureController {
  private final CanonicalIrmService irmService;
  private final AuditLogRepository auditRepo;

  public WorkloadAndArchitectureController(
      CanonicalIrmService irmService, AuditLogRepository auditRepo) {
    this.irmService = irmService;
    this.auditRepo = auditRepo;
  }

  @GetMapping({"/api/v1/workloads/templates", "/api/v1/public/calculator/templates"})
  public List<Map<String, Object>> getTemplates() {
    return irmService.getTemplates();
  }

  @GetMapping("/api/v1/workloads/{projectId}")
  public Map<String, Object> getWorkload(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String projectId) {
    requirePrincipal(principal);
    return irmService.getWorkloadDto(projectId, principal.organizationId());
  }

  @PutMapping("/api/v1/workloads/{projectId}")
  public Map<String, Object> updateWorkload(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String projectId,
      @RequestParam(defaultValue = "false") boolean regenerateIrm,
      @RequestBody Map<String, Object> body) {
    requireWriteRole(principal);
    Map<String, Object> updated =
        irmService.updateWorkload(
            projectId, principal.organizationId(), body, regenerateIrm, principal.email());
    audit(
        principal,
        "Architecture",
        "Updated workload specification (v" + updated.get("versionNumber") + ")",
        projectId,
        "Success");
    return updated;
  }

  @GetMapping("/api/v1/workloads/{projectId}/versions")
  public List<WorkloadVersionEntity> getWorkloadVersions(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String projectId) {
    requirePrincipal(principal);
    return irmService.getWorkloadVersions(projectId, principal.organizationId());
  }

  @GetMapping("/api/v1/architectures/{projectId}")
  public Map<String, Object> getArchitecture(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String projectId) {
    requirePrincipal(principal);
    return irmService.getArchitectureDto(projectId, principal.organizationId());
  }

  @PutMapping("/api/v1/architectures/{projectId}")
  public Map<String, Object> updateArchitecture(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String projectId,
      @RequestBody Map<String, Object> body) {
    requireWriteRole(principal);
    Map<String, Object> updated =
        irmService.updateArchitecture(projectId, principal.organizationId(), body, principal.email());
    audit(
        principal,
        "Architecture",
        "Updated Canonical IRM Architecture (" + updated.get("version") + ")",
        projectId,
        "Success");
    return updated;
  }

  @PostMapping("/api/v1/architectures/{projectId}/resources")
  public Map<String, Object> upsertResourceNode(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String projectId,
      @RequestBody Map<String, Object> body) {
    requireWriteRole(principal);
    Map<String, Object> node =
        irmService.upsertResourceNode(projectId, principal.organizationId(), body, principal.email());
    audit(
        principal,
        "Architecture",
        "Upserted IRM resource node: " + node.get("name"),
        String.valueOf(node.get("id")),
        "Success");
    return node;
  }

  @DeleteMapping("/api/v1/architectures/{projectId}/resources/{resourceId}")
  public Map<String, Object> deleteResourceNode(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String projectId,
      @PathVariable String resourceId) {
    requireWriteRole(principal);
    Map<String, Object> res =
        irmService.deleteResourceNode(
            projectId, principal.organizationId(), resourceId, principal.email());
    audit(principal, "Architecture", "Removed IRM resource node", resourceId, "Success");
    return res;
  }

  @PostMapping("/api/v1/architectures/{projectId}/relationships")
  public Map<String, Object> connectResources(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @PathVariable String projectId,
      @RequestBody Map<String, Object> body) {
    requireWriteRole(principal);
    String sourceId = String.valueOf(body.getOrDefault("sourceId", ""));
    String targetId = String.valueOf(body.getOrDefault("targetId", ""));
    String protocol = String.valueOf(body.getOrDefault("protocol", "HTTPS/TLS"));
    Map<String, Object> updated =
        irmService.connectResourceNodes(
            projectId, principal.organizationId(), sourceId, targetId, protocol, principal.email());
    audit(
        principal,
        "Architecture",
        "Connected IRM dependency " + sourceId + " -> " + targetId,
        projectId,
        "Success");
    return updated;
  }

  @PostMapping("/api/v1/architectures/{projectId}/validate")
  public Map<String, Object> validateArchitecture(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String projectId) {
    requirePrincipal(principal);
    return irmService.validateArchitecture(projectId, principal.organizationId());
  }

  @GetMapping("/api/v1/architectures/{projectId}/versions")
  public List<ArchitectureVersionEntity> getArchitectureVersions(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String projectId) {
    requirePrincipal(principal);
    return irmService.getArchitectureVersions(projectId, principal.organizationId());
  }

  @GetMapping("/api/v1/architectures/{projectId}/iac")
  public Map<String, Object> generateOpenTofuBlueprint(
      @AuthenticationPrincipal AuthenticatedPrincipal principal, @PathVariable String projectId) {
    requirePrincipal(principal);
    String hcl = irmService.generateOpenTofuHcl(projectId, principal.organizationId());
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("projectId", projectId);
    out.put("engine", "OpenTofu / Terraform >= 1.6");
    out.put("hcl", hcl);
    return out;
  }

  @GetMapping("/api/v1/infrastructure/resources")
  public List<Map<String, Object>> listInfrastructureInventory(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestParam(required = false) String projectId) {
    requirePrincipal(principal);
    return irmService.listOrganizationResources(principal.organizationId(), projectId);
  }

  private void requirePrincipal(AuthenticatedPrincipal p) {
    if (p == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
    }
  }

  private void requireWriteRole(AuthenticatedPrincipal p) {
    requirePrincipal(p);
    if (p.role() == PlatformRole.VIEWER) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "VIEWER role has read-only access to workloads and IRM architectures.");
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
