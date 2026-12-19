package io.meghastra.repository.webintel;

import io.meghastra.domain.webintel.WebsiteAuditReportEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteAuditReportRepository
    extends JpaRepository<WebsiteAuditReportEntity, String> {
  Optional<WebsiteAuditReportEntity> findByAuditId(String auditId);
}
