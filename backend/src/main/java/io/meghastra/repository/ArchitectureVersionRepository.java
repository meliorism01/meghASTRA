package io.meghastra.repository;

import io.meghastra.domain.ArchitectureVersionEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ArchitectureVersionRepository extends JpaRepository<ArchitectureVersionEntity, String> {
  List<ArchitectureVersionEntity> findByArchitectureIdAndOrganizationIdOrderByCreatedAtDesc(
      String architectureId, String organizationId);
}
