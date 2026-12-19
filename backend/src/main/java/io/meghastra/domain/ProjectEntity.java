package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "projects")
public class ProjectEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(name = "workspace_id", nullable = false, length = 64)
  private String workspaceId;

  @Column(nullable = false, length = 160)
  private String name;

  @Column(nullable = false, length = 120)
  private String slug;

  @Column(nullable = false, length = 48)
  private String environment;

  @Column(nullable = false, length = 96)
  private String region;

  @Column(name = "monthly_budget_inr", nullable = false)
  private long monthlyBudgetInr;

  @Column(name = "monthly_spend_inr", nullable = false)
  private long monthlySpendInr;

  @Column(name = "resource_count", nullable = false)
  private int resourceCount;

  @Column(length = 600)
  private String description;

  @Column(nullable = false)
  private boolean archived = false;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public ProjectEntity() {}

  public ProjectEntity(
      String id,
      String organizationId,
      String workspaceId,
      String name,
      String slug,
      String environment,
      String region,
      long monthlyBudgetInr,
      long monthlySpendInr,
      int resourceCount,
      String description) {
    this.id = id;
    this.organizationId = organizationId;
    this.workspaceId = workspaceId;
    this.name = name;
    this.slug = slug;
    this.environment = environment;
    this.region = region;
    this.monthlyBudgetInr = monthlyBudgetInr;
    this.monthlySpendInr = monthlySpendInr;
    this.resourceCount = resourceCount;
    this.description = description;
    this.archived = false;
    this.createdAt = Instant.now();
    this.updatedAt = Instant.now();
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public String getWorkspaceId() { return workspaceId; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getSlug() { return slug; }
  public String getEnvironment() { return environment; }
  public void setEnvironment(String environment) { this.environment = environment; }
  public String getRegion() { return region; }
  public void setRegion(String region) { this.region = region; }
  public long getMonthlyBudgetInr() { return monthlyBudgetInr; }
  public void setMonthlyBudgetInr(long monthlyBudgetInr) { this.monthlyBudgetInr = monthlyBudgetInr; }
  public long getMonthlySpendInr() { return monthlySpendInr; }
  public void setMonthlySpendInr(long monthlySpendInr) { this.monthlySpendInr = monthlySpendInr; }
  public int getResourceCount() { return resourceCount; }
  public void setResourceCount(int resourceCount) { this.resourceCount = resourceCount; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public boolean isArchived() { return archived; }
  public void setArchived(boolean archived) { this.archived = archived; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
