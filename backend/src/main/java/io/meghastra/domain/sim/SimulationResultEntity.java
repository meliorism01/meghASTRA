package io.meghastra.domain.sim;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "simulation_results")
public class SimulationResultEntity {
  @Id @Column(length = 64) private String id;
  @Column(name = "job_id", nullable = false, unique = true, length = 64) private String jobId;
  @Column(nullable = false, length = 48) private String provenance;
  @Column(name = "performance_status", nullable = false, length = 32) private String performanceStatus;
  @Column(name = "avg_latency_ms", nullable = false) private double avgLatencyMs;
  @Column(name = "min_latency_ms", nullable = false) private double minLatencyMs;
  @Column(name = "max_latency_ms", nullable = false) private double maxLatencyMs;
  @Column(name = "p50_latency_ms", nullable = false) private double p50LatencyMs;
  @Column(name = "p90_latency_ms", nullable = false) private double p90LatencyMs;
  @Column(name = "p95_latency_ms", nullable = false) private double p95LatencyMs;
  @Column(name = "p99_latency_ms", nullable = false) private double p99LatencyMs;
  @Column(name = "achieved_rps", nullable = false) private double achievedRps;
  @Column(name = "total_requests", nullable = false) private long totalRequests;
  @Column(name = "successful_requests", nullable = false) private long successfulRequests;
  @Column(name = "failed_requests", nullable = false) private long failedRequests;
  @Column(name = "http_2xx", nullable = false) private long http2xx;
  @Column(name = "http_3xx", nullable = false) private long http3xx;
  @Column(name = "http_4xx", nullable = false) private long http4xx;
  @Column(name = "http_5xx", nullable = false) private long http5xx;
  @Column(name = "timeout_count", nullable = false) private long timeoutCount;
  @Column(name = "connection_failures", nullable = false) private long connectionFailures;
  @Column(name = "dropped_iterations", nullable = false) private long droppedIterations;
  @Column(name = "checks_passed", nullable = false) private long checksPassed;
  @Column(name = "checks_failed", nullable = false) private long checksFailed;
  @Column(name = "network_throughput_mbps", nullable = false) private double networkThroughputMbps;
  @Column(name = "cpu_utilization_pct") private Double cpuUtilizationPct;
  @Column(name = "memory_utilization_pct") private Double memoryUtilizationPct;
  @Column(name = "db_utilization_pct") private Double dbUtilizationPct;
  @Column(name = "db_conn_utilization_pct") private Double dbConnUtilizationPct;
  @Column(name = "cache_hit_ratio_pct") private Double cacheHitRatioPct;
  @Column(name = "queue_depth") private Double queueDepth;
  @Column(name = "error_rate_pct", nullable = false) private double errorRatePct;
  @Column(name = "capacity_headroom_pct", nullable = false) private double capacityHeadroomPct;
  @Column(name = "max_sustainable_rps", nullable = false) private int maxSustainableRps;
  @Column(name = "estimated_monthly_cost_inr", nullable = false) private long estimatedMonthlyCostInr;
  @Column(name = "internal_telemetry_available", nullable = false) private boolean internalTelemetryAvailable;
  @Column(name = "telemetry_notice", nullable = false, length = 500) private String telemetryNotice;
  @Column(name = "time_series_json", nullable = false, columnDefinition = "TEXT") private String timeSeriesJson;
  @Column(name = "cost_breakdown_json", nullable = false, columnDefinition = "TEXT") private String costBreakdownJson;
  @Column(name = "limitations_json", nullable = false, columnDefinition = "TEXT") private String limitationsJson;
  @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();

