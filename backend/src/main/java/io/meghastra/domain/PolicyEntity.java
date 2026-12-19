package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "policies")
public class PolicyEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "policy_code", nullable = false, length = 64)
  private String policyCode;

  @Column(nullable = false, length = 180)
  private String name;

  @Column(nullable = false, length = 24)
  private String severity;

  @Column(name = "rule_expression", nullable = false, length = 400)
  private String ruleExpression;

  @Column(nullable = false)
  private boolean enabled = true;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public PolicyEntity() {}

  public PolicyEntity(
      String id, String organizationId, String policyCode, String name, String severity, String ruleExpression) {
    this.id = id;
    this.organizationId = organizationId;
    this.policyCode = policyCode;
    this.name = name;
    this.severity = severity;
    this.ruleExpression = ruleExpression;
    this.enabled = true;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getOrganizationId() { return organizationId; }
  public String getPolicyCode() { return policyCode; }
  public String getName() { return name; }
  public String getSeverity() { return severity; }
  public String getRuleExpression() { return ruleExpression; }
  public boolean isEnabled() { return enabled; }
  public void setEnabled(boolean enabled) { this.enabled = enabled; }
  public Instant getCreatedAt() { return createdAt; }
}
