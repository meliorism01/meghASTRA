package io.meghastra.repository;

import io.meghastra.domain.WorkspaceRecordEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkspaceRepository extends JpaRepository<WorkspaceRecordEntity, String> {
  List<WorkspaceRecordEntity> findByOrganizationIdOrderByCreatedAtAsc(String organizationId);
}
