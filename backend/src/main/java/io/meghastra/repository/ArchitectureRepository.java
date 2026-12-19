package io.meghastra.repository;

import io.meghastra.domain.ArchitectureEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ArchitectureRepository extends JpaRepository<ArchitectureEntity, String> {
  Optional<ArchitectureEntity> findByProjectIdAndOrganizationId(String projectId, String organizationId);
  List<ArchitectureEntity> findByOrganizationId(String organizationId);
}
