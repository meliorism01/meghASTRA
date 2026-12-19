package io.meghastra.domain.sim;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "simulation_jobs")
public class SimulationJobEntity {
  @Id @Column(length = 64) private String id;
  @Column(name = "organization_id", length = 64) private String organizationId;
  @Column(name = "workspace_id", length = 64) private String workspaceId;
  @Column(name = "project_id", length = 64) private String projectId;
  @Column(name = "anonymous_owner_hash", length = 128) private String anonymousOwnerHash;
  @Column(name = "audit_id", length = 64) private String auditId;
  @Column(name = "scenario_id", length = 64) private String scenarioId;
  @Column(name = "simulation_mode", nullable = false, length = 32) private String simulationMode;
  @Column(name = "profile_code", nullable = false, length = 64) private String profileCode;
  @Column(name = "executor_type", nullable = false, length = 48) private String executorType;
  @Column(nullable = false, length = 32) private String status;
  @Column(name = "current_stage", nullable = false, length = 64) private String currentStage;
  @Column(name = "target_url", length = 1024) private String targetUrl;
  @Column(name = "authorization_id", length = 64) private String authorizationId;
  @Column(name = "worker_id", length = 96) private String workerId;
  @Column(name = "virtual_users", nullable = false) private int virtualUsers;
  @Column(name = "target_rps", nullable = false) private int targetRps;
  @Column(name = "duration_sec", nullable = false) private int durationSec;
  @Column(name = "elapsed_sec", nullable = false) private int elapsedSec = 0;
  @Column(name = "progress_pct", nullable = false) private int progressPct = 0;
  @Column(name = "irm_version", nullable = false, length = 48) private String irmVersion;
  @Column(name = "pricing_version", nullable = false, length = 48) private String pricingVersion;
  @Column(name = "traffic_params_json", nullable = false, columnDefinition = "TEXT") private String trafficParamsJson;
  @Column(name = "app_params_json", nullable = false, columnDefinition = "TEXT") private String appParamsJson;
  @Column(name = "irm_snapshot_json", nullable = false, columnDefinition = "TEXT") private String irmSnapshotJson;
  @Column(nullable = false, length = 48) private String provenance;
  @Column(name = "failure_reason", length = 1000) private String failureReason;
  @Column(name = "created_by", length = 190) private String createdBy;
  @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();
  @Column(name = "started_at") private Instant startedAt;
  @Column(name = "completed_at") private Instant completedAt;

  public SimulationJobEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getAnonymousOwnerHash() { return anonymousOwnerHash; }
  public void setAnonymousOwnerHash(String anonymousOwnerHash) { this.anonymousOwnerHash = anonymousOwnerHash; }
  public String getAuditId() { return auditId; }
  public void setAuditId(String auditId) { this.auditId = auditId; }
  public String getScenarioId() { return scenarioId; }
  public void setScenarioId(String scenarioId) { this.scenarioId = scenarioId; }
  public String getSimulationMode() { return simulationMode; }
  public void setSimulationMode(String simulationMode) { this.simulationMode = simulationMode; }
  public String getProfileCode() { return profileCode; }
  public void setProfileCode(String profileCode) { this.profileCode = profileCode; }
  public String getExecutorType() { return executorType; }
  public void setExecutorType(String executorType) { this.executorType = executorType; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public String getCurrentStage() { return currentStage; }
  public void setCurrentStage(String currentStage) { this.currentStage = currentStage; }
  public String getTargetUrl() { return targetUrl; }
  public void setTargetUrl(String targetUrl) { this.targetUrl = targetUrl; }
  public String getAuthorizationId() { return authorizationId; }
  public void setAuthorizationId(String authorizationId) { this.authorizationId = authorizationId; }
  public String getWorkerId() { return workerId; }
  public void setWorkerId(String workerId) { this.workerId = workerId; }
  public int getVirtualUsers() { return virtualUsers; }
  public void setVirtualUsers(int virtualUsers) { this.virtualUsers = virtualUsers; }
  public int getTargetRps() { return targetRps; }
  public void setTargetRps(int targetRps) { this.targetRps = targetRps; }
  public int getDurationSec() { return durationSec; }
  public void setDurationSec(int durationSec) { this.durationSec = durationSec; }
  public int getElapsedSec() { return elapsedSec; }
  public void setElapsedSec(int elapsedSec) { this.elapsedSec = elapsedSec; }
  public int getProgressPct() { return progressPct; }
  public void setProgressPct(int progressPct) { this.progressPct = progressPct; }
  public String getIrmVersion() { return irmVersion; }
  public void setIrmVersion(String irmVersion) { this.irmVersion = irmVersion; }
  public String getPricingVersion() { return pricingVersion; }
  public void setPricingVersion(String pricingVersion) { this.pricingVersion = pricingVersion; }
  public String getTrafficParamsJson() { return trafficParamsJson; }
  public void setTrafficParamsJson(String trafficParamsJson) { this.trafficParamsJson = trafficParamsJson; }
  public String getAppParamsJson() { return appParamsJson; }
  public void setAppParamsJson(String appParamsJson) { this.appParamsJson = appParamsJson; }
  public String getIrmSnapshotJson() { return irmSnapshotJson; }
  public void setIrmSnapshotJson(String irmSnapshotJson) { this.irmSnapshotJson = irmSnapshotJson; }
  public String getProvenance() { return provenance; }
  public void setProvenance(String provenance) { this.provenance = provenance; }
  public String getFailureReason() { return failureReason; }
  public void setFailureReason(String failureReason) { this.failureReason = failureReason; }
  public String getCreatedBy() { return createdBy; }
  public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
  public Instant getStartedAt() { return startedAt; }
  public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
  public Instant getCompletedAt() { return completedAt; }
  public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}
