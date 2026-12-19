package io.meghastra.repository;

import io.meghastra.domain.RecommendationEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecommendationRepository extends JpaRepository<RecommendationEntity, String> {
  List<RecommendationEntity> findByOrganizationIdOrderByCreatedAtDesc(String organizationId);
  List<RecommendationEntity> findByOrganizationIdAndProjectIdOrderByCreatedAtDesc(
      String organizationId, String projectId);
}
