package io.meghastra.repository.sim;

import io.meghastra.domain.sim.LoadTestAuthorizationEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LoadTestAuthorizationRepository extends JpaRepository<LoadTestAuthorizationEntity, String> {
  List<LoadTestAuthorizationEntity> findTop30ByOrganizationIdOrderByCreatedAtDesc(String organizationId);
  List<LoadTestAuthorizationEntity> findTop20ByAnonymousOwnerHashAndOrganizationIdIsNullOrderByCreatedAtDesc(String anonymousOwnerHash);
  Optional<LoadTestAuthorizationEntity> findFirstByTargetOriginAndStatusOrderByCreatedAtDesc(String targetOrigin, String status);
}
