package io.meghastra.repository.webintel;

import io.meghastra.domain.webintel.WebsiteAiAnalysisEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteAiAnalysisRepository
    extends JpaRepository<WebsiteAiAnalysisEntity, String> {
  List<WebsiteAiAnalysisEntity> findByAuditIdOrderByCreatedAtDesc(String auditId);
  Optional<WebsiteAiAnalysisEntity> findFirstByAuditIdAndPhaseOrderByCreatedAtDesc(
      String auditId, String phase);
}
