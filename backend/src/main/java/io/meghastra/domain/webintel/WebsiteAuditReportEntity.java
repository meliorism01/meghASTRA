package io.meghastra.domain.webintel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "website_audit_reports")
public class WebsiteAuditReportEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "audit_id", nullable = false, unique = true, length = 64)
  private String auditId;

  @Column(name = "organization_id", length = 64)
  private String organizationId;

  @Column(name = "report_title", nullable = false, length = 255)
  private String reportTitle;

  @Column(name = "report_status", nullable = false, length = 48)
  private String reportStatus;

  @Column(name = "deterministic_cost_json", columnDefinition = "TEXT")
  private String deterministicCostJson;

  @Column(name = "reverse_irm_json", columnDefinition = "TEXT")
  private String reverseIrmJson;

  @Column(name = "workload_profile_json", columnDefinition = "TEXT")
  private String workloadProfileJson;

  @Column(name = "sections_json", nullable = false, columnDefinition = "TEXT")
  private String sectionsJson;

  @Column(name = "generated_at", nullable = false)
  private Instant generatedAt = Instant.now();

  public WebsiteAuditReportEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getAuditId() { return auditId; }
  public void setAuditId(String auditId) { this.auditId = auditId; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getReportTitle() { return reportTitle; }
  public void setReportTitle(String reportTitle) { this.reportTitle = reportTitle; }
  public String getReportStatus() { return reportStatus; }
  public void setReportStatus(String reportStatus) { this.reportStatus = reportStatus; }
  public String getDeterministicCostJson() { return deterministicCostJson; }
  public void setDeterministicCostJson(String deterministicCostJson) { this.deterministicCostJson = deterministicCostJson; }
  public String getReverseIrmJson() { return reverseIrmJson; }
  public void setReverseIrmJson(String reverseIrmJson) { this.reverseIrmJson = reverseIrmJson; }
  public String getWorkloadProfileJson() { return workloadProfileJson; }
  public void setWorkloadProfileJson(String workloadProfileJson) { this.workloadProfileJson = workloadProfileJson; }
  public String getSectionsJson() { return sectionsJson; }
  public void setSectionsJson(String sectionsJson) { this.sectionsJson = sectionsJson; }
  public Instant getGeneratedAt() { return generatedAt; }
  public void setGeneratedAt(Instant generatedAt) { this.generatedAt = generatedAt; }
}
