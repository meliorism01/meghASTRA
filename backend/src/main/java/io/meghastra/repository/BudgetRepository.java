package io.meghastra.repository;

import io.meghastra.domain.BudgetEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BudgetRepository extends JpaRepository<BudgetEntity, String> {
  List<BudgetEntity> findByOrganizationIdOrderByUpdatedAtDesc(String organizationId);
}
