package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "monitoring_metrics")
public class MonitoringMetricEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(name = "metric_time_label", nullable = false, length = 32)
  private String metricTimeLabel;

  @Column(name = "cpu_pct", nullable = false)
  private int cpuPct;

  @Column(name = "memory_pct", nullable = false)
  private int memoryPct;

  @Column(name = "disk_iops", nullable = false)
  private int diskIops;

  @Column(name = "network_mbps", nullable = false)
  private int networkMbps;

  @Column(name = "request_rps", nullable = false)
  private int requestRps;

  @Column(name = "error_rate_pct", nullable = false)
  private double errorRatePct;

  @Column(name = "p95_latency_ms", nullable = false)
  private int p95LatencyMs;

  @Column(nullable = false, length = 32)
  private String provenance;

  @Column(name = "recorded_at", nullable = false)
  private Instant recordedAt = Instant.now();

  public MonitoringMetricEntity() {}

  public MonitoringMetricEntity(
      String id,
      String organizationId,
      String projectId,
      String metricTimeLabel,
      int cpuPct,
      int memoryPct,
      int diskIops,
      int networkMbps,
      int requestRps,
      double errorRatePct,
      int p95LatencyMs,
      String provenance) {
    this.id = id;
    this.organizationId = organizationId;
    this.projectId = projectId;
    this.metricTimeLabel = metricTimeLabel;
    this.cpuPct = cpuPct;
    this.memoryPct = memoryPct;
    this.diskIops = diskIops;
    this.networkMbps = networkMbps;
    this.requestRps = requestRps;
    this.errorRatePct = errorRatePct;
    this.p95LatencyMs = p95LatencyMs;
    this.provenance = provenance;
    this.recordedAt = Instant.now();
  }

  public String getId() { return id; }
  public String getOrganizationId() { return organizationId; }
  public String getProjectId() { return projectId; }
  public String getMetricTimeLabel() { return metricTimeLabel; }
  public int getCpuPct() { return cpuPct; }
  public int getMemoryPct() { return memoryPct; }
  public int getDiskIops() { return diskIops; }
  public int getNetworkMbps() { return networkMbps; }
  public int getRequestRps() { return requestRps; }
  public double getErrorRatePct() { return errorRatePct; }
  public int getP95LatencyMs() { return p95LatencyMs; }
  public String getProvenance() { return provenance; }
  public Instant getRecordedAt() { return recordedAt; }
}
