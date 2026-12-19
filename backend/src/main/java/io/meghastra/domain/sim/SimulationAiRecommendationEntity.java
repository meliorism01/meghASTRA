package io.meghastra.domain.sim;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "simulation_ai_recommendations")
public class SimulationAiRecommendationEntity {
  @Id @Column(length = 64) private String id;
  @Column(name = "job_id", nullable = false, length = 64) private String jobId;
  @Column(name = "model_profile", nullable = false, length = 32) private String modelProfile;
  @Column(name = "model_id", nullable = false, length = 120) private String modelId;
  @Column(name = "validation_status", nullable = false, length = 32) private String validationStatus;
  @Column(name = "structured_json", columnDefinition = "TEXT") private String structuredJson;
  @Column(name = "raw_model_output", columnDefinition = "TEXT") private String rawModelOutput;
  @Column(name = "latency_ms", nullable = false) private long latencyMs;
  @Column(name = "error_message", length = 900) private String errorMessage;
  @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();

  public SimulationAiRecommendationEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getJobId() { return jobId; }
  public void setJobId(String jobId) { this.jobId = jobId; }
  public String getModelProfile() { return modelProfile; }
  public void setModelProfile(String modelProfile) { this.modelProfile = modelProfile; }
  public String getModelId() { return modelId; }
  public void setModelId(String modelId) { this.modelId = modelId; }
  public String getValidationStatus() { return validationStatus; }
  public void setValidationStatus(String validationStatus) { this.validationStatus = validationStatus; }
  public String getStructuredJson() { return structuredJson; }
  public void setStructuredJson(String structuredJson) { this.structuredJson = structuredJson; }
  public String getRawModelOutput() { return rawModelOutput; }
  public void setRawModelOutput(String rawModelOutput) { this.rawModelOutput = rawModelOutput; }
  public long getLatencyMs() { return latencyMs; }
  public void setLatencyMs(long latencyMs) { this.latencyMs = latencyMs; }
  public String getErrorMessage() { return errorMessage; }
  public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
