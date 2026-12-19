package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "cloud_accounts")
public class CloudAccountEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "provider_key", nullable = false, length = 48)
  private String providerKey;

  @Column(name = "display_name", nullable = false, length = 120)
  private String displayName;

  @Column(nullable = false, length = 64)
  private String category;

  @Column(name = "connection_status", nullable = false, length = 48)
  private String connectionStatus;

  @Column(name = "credential_reference", length = 180)
  private String credentialReference;

  @Column(name = "permissions_status", nullable = false, length = 255)
  private String permissionsStatus;

  @Column(name = "capabilities_json", nullable = false, columnDefinition = "TEXT")
  private String capabilitiesJson;

  @Column(name = "endpoint_hint", nullable = false, length = 255)
  private String endpointHint;

  @Column(name = "last_sync_at", length = 64)
  private String lastSyncAt;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public CloudAccountEntity() {}

  public CloudAccountEntity(
      String id,
      String organizationId,
      String providerKey,
      String displayName,
      String category,
      String connectionStatus,
      String credentialReference,
      String permissionsStatus,
      String capabilitiesJson,
      String endpointHint,
      String lastSyncAt) {
    this.id = id;
    this.organizationId = organizationId;
    this.providerKey = providerKey;
    this.displayName = displayName;
    this.category = category;
    this.connectionStatus = connectionStatus;
    this.credentialReference = credentialReference;
    this.permissionsStatus = permissionsStatus;
    this.capabilitiesJson = capabilitiesJson;
    this.endpointHint = endpointHint;
    this.lastSyncAt = lastSyncAt;
    this.updatedAt = Instant.now();
  }

  public String getId() { return id; }
  public String getOrganizationId() { return organizationId; }
  public String getProviderKey() { return providerKey; }
  public String getDisplayName() { return displayName; }
  public String getCategory() { return category; }
  public String getConnectionStatus() { return connectionStatus; }
  public void setConnectionStatus(String connectionStatus) { this.connectionStatus = connectionStatus; }
  public String getCredentialReference() { return credentialReference; }
  public void setCredentialReference(String credentialReference) { this.credentialReference = credentialReference; }
  public String getPermissionsStatus() { return permissionsStatus; }
  public void setPermissionsStatus(String permissionsStatus) { this.permissionsStatus = permissionsStatus; }
  public String getCapabilitiesJson() { return capabilitiesJson; }
  public String getEndpointHint() { return endpointHint; }
  public String getLastSyncAt() { return lastSyncAt; }
  public void setLastSyncAt(String lastSyncAt) { this.lastSyncAt = lastSyncAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
