package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "recommendations")
public class RecommendationEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "workspace_id", nullable = false, length = 64)
  private String workspaceId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(nullable = false, length = 64)
  private String category;

  @Column(nullable = false, length = 220)
  private String title;

  @Column(nullable = false, length = 600)
  private String detected;

  @Column(name = "why_it_matters", nullable = false, length = 600)
  private String whyItMatters;

  @Column(name = "expected_impact", nullable = false, length = 600)
  private String expectedImpact;

  @Column(name = "recommended_action", nullable = false, length = 600)
  private String recommendedAction;

  @Column(name = "estimated_savings_inr", nullable = false)
  private long estimatedSavingsInr;

  @Column(name = "performance_improvement", nullable = false, length = 255)
  private String performanceImprovement;

  @Column(name = "confidence_pct", nullable = false)
  private int confidencePct;

  @Column(name = "risk_level", nullable = false, length = 24)
  private String riskLevel;

  @Column(name = "approval_required", nullable = false)
  private boolean approvalRequired = true;

  @Column(nullable = false, length = 32)
  private String status = "open";

  @Column(name = "current_cost_inr")
  private Long currentCostInr;

  @Column(name = "optimized_cost_inr")
  private Long optimizedCostInr;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public RecommendationEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public String getDetected() { return detected; }
  public void setDetected(String detected) { this.detected = detected; }
  public String getWhyItMatters() { return whyItMatters; }
  public void setWhyItMatters(String whyItMatters) { this.whyItMatters = whyItMatters; }
  public String getExpectedImpact() { return expectedImpact; }
  public void setExpectedImpact(String expectedImpact) { this.expectedImpact = expectedImpact; }
  public String getRecommendedAction() { return recommendedAction; }
  public void setRecommendedAction(String recommendedAction) { this.recommendedAction = recommendedAction; }
  public long getEstimatedSavingsInr() { return estimatedSavingsInr; }
  public void setEstimatedSavingsInr(long estimatedSavingsInr) { this.estimatedSavingsInr = estimatedSavingsInr; }
  public String getPerformanceImprovement() { return performanceImprovement; }
  public void setPerformanceImprovement(String performanceImprovement) { this.performanceImprovement = performanceImprovement; }
  public int getConfidencePct() { return confidencePct; }
  public void setConfidencePct(int confidencePct) { this.confidencePct = confidencePct; }
  public String getRiskLevel() { return riskLevel; }
  public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }
  public boolean isApprovalRequired() { return approvalRequired; }
  public void setApprovalRequired(boolean approvalRequired) { this.approvalRequired = approvalRequired; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public Long getCurrentCostInr() { return currentCostInr; }
  public void setCurrentCostInr(Long currentCostInr) { this.currentCostInr = currentCostInr; }
  public Long getOptimizedCostInr() { return optimizedCostInr; }
  public void setOptimizedCostInr(Long optimizedCostInr) { this.optimizedCostInr = optimizedCostInr; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
