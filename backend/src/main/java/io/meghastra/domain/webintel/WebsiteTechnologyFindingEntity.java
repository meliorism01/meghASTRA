package io.meghastra.domain.webintel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "website_technology_findings")
public class WebsiteTechnologyFindingEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "audit_id", nullable = false, length = 64)
  private String auditId;

  @Column(nullable = false, length = 160)
  private String name;

  @Column(nullable = false, length = 80)
  private String category;

  @Column(nullable = false, length = 32)
  private String classification;

  @Column(nullable = false)
  private double confidence;

  @Column(name = "evidence_json", nullable = false, columnDefinition = "TEXT")
  private String evidenceJson;

  public WebsiteTechnologyFindingEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getAuditId() { return auditId; }
  public void setAuditId(String auditId) { this.auditId = auditId; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }
  public String getClassification() { return classification; }
  public void setClassification(String classification) { this.classification = classification; }
  public double getConfidence() { return confidence; }
  public void setConfidence(double confidence) { this.confidence = confidence; }
  public String getEvidenceJson() { return evidenceJson; }
  public void setEvidenceJson(String evidenceJson) { this.evidenceJson = evidenceJson; }
}
