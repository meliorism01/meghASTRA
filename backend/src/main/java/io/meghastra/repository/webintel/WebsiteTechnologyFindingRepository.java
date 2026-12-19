package io.meghastra.repository.webintel;

import io.meghastra.domain.webintel.WebsiteTechnologyFindingEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteTechnologyFindingRepository
    extends JpaRepository<WebsiteTechnologyFindingEntity, String> {
  List<WebsiteTechnologyFindingEntity> findByAuditIdOrderByConfidenceDesc(String auditId);
}
