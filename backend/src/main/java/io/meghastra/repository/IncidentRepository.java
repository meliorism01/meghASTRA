package io.meghastra.repository;

import io.meghastra.domain.IncidentEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IncidentRepository extends JpaRepository<IncidentEntity, String> {
  List<IncidentEntity> findByOrganizationIdOrderByUpdatedAtDesc(String organizationId);
}
