package io.meghastra.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.ArchitectureEntity;
import io.meghastra.domain.ArchitectureVersionEntity;
import io.meghastra.domain.InfrastructureResourceEntity;
import io.meghastra.domain.ProjectEntity;
import io.meghastra.domain.ResourceRelationshipEntity;
import io.meghastra.domain.WorkloadEntity;
import io.meghastra.domain.WorkloadVersionEntity;
import io.meghastra.repository.ArchitectureRepository;
import io.meghastra.repository.ArchitectureVersionRepository;
import io.meghastra.repository.InfrastructureResourceRepository;
import io.meghastra.repository.ProjectRepository;
import io.meghastra.repository.ResourceRelationshipRepository;
import io.meghastra.repository.WorkloadRepository;
import io.meghastra.repository.WorkloadVersionRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Authoritative Canonical Infrastructure Resource Model (IRM) Engine.
 * Maintains workloads, versioned architectures, desired vs observed resource states,
 * protocol relationships, topology validation, and OpenTofu HCL blueprint generation.
 */
@Service
public class CanonicalIrmService {
  private static final List<Integer> DEFAULT_ERP_TRAFFIC =
      List.of(
          38, 28, 24, 22, 26, 48, 110, 230, 365, 420, 410, 385,
          350, 370, 395, 360, 310, 265, 220, 195, 175, 140, 92, 55);

  private final ProjectRepository projectRepo;
  private final WorkloadRepository workloadRepo;
  private final WorkloadVersionRepository workloadVersionRepo;
  private final ArchitectureRepository archRepo;
  private final ArchitectureVersionRepository archVersionRepo;
  private final InfrastructureResourceRepository resourceRepo;
  private final ResourceRelationshipRepository relRepo;
  private final ObjectMapper objectMapper;

  public CanonicalIrmService(
      ProjectRepository projectRepo,
      WorkloadRepository workloadRepo,
      WorkloadVersionRepository workloadVersionRepo,
      ArchitectureRepository archRepo,
      ArchitectureVersionRepository archVersionRepo,
      InfrastructureResourceRepository resourceRepo,
      ResourceRelationshipRepository relRepo,
      ObjectMapper objectMapper) {
    this.projectRepo = projectRepo;
    this.workloadRepo = workloadRepo;
    this.workloadVersionRepo = workloadVersionRepo;
    this.archRepo = archRepo;
    this.archVersionRepo = archVersionRepo;
    this.resourceRepo = resourceRepo;
    this.relRepo = relRepo;
    this.objectMapper = objectMapper;
  }

  public List<Map<String, Object>> getTemplates() {
    return List.of(
        templateDef(
            "college-erp",
            "College ERP Platform",
            "Enterprise Portal",
            "Education",
            "Academic ERP handling attendance, exams, fee gateways, and semester registration surges.",
            6500,
            950,
            420,
            800,
            1200,
            false,
            true,
            45000L,
            99.95,
            160,
            DEFAULT_ERP_TRAFFIC),
        templateDef(
            "food-delivery",
            "Hyperlocal Food Delivery",
            "Mobile + API Backend",
            "Logistics & Commerce",
            "Real-time rider telemetry, order dispatch, and lunch/dinner dual-peak spikes.",
            45000,
            4800,
            1150,
            1800,
            4200,
            false,
            false,
            140000L,
            99.99,
            110,
            List.of(180, 110, 65, 45, 40, 60, 140, 290, 460, 520, 690, 980, 1150, 920, 610, 520, 590, 780, 1060, 1140, 1080, 860, 510, 290)),
        templateDef(
            "ecommerce",
            "Omnichannel E-Commerce Storefront",
            "Microservices Platform",
            "Retail E-Commerce",
            "Catalog search, cart checkout, payment webhooks, and flash-sale burst elasticity.",
            28000,
            3200,
            860,
            2400,
            5500,
            true,
            true,
            120000L,
            99.99,
            120,
            List.of(140, 95, 70, 60, 65, 90, 160, 260, 410, 580, 720, 810, 860, 830, 790, 760, 780, 820, 850, 840, 790, 640, 410, 230)),
        templateDef(
            "saas-app",
            "Multi-Tenant B2B SaaS",
            "Web Application",
            "B2B SaaS",
            "Row-level tenant isolation, background analytics queues, and business-hours API load.",
            3200,
            480,
            240,
            500,
            900,
            false,
            true,
            38000L,
            99.95,
            150,
            List.of(25, 20, 18, 18, 22, 35, 75, 145, 210, 240, 235, 220, 195, 215, 230, 225, 190, 140, 95, 70, 55, 45, 35, 28)),
        templateDef(
            "cms",
            "Digital Media & Headless CMS",
            "Web Application",
            "Media & Publishing",
            "CDN-accelerated editorial publishing with high read-to-write cache ratios.",
            18000,
            1500,
            520,
            1500,
            6800,
            false,
            false,
            55000L,
            99.9,
            140,
            List.of(90, 70, 55, 50, 60, 110, 240, 390, 480, 520, 500, 470, 450, 460, 440, 420, 430, 460, 490, 470, 390, 290, 190, 130)),
        templateDef(
            "ai-ml",
            "Enterprise AI/RAG Inference Gateway",
            "AI/ML Inference Service",
            "AI / Data Intensive",
            "Vector retrieval, token streaming, and GPU/CPU hybrid inference workers.",
            4500,
            620,
            310,
            3200,
            2600,
            true,
            true,
            165000L,
            99.95,
            220,
            List.of(40, 32, 28, 25, 30, 45, 95, 175, 260, 305, 310, 295, 270, 290, 305, 295, 260, 210, 165, 135, 110, 85, 65, 50)),
        templateDef(
            "custom",
            "Custom Cloud Workload",
            "Web Application",
            "General",
            "Tailored workload specification with fully editable RPS, storage, and SLA parameters.",
            5000,
            700,
            300,
            600,
            1000,
            false,
            false,
            50000L,
            99.9,
            180,
            DEFAULT_ERP_TRAFFIC));
  }

  @Transactional
  public void ensureProjectIrm(ProjectEntity project, String actorEmail) {
    WorkloadEntity workload =
        workloadRepo
            .findByProjectIdAndOrganizationId(project.getId(), project.getOrganizationId())
            .orElseGet(() -> createDefaultWorkload(project, actorEmail));

    archRepo
        .findByProjectIdAndOrganizationId(project.getId(), project.getOrganizationId())
        .orElseGet(() -> createDefaultArchitectureAndResources(project, workload, actorEmail));
  }

  @Transactional
  public Map<String, Object> getWorkloadDto(String projectId, String orgId) {
    ProjectEntity project = requireOrgProject(projectId, orgId);
    ensureProjectIrm(project, "system@meghastra.io");
    WorkloadEntity wl =
        workloadRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Workload not found."));
    return toWorkloadDto(wl);
  }

