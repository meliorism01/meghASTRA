package io.meghastra.repository;

import io.meghastra.domain.AlertRuleEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AlertRuleRepository extends JpaRepository<AlertRuleEntity, String> {
  List<AlertRuleEntity> findByOrganizationIdOrderByCreatedAtDesc(String organizationId);
}
