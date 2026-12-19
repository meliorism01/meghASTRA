package io.meghastra.repository;

import io.meghastra.domain.AiRequestEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AiRequestRepository extends JpaRepository<AiRequestEntity, String> {
  List<AiRequestEntity> findTop50ByOrganizationIdOrderByCreatedAtDesc(String organizationId);
}
