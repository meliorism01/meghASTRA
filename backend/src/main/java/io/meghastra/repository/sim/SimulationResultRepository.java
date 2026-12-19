package io.meghastra.repository.sim;

import io.meghastra.domain.sim.SimulationResultEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SimulationResultRepository extends JpaRepository<SimulationResultEntity, String> {
  Optional<SimulationResultEntity> findByJobId(String jobId);
}
