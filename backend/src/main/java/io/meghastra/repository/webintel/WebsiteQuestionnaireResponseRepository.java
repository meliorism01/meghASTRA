package io.meghastra.repository.webintel;

import io.meghastra.domain.webintel.WebsiteQuestionnaireResponseEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteQuestionnaireResponseRepository
    extends JpaRepository<WebsiteQuestionnaireResponseEntity, String> {
  Optional<WebsiteQuestionnaireResponseEntity> findFirstByAuditIdOrderBySubmittedAtDesc(
      String auditId);
  List<WebsiteQuestionnaireResponseEntity> findByAuditIdOrderBySubmittedAtDesc(String auditId);
}
