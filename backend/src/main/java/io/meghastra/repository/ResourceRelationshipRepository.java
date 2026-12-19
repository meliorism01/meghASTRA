package io.meghastra.repository;

import io.meghastra.domain.ResourceRelationshipEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

public interface ResourceRelationshipRepository
    extends JpaRepository<ResourceRelationshipEntity, String> {
  List<ResourceRelationshipEntity> findByArchitectureId(String architectureId);

  @Transactional
  void deleteByArchitectureId(String architectureId);

  @Transactional
  void deleteBySourceResourceIdOrTargetResourceId(String sourceId, String targetId);
}
