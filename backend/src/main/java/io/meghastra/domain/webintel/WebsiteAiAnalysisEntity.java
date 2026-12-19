package io.meghastra.domain.webintel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "website_ai_analyses")
public class WebsiteAiAnalysisEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "audit_id", nullable = false, length = 64)
  private String auditId;

  @Column(nullable = false, length = 48)
  private String phase;

  @Column(name = "model_profile", nullable = false, length = 32)
  private String modelProfile;

  @Column(name = "model_id", nullable = false, length = 120)
  private String modelId;

  @Column(name = "validation_status", nullable = false, length = 48)
  private String validationStatus;

  @Column(name = "structured_output_json", columnDefinition = "TEXT")
  private String structuredOutputJson;

  @Column(name = "raw_model_output", columnDefinition = "TEXT")
  private String rawModelOutput;

  @Column(name = "prompt_tokens", nullable = false)
  private int promptTokens;

  @Column(name = "completion_tokens", nullable = false)
  private int completionTokens;

  @Column(name = "inference_latency_ms", nullable = false)
  private long inferenceLatencyMs;

  @Column(name = "retry_count", nullable = false)
  private int retryCount;

  @Column(name = "error_message", length = 1000)
  private String errorMessage;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public WebsiteAiAnalysisEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getAuditId() { return auditId; }
  public void setAuditId(String auditId) { this.auditId = auditId; }
  public String getPhase() { return phase; }
  public void setPhase(String phase) { this.phase = phase; }
  public String getModelProfile() { return modelProfile; }
  public void setModelProfile(String modelProfile) { this.modelProfile = modelProfile; }
  public String getModelId() { return modelId; }
  public void setModelId(String modelId) { this.modelId = modelId; }
  public String getValidationStatus() { return validationStatus; }
  public void setValidationStatus(String validationStatus) { this.validationStatus = validationStatus; }
  public String getStructuredOutputJson() { return structuredOutputJson; }
  public void setStructuredOutputJson(String structuredOutputJson) { this.structuredOutputJson = structuredOutputJson; }
  public String getRawModelOutput() { return rawModelOutput; }
  public void setRawModelOutput(String rawModelOutput) { this.rawModelOutput = rawModelOutput; }
  public int getPromptTokens() { return promptTokens; }
  public void setPromptTokens(int promptTokens) { this.promptTokens = promptTokens; }
  public int getCompletionTokens() { return completionTokens; }
  public void setCompletionTokens(int completionTokens) { this.completionTokens = completionTokens; }
  public long getInferenceLatencyMs() { return inferenceLatencyMs; }
  public void setInferenceLatencyMs(long inferenceLatencyMs) { this.inferenceLatencyMs = inferenceLatencyMs; }
  public int getRetryCount() { return retryCount; }
  public void setRetryCount(int retryCount) { this.retryCount = retryCount; }
  public String getErrorMessage() { return errorMessage; }
  public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
  public Instant getCreatedAt() { return createdAt; }
}
