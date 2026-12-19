package io.meghastra.repository;

import io.meghastra.domain.DeploymentEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeploymentRepository extends JpaRepository<DeploymentEntity, String> {
  List<DeploymentEntity> findByOrganizationIdOrderByCreatedAtDesc(String organizationId);
  boolean existsByProjectIdAndLockAcquiredTrue(String projectId);
}
