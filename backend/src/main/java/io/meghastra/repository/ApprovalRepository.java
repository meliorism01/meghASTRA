package io.meghastra.repository;

import io.meghastra.domain.ApprovalEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApprovalRepository extends JpaRepository<ApprovalEntity, String> {
  List<ApprovalEntity> findByOrganizationIdOrderByCreatedAtDesc(String organizationId);
  Optional<ApprovalEntity> findByOrganizationIdAndIdempotencyKey(
      String organizationId, String idempotencyKey);
}
