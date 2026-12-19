package io.meghastra.repository;

import io.meghastra.domain.MonitoringMetricEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MonitoringMetricRepository
    extends JpaRepository<MonitoringMetricEntity, String> {
  List<MonitoringMetricEntity> findTop48ByOrganizationIdAndProjectIdOrderByRecordedAtAsc(
      String organizationId, String projectId);
  List<MonitoringMetricEntity> findTop48ByOrganizationIdOrderByRecordedAtAsc(String organizationId);
}
