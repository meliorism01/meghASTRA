package io.meghastra.repository.webintel;

import io.meghastra.domain.webintel.WebsiteQuestionnaireEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteQuestionnaireRepository
    extends JpaRepository<WebsiteQuestionnaireEntity, String> {
  Optional<WebsiteQuestionnaireEntity> findByAuditId(String auditId);
}
