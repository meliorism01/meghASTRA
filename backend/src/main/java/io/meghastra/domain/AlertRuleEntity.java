package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "alert_rules")
public class AlertRuleEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(nullable = false, length = 160)
  private String name;

  @Column(name = "metric_key", nullable = false, length = 48)
  private String metricKey;

  @Column(name = "threshold_value", nullable = false)
  private double thresholdValue;

  @Column(nullable = false, length = 24)
  private String severity;

  @Column(nullable = false)
  private boolean enabled = true;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public AlertRuleEntity() {}

  public AlertRuleEntity(
      String id, String organizationId, String projectId, String name, String metricKey, double thresholdValue, String severity) {
    this.id = id;
    this.organizationId = organizationId;
    this.projectId = projectId;
    this.name = name;
    this.metricKey = metricKey;
    this.thresholdValue = thresholdValue;
    this.severity = severity;
    this.enabled = true;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getOrganizationId() { return organizationId; }
  public String getProjectId() { return projectId; }
  public String getName() { return name; }
  public String getMetricKey() { return metricKey; }
  public double getThresholdValue() { return thresholdValue; }
  public String getSeverity() { return severity; }
  public boolean isEnabled() { return enabled; }
  public void setEnabled(boolean enabled) { this.enabled = enabled; }
  public Instant getCreatedAt() { return createdAt; }
}
