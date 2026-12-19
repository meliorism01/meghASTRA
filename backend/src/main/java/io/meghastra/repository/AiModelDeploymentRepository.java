package io.meghastra.repository;

import io.meghastra.domain.AiModelDeploymentEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AiModelDeploymentRepository
    extends JpaRepository<AiModelDeploymentEntity, String> {
  List<AiModelDeploymentEntity> findByOrganizationIdOrderByUpdatedAtDesc(String organizationId);
}
