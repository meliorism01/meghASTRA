package io.meghastra.domain.sim;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "load_test_authorizations")
public class LoadTestAuthorizationEntity {
  @Id @Column(length = 64) private String id;
  @Column(name = "organization_id", length = 64) private String organizationId;
  @Column(name = "anonymous_owner_hash", length = 128) private String anonymousOwnerHash;
  @Column(name = "target_origin", nullable = false, length = 255) private String targetOrigin;
  @Column(name = "verification_method", nullable = false, length = 48) private String verificationMethod;
  @Column(name = "verification_token", nullable = false, length = 128) private String verificationToken;
  @Column(nullable = false, length = 32) private String status;
  @Column(name = "max_vus_allowed", nullable = false) private int maxVusAllowed;
  @Column(name = "max_rps_allowed", nullable = false) private int maxRpsAllowed;
  @Column(name = "max_duration_sec", nullable = false) private int maxDurationSec;
  @Column(name = "verified_by", length = 190) private String verifiedBy;
  @Column(name = "verified_at") private Instant verifiedAt;
  @Column(name = "expires_at", nullable = false) private Instant expiresAt;
  @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();

  public LoadTestAuthorizationEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getAnonymousOwnerHash() { return anonymousOwnerHash; }
  public void setAnonymousOwnerHash(String anonymousOwnerHash) { this.anonymousOwnerHash = anonymousOwnerHash; }
  public String getTargetOrigin() { return targetOrigin; }
  public void setTargetOrigin(String targetOrigin) { this.targetOrigin = targetOrigin; }
  public String getVerificationMethod() { return verificationMethod; }
  public void setVerificationMethod(String verificationMethod) { this.verificationMethod = verificationMethod; }
  public String getVerificationToken() { return verificationToken; }
  public void setVerificationToken(String verificationToken) { this.verificationToken = verificationToken; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public int getMaxVusAllowed() { return maxVusAllowed; }
  public void setMaxVusAllowed(int maxVusAllowed) { this.maxVusAllowed = maxVusAllowed; }
  public int getMaxRpsAllowed() { return maxRpsAllowed; }
  public void setMaxRpsAllowed(int maxRpsAllowed) { this.maxRpsAllowed = maxRpsAllowed; }
  public int getMaxDurationSec() { return maxDurationSec; }
  public void setMaxDurationSec(int maxDurationSec) { this.maxDurationSec = maxDurationSec; }
  public String getVerifiedBy() { return verifiedBy; }
  public void setVerifiedBy(String verifiedBy) { this.verifiedBy = verifiedBy; }
  public Instant getVerifiedAt() { return verifiedAt; }
  public void setVerifiedAt(Instant verifiedAt) { this.verifiedAt = verifiedAt; }
  public Instant getExpiresAt() { return expiresAt; }
  public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
