package io.meghastra.domain.webintel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "website_questionnaire_responses")
public class WebsiteQuestionnaireResponseEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "audit_id", nullable = false, length = 64)
  private String auditId;

  @Column(name = "questionnaire_id", nullable = false, length = 64)
  private String questionnaireId;

  @Column(name = "responses_json", nullable = false, columnDefinition = "TEXT")
  private String responsesJson;

  @Column(name = "submitted_by", length = 190)
  private String submittedBy;

  @Column(name = "submitted_at", nullable = false)
  private Instant submittedAt = Instant.now();

  public WebsiteQuestionnaireResponseEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getAuditId() { return auditId; }
  public void setAuditId(String auditId) { this.auditId = auditId; }
  public String getQuestionnaireId() { return questionnaireId; }
  public void setQuestionnaireId(String questionnaireId) { this.questionnaireId = questionnaireId; }
  public String getResponsesJson() { return responsesJson; }
  public void setResponsesJson(String responsesJson) { this.responsesJson = responsesJson; }
  public String getSubmittedBy() { return submittedBy; }
  public void setSubmittedBy(String submittedBy) { this.submittedBy = submittedBy; }
  public Instant getSubmittedAt() { return submittedAt; }
}
