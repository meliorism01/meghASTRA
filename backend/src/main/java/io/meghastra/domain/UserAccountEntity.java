package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "users")
public class UserAccountEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(nullable = false, unique = true, length = 190)
  private String email;

  @Column(name = "full_name", nullable = false, length = 160)
  private String fullName;

  @Column(name = "password_hash", nullable = false, length = 255)
  private String passwordHash;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 48)
  private PlatformRole role;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "default_workspace_id", nullable = false, length = 64)
  private String defaultWorkspaceId;

  @Column(name = "department_name", length = 140)
  private String departmentName;

  @Column(nullable = false)
  private boolean active = true;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public UserAccountEntity() {}

  public UserAccountEntity(
      String id,
      String email,
      String fullName,
      String passwordHash,
      PlatformRole role,
      String organizationId,
      String defaultWorkspaceId,
      String departmentName) {
    this.id = id;
    this.email = email.toLowerCase().trim();
    this.fullName = fullName;
    this.passwordHash = passwordHash;
    this.role = role;
    this.organizationId = organizationId;
    this.defaultWorkspaceId = defaultWorkspaceId;
    this.departmentName = departmentName;
    this.active = true;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getEmail() { return email; }
  public void setEmail(String email) { this.email = email; }
  public String getFullName() { return fullName; }
  public void setFullName(String fullName) { this.fullName = fullName; }
  public String getPasswordHash() { return passwordHash; }
  public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
  public PlatformRole getRole() { return role; }
  public void setRole(PlatformRole role) { this.role = role; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getDefaultWorkspaceId() { return defaultWorkspaceId; }
  public void setDefaultWorkspaceId(String defaultWorkspaceId) { this.defaultWorkspaceId = defaultWorkspaceId; }
  public String getDepartmentName() { return departmentName; }
  public void setDepartmentName(String departmentName) { this.departmentName = departmentName; }
  public boolean isActive() { return active; }
  public void setActive(boolean active) { this.active = active; }
  public Instant getCreatedAt() { return createdAt; }
}
