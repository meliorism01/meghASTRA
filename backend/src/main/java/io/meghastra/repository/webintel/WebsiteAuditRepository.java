package io.meghastra.repository.webintel;

import io.meghastra.domain.webintel.WebsiteAuditEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteAuditRepository extends JpaRepository<WebsiteAuditEntity, String> {
  List<WebsiteAuditEntity> findTop50ByOrganizationIdOrderByCreatedAtDesc(String organizationId);
  List<WebsiteAuditEntity> findTop25ByAnonymousOwnerHashAndOrganizationIdIsNullOrderByCreatedAtDesc(
      String anonymousOwnerHash);
}
