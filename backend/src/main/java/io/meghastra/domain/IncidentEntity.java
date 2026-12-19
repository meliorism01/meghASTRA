package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "incidents")
public class IncidentEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "project_id", nullable = false, length = 64)
  private String projectId;

  @Column(nullable = false, length = 240)
  private String title;

  @Column(nullable = false, length = 24)
  private String severity;

  @Column(nullable = false, length = 32)
  private String status;

  @Column(length = 160)
  private String assignee;

  @Column(name = "started_at", nullable = false, length = 64)
  private String startedAt;

  @Column(name = "affected_services_json", nullable = false, columnDefinition = "TEXT")
  private String affectedServicesJson;

  @Column(name = "root_cause_hypothesis", nullable = false, length = 800)
  private String rootCauseHypothesis;

  @Column(name = "recommended_actions_json", nullable = false, columnDefinition = "TEXT")
  private String recommendedActionsJson;

  @Column(name = "related_deployment", length = 160)
  private String relatedDeployment;

  @Column(name = "timeline_json", nullable = false, columnDefinition = "TEXT")
  private String timelineJson;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public IncidentEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public String getSeverity() { return severity; }
  public void setSeverity(String severity) { this.severity = severity; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public String getAssignee() { return assignee; }
  public void setAssignee(String assignee) { this.assignee = assignee; }
  public String getStartedAt() { return startedAt; }
  public void setStartedAt(String startedAt) { this.startedAt = startedAt; }
  public String getAffectedServicesJson() { return affectedServicesJson; }
  public void setAffectedServicesJson(String affectedServicesJson) { this.affectedServicesJson = affectedServicesJson; }
  public String getRootCauseHypothesis() { return rootCauseHypothesis; }
  public void setRootCauseHypothesis(String rootCauseHypothesis) { this.rootCauseHypothesis = rootCauseHypothesis; }
  public String getRecommendedActionsJson() { return recommendedActionsJson; }
  public void setRecommendedActionsJson(String recommendedActionsJson) { this.recommendedActionsJson = recommendedActionsJson; }
  public String getRelatedDeployment() { return relatedDeployment; }
  public void setRelatedDeployment(String relatedDeployment) { this.relatedDeployment = relatedDeployment; }
  public String getTimelineJson() { return timelineJson; }
  public void setTimelineJson(String timelineJson) { this.timelineJson = timelineJson; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
