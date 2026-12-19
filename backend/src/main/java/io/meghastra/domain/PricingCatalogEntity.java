package io.meghastra.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "pricing_catalog")
public class PricingCatalogEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(nullable = false, length = 48)
  private String provider;

  @Column(nullable = false, length = 96)
  private String region;

  @Column(name = "resource_type", nullable = false, length = 64)
  private String resourceType;

  @Column(name = "instance_type", nullable = false, length = 64)
  private String instanceType;

  @Column(name = "pricing_model", nullable = false, length = 48)
  private String pricingModel;

  @Column(nullable = false, length = 12)
  private String currency;

  @Column(nullable = false, length = 32)
  private String unit;

  @Column(name = "rate_amount", nullable = false)
  private double rateAmount;

  @Column(name = "effective_date", nullable = false, length = 32)
  private String effectiveDate;

  @Column(name = "source_label", nullable = false, length = 180)
  private String sourceLabel;

  @Column(name = "is_demo_rate_card", nullable = false)
  private boolean demoRateCard = true;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public PricingCatalogEntity() {}

  public PricingCatalogEntity(
      String id,
      String provider,
      String region,
      String resourceType,
      String instanceType,
      String pricingModel,
      String currency,
      String unit,
      double rateAmount,
      String effectiveDate,
      String sourceLabel,
      boolean demoRateCard) {
    this.id = id;
    this.provider = provider;
    this.region = region;
    this.resourceType = resourceType;
    this.instanceType = instanceType;
    this.pricingModel = pricingModel;
    this.currency = currency;
    this.unit = unit;
    this.rateAmount = rateAmount;
    this.effectiveDate = effectiveDate;
    this.sourceLabel = sourceLabel;
    this.demoRateCard = demoRateCard;
    this.updatedAt = Instant.now();
  }

  public String getId() { return id; }
  public String getProvider() { return provider; }
  public String getRegion() { return region; }
  public String getResourceType() { return resourceType; }
  public String getInstanceType() { return instanceType; }
  public String getPricingModel() { return pricingModel; }
  public String getCurrency() { return currency; }
  public String getUnit() { return unit; }
  public double getRateAmount() { return rateAmount; }
  public String getEffectiveDate() { return effectiveDate; }
  public String getSourceLabel() { return sourceLabel; }
  public boolean isDemoRateCard() { return demoRateCard; }
  public Instant getUpdatedAt() { return updatedAt; }
}
