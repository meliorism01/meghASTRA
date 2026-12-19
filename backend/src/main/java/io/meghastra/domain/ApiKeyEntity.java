package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "api_keys")
public class ApiKeyEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "user_id", nullable = false, length = 64)
  private String userId;

  @Column(nullable = false, length = 140)
  private String name;

  @Column(name = "key_prefix", nullable = false, length = 24)
  private String keyPrefix;

  @Column(name = "key_hash", nullable = false, unique = true, length = 128)
  private String keyHash;

  @Column(nullable = false, length = 255)
  private String scopes;

  @Column(nullable = false)
  private boolean revoked = false;

  @Column(name = "last_used_at")
  private Instant lastUsedAt;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public ApiKeyEntity() {}

  public ApiKeyEntity(
      String id,
      String organizationId,
      String userId,
      String name,
      String keyPrefix,
      String keyHash,
      String scopes) {
    this.id = id;
    this.organizationId = organizationId;
    this.userId = userId;
    this.name = name;
    this.keyPrefix = keyPrefix;
    this.keyHash = keyHash;
    this.scopes = scopes;
    this.revoked = false;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getOrganizationId() { return organizationId; }
  public String getUserId() { return userId; }
  public String getName() { return name; }
  public String getKeyPrefix() { return keyPrefix; }
  public String getKeyHash() { return keyHash; }
  public String getScopes() { return scopes; }
  public boolean isRevoked() { return revoked; }
  public void setRevoked(boolean revoked) { this.revoked = revoked; }
  public Instant getLastUsedAt() { return lastUsedAt; }
  public void setLastUsedAt(Instant lastUsedAt) { this.lastUsedAt = lastUsedAt; }
  public Instant getCreatedAt() { return createdAt; }
}
