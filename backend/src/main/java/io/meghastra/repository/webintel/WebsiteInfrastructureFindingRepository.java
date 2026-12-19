package io.meghastra.repository.webintel;

import io.meghastra.domain.webintel.WebsiteInfrastructureFindingEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteInfrastructureFindingRepository
    extends JpaRepository<WebsiteInfrastructureFindingEntity, String> {
  Optional<WebsiteInfrastructureFindingEntity> findByAuditId(String auditId);
}
