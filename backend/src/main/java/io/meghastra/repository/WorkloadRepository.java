package io.meghastra.repository;

import io.meghastra.domain.WorkloadEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkloadRepository extends JpaRepository<WorkloadEntity, String> {
  Optional<WorkloadEntity> findByProjectIdAndOrganizationId(String projectId, String organizationId);
  List<WorkloadEntity> findByOrganizationId(String organizationId);
}
