package io.meghastra.repository;

import io.meghastra.domain.ScenarioEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScenarioRepository extends JpaRepository<ScenarioEntity, String> {
  List<ScenarioEntity> findByAnonymousOwnerHashAndOrganizationIdIsNullOrderByUpdatedAtDesc(
      String anonymousOwnerHash);

  List<ScenarioEntity> findByOrganizationIdOrderByUpdatedAtDesc(String organizationId);

  Optional<ScenarioEntity> findByShareTokenAndShareRevokedFalse(String shareToken);
}