  public SimulationResultEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getJobId() { return jobId; }
  public void setJobId(String jobId) { this.jobId = jobId; }
  public String getProvenance() { return provenance; }
  public void setProvenance(String provenance) { this.provenance = provenance; }
  public String getPerformanceStatus() { return performanceStatus; }
  public void setPerformanceStatus(String performanceStatus) { this.performanceStatus = performanceStatus; }
  public double getAvgLatencyMs() { return avgLatencyMs; }
  public void setAvgLatencyMs(double avgLatencyMs) { this.avgLatencyMs = avgLatencyMs; }
  public double getMinLatencyMs() { return minLatencyMs; }
  public void setMinLatencyMs(double minLatencyMs) { this.minLatencyMs = minLatencyMs; }
  public double getMaxLatencyMs() { return maxLatencyMs; }
  public void setMaxLatencyMs(double maxLatencyMs) { this.maxLatencyMs = maxLatencyMs; }
  public double getP50LatencyMs() { return p50LatencyMs; }
  public void setP50LatencyMs(double p50LatencyMs) { this.p50LatencyMs = p50LatencyMs; }
  public double getP90LatencyMs() { return p90LatencyMs; }
  public void setP90LatencyMs(double p90LatencyMs) { this.p90LatencyMs = p90LatencyMs; }
  public double getP95LatencyMs() { return p95LatencyMs; }
  public void setP95LatencyMs(double p95LatencyMs) { this.p95LatencyMs = p95LatencyMs; }
  public double getP99LatencyMs() { return p99LatencyMs; }
  public void setP99LatencyMs(double p99LatencyMs) { this.p99LatencyMs = p99LatencyMs; }
  public double getAchievedRps() { return achievedRps; }
  public void setAchievedRps(double achievedRps) { this.achievedRps = achievedRps; }
  public long getTotalRequests() { return totalRequests; }
  public void setTotalRequests(long totalRequests) { this.totalRequests = totalRequests; }
  public long getSuccessfulRequests() { return successfulRequests; }
  public void setSuccessfulRequests(long successfulRequests) { this.successfulRequests = successfulRequests; }
  public long getFailedRequests() { return failedRequests; }
  public void setFailedRequests(long failedRequests) { this.failedRequests = failedRequests; }
  public long getHttp2xx() { return http2xx; }
  public void setHttp2xx(long http2xx) { this.http2xx = http2xx; }
  public long getHttp3xx() { return http3xx; }
  public void setHttp3xx(long http3xx) { this.http3xx = http3xx; }
  public long getHttp4xx() { return http4xx; }
  public void setHttp4xx(long http4xx) { this.http4xx = http4xx; }
  public long getHttp5xx() { return http5xx; }
  public void setHttp5xx(long http5xx) { this.http5xx = http5xx; }
  public long getTimeoutCount() { return timeoutCount; }
  public void setTimeoutCount(long timeoutCount) { this.timeoutCount = timeoutCount; }
  public long getConnectionFailures() { return connectionFailures; }
  public void setConnectionFailures(long connectionFailures) { this.connectionFailures = connectionFailures; }
  public long getDroppedIterations() { return droppedIterations; }
  public void setDroppedIterations(long droppedIterations) { this.droppedIterations = droppedIterations; }
  public long getChecksPassed() { return checksPassed; }
  public void setChecksPassed(long checksPassed) { this.checksPassed = checksPassed; }
  public long getChecksFailed() { return checksFailed; }
  public void setChecksFailed(long checksFailed) { this.checksFailed = checksFailed; }
  public double getNetworkThroughputMbps() { return networkThroughputMbps; }
  public void setNetworkThroughputMbps(double networkThroughputMbps) { this.networkThroughputMbps = networkThroughputMbps; }
  public Double getCpuUtilizationPct() { return cpuUtilizationPct; }
  public void setCpuUtilizationPct(Double cpuUtilizationPct) { this.cpuUtilizationPct = cpuUtilizationPct; }
  public Double getMemoryUtilizationPct() { return memoryUtilizationPct; }
  public void setMemoryUtilizationPct(Double memoryUtilizationPct) { this.memoryUtilizationPct = memoryUtilizationPct; }
  public Double getDbUtilizationPct() { return dbUtilizationPct; }
  public void setDbUtilizationPct(Double dbUtilizationPct) { this.dbUtilizationPct = dbUtilizationPct; }
  public Double getDbConnUtilizationPct() { return dbConnUtilizationPct; }
  public void setDbConnUtilizationPct(Double dbConnUtilizationPct) { this.dbConnUtilizationPct = dbConnUtilizationPct; }
  public Double getCacheHitRatioPct() { return cacheHitRatioPct; }
  public void setCacheHitRatioPct(Double cacheHitRatioPct) { this.cacheHitRatioPct = cacheHitRatioPct; }
  public Double getQueueDepth() { return queueDepth; }
  public void setQueueDepth(Double queueDepth) { this.queueDepth = queueDepth; }
  public double getErrorRatePct() { return errorRatePct; }
  public void setErrorRatePct(double errorRatePct) { this.errorRatePct = errorRatePct; }
  public double getCapacityHeadroomPct() { return capacityHeadroomPct; }
  public void setCapacityHeadroomPct(double capacityHeadroomPct) { this.capacityHeadroomPct = capacityHeadroomPct; }
  public int getMaxSustainableRps() { return maxSustainableRps; }
  public void setMaxSustainableRps(int maxSustainableRps) { this.maxSustainableRps = maxSustainableRps; }
  public long getEstimatedMonthlyCostInr() { return estimatedMonthlyCostInr; }
  public void setEstimatedMonthlyCostInr(long estimatedMonthlyCostInr) { this.estimatedMonthlyCostInr = estimatedMonthlyCostInr; }
  public boolean isInternalTelemetryAvailable() { return internalTelemetryAvailable; }
  public void setInternalTelemetryAvailable(boolean internalTelemetryAvailable) { this.internalTelemetryAvailable = internalTelemetryAvailable; }
  public String getTelemetryNotice() { return telemetryNotice; }
  public void setTelemetryNotice(String telemetryNotice) { this.telemetryNotice = telemetryNotice; }
  public String getTimeSeriesJson() { return timeSeriesJson; }
  public void setTimeSeriesJson(String timeSeriesJson) { this.timeSeriesJson = timeSeriesJson; }
  public String getCostBreakdownJson() { return costBreakdownJson; }
  public void setCostBreakdownJson(String costBreakdownJson) { this.costBreakdownJson = costBreakdownJson; }
  public String getLimitationsJson() { return limitationsJson; }
  public void setLimitationsJson(String limitationsJson) { this.limitationsJson = limitationsJson; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
