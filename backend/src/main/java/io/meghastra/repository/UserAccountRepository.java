package io.meghastra.repository;

import io.meghastra.domain.UserAccountEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserAccountRepository extends JpaRepository<UserAccountEntity, String> {
  Optional<UserAccountEntity> findByEmailIgnoreCase(String email);
  List<UserAccountEntity> findByOrganizationIdOrderByCreatedAtAsc(String organizationId);
  boolean existsByEmailIgnoreCase(String email);
}
