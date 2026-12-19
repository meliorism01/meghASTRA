package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "ai_requests")
public class AiRequestEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "project_id", length = 64)
  private String projectId;

  @Column(name = "user_email", nullable = false, length = 190)
  private String userEmail;

  @Column(name = "prompt_template", nullable = false, length = 80)
  private String promptTemplate;

  @Column(name = "prompt_text", nullable = false, columnDefinition = "TEXT")
  private String promptText;

  @Column(name = "provider_used", nullable = false, length = 64)
  private String providerUsed;

  @Column(name = "response_json", nullable = false, columnDefinition = "TEXT")
  private String responseJson;

  @Column(name = "prompt_tokens", nullable = false)
  private int promptTokens;

  @Column(name = "completion_tokens", nullable = false)
  private int completionTokens;

  @Column(name = "latency_ms", nullable = false)
  private int latencyMs;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public AiRequestEntity() {}

  public AiRequestEntity(
      String id,
      String organizationId,
      String projectId,
      String userEmail,
      String promptTemplate,
      String promptText,
      String providerUsed,
      String responseJson,
      int promptTokens,
      int completionTokens,
      int latencyMs) {
    this.id = id;
    this.organizationId = organizationId;
    this.projectId = projectId;
    this.userEmail = userEmail;
    this.promptTemplate = promptTemplate;
    this.promptText = promptText;
    this.providerUsed = providerUsed;
    this.responseJson = responseJson;
    this.promptTokens = promptTokens;
    this.completionTokens = completionTokens;
    this.latencyMs = latencyMs;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getOrganizationId() { return organizationId; }
  public String getProjectId() { return projectId; }
  public String getUserEmail() { return userEmail; }
  public String getPromptTemplate() { return promptTemplate; }
  public String getPromptText() { return promptText; }
  public String getProviderUsed() { return providerUsed; }
  public String getResponseJson() { return responseJson; }
  public int getPromptTokens() { return promptTokens; }
  public int getCompletionTokens() { return completionTokens; }
  public int getLatencyMs() { return latencyMs; }
  public Instant getCreatedAt() { return createdAt; }
}
