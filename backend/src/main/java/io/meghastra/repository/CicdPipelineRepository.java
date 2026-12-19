package io.meghastra.repository;

import io.meghastra.domain.CicdPipelineEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CicdPipelineRepository extends JpaRepository<CicdPipelineEntity, String> {
  List<CicdPipelineEntity> findByOrganizationIdOrderByUpdatedAtDesc(String organizationId);
}
