package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "refresh_tokens")
public class RefreshTokenEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "token_hash", nullable = false, unique = true, length = 128)
  private String tokenHash;

  @Column(name = "user_id", nullable = false, length = 64)
  private String userId;

  @Column(name = "family_id", nullable = false, length = 64)
  private String familyId;

  @Column(name = "expires_at", nullable = false)
  private Instant expiresAt;

  @Column(nullable = false)
  private boolean revoked = false;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public RefreshTokenEntity() {}

  public RefreshTokenEntity(
      String id, String tokenHash, String userId, String familyId, Instant expiresAt) {
    this.id = id;
    this.tokenHash = tokenHash;
    this.userId = userId;
    this.familyId = familyId;
    this.expiresAt = expiresAt;
    this.revoked = false;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getTokenHash() { return tokenHash; }
  public String getUserId() { return userId; }
  public String getFamilyId() { return familyId; }
  public Instant getExpiresAt() { return expiresAt; }
  public boolean isRevoked() { return revoked; }
  public void setRevoked(boolean revoked) { this.revoked = revoked; }
}
