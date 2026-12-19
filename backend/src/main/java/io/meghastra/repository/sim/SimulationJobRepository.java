package io.meghastra.repository.sim;

import io.meghastra.domain.sim.SimulationJobEntity;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SimulationJobRepository extends JpaRepository<SimulationJobEntity, String> {
  List<SimulationJobEntity> findTop40ByOrganizationIdOrderByCreatedAtDesc(String organizationId);
  List<SimulationJobEntity> findTop30ByAnonymousOwnerHashAndOrganizationIdIsNullOrderByCreatedAtDesc(String anonymousOwnerHash);
  long countByStatusIn(List<String> activeStatuses);
  long deleteByCreatedAtBefore(Instant cutoff);
}
