package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "departments")
public class DepartmentEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "organization_id", nullable = false, length = 64)
  private String organizationId;

  @Column(nullable = false, length = 160)
  private String name;

  @Column(nullable = false, length = 40)
  private String code;

  @Column(name = "head_name", nullable = false, length = 140)
  private String headName;

  @Column(name = "monthly_budget_inr", nullable = false)
  private long monthlyBudgetInr;

  @Column(name = "current_spend_inr", nullable = false)
  private long currentSpendInr;

  @Column(name = "active_projects_count", nullable = false)
  private int activeProjectsCount;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public DepartmentEntity() {}

  public DepartmentEntity(
      String id,
      String organizationId,
      String name,
      String code,
      String headName,
      long monthlyBudgetInr,
      long currentSpendInr,
      int activeProjectsCount) {
    this.id = id;
    this.organizationId = organizationId;
    this.name = name;
    this.code = code;
    this.headName = headName;
    this.monthlyBudgetInr = monthlyBudgetInr;
    this.currentSpendInr = currentSpendInr;
    this.activeProjectsCount = activeProjectsCount;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getOrganizationId() { return organizationId; }
  public void setOrganizationId(String organizationId) { this.organizationId = organizationId; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getCode() { return code; }
  public void setCode(String code) { this.code = code; }
  public String getHeadName() { return headName; }
  public void setHeadName(String headName) { this.headName = headName; }
  public long getMonthlyBudgetInr() { return monthlyBudgetInr; }
  public void setMonthlyBudgetInr(long monthlyBudgetInr) { this.monthlyBudgetInr = monthlyBudgetInr; }
  public long getCurrentSpendInr() { return currentSpendInr; }
  public void setCurrentSpendInr(long currentSpendInr) { this.currentSpendInr = currentSpendInr; }
  public int getActiveProjectsCount() { return activeProjectsCount; }
  public void setActiveProjectsCount(int activeProjectsCount) { this.activeProjectsCount = activeProjectsCount; }
  public Instant getCreatedAt() { return createdAt; }
}
