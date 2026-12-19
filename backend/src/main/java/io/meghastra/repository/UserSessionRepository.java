package io.meghastra.repository;

import io.meghastra.domain.UserSessionEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserSessionRepository extends JpaRepository<UserSessionEntity, String> {
  List<UserSessionEntity> findByUserIdAndActiveTrueOrderByCreatedAtDesc(String userId);
  List<UserSessionEntity> findByUserId(String userId);
}
