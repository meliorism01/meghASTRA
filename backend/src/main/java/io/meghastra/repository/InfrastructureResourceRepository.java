package io.meghastra.repository;

import io.meghastra.domain.InfrastructureResourceEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

public interface InfrastructureResourceRepository
    extends JpaRepository<InfrastructureResourceEntity, String> {
  List<InfrastructureResourceEntity> findByArchitectureIdOrderByPosXAscPosYAsc(String architectureId);
  List<InfrastructureResourceEntity> findByOrganizationIdOrderByProjectIdAscPosXAsc(String organizationId);
  List<InfrastructureResourceEntity> findByOrganizationIdAndProjectIdOrderByPosXAsc(
      String organizationId, String projectId);

  @Transactional
  void deleteByArchitectureId(String architectureId);
}
