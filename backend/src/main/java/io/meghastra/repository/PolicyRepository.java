package io.meghastra.repository;

import io.meghastra.domain.PolicyEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PolicyRepository extends JpaRepository<PolicyEntity, String> {
  List<PolicyEntity> findByOrganizationIdOrderByPolicyCodeAsc(String organizationId);
}
