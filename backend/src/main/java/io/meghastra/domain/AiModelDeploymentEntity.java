package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "ai_model_deployments")
public class AiModelDeploymentEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(name = "model_name", nullable = false, length = 160)
  private String modelName;

  @Column(nullable = false, length = 48)
  private String version;

  @Column(name = "previous_version", nullable = false, length = 48)
  private String previousVersion;

  @Column(nullable = false, length = 32)
  private String environment;

  @Column(nullable = false, length = 96)
  private String accelerator;

  @Column(name = "gpu_util_pct", nullable = false)
  private int gpuUtilPct;

  @Column(name = "cpu_util_pct", nullable = false)
  private int cpuUtilPct;

  @Column(name = "memory_usage_gb", nullable = false)
  private double memoryUsageGb;

  @Column(name = "memory_total_gb", nullable = false)
  private double memoryTotalGb;

  @Column(name = "p95_latency_ms", nullable = false)
  private int p95LatencyMs;

  @Column(name = "prev_latency_ms", nullable = false)
  private int prevLatencyMs;

  @Column(name = "throughput_rps", nullable = false)
  private double throughputRps;

  @Column(name = "failed_inference_pct", nullable = false)
  private double failedInferencePct;

  @Column(name = "availability_pct", nullable = false)
  private double availabilityPct;

  @Column(name = "rollback_recommended", nullable = false)
  private boolean rollbackRecommended;

  @Column(name = "rollback_reason", length = 600)
  private String rollbackReason;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public AiModelDeploymentEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getModelName() { return modelName; }
  public void setModelName(String modelName) { this.modelName = modelName; }
  public String getVersion() { return version; }
  public void setVersion(String version) { this.version = version; }
  public String getPreviousVersion() { return previousVersion; }
  public void setPreviousVersion(String previousVersion) { this.previousVersion = previousVersion; }
  public String getEnvironment() { return environment; }
  public void setEnvironment(String environment) { this.environment = environment; }
  public String getAccelerator() { return accelerator; }
  public void setAccelerator(String accelerator) { this.accelerator = accelerator; }
  public int getGpuUtilPct() { return gpuUtilPct; }
  public void setGpuUtilPct(int gpuUtilPct) { this.gpuUtilPct = gpuUtilPct; }
  public int getCpuUtilPct() { return cpuUtilPct; }
  public void setCpuUtilPct(int cpuUtilPct) { this.cpuUtilPct = cpuUtilPct; }
  public double getMemoryUsageGb() { return memoryUsageGb; }
  public void setMemoryUsageGb(double memoryUsageGb) { this.memoryUsageGb = memoryUsageGb; }
  public double getMemoryTotalGb() { return memoryTotalGb; }
  public void setMemoryTotalGb(double memoryTotalGb) { this.memoryTotalGb = memoryTotalGb; }
  public int getP95LatencyMs() { return p95LatencyMs; }
  public void setP95LatencyMs(int p95LatencyMs) { this.p95LatencyMs = p95LatencyMs; }
  public int getPrevLatencyMs() { return prevLatencyMs; }
  public void setPrevLatencyMs(int prevLatencyMs) { this.prevLatencyMs = prevLatencyMs; }
  public double getThroughputRps() { return throughputRps; }
  public void setThroughputRps(double throughputRps) { this.throughputRps = throughputRps; }
  public double getFailedInferencePct() { return failedInferencePct; }
  public void setFailedInferencePct(double failedInferencePct) { this.failedInferencePct = failedInferencePct; }
  public double getAvailabilityPct() { return availabilityPct; }
  public void setAvailabilityPct(double availabilityPct) { this.availabilityPct = availabilityPct; }
  public boolean isRollbackRecommended() { return rollbackRecommended; }
  public void setRollbackRecommended(boolean rollbackRecommended) { this.rollbackRecommended = rollbackRecommended; }
  public String getRollbackReason() { return rollbackReason; }
  public void setRollbackReason(String rollbackReason) { this.rollbackReason = rollbackReason; }
  public Instant getUpdatedAt() { return updatedAt; }
}
