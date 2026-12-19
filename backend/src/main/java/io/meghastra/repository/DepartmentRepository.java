package io.meghastra.repository;

import io.meghastra.domain.DepartmentEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DepartmentRepository extends JpaRepository<DepartmentEntity, String> {
  List<DepartmentEntity> findByOrganizationIdOrderByNameAsc(String organizationId);
}
