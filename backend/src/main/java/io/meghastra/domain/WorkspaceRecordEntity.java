package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "workspaces")
public class WorkspaceRecordEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(nullable = false, length = 160)
  private String name;

  @Column(nullable = false, length = 120)
  private String slug;

  @Column(nullable = false, length = 48)
  private String environment;

  @Column(name = "isolation_mode", nullable = false, length = 80)
  private String isolationMode;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public WorkspaceRecordEntity() {}

  public WorkspaceRecordEntity(
      String id,
      String organizationId,
      String name,
      String slug,
      String environment,
      String isolationMode) {
    this.id = id;
    this.organizationId = organizationId;
    this.name = name;
    this.slug = slug;
    this.environment = environment;
    this.isolationMode = isolationMode;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getSlug() { return slug; }
  public void setSlug(String slug) { this.slug = slug; }
  public String getEnvironment() { return environment; }
  public void setEnvironment(String environment) { this.environment = environment; }
  public String getIsolationMode() { return isolationMode; }
  public void setIsolationMode(String isolationMode) { this.isolationMode = isolationMode; }
  public Instant getCreatedAt() { return createdAt; }
}
