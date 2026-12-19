package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "cicd_pipelines")
public class CicdPipelineEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(nullable = false, length = 48)
  private String provider;

  @Column(nullable = false, length = 180)
  private String name;

  @Column(nullable = false, length = 180)
  private String repository;

  @Column(nullable = false, length = 96)
  private String branch;

  @Column(name = "build_status", nullable = false, length = 32)
  private String buildStatus;

  @Column(name = "deployment_status", nullable = false, length = 32)
  private String deploymentStatus;

  @Column(name = "duration_sec", nullable = false)
  private int durationSec;

  @Column(name = "last_execution", nullable = false, length = 64)
  private String lastExecution;

  @Column(name = "failed_stage", length = 120)
  private String failedStage;

  @Column(name = "error_snippet", columnDefinition = "TEXT")
  private String errorSnippet;

  @Column(name = "root_cause_hypothesis", length = 800)
  private String rootCauseHypothesis;

  @Column(name = "suggested_fix", length = 800)
  private String suggestedFix;

  @Column(name = "config_warning", length = 400)
  private String configWarning;

  @Column(name = "ai_confidence_pct")
  private Integer aiConfidencePct;

  @Column(name = "webhook_secret_ref", length = 120)
  private String webhookSecretRef;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public CicdPipelineEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getProvider() { return provider; }
  public void setProvider(String provider) { this.provider = provider; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getRepository() { return repository; }
  public void setRepository(String repository) { this.repository = repository; }
  public String getBranch() { return branch; }
  public void setBranch(String branch) { this.branch = branch; }
  public String getBuildStatus() { return buildStatus; }
  public void setBuildStatus(String buildStatus) { this.buildStatus = buildStatus; }
  public String getDeploymentStatus() { return deploymentStatus; }
  public void setDeploymentStatus(String deploymentStatus) { this.deploymentStatus = deploymentStatus; }
  public int getDurationSec() { return durationSec; }
  public void setDurationSec(int durationSec) { this.durationSec = durationSec; }
  public String getLastExecution() { return lastExecution; }
  public void setLastExecution(String lastExecution) { this.lastExecution = lastExecution; }
  public String getFailedStage() { return failedStage; }
  public void setFailedStage(String failedStage) { this.failedStage = failedStage; }
  public String getErrorSnippet() { return errorSnippet; }
  public void setErrorSnippet(String errorSnippet) { this.errorSnippet = errorSnippet; }
  public String getRootCauseHypothesis() { return rootCauseHypothesis; }
  public void setRootCauseHypothesis(String rootCauseHypothesis) { this.rootCauseHypothesis = rootCauseHypothesis; }
  public String getSuggestedFix() { return suggestedFix; }
  public void setSuggestedFix(String suggestedFix) { this.suggestedFix = suggestedFix; }
  public String getConfigWarning() { return configWarning; }
  public void setConfigWarning(String configWarning) { this.configWarning = configWarning; }
  public Integer getAiConfidencePct() { return aiConfidencePct; }
  public void setAiConfidencePct(Integer aiConfidencePct) { this.aiConfidencePct = aiConfidencePct; }
  public String getWebhookSecretRef() { return webhookSecretRef; }
  public void setWebhookSecretRef(String webhookSecretRef) { this.webhookSecretRef = webhookSecretRef; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
