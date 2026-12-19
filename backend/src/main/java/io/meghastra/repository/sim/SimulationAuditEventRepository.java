package io.meghastra.repository.sim;

import io.meghastra.domain.sim.SimulationAuditEventEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SimulationAuditEventRepository extends JpaRepository<SimulationAuditEventEntity, String> {
  List<SimulationAuditEventEntity> findTop50ByJobIdOrderByCreatedAtDesc(String jobId);
}
