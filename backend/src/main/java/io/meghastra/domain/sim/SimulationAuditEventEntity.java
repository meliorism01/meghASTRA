package io.meghastra.domain.sim;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "simulation_audit_events")
public class SimulationAuditEventEntity {
  @Id @Column(length = 64) private String id;
  @Column(name = "job_id", length = 64) private String jobId;
  @Column(name = "organization_id", length = 64) private String organizationId;
  @Column(nullable = false, length = 190) private String actor;
  @Column(name = "event_type", nullable = false, length = 64) private String eventType;
  @Column(nullable = false, length = 800) private String detail;
  @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();

  public SimulationAuditEventEntity() {}

  public SimulationAuditEventEntity(
      String id, String jobId, String organizationId, String actor, String eventType, String detail) {
    this.id = id;
    this.jobId = jobId;
    this.organizationId = organizationId;
    this.actor = actor;
    this.eventType = eventType;
    this.detail = detail;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getJobId() { return jobId; }
  public String getOrganizationId() { return organizationId; }
  public String getActor() { return actor; }
  public String getEventType() { return eventType; }
  public String getDetail() { return detail; }
  public Instant getCreatedAt() { return createdAt; }
}
