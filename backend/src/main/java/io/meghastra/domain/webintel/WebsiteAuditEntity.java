package io.meghastra.domain.webintel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "website_audits")
public class WebsiteAuditEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", length = 64)
  private String organizationId;

  @Column(name = "workspace_id", length = 64)
  private String workspaceId;

  @Column(name = "project_id", length = 64)
  private String projectId;

  @Column(name = "created_by_email", length = 190)
  private String createdByEmail;

  @Column(name = "anonymous_owner_hash", length = 128)
  private String anonymousOwnerHash;

  @Column(name = "target_url", nullable = false, length = 2048)
  private String targetUrl;

  @Column(name = "normalized_url", length = 2048)
  private String normalizedUrl;

  @Column(name = "final_url", length = 2048)
  private String finalUrl;

  @Column(length = 255)
  private String hostname;

  @Column(nullable = false, length = 48)
  private String status;

  @Column(name = "current_stage", nullable = false, length = 64)
  private String currentStage;

  @Column(name = "overview_json", columnDefinition = "TEXT")
  private String overviewJson;

  @Column(name = "normalized_evidence_json", columnDefinition = "TEXT")
  private String normalizedEvidenceJson;

  @Column(name = "stage_timings_json", columnDefinition = "TEXT")
  private String stageTimingsJson;

  @Column(name = "retry_count", nullable = false)
  private int retryCount = 0;

  @Column(name = "failure_reason", length = 1000)
  private String failureReason;

  @Column(name = "correlation_id", length = 96)
  private String correlationId;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @Column(name = "completed_at")
  private Instant completedAt;

  public WebsiteAuditEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getCreatedByEmail() { return createdByEmail; }
  public void setCreatedByEmail(String createdByEmail) { this.createdByEmail = createdByEmail; }
  public String getAnonymousOwnerHash() { return anonymousOwnerHash; }
  public void setAnonymousOwnerHash(String anonymousOwnerHash) { this.anonymousOwnerHash = anonymousOwnerHash; }
  public String getTargetUrl() { return targetUrl; }
  public void setTargetUrl(String targetUrl) { this.targetUrl = targetUrl; }
  public String getNormalizedUrl() { return normalizedUrl; }
  public void setNormalizedUrl(String normalizedUrl) { this.normalizedUrl = normalizedUrl; }
  public String getFinalUrl() { return finalUrl; }
  public void setFinalUrl(String finalUrl) { this.finalUrl = finalUrl; }
  public String getHostname() { return hostname; }
  public void setHostname(String hostname) { this.hostname = hostname; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public String getCurrentStage() { return currentStage; }
  public void setCurrentStage(String currentStage) { this.currentStage = currentStage; }
  public String getOverviewJson() { return overviewJson; }
  public void setOverviewJson(String overviewJson) { this.overviewJson = overviewJson; }
  public String getNormalizedEvidenceJson() { return normalizedEvidenceJson; }
  public void setNormalizedEvidenceJson(String normalizedEvidenceJson) { this.normalizedEvidenceJson = normalizedEvidenceJson; }
  public String getStageTimingsJson() { return stageTimingsJson; }
  public void setStageTimingsJson(String stageTimingsJson) { this.stageTimingsJson = stageTimingsJson; }
  public int getRetryCount() { return retryCount; }
  public void setRetryCount(int retryCount) { this.retryCount = retryCount; }
  public String getFailureReason() { return failureReason; }
  public void setFailureReason(String failureReason) { this.failureReason = failureReason; }
  public String getCorrelationId() { return correlationId; }
  public void setCorrelationId(String correlationId) { this.correlationId = correlationId; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
  public Instant getCompletedAt() { return completedAt; }
  public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}
