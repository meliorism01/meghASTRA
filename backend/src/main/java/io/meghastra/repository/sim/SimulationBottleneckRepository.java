package io.meghastra.repository.sim;

import io.meghastra.domain.sim.SimulationBottleneckEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SimulationBottleneckRepository extends JpaRepository<SimulationBottleneckEntity, String> {
  List<SimulationBottleneckEntity> findByJobIdOrderByCreatedAtAsc(String jobId);
  void deleteByJobId(String jobId);
}
