package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "password_reset_tokens")
public class PasswordResetTokenEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "token_hash", nullable = false, unique = true, length = 128)
  private String tokenHash;

  @Column(name = "user_id", nullable = false, length = 64)
  private String userId;

  @Column(name = "expires_at", nullable = false)
  private Instant expiresAt;

  @Column(nullable = false)
  private boolean used = false;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public PasswordResetTokenEntity() {}

  public PasswordResetTokenEntity(String id, String tokenHash, String userId, Instant expiresAt) {
    this.id = id;
    this.tokenHash = tokenHash;
    this.userId = userId;
    this.expiresAt = expiresAt;
    this.used = false;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public String getTokenHash() { return tokenHash; }
  public String getUserId() { return userId; }
  public Instant getExpiresAt() { return expiresAt; }
  public boolean isUsed() { return used; }
  public void setUsed(boolean used) { this.used = used; }
}
