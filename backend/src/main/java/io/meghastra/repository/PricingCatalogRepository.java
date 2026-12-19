package io.meghastra.repository;

import io.meghastra.domain.PricingCatalogEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PricingCatalogRepository extends JpaRepository<PricingCatalogEntity, String> {
  List<PricingCatalogEntity> findByProviderOrderByRateAmountAsc(String provider);
}
