package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "workloads")
public class WorkloadEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "workspace_id", nullable = false, length = 64)
  private String workspaceId;

  @Column(name = "project_id", nullable = false, unique = true, length = 64)
  private String projectId;

  @Column(name = "app_name", nullable = false, length = 180)
  private String appName;

  @Column(name = "template_id", nullable = false, length = 48)
  private String templateId;

  @Column(name = "app_type", nullable = false, length = 80)
  private String appType;

  @Column(name = "app_category", nullable = false, length = 80)
  private String appCategory;

  @Column(length = 1000)
  private String description;

  @Column(name = "expected_users", nullable = false)
  private int expectedUsers;

  @Column(name = "concurrent_users", nullable = false)
  private int concurrentUsers;

  @Column(name = "peak_rps", nullable = false)
  private int peakRps;

  @Column(name = "storage_gb", nullable = false)
  private int storageGb;

  @Column(name = "monthly_transfer_gb", nullable = false)
  private int monthlyTransferGb;

  @Column(name = "os_control_required", nullable = false)
  private boolean osControlRequired;

  @Column(name = "strict_data_residency", nullable = false)
  private boolean strictDataResidency;

  @Column(name = "residency_region", nullable = false, length = 96)
  private String residencyRegion;

  @Column(name = "monthly_budget_inr", nullable = false)
  private long monthlyBudgetInr;

  @Column(name = "availability_target_pct", nullable = false)
  private double availabilityTargetPct;

  @Column(name = "max_latency_ms", nullable = false)
  private int maxLatencyMs;

  @Column(name = "hourly_traffic_json", nullable = false, columnDefinition = "TEXT")
  private String hourlyTrafficJson;

  @Column(name = "version_number", nullable = false)
  private int versionNumber = 1;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public WorkloadEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }
  public String getProjectId() { return projectId; }
  public void setProjectId(String projectId) { this.projectId = projectId; }
  public String getAppName() { return appName; }
  public void setAppName(String appName) { this.appName = appName; }
  public String getTemplateId() { return templateId; }
  public void setTemplateId(String templateId) { this.templateId = templateId; }
  public String getAppType() { return appType; }
  public void setAppType(String appType) { this.appType = appType; }
  public String getAppCategory() { return appCategory; }
  public void setAppCategory(String appCategory) { this.appCategory = appCategory; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public int getExpectedUsers() { return expectedUsers; }
  public void setExpectedUsers(int expectedUsers) { this.expectedUsers = expectedUsers; }
  public int getConcurrentUsers() { return concurrentUsers; }
  public void setConcurrentUsers(int concurrentUsers) { this.concurrentUsers = concurrentUsers; }
  public int getPeakRps() { return peakRps; }
  public void setPeakRps(int peakRps) { this.peakRps = peakRps; }
  public int getStorageGb() { return storageGb; }
  public void setStorageGb(int storageGb) { this.storageGb = storageGb; }
  public int getMonthlyTransferGb() { return monthlyTransferGb; }
  public void setMonthlyTransferGb(int monthlyTransferGb) { this.monthlyTransferGb = monthlyTransferGb; }
  public boolean isOsControlRequired() { return osControlRequired; }
  public void setOsControlRequired(boolean osControlRequired) { this.osControlRequired = osControlRequired; }
  public boolean isStrictDataResidency() { return strictDataResidency; }
  public void setStrictDataResidency(boolean strictDataResidency) { this.strictDataResidency = strictDataResidency; }
  public String getResidencyRegion() { return residencyRegion; }
  public void setResidencyRegion(String residencyRegion) { this.residencyRegion = residencyRegion; }
  public long getMonthlyBudgetInr() { return monthlyBudgetInr; }
  public void setMonthlyBudgetInr(long monthlyBudgetInr) { this.monthlyBudgetInr = monthlyBudgetInr; }
  public double getAvailabilityTargetPct() { return availabilityTargetPct; }
  public void setAvailabilityTargetPct(double availabilityTargetPct) { this.availabilityTargetPct = availabilityTargetPct; }
  public int getMaxLatencyMs() { return maxLatencyMs; }
  public void setMaxLatencyMs(int maxLatencyMs) { this.maxLatencyMs = maxLatencyMs; }
  public String getHourlyTrafficJson() { return hourlyTrafficJson; }
  public void setHourlyTrafficJson(String hourlyTrafficJson) { this.hourlyTrafficJson = hourlyTrafficJson; }
  public int getVersionNumber() { return versionNumber; }
  public void setVersionNumber(int versionNumber) { this.versionNumber = versionNumber; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