  @Transactional
  public Map<String, Object> updateWorkload(
      String projectId,
      String orgId,
      Map<String, Object> body,
      boolean regenerateIrm,
      String actorEmail) {
    ProjectEntity project = requireOrgProject(projectId, orgId);
    ensureProjectIrm(project, actorEmail);
    WorkloadEntity wl =
        workloadRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Workload not found."));

    if (body.get("appName") != null && !String.valueOf(body.get("appName")).isBlank()) {
      wl.setAppName(String.valueOf(body.get("appName")).trim());
    }
    if (body.get("templateId") != null) {
      wl.setTemplateId(String.valueOf(body.get("templateId")));
    }
    if (body.get("appType") != null) {
      wl.setAppType(String.valueOf(body.get("appType")));
    }
    if (body.get("appCategory") != null) {
      wl.setAppCategory(String.valueOf(body.get("appCategory")));
    }
    if (body.get("description") != null) {
      wl.setDescription(String.valueOf(body.get("description")));
    }
    if (body.get("expectedUsers") != null) {
      int users = toInt(body.get("expectedUsers"), wl.getExpectedUsers());
      if (users <= 0) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "expectedUsers must be > 0.");
      }
      wl.setExpectedUsers(users);
    }
    if (body.get("concurrentUsers") != null) {
      wl.setConcurrentUsers(Math.max(1, toInt(body.get("concurrentUsers"), wl.getConcurrentUsers())));
    }
    if (body.get("peakRps") != null) {
      int rps = toInt(body.get("peakRps"), wl.getPeakRps());
      if (rps <= 0) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "peakRps must be > 0.");
      }
      wl.setPeakRps(rps);
    }
    if (body.get("storageGB") != null) {
      wl.setStorageGb(Math.max(1, toInt(body.get("storageGB"), wl.getStorageGb())));
    }
    if (body.get("monthlyDataTransferGB") != null) {
      wl.setMonthlyTransferGb(Math.max(1, toInt(body.get("monthlyDataTransferGB"), wl.getMonthlyTransferGb())));
    }
    if (body.get("osControlRequired") != null) {
      wl.setOsControlRequired(Boolean.TRUE.equals(body.get("osControlRequired")));
    }
    if (body.get("strictDataResidency") != null) {
      wl.setStrictDataResidency(Boolean.TRUE.equals(body.get("strictDataResidency")));
    }
    if (body.get("dataResidencyRegion") != null) {
      wl.setResidencyRegion(String.valueOf(body.get("dataResidencyRegion")));
    }
    if (body.get("monthlyBudgetINR") != null) {
      wl.setMonthlyBudgetInr(Math.max(1000L, toLong(body.get("monthlyBudgetINR"), wl.getMonthlyBudgetInr())));
    }
    if (body.get("availabilityTargetPct") != null) {
      wl.setAvailabilityTargetPct(toDouble(body.get("availabilityTargetPct"), wl.getAvailabilityTargetPct()));
    }
    if (body.get("maxLatencyMs") != null) {
      wl.setMaxLatencyMs(Math.max(10, toInt(body.get("maxLatencyMs"), wl.getMaxLatencyMs())));
    }
    if (body.get("hourlyTrafficRps") instanceof List<?> curve && curve.size() == 24) {
      List<Integer> cleanCurve = curve.stream().map(v -> Math.max(1, toInt(v, 50))).toList();
      wl.setHourlyTrafficJson(writeJson(cleanCurve));
      int maxCurve = cleanCurve.stream().mapToInt(Integer::intValue).max().orElse(wl.getPeakRps());
      if (body.get("peakRps") == null) {
        wl.setPeakRps(maxCurve);
      }
    }

    wl.setVersionNumber(wl.getVersionNumber() + 1);
    wl.setUpdatedAt(Instant.now());
    workloadRepo.save(wl);

    workloadVersionRepo.save(
        new WorkloadVersionEntity(
            "wlv-" + UUID.randomUUID().toString().substring(0, 8),
            wl.getId(),
            orgId,
            wl.getVersionNumber(),
            writeJson(toWorkloadDto(wl)),
            actorEmail));

    if (regenerateIrm) {
      ArchitectureEntity arch =
          archRepo
              .findByProjectIdAndOrganizationId(projectId, orgId)
              .orElseGet(() -> createDefaultArchitectureAndResources(project, wl, actorEmail));
      String recService =
          wl.isOsControlRequired()
              ? "IaaS"
              : (wl.getExpectedUsers() <= 250 && wl.getPeakRps() <= 80 ? "SaaS" : "PaaS");
      String recDeploy =
          wl.isStrictDataResidency()
              ? ("Education".equalsIgnoreCase(wl.getAppCategory()) ? "Community Cloud" : "Hybrid Cloud")
              : "Public Cloud";
      arch.setServiceModel(recService);
      arch.setDeploymentModel(recDeploy);
      arch.setVersionTag(bumpVersionTag(arch.getVersionTag()));
      arch.setUpdatedAt(Instant.now());
      archRepo.save(arch);
      synthesizeCanonicalGraph(project, wl, arch, actorEmail);
    }

    return toWorkloadDto(wl);
  }

  @Transactional(readOnly = true)
  public List<WorkloadVersionEntity> getWorkloadVersions(String projectId, String orgId) {
    WorkloadEntity wl =
        workloadRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Workload not found."));
    return workloadVersionRepo.findByWorkloadIdAndOrganizationIdOrderByVersionNumberDesc(
        wl.getId(), orgId);
  }

  @Transactional
  public Map<String, Object> getArchitectureDto(String projectId, String orgId) {
    ProjectEntity project = requireOrgProject(projectId, orgId);
    ensureProjectIrm(project, "system@meghastra.io");
    ArchitectureEntity arch =
        archRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Architecture not found."));
    return buildArchitectureDto(arch);
  }

  @SuppressWarnings("unchecked")
  @Transactional
  public Map<String, Object> updateArchitecture(
      String projectId, String orgId, Map<String, Object> body, String actorEmail) {
    ProjectEntity project = requireOrgProject(projectId, orgId);
    ensureProjectIrm(project, actorEmail);
    WorkloadEntity wl =
        workloadRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Workload not found."));
    ArchitectureEntity arch =
        archRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Architecture not found."));

    boolean topologyFlagChanged = false;
    if (body.get("serviceModel") != null) {
      arch.setServiceModel(String.valueOf(body.get("serviceModel")));
      topologyFlagChanged = true;
    }
    if (body.get("deploymentModel") != null) {
      arch.setDeploymentModel(String.valueOf(body.get("deploymentModel")));
    }
    if (body.get("primaryProvider") != null) {
      arch.setPrimaryProvider(String.valueOf(body.get("primaryProvider")));
      topologyFlagChanged = true;
    }
    if (body.get("primaryRegion") != null) {
      arch.setPrimaryRegion(String.valueOf(body.get("primaryRegion")));
      project.setRegion(arch.getPrimaryRegion());
    }
    if (body.get("multiAz") != null) {
      arch.setMultiAz(Boolean.TRUE.equals(body.get("multiAz")));
    }
    if (body.get("cdnEnabled") != null) {
      arch.setCdnEnabled(Boolean.TRUE.equals(body.get("cdnEnabled")));
      topologyFlagChanged = true;
    }
    if (body.get("wafEnabled") != null) {
      arch.setWafEnabled(Boolean.TRUE.equals(body.get("wafEnabled")));
      topologyFlagChanged = true;
    }
    if (body.get("cacheEnabled") != null) {
      arch.setCacheEnabled(Boolean.TRUE.equals(body.get("cacheEnabled")));
      topologyFlagChanged = true;
    }
    if (body.get("automatedBackups") != null) {
      arch.setAutomatedBackups(Boolean.TRUE.equals(body.get("automatedBackups")));
      topologyFlagChanged = true;
    }
    if (body.get("monitoringEnabled") != null) {
      arch.setMonitoringEnabled(Boolean.TRUE.equals(body.get("monitoringEnabled")));
      topologyFlagChanged = true;
    }
    if (body.get("autoscaling") instanceof Map<?, ?> scalingPatch) {
      Map<String, Object> existing = parseScalingPolicy(arch.getScalingPolicyJson());
      existing.putAll((Map<String, Object>) scalingPatch);
      arch.setScalingPolicyJson(writeJson(existing));
    }

    arch.setVersionTag(bumpVersionTag(arch.getVersionTag()));
    arch.setUpdatedAt(Instant.now());
    archRepo.save(arch);

    if (Boolean.TRUE.equals(body.get("regenerate"))) {
      synthesizeCanonicalGraph(project, wl, arch, actorEmail);
    } else if (body.get("resources") instanceof List<?> rawResources) {
      persistClientResourceGraph(project, arch, (List<Map<String, Object>>) rawResources, actorEmail);
    } else if (topologyFlagChanged) {
      synthesizeCanonicalGraph(project, wl, arch, actorEmail);
    } else {
      snapshotArchitectureVersion(arch, actorEmail);
    }

    return buildArchitectureDto(arch);
  }

  @SuppressWarnings("unchecked")
  @Transactional
  public Map<String, Object> upsertResourceNode(
      String projectId, String orgId, Map<String, Object> nodeBody, String actorEmail) {
    ProjectEntity project = requireOrgProject(projectId, orgId);
    ensureProjectIrm(project, actorEmail);
    ArchitectureEntity arch =
        archRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Architecture not found."));

    String nodeId =
        nodeBody.get("id") != null && !String.valueOf(nodeBody.get("id")).isBlank()
            ? String.valueOf(nodeBody.get("id"))
            : "res-" + UUID.randomUUID().toString().substring(0, 8);

    InfrastructureResourceEntity entity =
        resourceRepo.findById(nodeId).orElseGet(InfrastructureResourceEntity::new);
    if (entity.getOrganizationId() != null && !orgId.equals(entity.getOrganizationId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-tenant resource mutation blocked.");
    }

    entity.setId(nodeId);
    entity.setArchitectureId(arch.getId());
    entity.setOrganizationId(orgId);
    entity.setWorkspaceId(project.getWorkspaceId());
    entity.setProjectId(projectId);
    entity.setResourceKey(
        String.valueOf(
            nodeBody.getOrDefault(
                "resourceId",
                entity.getResourceKey() != null
                    ? entity.getResourceKey()
                    : "irm-" + nodeId.substring(Math.max(0, nodeId.length() - 6)))));
    if (nodeBody.get("name") != null) entity.setName(String.valueOf(nodeBody.get("name")));
    else if (entity.getName() == null) entity.setName("Cloud Resource");

    if (nodeBody.get("category") != null) entity.setCategory(String.valueOf(nodeBody.get("category")));
    else if (entity.getCategory() == null) entity.setCategory("compute");

    entity.setProvider(String.valueOf(nodeBody.getOrDefault("provider", arch.getPrimaryProvider())));
    entity.setRegion(String.valueOf(nodeBody.getOrDefault("region", arch.getPrimaryRegion())));
    entity.setEnvironment(
        String.valueOf(
            nodeBody.getOrDefault("environment", project.getEnvironment().toLowerCase(Locale.ROOT))));
    entity.setServiceModel(
        String.valueOf(nodeBody.getOrDefault("serviceModel", arch.getServiceModel())));
    if (nodeBody.get("tier") != null) entity.setTier(String.valueOf(nodeBody.get("tier")));
    if (nodeBody.get("replicas") != null) {
      entity.setReplicas(Math.max(1, toInt(nodeBody.get("replicas"), entity.getReplicas())));
    }
    if (nodeBody.get("vcpu") != null) entity.setVcpu(toInt(nodeBody.get("vcpu"), 2));
    if (nodeBody.get("memoryGB") != null) entity.setMemoryGb(toInt(nodeBody.get("memoryGB"), 4));
    if (nodeBody.get("storageGB") != null) entity.setStorageGb(toInt(nodeBody.get("storageGB"), 50));
    if (nodeBody.get("capacityRps") != null) entity.setCapacityRps(toInt(nodeBody.get("capacityRps"), 280));
    entity.setStatus(String.valueOf(nodeBody.getOrDefault("status", entity.getStatus() != null ? entity.getStatus() : "simulated")));
    entity.setHealth(String.valueOf(nodeBody.getOrDefault("health", entity.getHealth() != null ? entity.getHealth() : "simulated")));
    if (nodeBody.get("utilizationPct") != null) {
      entity.setUtilizationPct(toInt(nodeBody.get("utilizationPct"), entity.getUtilizationPct()));
    }
    if (nodeBody.get("monthlyCostINR") != null) {
      entity.setMonthlyCostInr(Math.max(0L, toLong(nodeBody.get("monthlyCostINR"), entity.getMonthlyCostInr())));
    }
    if (nodeBody.get("position") instanceof Map<?, ?> pos) {
      entity.setPosX(toInt(pos.get("x"), entity.getPosX()));
      entity.setPosY(toInt(pos.get("y"), entity.getPosY()));
    }
    Map<String, Object> desiredConfig =
        nodeBody.get("config") instanceof Map<?, ?> cfg
            ? new LinkedHashMap<>((Map<String, Object>) cfg)
            : parseMap(entity.getDesiredStateJson());
    desiredConfig.put("replicas", entity.getReplicas());
    if (entity.getTier() != null) desiredConfig.put("tier", entity.getTier());
    entity.setDesiredStateJson(writeJson(desiredConfig));
    if (entity.getObservedStateJson() == null) {
      entity.setObservedStateJson(writeJson(Map.of("state", "UNPROVISIONED_SANDBOX")));
      entity.setDriftStatus("UNPROVISIONED_SANDBOX");
    } else if (!entity.getDesiredStateJson().equals(entity.getObservedStateJson())) {
      entity.setDriftStatus("DRIFTED");
    }
    entity.setSimulated(nodeBody.get("isSimulated") == null || Boolean.TRUE.equals(nodeBody.get("isSimulated")));
    entity.setUpdatedAt(Instant.now());
    resourceRepo.save(entity);

    recalculateProjectTotals(project, arch);
    return toResourceDto(entity, relRepo.findByArchitectureId(arch.getId()));
  }

  @Transactional
  public Map<String, Object> deleteResourceNode(
      String projectId, String orgId, String resourceId, String actorEmail) {
    ProjectEntity project = requireOrgProject(projectId, orgId);
    ArchitectureEntity arch =
        archRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Architecture not found."));
    InfrastructureResourceEntity res =
        resourceRepo
            .findById(resourceId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Resource node not found."));
    if (!orgId.equals(res.getOrganizationId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-tenant resource deletion blocked.");
    }
    relRepo.deleteBySourceResourceIdOrTargetResourceId(resourceId, resourceId);
    resourceRepo.delete(res);
    arch.setVersionTag(bumpVersionTag(arch.getVersionTag()));
    arch.setUpdatedAt(Instant.now());
    archRepo.save(arch);
    recalculateProjectTotals(project, arch);
    snapshotArchitectureVersion(arch, actorEmail);
    return Map.of("deleted", true, "id", resourceId);
  }

  @Transactional
  public Map<String, Object> connectResourceNodes(
      String projectId,
      String orgId,
      String sourceId,
      String targetId,
      String protocol,
      String actorEmail) {
    requireOrgProject(projectId, orgId);
    ArchitectureEntity arch =
        archRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Architecture not found."));
    InfrastructureResourceEntity src =
        resourceRepo
            .findById(sourceId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Source node not found."));
    InfrastructureResourceEntity dst =
        resourceRepo
            .findById(targetId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Target node not found."));
    if (!orgId.equals(src.getOrganizationId()) || !orgId.equals(dst.getOrganizationId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-tenant relationship blocked.");
    }
    if (sourceId.equals(targetId)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Self-referential dependency not allowed.");
    }

    boolean exists =
        relRepo.findByArchitectureId(arch.getId()).stream()
            .anyMatch(r -> r.getSourceResourceId().equals(sourceId) && r.getTargetResourceId().equals(targetId));
    if (!exists) {
      relRepo.save(
          new ResourceRelationshipEntity(
              "rel-" + UUID.randomUUID().toString().substring(0, 8),
              arch.getId(),
              orgId,
              sourceId,
              targetId,
              protocol == null || protocol.isBlank() ? "HTTPS/TLS" : protocol));
    }
    return buildArchitectureDto(arch);
  }

  @Transactional(readOnly = true)
  public Map<String, Object> validateArchitecture(String projectId, String orgId) {
    ProjectEntity project = requireOrgProject(projectId, orgId);
    WorkloadEntity wl =
        workloadRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Workload not found."));
    ArchitectureEntity arch =
        archRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Architecture not found."));
    List<InfrastructureResourceEntity> nodes =
        resourceRepo.findByArchitectureIdOrderByPosXAscPosYAsc(arch.getId());
    List<ResourceRelationshipEntity> edges = relRepo.findByArchitectureId(arch.getId());

    boolean hasLb = nodes.stream().anyMatch(n -> "load-balancer".equals(n.getCategory()));
    boolean hasWaf = arch.isWafEnabled() || nodes.stream().anyMatch(n -> "security".equals(n.getCategory()));
    boolean hasDb = nodes.stream().anyMatch(n -> "database".equals(n.getCategory()));
    boolean hasBackup = arch.isAutomatedBackups() || nodes.stream().anyMatch(n -> "backup".equals(n.getCategory()));
    boolean hasMonitoring = arch.isMonitoringEnabled() || nodes.stream().anyMatch(n -> "monitoring".equals(n.getCategory()));
    boolean slaNeedsMultiAz = wl.getAvailabilityTargetPct() >= 99.95;
    boolean multiAzPass = !slaNeedsMultiAz || arch.isMultiAz();

    List<Map<String, Object>> checks = new ArrayList<>();
    checks.add(
        validationItem(
            "IRM-VAL-01",
            "Ingress Load Balancing",
            hasLb || wl.getPeakRps() <= 100,
            hasLb
                ? "Active L7 load balancer distributes traffic across compute replicas."
                : "Peak RPS exceeds single-node threshold without a load balancer node."));
    checks.add(
        validationItem(
            "IRM-VAL-02",
            "WAF & Edge Security Perimeter",
            hasWaf,
            hasWaf
                ? "Managed WAF and TLS termination protect public ingress."
                : "Public ingress lacks WAF protection; enable WAF in Architecture Designer."));
    checks.add(
        validationItem(
            "IRM-VAL-03",
            "Multi-AZ Availability Alignment",
            multiAzPass,
            multiAzPass
                ? "Multi-AZ topology satisfies " + wl.getAvailabilityTargetPct() + "% SLA target."
                : "SLA target " + wl.getAvailabilityTargetPct() + "% requires Multi-AZ failover."));
    checks.add(
        validationItem(
            "IRM-VAL-04",
            "Stateful Database PITR Backups",
            !hasDb || hasBackup,
            (!hasDb || hasBackup)
                ? "Automated point-in-time recovery backups protect primary database."
                : "Database resource detected without automated backup policy."));
    checks.add(
        validationItem(
            "IRM-VAL-05",
            "Observability & Telemetry Coverage",
            hasMonitoring,
            hasMonitoring
                ? "OpenTelemetry metrics & alert collector attached to topology."
                : "Monitoring agent disabled; SLA breaches will not trigger incident alerts."));

    long passed = checks.stream().filter(c -> Boolean.TRUE.equals(c.get("passed"))).count();
    int score = (int) Math.round((passed * 100.0) / checks.size());

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("projectId", project.getId());
    out.put("architectureVersion", arch.getVersionTag());
    out.put("valid", passed == checks.size());
    out.put("score", score);
    out.put("resourceCount", nodes.size());
    out.put("relationshipCount", edges.size());
    out.put("checks", checks);
    return out;
  }

  @Transactional(readOnly = true)
  public List<ArchitectureVersionEntity> getArchitectureVersions(String projectId, String orgId) {
    ArchitectureEntity arch =
        archRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Architecture not found."));
    return archVersionRepo.findByArchitectureIdAndOrganizationIdOrderByCreatedAtDesc(
        arch.getId(), orgId);
  }

  @Transactional(readOnly = true)
  public String generateOpenTofuHcl(String projectId, String orgId) {
    ProjectEntity project = requireOrgProject(projectId, orgId);
    ArchitectureEntity arch =
        archRepo
            .findByProjectIdAndOrganizationId(projectId, orgId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Architecture not found."));
    List<InfrastructureResourceEntity> nodes =
        resourceRepo.findByArchitectureIdOrderByPosXAscPosYAsc(arch.getId());

    StringBuilder hcl = new StringBuilder();
    hcl.append("# ============================================================================\n");
    hcl.append("# MEGHASTRA Canonical IRM -> OpenTofu / Terraform Blueprint\n");
    hcl.append("# Project: ").append(project.getName()).append(" (").append(project.getId()).append(")\n");
    hcl.append("# IRM Version: ").append(arch.getVersionTag()).append(" | Provider: ").append(arch.getPrimaryProvider()).append("\n");
    hcl.append("# Service Model: ").append(arch.getServiceModel()).append(" | Deployment: ").append(arch.getDeploymentModel()).append("\n");
    hcl.append("# ============================================================================\n\n");

    hcl.append("terraform {\n  required_version = \">= 1.6.0\"\n}\n\n");
    hcl.append("provider \"").append(arch.getPrimaryProvider()).append("\" {\n");
    hcl.append("  region = \"").append(arch.getPrimaryRegion().split(" ")[0]).append("\"\n}\n\n");

    for (InfrastructureResourceEntity n : nodes) {
      if ("users".equals(n.getCategory())) continue;
      String tfName = n.getResourceKey().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9_]", "_");
      hcl.append("resource \"meghastra_irm_").append(n.getCategory().replace('-', '_')).append("\" \"")
          .append(tfName).append("\" {\n");
      hcl.append("  name               = \"").append(n.getName()).append("\"\n");
      hcl.append("  environment        = \"").append(n.getEnvironment()).append("\"\n");
      hcl.append("  service_model      = \"").append(n.getServiceModel()).append("\"\n");
      hcl.append("  replicas           = ").append(n.getReplicas()).append("\n");
      if (n.getTier() != null) {
        hcl.append("  instance_tier      = \"").append(n.getTier()).append("\"\n");
      }
      if (n.getStorageGb() != null) {
        hcl.append("  storage_gb         = ").append(n.getStorageGb()).append("\n");
      }
      hcl.append("  multi_az           = ").append(arch.isMultiAz()).append("\n");
      hcl.append("  estimated_cost_inr = ").append(n.getMonthlyCostInr()).append("\n");
      hcl.append("}\n\n");
    }
    return hcl.toString();
  }

  @Transactional
  public List<Map<String, Object>> listOrganizationResources(String orgId, String projectId) {
    List<ProjectEntity> projects =
        projectRepo.findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(orgId);
    for (ProjectEntity p : projects) {
      ensureProjectIrm(p, "system@meghastra.io");
    }
    List<InfrastructureResourceEntity> list =
        (projectId != null && !projectId.isBlank())
            ? resourceRepo.findByOrganizationIdAndProjectIdOrderByPosXAsc(orgId, projectId)
            : resourceRepo.findByOrganizationIdOrderByProjectIdAscPosXAsc(orgId);
    Map<String, List<ResourceRelationshipEntity>> relByArch = new HashMap<>();
    return list.stream()
        .map(
            r -> {
              List<ResourceRelationshipEntity> rels =
                  relByArch.computeIfAbsent(r.getArchitectureId(), relRepo::findByArchitectureId);
              return toResourceDto(r, rels);
            })
        .toList();
  }

  // --- Internal Builders ---

  private WorkloadEntity createDefaultWorkload(ProjectEntity project, String actorEmail) {
    boolean isAiProject = project.getName().toLowerCase(Locale.ROOT).contains("ai");
    WorkloadEntity wl = new WorkloadEntity();
    wl.setId("wl-" + UUID.randomUUID().toString().substring(0, 8));
    wl.setOrganizationId(project.getOrganizationId());
    wl.setWorkspaceId(project.getWorkspaceId());
    wl.setProjectId(project.getId());
    wl.setAppName(project.getName());
    wl.setTemplateId(isAiProject ? "ai-ml" : "college-erp");
    wl.setAppType(isAiProject ? "AI/ML Inference Service" : "Enterprise Portal");
    wl.setAppCategory(isAiProject ? "AI / Data Intensive" : "Education");
    wl.setDescription(
        project.getDescription() != null
            ? project.getDescription()
            : "Production enterprise workload managed in MEGHASTRA Canonical IRM.");
    wl.setExpectedUsers(isAiProject ? 4500 : 6500);
    wl.setConcurrentUsers(isAiProject ? 620 : 950);
    wl.setPeakRps(isAiProject ? 310 : 420);
    wl.setStorageGb(isAiProject ? 1600 : 800);
    wl.setMonthlyTransferGb(isAiProject ? 2100 : 1200);
    wl.setOsControlRequired(isAiProject);
    wl.setStrictDataResidency(true);
    wl.setResidencyRegion(project.getRegion());
    wl.setMonthlyBudgetInr(project.getMonthlyBudgetInr());
    wl.setAvailabilityTargetPct(99.95);
    wl.setMaxLatencyMs(160);
    wl.setHourlyTrafficJson(writeJson(DEFAULT_ERP_TRAFFIC));
    wl.setVersionNumber(1);
    wl.setUpdatedAt(Instant.now());
    workloadRepo.save(wl);

    workloadVersionRepo.save(
        new WorkloadVersionEntity(
            "wlv-" + UUID.randomUUID().toString().substring(0, 8),
            wl.getId(),
            project.getOrganizationId(),
            1,
            writeJson(toWorkloadDto(wl)),
            actorEmail));
    return wl;
  }

  private ArchitectureEntity createDefaultArchitectureAndResources(
      ProjectEntity project, WorkloadEntity wl, String actorEmail) {
    ArchitectureEntity arch = new ArchitectureEntity();
    arch.setId("arch-" + UUID.randomUUID().toString().substring(0, 8));
    arch.setOrganizationId(project.getOrganizationId());
    arch.setWorkspaceId(project.getWorkspaceId());
    arch.setProjectId(project.getId());
    arch.setVersionTag("v1.0.0");
    arch.setServiceModel(wl.isOsControlRequired() ? "IaaS" : "PaaS");
    arch.setDeploymentModel(
        wl.isStrictDataResidency()
            ? ("Education".equalsIgnoreCase(wl.getAppCategory()) ? "Community Cloud" : "Hybrid Cloud")
            : "Public Cloud");
    arch.setPrimaryProvider("aws");
    arch.setPrimaryRegion(project.getRegion());
    arch.setMultiAz(true);
    arch.setCdnEnabled(true);
    arch.setWafEnabled(true);
    arch.setCacheEnabled(true);
    arch.setAutomatedBackups(true);
    arch.setMonitoringEnabled(true);
    arch.setScalingPolicyJson(
        writeJson(
            Map.of(
                "enabled", true,
                "minInstances", 1,
                "maxInstances", 8,
                "targetUtilizationPct", 70,
                "scaleUpDelayHours", 1,
                "cooldownMinutes", 15,
                "instanceTier", wl.getPeakRps() <= 160 ? "small" : (wl.getPeakRps() <= 600 ? "medium" : "large"),
                "predictivePrewarm", false)));
    arch.setUpdatedAt(Instant.now());
    archRepo.save(arch);

    synthesizeCanonicalGraph(project, wl, arch, actorEmail);
    return arch;
  }

  private void synthesizeCanonicalGraph(
      ProjectEntity project, WorkloadEntity wl, ArchitectureEntity arch, String actorEmail) {
    relRepo.deleteByArchitectureId(arch.getId());
    resourceRepo.deleteByArchitectureId(arch.getId());

    String pfx = project.getId().replaceAll("[^a-zA-Z0-9]", "");
    String suffix = pfx.substring(Math.max(0, pfx.length() - 6));

    int computeReplicas = Math.max(2, (int) Math.ceil(wl.getPeakRps() / 196.0));
    long computeCost =
        "IaaS".equals(arch.getServiceModel())
            ? computeReplicas * 8L * 720L
            : Math.max(1, (int) Math.ceil(wl.getPeakRps() / 140.0)) * 6L * 720L;
    long dbCost = 4320L;
    long storageCost = wl.getStorageGb() * 2L;
    long cdnCost = arch.isCdnEnabled() ? Math.round(wl.getMonthlyTransferGb() * 2.5) : 0L;

    List<InfrastructureResourceEntity> nodes = new ArrayList<>();
    InfrastructureResourceEntity nUsers =
        buildNode(arch, project, "res-users-" + suffix, "ext-client-traffic", "Client & End-User Traffic", "users", 40, 220, 1, null, null, null, null, wl.getPeakRps(), 0L);
    InfrastructureResourceEntity nDns =
        buildNode(arch, project, "res-dns-" + suffix, "route53-dns-zone", "Authoritative DNS & Geo-Routing", "dns", 230, 110, 1, null, null, null, null, 10000, 450L);
    InfrastructureResourceEntity nCdn =
        arch.isCdnEnabled()
            ? buildNode(arch, project, "res-cdn-" + suffix, "edge-cdn-pop", "Global Edge CDN Distribution", "cdn", 230, 310, 1, null, null, null, null, 5000, cdnCost)
            : null;
    InfrastructureResourceEntity nWaf =
        arch.isWafEnabled()
            ? buildNode(arch, project, "res-waf-" + suffix, "waf-shield-01", "L7 WAF & DDoS Shield", "security", 430, 220, 1, null, null, null, null, 5000, 1200L)
            : null;
    InfrastructureResourceEntity nLb =
        buildNode(arch, project, "res-lb-" + suffix, "alb-ingress-01", "Multi-AZ Application Load Balancer", "load-balancer", 630, 220, 2, null, 2, 4, null, 2500, 1800L);
    InfrastructureResourceEntity nApp =
        buildNode(
            arch,
            project,
            "res-app-" + suffix,
            "asg-app-compute-01",
            "IaaS".equals(arch.getServiceModel()) ? "Autoscaled VM Compute Cluster" : "Managed PaaS App Runtime",
            "IaaS".equals(arch.getServiceModel()) ? "compute" : "app-server",
            850,
            220,
            computeReplicas,
            wl.getPeakRps() <= 160 ? "small" : (wl.getPeakRps() <= 600 ? "medium" : "large"),
            4,
            8,
            40,
            computeReplicas * 280,
            computeCost);
    InfrastructureResourceEntity nCache =
        arch.isCacheEnabled()
            ? buildNode(arch, project, "res-cache-" + suffix, "redis-cluster-01", "In-Memory Redis Session & Query Cache", "cache", 1080, 100, 2, "small", 2, 8, 20, 4000, 2160L)
            : null;
    InfrastructureResourceEntity nDb =
        buildNode(arch, project, "res-db-" + suffix, "pg-primary-ha", "PostgreSQL Multi-AZ Relational Cluster", "database", 1080, 240, arch.isMultiAz() ? 2 : 1, "medium", 4, 16, wl.getStorageGb() / 2, 1200, dbCost);
    InfrastructureResourceEntity nStorage =
        buildNode(arch, project, "res-obj-" + suffix, "s3-encrypted-vault", "Encrypted Object Storage Bucket", "storage", 1080, 380, 1, null, null, null, wl.getStorageGb(), null, storageCost);
    InfrastructureResourceEntity nBackup =
        arch.isAutomatedBackups()
            ? buildNode(arch, project, "res-bkp-" + suffix, "pitr-vault-01", "Immutable PITR Snapshot Vault", "backup", 1300, 240, 1, null, null, null, wl.getStorageGb(), null, 950L)
            : null;
    InfrastructureResourceEntity nMon =
        arch.isMonitoringEnabled()
            ? buildNode(arch, project, "res-mon-" + suffix, "otel-collector-01", "OpenTelemetry & SLO Alert Collector", "monitoring", 850, 410, 1, "small", 2, 4, 50, null, 850L)
            : null;

    nodes.add(nUsers);
    nodes.add(nDns);
    if (nCdn != null) nodes.add(nCdn);
    if (nWaf != null) nodes.add(nWaf);
    nodes.add(nLb);
    nodes.add(nApp);
    if (nCache != null) nodes.add(nCache);
    nodes.add(nDb);
    nodes.add(nStorage);
    if (nBackup != null) nodes.add(nBackup);
    if (nMon != null) nodes.add(nMon);

    resourceRepo.saveAll(nodes);

    List<ResourceRelationshipEntity> edges = new ArrayList<>();
    edges.add(edge(arch, nUsers, nDns, "DNS/UDP-53"));
    if (nCdn != null) {
      edges.add(edge(arch, nUsers, nCdn, "HTTPS/443"));
      edges.add(edge(arch, nCdn, nWaf != null ? nWaf : nLb, "HTTPS/Origin"));
    }
    edges.add(edge(arch, nDns, nWaf != null ? nWaf : nLb, "HTTPS/443"));
    if (nWaf != null) {
      edges.add(edge(arch, nWaf, nLb, "Inspected-TLS"));
    }
    edges.add(edge(arch, nLb, nApp, "HTTP/2"));
    if (nCache != null) edges.add(edge(arch, nApp, nCache, "RESP/6379"));
    edges.add(edge(arch, nApp, nDb, "PostgreSQL/5432"));
    edges.add(edge(arch, nApp, nStorage, "S3-HTTPS"));
    if (nBackup != null) edges.add(edge(arch, nDb, nBackup, "WAL-PITR"));
    if (nMon != null) {
      edges.add(edge(arch, nApp, nMon, "OTLP/4317"));
      edges.add(edge(arch, nDb, nMon, "Metrics/9187"));
    }
    relRepo.saveAll(edges);

    recalculateProjectTotals(project, arch);
    snapshotArchitectureVersion(arch, actorEmail);
  }

  private void persistClientResourceGraph(
      ProjectEntity project,
      ArchitectureEntity arch,
      List<Map<String, Object>> rawResources,
      String actorEmail) {
    relRepo.deleteByArchitectureId(arch.getId());
    resourceRepo.deleteByArchitectureId(arch.getId());

    List<InfrastructureResourceEntity> savedNodes = new ArrayList<>();
    Map<String, List<String>> pendingDeps = new LinkedHashMap<>();

    for (Map<String, Object> item : rawResources) {
      String id =
          item.get("id") != null
              ? String.valueOf(item.get("id"))
              : "res-" + UUID.randomUUID().toString().substring(0, 8);
      InfrastructureResourceEntity n = new InfrastructureResourceEntity();
      n.setId(id);
      n.setArchitectureId(arch.getId());
      n.setOrganizationId(project.getOrganizationId());
      n.setWorkspaceId(project.getWorkspaceId());
      n.setProjectId(project.getId());
      n.setResourceKey(String.valueOf(item.getOrDefault("resourceId", id)));
      n.setName(String.valueOf(item.getOrDefault("name", "Resource")));
      n.setCategory(String.valueOf(item.getOrDefault("category", "compute")));
      n.setProvider(String.valueOf(item.getOrDefault("provider", arch.getPrimaryProvider())));
      n.setRegion(String.valueOf(item.getOrDefault("region", arch.getPrimaryRegion())));
      n.setEnvironment(String.valueOf(item.getOrDefault("environment", "simulation")));
      n.setServiceModel(String.valueOf(item.getOrDefault("serviceModel", arch.getServiceModel())));
      if (item.get("tier") != null) n.setTier(String.valueOf(item.get("tier")));
      n.setReplicas(Math.max(1, toInt(item.get("replicas"), 1)));
      if (item.get("vcpu") != null) n.setVcpu(toInt(item.get("vcpu"), 2));
      if (item.get("memoryGB") != null) n.setMemoryGb(toInt(item.get("memoryGB"), 4));
      if (item.get("storageGB") != null) n.setStorageGb(toInt(item.get("storageGB"), 50));
      if (item.get("capacityRps") != null) n.setCapacityRps(toInt(item.get("capacityRps"), 280));
      n.setStatus(String.valueOf(item.getOrDefault("status", "simulated")));
      n.setHealth(String.valueOf(item.getOrDefault("health", "simulated")));
      n.setUtilizationPct(toInt(item.get("utilizationPct"), 48));
      n.setMonthlyCostInr(toLong(item.get("monthlyCostINR"), 0L));
      if (item.get("position") instanceof Map<?, ?> pos) {
        n.setPosX(toInt(pos.get("x"), 150));
        n.setPosY(toInt(pos.get("y"), 150));
      }
      n.setDesiredStateJson(writeJson(item.getOrDefault("config", Map.of("replicas", n.getReplicas()))));
      n.setObservedStateJson(writeJson(Map.of("state", "SANDBOX_SYNCED")));
      n.setDriftStatus("IN_SYNC");
      n.setSimulated(item.get("isSimulated") == null || Boolean.TRUE.equals(item.get("isSimulated")));
      n.setUpdatedAt(Instant.now());
      savedNodes.add(n);

      if (item.get("dependencies") instanceof List<?> deps) {
        pendingDeps.put(id, deps.stream().map(String::valueOf).toList());
      }
    }
    resourceRepo.saveAll(savedNodes);

    List<String> validIds = savedNodes.stream().map(InfrastructureResourceEntity::getId).toList();
    List<ResourceRelationshipEntity> edges = new ArrayList<>();
    for (var entry : pendingDeps.entrySet()) {
      for (String dstId : entry.getValue()) {
        if (validIds.contains(dstId) && !entry.getKey().equals(dstId)) {
          edges.add(
              new ResourceRelationshipEntity(
                  "rel-" + UUID.randomUUID().toString().substring(0, 8),
                  arch.getId(),
                  project.getOrganizationId(),
                  entry.getKey(),
                  dstId,
                  "HTTPS/TLS"));
        }
      }
    }
    relRepo.saveAll(edges);

    recalculateProjectTotals(project, arch);
    snapshotArchitectureVersion(arch, actorEmail);
  }

  private void recalculateProjectTotals(ProjectEntity project, ArchitectureEntity arch) {
    List<InfrastructureResourceEntity> all =
        resourceRepo.findByArchitectureIdOrderByPosXAscPosYAsc(arch.getId());
    int count = (int) all.stream().filter(r -> !"users".equals(r.getCategory())).count();
    long spend = all.stream().mapToLong(InfrastructureResourceEntity::getMonthlyCostInr).sum();
    project.setResourceCount(count);
    project.setMonthlySpendInr(spend);
    project.setUpdatedAt(Instant.now());
    projectRepo.save(project);
  }

  private void snapshotArchitectureVersion(ArchitectureEntity arch, String actorEmail) {
    archVersionRepo.save(
        new ArchitectureVersionEntity(
            "arv-" + UUID.randomUUID().toString().substring(0, 8),
            arch.getId(),
            arch.getOrganizationId(),
            arch.getVersionTag(),
            writeJson(buildArchitectureDto(arch)),
            actorEmail));
  }

  private InfrastructureResourceEntity buildNode(
      ArchitectureEntity arch,
      ProjectEntity project,
      String id,
      String key,
      String name,
      String category,
      int x,
      int y,
      int replicas,
      String tier,
      Integer vcpu,
      Integer memGb,
      Integer storageGb,
      Integer capRps,
      long costInr) {
    InfrastructureResourceEntity n = new InfrastructureResourceEntity();
    n.setId(id);
    n.setArchitectureId(arch.getId());
    n.setOrganizationId(project.getOrganizationId());
    n.setWorkspaceId(project.getWorkspaceId());
    n.setProjectId(project.getId());
    n.setResourceKey(key);
    n.setName(name);
    n.setCategory(category);
    n.setProvider(arch.getPrimaryProvider());
    n.setRegion(arch.getPrimaryRegion());
    n.setEnvironment("simulation");
    n.setServiceModel(arch.getServiceModel());
    n.setTier(tier);
    n.setReplicas(replicas);
    n.setVcpu(vcpu);
    n.setMemoryGb(memGb);
    n.setStorageGb(storageGb);
    n.setCapacityRps(capRps);
    n.setStatus("simulated");
    n.setHealth("simulated");
    n.setUtilizationPct("database".equals(category) ? 58 : ("compute".equals(category) || "app-server".equals(category) ? 64 : 42));
    n.setMonthlyCostInr(costInr);
    n.setPosX(x);
    n.setPosY(y);
    Map<String, Object> desired = new LinkedHashMap<>();
    desired.put("multiAz", arch.isMultiAz());
    desired.put("replicas", replicas);
    if (tier != null) desired.put("tier", tier);
    desired.put("tlsVersion", "TLS 1.3");
    n.setDesiredStateJson(writeJson(desired));
    n.setObservedStateJson(writeJson(desired));
    n.setDriftStatus("IN_SYNC");
    n.setSimulated(true);
    n.setUpdatedAt(Instant.now());
    return n;
  }

  private ResourceRelationshipEntity edge(
      ArchitectureEntity arch,
      InfrastructureResourceEntity src,
      InfrastructureResourceEntity dst,
      String protocol) {
    return new ResourceRelationshipEntity(
        "rel-" + UUID.randomUUID().toString().substring(0, 8),
        arch.getId(),
        arch.getOrganizationId(),
        src.getId(),
        dst.getId(),
        protocol);
  }

  private Map<String, Object> buildArchitectureDto(ArchitectureEntity arch) {
    List<InfrastructureResourceEntity> nodes =
        resourceRepo.findByArchitectureIdOrderByPosXAscPosYAsc(arch.getId());
    List<ResourceRelationshipEntity> rels = relRepo.findByArchitectureId(arch.getId());

    List<Map<String, Object>> resourceDtos =
        nodes.stream().map(n -> toResourceDto(n, rels)).toList();
    List<Map<String, Object>> relDtos =
        rels.stream()
            .map(
                r ->
                    Map.<String, Object>of(
                        "id", r.getId(),
                        "source", r.getSourceResourceId(),
                        "target", r.getTargetResourceId(),
                        "protocol", r.getProtocol()))
            .toList();

    Map<String, Object> dto = new LinkedHashMap<>();
    dto.put("id", arch.getId());
    dto.put("projectId", arch.getProjectId());
    dto.put("version", arch.getVersionTag());
    dto.put("updatedAt", arch.getUpdatedAt().toString());
    dto.put("serviceModel", arch.getServiceModel());
    dto.put("deploymentModel", arch.getDeploymentModel());
    dto.put("primaryProvider", arch.getPrimaryProvider());
    dto.put("primaryRegion", arch.getPrimaryRegion());
    dto.put("multiAz", arch.isMultiAz());
    dto.put("cdnEnabled", arch.isCdnEnabled());
    dto.put("wafEnabled", arch.isWafEnabled());
    dto.put("cacheEnabled", arch.isCacheEnabled());
    dto.put("automatedBackups", arch.isAutomatedBackups());
    dto.put("monitoringEnabled", arch.isMonitoringEnabled());
    dto.put("autoscaling", parseScalingPolicy(arch.getScalingPolicyJson()));
    dto.put("resources", resourceDtos);
    dto.put("relationships", relDtos);
    return dto;
  }

  private Map<String, Object> toResourceDto(
      InfrastructureResourceEntity r, List<ResourceRelationshipEntity> rels) {
    List<String> deps =
        rels.stream()
            .filter(rel -> rel.getSourceResourceId().equals(r.getId()))
            .map(ResourceRelationshipEntity::getTargetResourceId)
            .toList();

    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", r.getId());
    m.put("name", r.getName());
    m.put("resourceId", r.getResourceKey());
    m.put("category", r.getCategory());
    m.put("provider", r.getProvider());
    m.put("region", r.getRegion());
    m.put("projectId", r.getProjectId());
    m.put("workspaceId", r.getWorkspaceId());
    m.put("environment", r.getEnvironment());
    m.put("serviceModel", r.getServiceModel());
    if (r.getTier() != null) m.put("tier", r.getTier());
    m.put("replicas", r.getReplicas());
    if (r.getVcpu() != null) m.put("vcpu", r.getVcpu());
    if (r.getMemoryGb() != null) m.put("memoryGB", r.getMemoryGb());
    if (r.getStorageGb() != null) m.put("storageGB", r.getStorageGb());
    if (r.getCapacityRps() != null) m.put("capacityRps", r.getCapacityRps());
    m.put("status", r.getStatus());
    m.put("health", r.getHealth());
    m.put("utilizationPct", r.getUtilizationPct());
    m.put("monthlyCostINR", r.getMonthlyCostInr());
    m.put("dependencies", deps);
    m.put("position", Map.of("x", r.getPosX(), "y", r.getPosY()));
    m.put("config", parseMap(r.getDesiredStateJson()));
    m.put("desiredState", parseMap(r.getDesiredStateJson()));
    m.put("observedState", parseMap(r.getObservedStateJson()));
    m.put("driftStatus", r.getDriftStatus());
    m.put("isSimulated", r.isSimulated());
    return m;
  }

  private Map<String, Object> toWorkloadDto(WorkloadEntity wl) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", wl.getId());
    m.put("projectId", wl.getProjectId());
    m.put("appName", wl.getAppName());
    m.put("templateId", wl.getTemplateId());
    m.put("appType", wl.getAppType());
    m.put("description", wl.getDescription());
    m.put("appCategory", wl.getAppCategory());
    m.put("expectedUsers", wl.getExpectedUsers());
    m.put("concurrentUsers", wl.getConcurrentUsers());
    m.put("peakRps", wl.getPeakRps());
    m.put("storageGB", wl.getStorageGb());
    m.put("monthlyDataTransferGB", wl.getMonthlyTransferGb());
    m.put("osControlRequired", wl.isOsControlRequired());
    m.put("strictDataResidency", wl.isStrictDataResidency());
    m.put("dataResidencyRegion", wl.getResidencyRegion());
    m.put("monthlyBudgetINR", wl.getMonthlyBudgetInr());
    m.put("availabilityTargetPct", wl.getAvailabilityTargetPct());
    m.put("maxLatencyMs", wl.getMaxLatencyMs());
    m.put("hourlyTrafficRps", parseIntList(wl.getHourlyTrafficJson()));
    m.put("versionNumber", wl.getVersionNumber());
    m.put("updatedAt", wl.getUpdatedAt().toString());
    return m;
  }

  private ProjectEntity requireOrgProject(String projectId, String orgId) {
    ProjectEntity p =
        projectRepo
            .findById(projectId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found."));
    if (!orgId.equals(p.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Cross-tenant IRM access violation blocked.");
    }
    return p;
  }

  private Map<String, Object> templateDef(
      String id,
      String name,
      String appType,
      String category,
      String desc,
      int users,
      int concurrent,
      int peakRps,
      int storageGb,
      int transferGb,
      boolean osControl,
      boolean strictResidency,
      long budgetInr,
      double sla,
      int latencyMs,
      List<Integer> curve) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", id);
    m.put("label", name);
    m.put("appName", name);
    m.put("templateId", id);
    m.put("appType", appType);
    m.put("appCategory", category);
    m.put("description", desc);
    m.put("expectedUsers", users);
    m.put("concurrentUsers", concurrent);
    m.put("peakRps", peakRps);
    m.put("storageGB", storageGb);
    m.put("monthlyDataTransferGB", transferGb);
    m.put("osControlRequired", osControl);
    m.put("strictDataResidency", strictResidency);
    m.put("dataResidencyRegion", "ap-south-1 (Mumbai)");
    m.put("monthlyBudgetINR", budgetInr);
    m.put("availabilityTargetPct", sla);
    m.put("maxLatencyMs", latencyMs);
    m.put("hourlyTrafficRps", curve);
    return m;
  }

  private Map<String, Object> validationItem(
      String code, String title, boolean passed, String detail) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("code", code);
    m.put("title", title);
    m.put("passed", passed);
    m.put("severity", passed ? "PASS" : "WARNING");
    m.put("detail", detail);
    return m;
  }

  private String bumpVersionTag(String tag) {
    if (tag == null || !tag.startsWith("v")) return "v1.0.1";
    String[] parts = tag.substring(1).split("\\.");
    if (parts.length == 3) {
      try {
        int patch = Integer.parseInt(parts[2]) + 1;
        return "v" + parts[0] + "." + parts[1] + "." + patch;
      } catch (NumberFormatException ignored) {
      }
    }
    return "v1.0.1";
  }

  private String writeJson(Object value) {
    try {
      return objectMapper.writeValueAsString(value);
    } catch (Exception ex) {
      return "{}";
    }
  }

  private List<Integer> parseIntList(String json) {
    try {
      return objectMapper.readValue(json, new TypeReference<List<Integer>>() {});
    } catch (Exception ex) {
      return DEFAULT_ERP_TRAFFIC;
    }
  }

  private Map<String, Object> parseScalingPolicy(String json) {
    Map<String, Object> m = parseMap(json);
    if (m.isEmpty()) {
      m.put("enabled", true);
      m.put("minInstances", 1);
      m.put("maxInstances", 8);
      m.put("targetUtilizationPct", 70);
      m.put("scaleUpDelayHours", 1);
      m.put("cooldownMinutes", 15);
      m.put("instanceTier", "medium");
      m.put("predictivePrewarm", false);
    }
    return m;
  }

  private Map<String, Object> parseMap(String json) {
    if (json == null || json.isBlank()) return new LinkedHashMap<>();
    try {
      return objectMapper.readValue(json, new TypeReference<LinkedHashMap<String, Object>>() {});
    } catch (Exception ex) {
      return new LinkedHashMap<>();
    }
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

  private double toDouble(Object val, double fallback) {
    if (val instanceof Number n) return n.doubleValue();
    try {
      return val != null ? Double.parseDouble(String.valueOf(val)) : fallback;
    } catch (Exception ex) {
      return fallback;
    }
  }
}
