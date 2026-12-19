package io.meghastra.repository.sim;

import io.meghastra.domain.sim.SimulationProfileEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SimulationProfileRepository extends JpaRepository<SimulationProfileEntity, String> {
  List<SimulationProfileEntity> findByBuiltinTrueOrderByDisplayNameAsc();
  List<SimulationProfileEntity> findByOrganizationIdOrderByUpdatedAtDesc(String organizationId);
  Optional<SimulationProfileEntity> findFirstByProfileCodeAndBuiltinTrue(String profileCode);
}
