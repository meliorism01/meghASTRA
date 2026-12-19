package io.meghastra.repository.webintel;

import io.meghastra.domain.webintel.WebsiteSecurityFindingEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteSecurityFindingRepository
    extends JpaRepository<WebsiteSecurityFindingEntity, String> {
  Optional<WebsiteSecurityFindingEntity> findByAuditId(String auditId);
}
