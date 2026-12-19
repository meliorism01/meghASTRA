package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "organizations")
public class OrganizationEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(nullable = false, length = 180)
  private String name;

  @Column(nullable = false, unique = true, length = 120)
  private String slug;

  @Column(nullable = false, length = 48)
  private String plan;

  @Column(name = "is_demo", nullable = false)
  private boolean demo;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public OrganizationEntity() {}

  public OrganizationEntity(String id, String name, String slug, String plan, boolean demo) {
    this.id = id;
    this.name = name;
    this.slug = slug;
    this.plan = plan;
    this.demo = demo;
    this.createdAt = Instant.now();
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getSlug() { return slug; }
  public void setSlug(String slug) { this.slug = slug; }
  public String getPlan() { return plan; }
  public void setPlan(String plan) { this.plan = plan; }
  public boolean isDemo() { return demo; }
  public void setDemo(boolean demo) { this.demo = demo; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
