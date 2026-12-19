package io.meghastra.repository;

import io.meghastra.domain.OrganizationEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrganizationRepository extends JpaRepository<OrganizationEntity, String> {
  Optional<OrganizationEntity> findBySlug(String slug);
}
