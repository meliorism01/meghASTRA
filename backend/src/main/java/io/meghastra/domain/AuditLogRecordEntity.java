package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "audit_logs")
public class AuditLogRecordEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "workspace_id", length = 64)
  private String workspaceId;

  @Column(name = "actor_email", nullable = false, length = 190)
  private String actorEmail;

  @Column(name = "actor_role", nullable = false, length = 48)
  private String actorRole;

  @Column(nullable = false, length = 64)
  private String category;

  @Column(nullable = false, length = 255)
  private String action;

  @Column(nullable = false, length = 255)
  private String target;

  @Column(nullable = false, length = 48)
  private String outcome;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public AuditLogRecordEntity() {}

  public AuditLogRecordEntity(
      String id,
      String organizationId,
      String workspaceId,
      String actorEmail,
      String actorRole,
      String category,
      String action,
      String target,
      String outcome) {
    this.id = id;
    this.organizationId = organizationId;
    this.workspaceId = workspaceId;
    this.actorEmail = actorEmail;
    this.actorRole = actorRole;
    this.category = category;
    this.action = action;
    this.target = target;
    this.outcome = outcome;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getOrganizationId() { return organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public String getActorEmail() { return actorEmail; }
  public String getActorRole() { return actorRole; }
  public String getCategory() { return category; }
  public String getAction() { return action; }
  public String getTarget() { return target; }
  public String getOutcome() { return outcome; }
  public Instant getCreatedAt() { return createdAt; }
}
