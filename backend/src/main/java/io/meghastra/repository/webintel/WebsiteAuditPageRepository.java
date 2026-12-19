package io.meghastra.repository.webintel;

import io.meghastra.domain.webintel.WebsiteAuditPageEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteAuditPageRepository extends JpaRepository<WebsiteAuditPageEntity, String> {
  List<WebsiteAuditPageEntity> findByAuditIdOrderByDepthAsc(String auditId);
}
