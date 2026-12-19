package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "architecture_versions")
public class ArchitectureVersionEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "architecture_id", nullable = false, length = 64)
  private String architectureId;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "version_tag", nullable = false, length = 32)
  private String versionTag;

  @Column(name = "irm_snapshot_json", nullable = false, columnDefinition = "TEXT")
  private String irmSnapshotJson;

  @Column(name = "changed_by", nullable = false, length = 190)
  private String changedBy;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public ArchitectureVersionEntity() {}

  public ArchitectureVersionEntity(
      String id, String architectureId, String organizationId, String versionTag, String irmSnapshotJson, String changedBy) {
    this.id = id;
    this.architectureId = architectureId;
    this.organizationId = organizationId;
    this.versionTag = versionTag;
    this.irmSnapshotJson = irmSnapshotJson;
    this.changedBy = changedBy;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getArchitectureId() { return architectureId; }
  public String getOrganizationId() { return organizationId; }
  public String getVersionTag() { return versionTag; }
  public String getIrmSnapshotJson() { return irmSnapshotJson; }
  public String getChangedBy() { return changedBy; }
  public Instant getCreatedAt() { return createdAt; }
}
