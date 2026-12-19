package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "resource_relationships")
public class ResourceRelationshipEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "architecture_id", nullable = false, length = 64)
  private String architectureId;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "source_resource_id", nullable = false, length = 64)
  private String sourceResourceId;

  @Column(name = "target_resource_id", nullable = false, length = 64)
  private String targetResourceId;

  @Column(nullable = false, length = 48)
  private String protocol;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public ResourceRelationshipEntity() {}

  public ResourceRelationshipEntity(
      String id, String architectureId, String organizationId, String sourceResourceId, String targetResourceId, String protocol) {
    this.id = id;
    this.architectureId = architectureId;
    this.organizationId = organizationId;
    this.sourceResourceId = sourceResourceId;
    this.targetResourceId = targetResourceId;
    this.protocol = protocol;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getArchitectureId() { return architectureId; }
  public String getOrganizationId() { return organizationId; }
  public String getSourceResourceId() { return sourceResourceId; }
  public String getTargetResourceId() { return targetResourceId; }
  public String getProtocol() { return protocol; }
  public Instant getCreatedAt() { return createdAt; }
}
