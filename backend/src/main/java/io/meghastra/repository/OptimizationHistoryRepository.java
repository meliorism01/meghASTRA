package io.meghastra.repository;

import io.meghastra.domain.OptimizationHistoryEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OptimizationHistoryRepository
    extends JpaRepository<OptimizationHistoryEntity, String> {
  List<OptimizationHistoryEntity> findByOrganizationIdOrderByCreatedAtDesc(String organizationId);
}
