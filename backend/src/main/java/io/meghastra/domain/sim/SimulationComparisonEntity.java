package io.meghastra.domain.sim;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "simulation_comparisons")
public class SimulationComparisonEntity {
  @Id @Column(length = 64) private String id;
  @Column(name = "organization_id", length = 64) private String organizationId;
  @Column(name = "anonymous_owner_hash", length = 128) private String anonymousOwnerHash;
  @Column(name = "job_id", length = 64) private String jobId;
  @Column(nullable = false, length = 180) private String name;
  @Column(name = "profile_code", nullable = false, length = 64) private String profileCode;
  @Column(name = "workload_snapshot_json", nullable = false, columnDefinition = "TEXT") private String workloadSnapshotJson;
  @Column(name = "configurations_json", nullable = false, columnDefinition = "TEXT") private String configurationsJson;
  @Column(name = "comparison_matrix_json", nullable = false, columnDefinition = "TEXT") private String comparisonMatrixJson;
  @Column(name = "pricing_version", nullable = false, length = 48) private String pricingVersion;
  @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();

  public SimulationComparisonEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getAnonymousOwnerHash() { return anonymousOwnerHash; }
  public void setAnonymousOwnerHash(String anonymousOwnerHash) { this.anonymousOwnerHash = anonymousOwnerHash; }
  public String getJobId() { return jobId; }
  public void setJobId(String jobId) { this.jobId = jobId; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getProfileCode() { return profileCode; }
  public void setProfileCode(String profileCode) { this.profileCode = profileCode; }
  public String getWorkloadSnapshotJson() { return workloadSnapshotJson; }
  public void setWorkloadSnapshotJson(String workloadSnapshotJson) { this.workloadSnapshotJson = workloadSnapshotJson; }
  public String getConfigurationsJson() { return configurationsJson; }
  public void setConfigurationsJson(String configurationsJson) { this.configurationsJson = configurationsJson; }
  public String getComparisonMatrixJson() { return comparisonMatrixJson; }
  public void setComparisonMatrixJson(String comparisonMatrixJson) { this.comparisonMatrixJson = comparisonMatrixJson; }
  public String getPricingVersion() { return pricingVersion; }
  public void setPricingVersion(String pricingVersion) { this.pricingVersion = pricingVersion; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
