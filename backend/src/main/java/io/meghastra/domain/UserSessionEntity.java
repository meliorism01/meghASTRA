package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "user_sessions")
public class UserSessionEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "user_id", nullable = false, length = 64)
  private String userId;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "ip_address", length = 96)
  private String ipAddress;

  @Column(name = "user_agent", length = 255)
  private String userAgent;

  @Column(nullable = false)
  private boolean active = true;

  @Column(name = "expires_at", nullable = false)
  private Instant expiresAt;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public UserSessionEntity() {}

  public UserSessionEntity(
      String id, String userId, String organizationId, String ipAddress, String userAgent, Instant expiresAt) {
    this.id = id;
    this.userId = userId;
    this.organizationId = organizationId;
    this.ipAddress = ipAddress;
    this.userAgent = userAgent;
    this.active = true;
    this.expiresAt = expiresAt;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getUserId() { return userId; }
  public String getOrganizationId() { return organizationId; }
  public String getIpAddress() { return ipAddress; }
  public String getUserAgent() { return userAgent; }
  public boolean isActive() { return active; }
  public void setActive(boolean active) { this.active = active; }
  public Instant getExpiresAt() { return expiresAt; }
  public Instant getCreatedAt() { return createdAt; }
}
