package io.meghastra;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.SimulationRecordEntity;
import io.meghastra.repository.PricingCatalogRepository;
import io.meghastra.repository.SimulationRecordRepository;
import io.meghastra.service.DeterministicCloudEngineService;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class MeghastraEngineUnitTests {

  private DeterministicCloudEngineService engine;

  @BeforeEach
  void setUp() {
    PricingCatalogRepository pricingRepo = mock(PricingCatalogRepository.class);
    SimulationRecordRepository simRepo = mock(SimulationRecordRepository.class);
    when(simRepo.save(any(SimulationRecordEntity.class)))
        .thenAnswer(inv -> inv.getArgument(0));
    engine = new DeterministicCloudEngineService(pricingRepo, simRepo, new ObjectMapper());
  }

  @Test
  void deterministicAbesRateCardMatchesExactKnownOutputs() {
    Map<String, Object> erpInput =
        Map.of(
            "applicationName", "ABES CampusOne ERP",
            "appCategory", "Education",
            "expectedUsers", 6500,
            "peakRps", 420,
            "storageGB", 800,
            "monthlyDataTransferGB", 1200,
            "osControlRequired", false,
            "strictDataResidency", true,
            "availabilityTargetPct", 99.95);

    Map<String, Object> res = engine.calculateEstimate(erpInput);

    // Storage = 800 * 2 = 1600; Transfer = 1200 * 5 = 6000;
    // PaaS units = ceil(420 / 140) = 3; PaaS compute = 3 * 6 * 720 = 12,960;
    // Total PaaS = 12,960 + 1,600 + 6,000 = 20,560 INR/mo!
    assertThat(res.get("recommendedServiceModel")).isEqualTo("PaaS");
    assertThat(res.get("recommendedDeploymentModel")).isEqualTo("Community Cloud");
    assertThat(res.get("estimatedMonthlyCostINR")).isEqualTo(20_560L);
    assertThat(res.get("annualEstimatedCostINR")).isEqualTo(20_560L * 12L);
    assertThat(res.get("onPremiseUpfrontINR")).isEqualTo(240_000L);
    assertThat(res.get("onPremiseMonthlyAmortizationINR")).isEqualTo(6_667L);
    assertThat(res.get("onPremiseMonthlyMaintenanceINR")).isEqualTo(3_000L);

    @SuppressWarnings("unchecked")
    List<Map<String, Object>> options = (List<Map<String, Object>>) res.get("options");
    assertThat(options).hasSize(5);

    // Verify SaaS = 6500 * 150 = 975,000 INR/mo
    Map<String, Object> saas =
        options.stream().filter(o -> "saas".equals(o.get("id"))).findFirst().orElseThrow();
    assertThat(saas.get("monthlyCostINR")).isEqualTo(975_000L);

    // Verify IaaS Medium (safe cap = floor(280*0.70)=196 -> ceil(420/196)=3 units)
    // On-Demand = 3 * 8 * 720 + 7600 = 17,280 + 7,600 = 24,880 INR/mo
    // Reserved (40% off compute) = round(17,280 * 0.60) + 7600 = 10,368 + 7,600 = 17,968 INR/mo
    Map<String, Object> iaasOd =
        options.stream().filter(o -> "iaas-ondemand".equals(o.get("id"))).findFirst().orElseThrow();
    Map<String, Object> iaasRes =
        options.stream().filter(o -> "iaas-reserved".equals(o.get("id"))).findFirst().orElseThrow();
    assertThat(iaasOd.get("monthlyCostINR")).isEqualTo(24_880L);
    assertThat(iaasRes.get("monthlyCostINR")).isEqualTo(17_968L);
  }

  @Test
  void recommendationRulesSelectIaasForOsControlAndSaasForCompactWorkloads() {
    Map<String, Object> osControlWorkload =
        Map.of(
            "expectedUsers", 4000,
            "peakRps", 320,
            "osControlRequired", true,
            "strictDataResidency", true,
            "appCategory", "B2B SaaS");
    Map<String, Object> recIaas = engine.evaluateRecommendations(osControlWorkload);
    assertThat(recIaas.get("recommendedServiceModel")).isEqualTo("IaaS");
    assertThat(recIaas.get("recommendedDeploymentModel")).isEqualTo("Hybrid Cloud");

    Map<String, Object> smallTeamWorkload =
        Map.of(
            "expectedUsers", 120,
            "peakRps", 40,
            "osControlRequired", false,
            "strictDataResidency", false);
    Map<String, Object> recSaas = engine.evaluateRecommendations(smallTeamWorkload);
    assertThat(recSaas.get("recommendedServiceModel")).isEqualTo("SaaS");
  }

  @Test
  @SuppressWarnings("unchecked")
  void autoscalingSimulatorEnforcesOneHourBootDelayAndPredictivePrewarmMitigatesSlaBreach() {
    // Sharp spike from 50 RPS at 07:00 to 650 RPS at 08:00 (Medium tier raw capacity = 280 RPS)
    List<Integer> sharpSurgeCurve =
        List.of(
            40, 40, 40, 40, 40, 40, 45, 50, 650, 650, 400, 300,
            250, 250, 220, 200, 180, 150, 120, 100, 80, 60, 50, 40);

    Map<String, Object> reactiveRun =
        engine.runSimulation(
            "autoscaling",
            Map.of(
                "hourlyTrafficRps", sharpSurgeCurve,
                "instanceTier", "medium",
                "minInstances", 1,
                "maxInstances", 8,
                "targetUtilizationPct", 70,
                "scaleUpDelayHours", 1,
                "predictivePrewarm", false),
            null,
            null,
            "unit-test");

    assertThat(reactiveRun.get("provenance")).isEqualTo("SIMULATED_THEORETICAL_ESTIMATE");
    Map<String, Object> reactiveResults = (Map<String, Object>) reactiveRun.get("results");
    List<Map<String, Object>> steps = (List<Map<String, Object>>) reactiveResults.get("steps");

    // At hour 8 (650 RPS), active is still 1 (280 RPS cap) while newly requested instances sit in pending!
    Map<String, Object> hour8 = steps.get(8);
    assertThat(hour8.get("activeInstances")).isEqualTo(1);
    assertThat((Integer) hour8.get("pendingInstances")).isGreaterThan(0);
    assertThat(hour8.get("slaBreach")).isEqualTo(true);

    // At hour 9, pending instances finish 1-hour boot and join active capacity!
    Map<String, Object> hour9 = steps.get(9);
    assertThat((Integer) hour9.get("activeInstances")).isGreaterThanOrEqualTo(4);
    assertThat(hour9.get("slaBreach")).isEqualTo(false);

    // With predictivePrewarm=true, scale-up triggers at hour 7 so hour 8 has 0 SLA breach!
    Map<String, Object> prewarmRun =
        engine.runSimulation(
            "autoscaling",
            Map.of(
                "hourlyTrafficRps", sharpSurgeCurve,
                "instanceTier", "medium",
                "minInstances", 1,
                "maxInstances", 8,
                "targetUtilizationPct", 70,
                "scaleUpDelayHours", 1,
                "predictivePrewarm", true),
            null,
            null,
            "unit-test");
    assertThat(prewarmRun.get("slaBreachCount")).isEqualTo(0);
  }

  @Test
  void allSixSimulatorsReturnDeterministicProvenanceTaggedEnvelopes() {
    for (String type :
        List.of("workload", "autoscaling", "performance", "failure", "capacity", "compare")) {
      Map<String, Object> res =
          engine.runSimulation(
              type,
              Map.of("expectedUsers", 6500, "peakRps", 420, "storageGB", 800),
              "org-test",
              "proj-test",
              "tester@meghastra.io");
      assertThat(res.get("provenance")).isEqualTo("SIMULATED_THEORETICAL_ESTIMATE");
      assertThat(res).containsKeys("inputs", "assumptions", "results", "recommendations");
    }
  }
}
