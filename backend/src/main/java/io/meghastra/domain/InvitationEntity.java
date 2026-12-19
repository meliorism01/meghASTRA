package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "invitations")
public class InvitationEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "workspace_id", nullable = false, length = 64)
  private String workspaceId;

  @Column(nullable = false, length = 190)
  private String email;

  @Column(name = "full_name", nullable = false, length = 160)
  private String fullName;

  @Column(nullable = false, length = 48)
  private String role;

  @Column(name = "invited_by_email", nullable = false, length = 190)
  private String invitedByEmail;

  @Column(nullable = false, length = 32)
  private String status = "INVITED";

  @Column(name = "token_hash", nullable = false, unique = true, length = 128)
  private String tokenHash;

  @Column(name = "expires_at", nullable = false)
  private Instant expiresAt;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public InvitationEntity() {}

  public InvitationEntity(
      String id,
      String organizationId,
      String workspaceId,
      String email,
      String fullName,
      String role,
      String invitedByEmail,
      String tokenHash,
      Instant expiresAt) {
    this.id = id;
    this.organizationId = organizationId;
    this.workspaceId = workspaceId;
    this.email = email;
    this.fullName = fullName;
    this.role = role;
    this.invitedByEmail = invitedByEmail;
    this.status = "INVITED";
    this.tokenHash = tokenHash;
    this.expiresAt = expiresAt;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getOrganizationId() { return organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public String getEmail() { return email; }
  public String getFullName() { return fullName; }
  public String getRole() { return role; }
  public void setRole(String role) { this.role = role; }
  public String getInvitedByEmail() { return invitedByEmail; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public Instant getExpiresAt() { return expiresAt; }
  public Instant getCreatedAt() { return createdAt; }
}
