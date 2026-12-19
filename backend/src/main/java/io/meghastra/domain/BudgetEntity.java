package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "budgets")
public class BudgetEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "workspace_id", nullable = false, length = 64)
  private String workspaceId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(nullable = false, length = 180)
  private String name;

  @Column(name = "monthly_limit_inr", nullable = false)
  private long monthlyLimitInr;

  @Column(name = "current_spend_inr", nullable = false)
  private long currentSpendInr;

  @Column(name = "projected_spend_inr", nullable = false)
  private long projectedSpendInr;

  @Column(name = "warning_threshold_pct", nullable = false)
  private int warningThresholdPct = 80;

  @Column(name = "critical_threshold_pct", nullable = false)
  private int criticalThresholdPct = 95;

  @Column(name = "alert_email", nullable = false, length = 190)
  private String alertEmail;

  @Column(name = "slack_webhook_configured", nullable = false)
  private boolean slackWebhookConfigured;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public BudgetEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public long getMonthlyLimitInr() { return monthlyLimitInr; }
  public void setMonthlyLimitInr(long monthlyLimitInr) { this.monthlyLimitInr = monthlyLimitInr; }
  public long getCurrentSpendInr() { return currentSpendInr; }
  public void setCurrentSpendInr(long currentSpendInr) { this.currentSpendInr = currentSpendInr; }
  public long getProjectedSpendInr() { return projectedSpendInr; }
  public void setProjectedSpendInr(long projectedSpendInr) { this.projectedSpendInr = projectedSpendInr; }
  public int getWarningThresholdPct() { return warningThresholdPct; }
  public void setWarningThresholdPct(int warningThresholdPct) { this.warningThresholdPct = warningThresholdPct; }
  public int getCriticalThresholdPct() { return criticalThresholdPct; }
  public void setCriticalThresholdPct(int criticalThresholdPct) { this.criticalThresholdPct = criticalThresholdPct; }
  public String getAlertEmail() { return alertEmail; }
  public void setAlertEmail(String alertEmail) { this.alertEmail = alertEmail; }
  public boolean isSlackWebhookConfigured() { return slackWebhookConfigured; }
  public void setSlackWebhookConfigured(boolean slackWebhookConfigured) { this.slackWebhookConfigured = slackWebhookConfigured; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
