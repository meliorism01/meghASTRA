package io.meghastra.repository.sim;

import io.meghastra.domain.sim.SimulationComparisonEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SimulationComparisonRepository extends JpaRepository<SimulationComparisonEntity, String> {
  List<SimulationComparisonEntity> findTop30ByOrganizationIdOrderByCreatedAtDesc(String organizationId);
  List<SimulationComparisonEntity> findTop25ByAnonymousOwnerHashAndOrganizationIdIsNullOrderByCreatedAtDesc(String anonymousOwnerHash);
}
