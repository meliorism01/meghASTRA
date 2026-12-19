package io.meghastra.domain.sim;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "simulation_profiles")
public class SimulationProfileEntity {
  @Id @Column(length = 64) private String id;
  @Column(name = "organization_id", length = 64) private String organizationId;
  @Column(name = "profile_code", nullable = false, length = 64) private String profileCode;
  @Column(name = "display_name", nullable = false, length = 160) private String displayName;
  @Column(nullable = false, length = 80) private String category;
  @Column(name = "is_builtin", nullable = false) private boolean builtin = true;
  @Column(name = "default_endpoints_json", nullable = false, columnDefinition = "TEXT") private String defaultEndpointsJson;
  @Column(name = "arrival_distribution", nullable = false, length = 64) private String arrivalDistribution;
  @Column(name = "read_write_ratio", nullable = false, length = 32) private String readWriteRatio;
  @Column(name = "avg_req_payload_kb", nullable = false) private double avgReqPayloadKb;
  @Column(name = "avg_res_payload_kb", nullable = false) private double avgResPayloadKb;
  @Column(name = "request_complexity", nullable = false, length = 32) private String requestComplexity;
  @Column(name = "cache_hit_ratio_pct", nullable = false) private double cacheHitRatioPct;
  @Column(name = "burst_multiplier", nullable = false) private double burstMultiplier;
  @Column(name = "dependencies_json", nullable = false, columnDefinition = "TEXT") private String dependenciesJson;
  @Column(name = "expected_irm_components_json", nullable = false, columnDefinition = "TEXT") private String expectedIrmComponentsJson;
  @Column(name = "slo_thresholds_json", nullable = false, columnDefinition = "TEXT") private String sloThresholdsJson;
  @Column(length = 500) private String disclaimer;
  @Column(name = "updated_at", nullable = false) private Instant updatedAt = Instant.now();

  public SimulationProfileEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getProfileCode() { return profileCode; }
  public void setProfileCode(String profileCode) { this.profileCode = profileCode; }
  public String getDisplayName() { return displayName; }
  public void setDisplayName(String displayName) { this.displayName = displayName; }
  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }
  public boolean isBuiltin() { return builtin; }
  public void setBuiltin(boolean builtin) { this.builtin = builtin; }
  public String getDefaultEndpointsJson() { return defaultEndpointsJson; }
  public void setDefaultEndpointsJson(String defaultEndpointsJson) { this.defaultEndpointsJson = defaultEndpointsJson; }
  public String getArrivalDistribution() { return arrivalDistribution; }
  public void setArrivalDistribution(String arrivalDistribution) { this.arrivalDistribution = arrivalDistribution; }
  public String getReadWriteRatio() { return readWriteRatio; }
  public void setReadWriteRatio(String readWriteRatio) { this.readWriteRatio = readWriteRatio; }
  public double getAvgReqPayloadKb() { return avgReqPayloadKb; }
  public void setAvgReqPayloadKb(double avgReqPayloadKb) { this.avgReqPayloadKb = avgReqPayloadKb; }
  public double getAvgResPayloadKb() { return avgResPayloadKb; }
  public void setAvgResPayloadKb(double avgResPayloadKb) { this.avgResPayloadKb = avgResPayloadKb; }
  public String getRequestComplexity() { return requestComplexity; }
  public void setRequestComplexity(String requestComplexity) { this.requestComplexity = requestComplexity; }
  public double getCacheHitRatioPct() { return cacheHitRatioPct; }
  public void setCacheHitRatioPct(double cacheHitRatioPct) { this.cacheHitRatioPct = cacheHitRatioPct; }
  public double getBurstMultiplier() { return burstMultiplier; }
  public void setBurstMultiplier(double burstMultiplier) { this.burstMultiplier = burstMultiplier; }
  public String getDependenciesJson() { return dependenciesJson; }
  public void setDependenciesJson(String dependenciesJson) { this.dependenciesJson = dependenciesJson; }
  public String getExpectedIrmComponentsJson() { return expectedIrmComponentsJson; }
  public void setExpectedIrmComponentsJson(String expectedIrmComponentsJson) { this.expectedIrmComponentsJson = expectedIrmComponentsJson; }
  public String getSLOThresholdsJson() { return sloThresholdsJson; }
  public void setSloThresholdsJson(String sloThresholdsJson) { this.sloThresholdsJson = sloThresholdsJson; }
  public String getDisclaimer() { return disclaimer; }
  public void setDisclaimer(String disclaimer) { this.disclaimer = disclaimer; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
