package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "optimization_history")
public class OptimizationHistoryEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(name = "applied_date", nullable = false, length = 32)
  private String appliedDate;

  @Column(name = "action_title", nullable = false, length = 220)
  private String actionTitle;

  @Column(name = "resource_target", nullable = false, length = 180)
  private String resourceTarget;

  @Column(name = "expected_savings_inr", nullable = false)
  private long expectedSavingsInr;

  @Column(name = "realized_savings_inr", nullable = false)
  private long realizedSavingsInr;

  @Column(name = "verification_status", nullable = false, length = 64)
  private String verificationStatus;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public OptimizationHistoryEntity() {}

  public OptimizationHistoryEntity(
      String id,
      String organizationId,
      String projectId,
      String appliedDate,
      String actionTitle,
      String resourceTarget,
      long expectedSavingsInr,
      long realizedSavingsInr,
      String verificationStatus) {
    this.id = id;
    this.organizationId = organizationId;
    this.projectId = projectId;
    this.appliedDate = appliedDate;
    this.actionTitle = actionTitle;
    this.resourceTarget = resourceTarget;
    this.expectedSavingsInr = expectedSavingsInr;
    this.realizedSavingsInr = realizedSavingsInr;
    this.verificationStatus = verificationStatus;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getOrganizationId() { return organizationId; }
  public String getProjectId() { return projectId; }
  public String getAppliedDate() { return appliedDate; }
  public String getActionTitle() { return actionTitle; }
  public String getResourceTarget() { return resourceTarget; }
  public long getExpectedSavingsInr() { return expectedSavingsInr; }
  public long getRealizedSavingsInr() { return realizedSavingsInr; }
  public String getVerificationStatus() { return verificationStatus; }
  public Instant getCreatedAt() { return createdAt; }
}
