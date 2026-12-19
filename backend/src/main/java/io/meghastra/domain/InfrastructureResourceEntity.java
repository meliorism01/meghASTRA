package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "infrastructure_resources")
public class InfrastructureResourceEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "architecture_id", nullable = false, length = 64)
  private String architectureId;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "workspace_id", nullable = false, length = 64)
  private String workspaceId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(name = "resource_key", nullable = false, length = 96)
  private String resourceKey;

  @Column(nullable = false, length = 180)
  private String name;

  @Column(nullable = false, length = 48)
  private String category;

  @Column(nullable = false, length = 32)
  private String provider;

  @Column(nullable = false, length = 96)
  private String region;

  @Column(nullable = false, length = 32)
  private String environment;

  @Column(name = "service_model", nullable = false, length = 32)
  private String serviceModel;

  @Column(length = 24)
  private String tier;

  @Column(nullable = false)
  private int replicas = 1;

  private Integer vcpu;

  @Column(name = "memory_gb")
  private Integer memoryGb;

  @Column(name = "storage_gb")
  private Integer storageGb;

  @Column(name = "capacity_rps")
  private Integer capacityRps;

  @Column(nullable = false, length = 32)
  private String status;

  @Column(nullable = false, length = 32)
  private String health;

  @Column(name = "utilization_pct", nullable = false)
  private int utilizationPct = 45;

  @Column(name = "monthly_cost_inr", nullable = false)
  private long monthlyCostInr = 0L;

  @Column(name = "pos_x", nullable = false)
  private int posX = 100;

  @Column(name = "pos_y", nullable = false)
  private int posY = 100;

  @Column(name = "desired_state_json", nullable = false, columnDefinition = "TEXT")
  private String desiredStateJson;

  @Column(name = "observed_state_json", columnDefinition = "TEXT")
  private String observedStateJson;

  @Column(name = "drift_status", nullable = false, length = 32)
  private String driftStatus = "IN_SYNC";

  @Column(name = "is_simulated", nullable = false)
  private boolean simulated = true;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public InfrastructureResourceEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getArchitectureId() { return architectureId; }
  public void setArchitectureId(String architectureId) { this.architectureId = architectureId; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getResourceKey() { return resourceKey; }
  public void setResourceKey(String resourceKey) { this.resourceKey = resourceKey; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }
  public String getProvider() { return provider; }
  public void setProvider(String provider) { this.provider = provider; }
  public String getRegion() { return region; }
  public void setRegion(String region) { this.region = region; }
  public String getEnvironment() { return environment; }
  public void setEnvironment(String environment) { this.environment = environment; }
  public String getServiceModel() { return serviceModel; }
  public void setServiceModel(String serviceModel) { this.serviceModel = serviceModel; }
  public String getTier() { return tier; }
  public void setTier(String tier) { this.tier = tier; }
  public int getReplicas() { return replicas; }
  public void setReplicas(int replicas) { this.replicas = replicas; }
  public Integer getVcpu() { return vcpu; }
  public void setVcpu(Integer vcpu) { this.vcpu = vcpu; }
  public Integer getMemoryGb() { return memoryGb; }
  public void setMemoryGb(Integer memoryGb) { this.memoryGb = memoryGb; }
  public Integer getStorageGb() { return storageGb; }
  public void setStorageGb(Integer storageGb) { this.storageGb = storageGb; }
  public Integer getCapacityRps() { return capacityRps; }
  public void setCapacityRps(Integer capacityRps) { this.capacityRps = capacityRps; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public String getHealth() { return health; }
  public void setHealth(String health) { this.health = health; }
  public int getUtilizationPct() { return utilizationPct; }
  public void setUtilizationPct(int utilizationPct) { this.utilizationPct = utilizationPct; }
  public long getMonthlyCostInr() { return monthlyCostInr; }
  public void setMonthlyCostInr(long monthlyCostInr) { this.monthlyCostInr = monthlyCostInr; }
  public int getPosX() { return posX; }
  public void setPosX(int posX) { this.posX = posX; }
  public int getPosY() { return posY; }
  public void setPosY(int posY) { this.posY = posY; }
  public String getDesiredStateJson() { return desiredStateJson; }
  public void setDesiredStateJson(String desiredStateJson) { this.desiredStateJson = desiredStateJson; }
  public String getObservedStateJson() { return observedStateJson; }
  public void setObservedStateJson(String observedStateJson) { this.observedStateJson = observedStateJson; }
  public String getDriftStatus() { return driftStatus; }
  public void setDriftStatus(String driftStatus) { this.driftStatus = driftStatus; }
  public boolean isSimulated() { return simulated; }
  public void setSimulated(boolean simulated) { this.simulated = simulated; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
