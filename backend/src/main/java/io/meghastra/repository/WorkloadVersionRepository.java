package io.meghastra.repository;

import io.meghastra.domain.WorkloadVersionEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkloadVersionRepository extends JpaRepository<WorkloadVersionEntity, String> {
  List<WorkloadVersionEntity> findByWorkloadIdAndOrganizationIdOrderByVersionNumberDesc(
      String workloadId, String organizationId);
}
