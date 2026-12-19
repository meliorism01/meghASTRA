package io.meghastra.repository;

import io.meghastra.domain.AuditLogRecordEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditLogRepository extends JpaRepository<AuditLogRecordEntity, String> {
  List<AuditLogRecordEntity> findTop100ByOrganizationIdOrderByCreatedAtDesc(String organizationId);
}
