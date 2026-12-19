package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "workload_versions")
public class WorkloadVersionEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "workload_id", nullable = false, length = 64)
  private String workloadId;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "version_number", nullable = false)
  private int versionNumber;

  @Column(name = "snapshot_json", nullable = false, columnDefinition = "TEXT")
  private String snapshotJson;

  @Column(name = "changed_by", nullable = false, length = 190)
  private String changedBy;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public WorkloadVersionEntity() {}

  public WorkloadVersionEntity(
      String id, String workloadId, String organizationId, int versionNumber, String snapshotJson, String changedBy) {
    this.id = id;
    this.workloadId = workloadId;
    this.organizationId = organizationId;
    this.versionNumber = versionNumber;
    this.snapshotJson = snapshotJson;
    this.changedBy = changedBy;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getWorkloadId() { return workloadId; }
  public String getOrganizationId() { return organizationId; }
  public int getVersionNumber() { return versionNumber; }
  public String getSnapshotJson() { return snapshotJson; }
  public String getChangedBy() { return changedBy; }
  public Instant getCreatedAt() { return createdAt; }
}
