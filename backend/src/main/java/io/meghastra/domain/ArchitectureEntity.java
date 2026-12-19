package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "architectures")
public class ArchitectureEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "workspace_id", nullable = false, length = 64)
  private String workspaceId;

  @Column(name = "project_id", nullable = false, unique = true, length = 64)
  private String projectId;

  @Column(name = "version_tag", nullable = false, length = 32)
  private String versionTag = "v1.0.0";

  @Column(name = "service_model", nullable = false, length = 32)
  private String serviceModel;

  @Column(name = "deployment_model", nullable = false, length = 64)
  private String deploymentModel;

  @Column(name = "primary_provider", nullable = false, length = 32)
  private String primaryProvider;

  @Column(name = "primary_region", nullable = false, length = 96)
  private String primaryRegion;

  @Column(name = "multi_az", nullable = false)
  private boolean multiAz = true;

  @Column(name = "cdn_enabled", nullable = false)
  private boolean cdnEnabled = true;

  @Column(name = "waf_enabled", nullable = false)
  private boolean wafEnabled = true;

  @Column(name = "cache_enabled", nullable = false)
  private boolean cacheEnabled = true;

  @Column(name = "automated_backups", nullable = false)
  private boolean automatedBackups = true;

  @Column(name = "monitoring_enabled", nullable = false)
  private boolean monitoringEnabled = true;

  @Column(name = "scaling_policy_json", nullable = false, columnDefinition = "TEXT")
  private String scalingPolicyJson;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public ArchitectureEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getVersionTag() { return versionTag; }
  public void setVersionTag(String versionTag) { this.versionTag = versionTag; }
  public String getServiceModel() { return serviceModel; }
  public void setServiceModel(String serviceModel) { this.serviceModel = serviceModel; }
  public String getDeploymentModel() { return deploymentModel; }
  public void setDeploymentModel(String deploymentModel) { this.deploymentModel = deploymentModel; }
  public String getPrimaryProvider() { return primaryProvider; }
  public void setPrimaryProvider(String primaryProvider) { this.primaryProvider = primaryProvider; }
  public String getPrimaryRegion() { return primaryRegion; }
  public void setPrimaryRegion(String primaryRegion) { this.primaryRegion = primaryRegion; }
  public boolean isMultiAz() { return multiAz; }
  public void setMultiAz(boolean multiAz) { this.multiAz = multiAz; }
  public boolean isCdnEnabled() { return cdnEnabled; }
  public void setCdnEnabled(boolean cdnEnabled) { this.cdnEnabled = cdnEnabled; }
  public boolean isWafEnabled() { return wafEnabled; }
  public void setWafEnabled(boolean wafEnabled) { this.wafEnabled = wafEnabled; }
  public boolean isCacheEnabled() { return cacheEnabled; }
  public void setCacheEnabled(boolean cacheEnabled) { this.cacheEnabled = cacheEnabled; }
  public boolean isAutomatedBackups() { return automatedBackups; }
  public void setAutomatedBackups(boolean automatedBackups) { this.automatedBackups = automatedBackups; }
  public boolean isMonitoringEnabled() { return monitoringEnabled; }
  public void setMonitoringEnabled(boolean monitoringEnabled) { this.monitoringEnabled = monitoringEnabled; }
  public String getScalingPolicyJson() { return scalingPolicyJson; }
  public void setScalingPolicyJson(String scalingPolicyJson) { this.scalingPolicyJson = scalingPolicyJson; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
