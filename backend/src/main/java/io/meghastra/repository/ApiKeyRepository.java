package io.meghastra.repository;

import io.meghastra.domain.ApiKeyEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApiKeyRepository extends JpaRepository<ApiKeyEntity, String> {
  List<ApiKeyEntity> findByOrganizationIdOrderByCreatedAtDesc(String organizationId);
  Optional<ApiKeyEntity> findByKeyHashAndRevokedFalse(String keyHash);
}
