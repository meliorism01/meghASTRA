package io.meghastra.repository.webintel;

import io.meghastra.domain.webintel.WebsitePerformanceFindingEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsitePerformanceFindingRepository
    extends JpaRepository<WebsitePerformanceFindingEntity, String> {
  Optional<WebsitePerformanceFindingEntity> findByAuditId(String auditId);
}
