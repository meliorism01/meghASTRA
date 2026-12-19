package io.meghastra.repository;

import io.meghastra.domain.ProjectEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<ProjectEntity, String> {
  List<ProjectEntity> findByOrganizationIdAndArchivedFalseOrderByCreatedAtAsc(String organizationId);
  List<ProjectEntity> findByOrganizationIdAndWorkspaceIdAndArchivedFalseOrderByCreatedAtAsc(
      String organizationId, String workspaceId);
}
