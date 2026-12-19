package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "scenarios")
public class ScenarioEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(nullable = false, length = 200)
  private String name;

  @Column(length = 1000)
  private String description;

  @Column(name = "owner_user_id", length = 64)
  private String ownerUserId;

  @Column(name = "organization_id", length = 64)
  private String organizationId;

  @Column(name = "workspace_id", length = 64)
  private String workspaceId;

  @Column(name = "anonymous_owner_hash", length = 128)
  private String anonymousOwnerHash;

  @Column(name = "share_token", unique = true, length = 96)
  private String shareToken;

  @Column(name = "share_revoked", nullable = false)
  private boolean shareRevoked = false;

  @Column(nullable = false, length = 32)
  private String visibility = "PRIVATE";

  @Column(name = "recommended_model", nullable = false, length = 48)
  private String recommendedModel;

  @Column(name = "deployment_model", nullable = false, length = 64)
  private String deploymentModel;

  @Column(name = "estimated_monthly_inr", nullable = false)
  private long estimatedMonthlyInr;

  @Column(name = "workload_json", nullable = false, columnDefinition = "TEXT")
  private String workloadJson;

  @Column(name = "architecture_json", columnDefinition = "TEXT")
  private String architectureJson;

  @Column(name = "cost_summary_json", columnDefinition = "TEXT")
  private String costSummaryJson;

  @Column(name = "simulation_summary_json", columnDefinition = "TEXT")
  private String simulationSummaryJson;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public ScenarioEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public String getOwnerUserId() { return ownerUserId; }
  public void setOwnerUserId(String ownerUserId) { this.ownerUserId = ownerUserId; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }
  public String getAnonymousOwnerHash() { return anonymousOwnerHash; }
  public void setAnonymousOwnerHash(String anonymousOwnerHash) { this.anonymousOwnerHash = anonymousOwnerHash; }
  public String getShareToken() { return shareToken; }
  public void setShareToken(String shareToken) { this.shareToken = shareToken; }
  public boolean isShareRevoked() { return shareRevoked; }
  public void setShareRevoked(boolean shareRevoked) { this.shareRevoked = shareRevoked; }
  public String getVisibility() { return visibility; }
  public void setVisibility(String visibility) { this.visibility = visibility; }
  public String getRecommendedModel() { return recommendedModel; }
  public void setRecommendedModel(String recommendedModel) { this.recommendedModel = recommendedModel; }
  public String getDeploymentModel() { return deploymentModel; }
  public void setDeploymentModel(String deploymentModel) { this.deploymentModel = deploymentModel; }
  public long getEstimatedMonthlyInr() { return estimatedMonthlyInr; }
  public void setEstimatedMonthlyInr(long estimatedMonthlyInr) { this.estimatedMonthlyInr = estimatedMonthlyInr; }
  public String getWorkloadJson() { return workloadJson; }
  public void setWorkloadJson(String workloadJson) { this.workloadJson = workloadJson; }
  public String getArchitectureJson() { return architectureJson; }
  public void setArchitectureJson(String architectureJson) { this.architectureJson = architectureJson; }
  public String getCostSummaryJson() { return costSummaryJson; }
  public void setCostSummaryJson(String costSummaryJson) { this.costSummaryJson = costSummaryJson; }
  public String getSimulationSummaryJson() { return simulationSummaryJson; }
  public void setSimulationSummaryJson(String simulationSummaryJson) { this.simulationSummaryJson = simulationSummaryJson; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
