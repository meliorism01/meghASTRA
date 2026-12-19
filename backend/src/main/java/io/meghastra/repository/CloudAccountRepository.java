package io.meghastra.repository;

import io.meghastra.domain.CloudAccountEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CloudAccountRepository extends JpaRepository<CloudAccountEntity, String> {
  List<CloudAccountEntity> findByOrganizationIdOrderByDisplayNameAsc(String organizationId);
}
