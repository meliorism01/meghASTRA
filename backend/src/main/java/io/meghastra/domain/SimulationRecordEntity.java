package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "simulations")
public class SimulationRecordEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", length = 64)
  private String organizationId;

  @Column(name = "project_id", length = 64)
  private String projectId;

  @Column(name = "audit_id", length = 64)
  private String auditId;

  @Column(name = "simulation_type", nullable = false, length = 48)
  private String simulationType;

  @Column(name = "inputs_json", nullable = false, columnDefinition = "TEXT")
  private String inputsJson;

  @Column(name = "assumptions_json", nullable = false, columnDefinition = "TEXT")
  private String assumptionsJson;

  @Column(name = "results_json", nullable = false, columnDefinition = "TEXT")
  private String resultsJson;

  @Column(name = "sla_breach_count", nullable = false)
  private int slaBreachCount;

  @Column(name = "estimated_monthly_inr", nullable = false)
  private long estimatedMonthlyInr;

  @Column(name = "created_by", length = 190)
  private String createdBy;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public SimulationRecordEntity() {}

  public SimulationRecordEntity(
      String id,
      String organizationId,
      String projectId,
      String simulationType,
      String inputsJson,
      String assumptionsJson,
      String resultsJson,
      int slaBreachCount,
      long estimatedMonthlyInr,
      String createdBy) {
    this.id = id;
    this.organizationId = organizationId;
    this.projectId = projectId;
    this.simulationType = simulationType;
    this.inputsJson = inputsJson;
    this.assumptionsJson = assumptionsJson;
    this.resultsJson = resultsJson;
    this.slaBreachCount = slaBreachCount;
    this.estimatedMonthlyInr = estimatedMonthlyInr;
    this.createdBy = createdBy;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getOrganizationId() { return organizationId; }
  public String getProjectId() { return projectId; }
  public String getAuditId() { return auditId; }
  public void setAuditId(String auditId) { this.auditId = auditId; }
  public String getSimulationType() { return simulationType; }
  public String getInputsJson() { return inputsJson; }
  public String getAssumptionsJson() { return assumptionsJson; }
  public String getResultsJson() { return resultsJson; }
  public int getSlaBreachCount() { return slaBreachCount; }
  public long getEstimatedMonthlyInr() { return estimatedMonthlyInr; }
  public String getCreatedBy() { return createdBy; }
  public Instant getCreatedAt() { return createdAt; }
}
