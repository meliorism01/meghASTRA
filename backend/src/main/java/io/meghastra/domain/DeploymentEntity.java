package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "deployments")
public class DeploymentEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(name = "approval_id", length = 64)
  private String approvalId;

  @Column(nullable = false, length = 32)
  private String status;

  @Column(name = "lock_acquired", nullable = false)
  private boolean lockAcquired;

  @Column(name = "plan_hcl", nullable = false, columnDefinition = "TEXT")
  private String planHcl;

  @Column(name = "desired_state_json", nullable = false, columnDefinition = "TEXT")
  private String desiredStateJson;

  @Column(name = "observed_state_json", columnDefinition = "TEXT")
  private String observedStateJson;

  @Column(name = "drift_detected", nullable = false)
  private boolean driftDetected;

  @Column(name = "executed_by", nullable = false, length = 190)
  private String executedBy;

  @Column(name = "rollback_of_deployment_id", length = 64)
  private String rollbackOfDeploymentId;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "completed_at")
  private Instant completedAt;

  public DeploymentEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getApprovalId() { return approvalId; }
  public void setApprovalId(String approvalId) { this.approvalId = approvalId; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public boolean isLockAcquired() { return lockAcquired; }
  public void setLockAcquired(boolean lockAcquired) { this.lockAcquired = lockAcquired; }
  public String getPlanHcl() { return planHcl; }
  public void setPlanHcl(String planHcl) { this.planHcl = planHcl; }
  public String getDesiredStateJson() { return desiredStateJson; }
  public void setDesiredStateJson(String desiredStateJson) { this.desiredStateJson = desiredStateJson; }
  public String getObservedStateJson() { return observedStateJson; }
  public void setObservedStateJson(String observedStateJson) { this.observedStateJson = observedStateJson; }
  public boolean isDriftDetected() { return driftDetected; }
  public void setDriftDetected(boolean driftDetected) { this.driftDetected = driftDetected; }
  public String getExecutedBy() { return executedBy; }
  public void setExecutedBy(String executedBy) { this.executedBy = executedBy; }
  public String getRollbackOfDeploymentId() { return rollbackOfDeploymentId; }
  public void setRollbackOfDeploymentId(String rollbackOfDeploymentId) { this.rollbackOfDeploymentId = rollbackOfDeploymentId; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getCompletedAt() { return completedAt; }
  public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}
