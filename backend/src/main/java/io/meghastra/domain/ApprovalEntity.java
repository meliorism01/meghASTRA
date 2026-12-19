package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "approvals")
public class ApprovalEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "workspace_id", nullable = false, length = 64)
  private String workspaceId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(nullable = false, length = 220)
  private String title;

  @Column(name = "proposed_action", nullable = false, length = 800)
  private String proposedAction;

  @Column(nullable = false, length = 600)
  private String reason;

  @Column(name = "affected_resources_json", nullable = false, columnDefinition = "TEXT")
  private String affectedResourcesJson;

  @Column(name = "estimated_cost_impact_inr", nullable = false)
  private long estimatedCostImpactInr;

  @Column(name = "performance_impact", nullable = false, length = 300)
  private String performanceImpact;

  @Column(name = "risk_level", nullable = false, length = 32)
  private String riskLevel;

  @Column(name = "rollback_strategy", nullable = false, length = 600)
  private String rollbackStrategy;

  @Column(nullable = false, length = 180)
  private String requester;

  @Column(nullable = false, length = 48)
  private String stage;

  @Column(nullable = false, length = 32)
  private String status;

  @Column(name = "terraform_plan_hcl", columnDefinition = "TEXT")
  private String terraformPlanHcl;

  @Column(name = "idempotency_key", length = 120)
  private String idempotencyKey;

  @Column(name = "is_simulated_execution", nullable = false)
  private boolean simulatedExecution = true;

  @Column(name = "decided_by", length = 190)
  private String decidedBy;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public ApprovalEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public String getProposedAction() { return proposedAction; }
  public void setProposedAction(String proposedAction) { this.proposedAction = proposedAction; }
  public String getReason() { return reason; }
  public void setReason(String reason) { this.reason = reason; }
  public String getAffectedResourcesJson() { return affectedResourcesJson; }
  public void setAffectedResourcesJson(String affectedResourcesJson) { this.affectedResourcesJson = affectedResourcesJson; }
  public long getEstimatedCostImpactInr() { return estimatedCostImpactInr; }
  public void setEstimatedCostImpactInr(long estimatedCostImpactInr) { this.estimatedCostImpactInr = estimatedCostImpactInr; }
  public String getPerformanceImpact() { return performanceImpact; }
  public void setPerformanceImpact(String performanceImpact) { this.performanceImpact = performanceImpact; }
  public String getRiskLevel() { return riskLevel; }
  public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }
  public String getRollbackStrategy() { return rollbackStrategy; }
  public void setRollbackStrategy(String rollbackStrategy) { this.rollbackStrategy = rollbackStrategy; }
  public String getRequester() { return requester; }
  public void setRequester(String requester) { this.requester = requester; }
  public String getStage() { return stage; }
  public void setStage(String stage) { this.stage = stage; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public String getTerraformPlanHcl() { return terraformPlanHcl; }
  public void setTerraformPlanHcl(String terraformPlanHcl) { this.terraformPlanHcl = terraformPlanHcl; }
  public String getIdempotencyKey() { return idempotencyKey; }
  public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
  public boolean isSimulatedExecution() { return simulatedExecution; }
  public void setSimulatedExecution(boolean simulatedExecution) { this.simulatedExecution = simulatedExecution; }
  public String getDecidedBy() { return decidedBy; }
  public void setDecidedBy(String decidedBy) { this.decidedBy = decidedBy; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
