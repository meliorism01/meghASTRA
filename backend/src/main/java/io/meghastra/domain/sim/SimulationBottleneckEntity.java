package io.meghastra.domain.sim;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "simulation_bottlenecks")
public class SimulationBottleneckEntity {
  @Id @Column(length = 64) private String id;
  @Column(name = "job_id", nullable = false, length = 64) private String jobId;
  @Column(nullable = false, length = 32) private String category;
  @Column(name = "component_affected", nullable = false, length = 160) private String componentAffected;
  @Column(name = "observed_evidence", nullable = false, length = 600) private String observedEvidence;
  @Column(name = "trigger_metric", nullable = false, length = 160) private String triggerMetric;
  @Column(nullable = false, length = 24) private String severity;
  @Column(name = "root_cause_hypothesis", nullable = false, length = 600) private String rootCauseHypothesis;
  @Column(name = "recommended_remediation", nullable = false, length = 600) private String recommendedRemediation;
  @Column(name = "expected_tradeoffs", nullable = false, length = 500) private String expectedTradeoffs;
  @Column(name = "estimated_cost_impact_inr", nullable = false) private long estimatedCostImpactInr;
  @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();

  public SimulationBottleneckEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getJobId() { return jobId; }
  public void setJobId(String jobId) { this.jobId = jobId; }
  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }
  public String getComponentAffected() { return componentAffected; }
  public void setComponentAffected(String componentAffected) { this.componentAffected = componentAffected; }
  public String getObservedEvidence() { return observedEvidence; }
  public void setObservedEvidence(String observedEvidence) { this.observedEvidence = observedEvidence; }
  public String getTriggerMetric() { return triggerMetric; }
  public void setTriggerMetric(String triggerMetric) { this.triggerMetric = triggerMetric; }
  public String getSeverity() { return severity; }
  public void setSeverity(String severity) { this.severity = severity; }
  public String getRootCauseHypothesis() { return rootCauseHypothesis; }
  public void setRootCauseHypothesis(String rootCauseHypothesis) { this.rootCauseHypothesis = rootCauseHypothesis; }
  public String getRecommendedRemediation() { return recommendedRemediation; }
  public void setRecommendedRemediation(String recommendedRemediation) { this.recommendedRemediation = recommendedRemediation; }
  public String getExpectedTradeoffs() { return expectedTradeoffs; }
  public void setExpectedTradeoffs(String expectedTradeoffs) { this.expectedTradeoffs = expectedTradeoffs; }
  public long getEstimatedCostImpactInr() { return estimatedCostImpactInr; }
  public void setEstimatedCostImpactInr(long estimatedCostImpactInr) { this.estimatedCostImpactInr = estimatedCostImpactInr; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
