package io.meghastra.repository;

import io.meghastra.domain.SimulationRecordEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SimulationRecordRepository extends JpaRepository<SimulationRecordEntity, String> {
  List<SimulationRecordEntity> findTop30ByOrganizationIdOrderByCreatedAtDesc(String organizationId);

  List<SimulationRecordEntity> findTop30ByAuditIdOrderByCreatedAtDesc(String auditId);
}
