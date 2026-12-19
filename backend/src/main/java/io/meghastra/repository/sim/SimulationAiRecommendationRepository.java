package io.meghastra.repository.sim;

import io.meghastra.domain.sim.SimulationAiRecommendationEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SimulationAiRecommendationRepository extends JpaRepository<SimulationAiRecommendationEntity, String> {
  Optional<SimulationAiRecommendationEntity> findFirstByJobIdOrderByCreatedAtDesc(String jobId);
}
