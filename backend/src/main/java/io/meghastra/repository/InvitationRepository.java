package io.meghastra.repository;

import io.meghastra.domain.InvitationEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InvitationRepository extends JpaRepository<InvitationEntity, String> {
  List<InvitationEntity> findByOrganizationIdOrderByCreatedAtDesc(String organizationId);
  Optional<InvitationEntity> findByTokenHash(String tokenHash);
}
