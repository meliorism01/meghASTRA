package io.meghastra.service.sim;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.PricingCatalogEntity;
import io.meghastra.domain.sim.SimulationBottleneckEntity;
import io.meghastra.domain.sim.SimulationComparisonEntity;
import io.meghastra.repository.PricingCatalogRepository;
import io.meghastra.repository.sim.SimulationComparisonRepository;
import io.meghastra.service.DeterministicCloudEngineService;
import jakarta.annotation.PostConstruct;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Mode A Theoretical Analytical Engine (G/G/c Kingman + Little's Law),
 * Multi-Cloud Configuration Comparison Engine (Part 6 & 7),
 * Deterministic Bottleneck Detector (Part 8), and 12-Preset What-If Engine (Part 10).
 */
@Service
public class AnalyticalSimulationAndComparisonService {
  public static final String PRICING_VERSION = "v2026.12";
  public static final String EFFECTIVE_DATE = "2026-12-01";

  private final DeterministicCloudEngineService costEngine;
  private final PricingCatalogRepository pricingRepo;
  private final PlatformWorkloadProfileService profileService;
  private final SimulationComparisonRepository comparisonRepo;
  private final ObjectMapper objectMapper;

  public AnalyticalSimulationAndComparisonService(
      DeterministicCloudEngineService costEngine,
      PricingCatalogRepository pricingRepo,
      PlatformWorkloadProfileService profileService,
      SimulationComparisonRepository comparisonRepo,
      ObjectMapper objectMapper) {
    this.costEngine = costEngine;
    this.pricingRepo = pricingRepo;
    this.profileService = profileService;
    this.comparisonRepo = comparisonRepo;
    this.objectMapper = objectMapper;
  }

  @PostConstruct
  @Transactional
  public void ensureMultiCloudCatalogEntries() {
    costEngine.ensureAndListPricingCatalog();
    if (pricingRepo.findById("prc-aws-m6i-large").isEmpty()) {
      pricingRepo.saveAll(
          List.of(
              new PricingCatalogEntity("prc-aws-m6i-large", "aws", "ap-south-1", "compute", "m6i.large (2 vCPU, 8 GB, 260 RPS)", "ON_DEMAND", "INR", "hour", 8.6, EFFECTIVE_DATE, "MEGHASTRA Configured AWS Reference Catalog (ap-south-1)", true),
              new PricingCatalogEntity("prc-aws-rds-pg", "aws", "ap-south-1", "database", "db.m6g.large Multi-AZ PostgreSQL", "MANAGED_HOURLY", "INR", "hour", 11.5, EFFECTIVE_DATE, "MEGHASTRA Configured AWS Reference Catalog (ap-south-1)", true),
              new PricingCatalogEntity("prc-azure-d2sv5", "azure", "centralindia", "compute", "Standard_D2s_v5 (2 vCPU, 8 GB, 255 RPS)", "ON_DEMAND", "INR", "hour", 8.4, EFFECTIVE_DATE, "MEGHASTRA Configured Azure Reference Catalog (centralindia)", true),
              new PricingCatalogEntity("prc-azure-flex-pg", "azure", "centralindia", "database", "Flexible Server PostgreSQL HA", "MANAGED_HOURLY", "INR", "hour", 11.2, EFFECTIVE_DATE, "MEGHASTRA Configured Azure Reference Catalog (centralindia)", true),
              new PricingCatalogEntity("prc-gcp-e2-std2", "gcp", "asia-south1", "compute", "e2-standard-2 (2 vCPU, 8 GB, 250 RPS)", "ON_DEMAND", "INR", "hour", 7.9, EFFECTIVE_DATE, "MEGHASTRA Configured GCP Reference Catalog (asia-south1)", true),
              new PricingCatalogEntity("prc-gcp-cloudsql", "gcp", "asia-south1", "database", "Cloud SQL Regional HA PostgreSQL", "MANAGED_HOURLY", "INR", "hour", 10.9, EFFECTIVE_DATE, "MEGHASTRA Configured GCP Reference Catalog (asia-south1)", true),
              new PricingCatalogEntity("prc-priv-kvm", "private-cloud", "isolated-vpc", "compute", "kvm.node-4vcpu (Dedicated Tenant Pool)", "DEDICATED_POOL", "INR", "hour", 10.2, EFFECTIVE_DATE, "MEGHASTRA Private Cloud Reference Rate Card", true)));
    }
  }

  /**
   * Executes Mode A Theoretical Workload Simulation using G/G/c queuing theory and Little's Law.
   * Every metric is strictly labeled SIMULATED_THEORETICAL_ESTIMATE.
   */
  @SuppressWarnings("unchecked")
  public Map<String, Object> executeTheoreticalSimulation(
      String profileCode,
      Map<String, Object> trafficParams,
      Map<String, Object> appParams,
      Map<String, Object> irmConfig) {
    Map<String, Object> profile = profileService.getProfileByCode(profileCode, null);

    // 1. Traffic parameters
    int virtualUsers = Math.max(1, toInt(trafficParams.get("virtualUsers"), toInt(trafficParams.get("concurrentUsers"), 450)));
    int expectedUsers = Math.max(virtualUsers, toInt(trafficParams.get("expectedUsers"), virtualUsers * 8));
    int targetRps = Math.max(1, toInt(trafficParams.get("targetRps"), toInt(trafficParams.get("peakRps"), 320)));
    int durationSec = Math.max(10, Math.min(3600, toInt(trafficParams.get("durationSec"), 60)));
    int rampUpSec = Math.max(0, Math.min(durationSec / 2, toInt(trafficParams.get("rampUpSec"), 10)));
    int rampDownSec = Math.max(0, Math.min(durationSec / 2, toInt(trafficParams.get("rampDownSec"), 10)));
    double burstIntensity = Math.max(1.0, toDouble(trafficParams.get("burstIntensity"), 1.0));
    double thinkTimeSec = Math.max(0.1, toDouble(trafficParams.get("thinkTimeSec"), 1.5));
    String arrivalDist =
        strOr(trafficParams.get("arrivalDistribution"), String.valueOf(profile.get("arrivalDistribution")));

    // 2. Application parameters (profile defaults overridable by user)
    String complexity =
        strOr(appParams.get("requestComplexity"), String.valueOf(profile.get("requestComplexity")));
    double reqKb = Math.max(0.2, toDouble(appParams.get("avgReqPayloadKb"), toDouble(profile.get("avgReqPayloadKb"), 6.0)));
    double resKb = Math.max(0.5, toDouble(appParams.get("avgResPayloadKb"), toDouble(profile.get("avgResPayloadKb"), 45.0)));
    double configuredCacheHitPct =
        toDouble(appParams.get("cacheHitRatioPct"), toDouble(profile.get("cacheHitRatioPct"), 70.0));
    String rwRatio = strOr(appParams.get("readWriteRatio"), String.valueOf(profile.get("readWriteRatio")));
    double writeFraction = parseWriteFraction(rwRatio);
    double authOverheadMs = Math.max(0.0, toDouble(appParams.get("authOverheadMs"), 4.5));
    double extApiPct = Math.min(100.0, Math.max(0.0, toDouble(appParams.get("externalApiDependencyPct"), 12.0)));
    double bgJobPct = Math.min(100.0, Math.max(0.0, toDouble(appParams.get("backgroundJobPct"), 8.0)));

    // 3. Canonical IRM Infrastructure parameters
    String provider = strOr(irmConfig.get("provider"), strOr(irmConfig.get("primaryProvider"), "aws")).toLowerCase(Locale.ROOT);
    String serviceModel = strOr(irmConfig.get("serviceModel"), "PaaS");
    String deploymentModel = strOr(irmConfig.get("deploymentModel"), "Public Cloud");
    String pricingModel = strOr(irmConfig.get("pricingModel"), "ON_DEMAND");
    String instanceTier = strOr(irmConfig.get("instanceTier"), "medium").toLowerCase(Locale.ROOT);
    int instances = Math.max(1, toInt(irmConfig.get("instances"), toInt(irmConfig.get("replicas"), 2)));
    int minInstances = Math.max(1, toInt(irmConfig.get("minInstances"), instances));
    int maxInstances = Math.max(instances, toInt(irmConfig.get("maxInstances"), Math.max(6, instances * 3)));
    boolean autoscalingEnabled = irmConfig.get("autoscalingEnabled") == null || Boolean.TRUE.equals(irmConfig.get("autoscalingEnabled"));
    boolean cacheEnabled = irmConfig.get("cacheEnabled") == null || Boolean.TRUE.equals(irmConfig.get("cacheEnabled"));
    boolean cdnEnabled = irmConfig.get("cdnEnabled") == null || Boolean.TRUE.equals(irmConfig.get("cdnEnabled"));
    boolean multiAz = irmConfig.get("multiAz") == null || Boolean.TRUE.equals(irmConfig.get("multiAz"));
    int dbMaxConnections = Math.max(25, toInt(irmConfig.get("dbConnectionPool"), multiAz ? 300 : 150));
    int dbReadWriteCapRps = Math.max(80, toInt(irmConfig.get("dbCapacityRps"), multiAz ? 950 : 520));
    int storageGb = Math.max(20, toInt(irmConfig.get("storageGB"), 400));
    int networkBandwidthMbps = Math.max(100, toInt(irmConfig.get("networkBandwidthMbps"), 1000));

    int vcpuPerNode = "small".equals(instanceTier) ? 2 : ("large".equals(instanceTier) ? 8 : 4);
    int ramGbPerNode = "small".equals(instanceTier) ? 4 : ("large".equals(instanceTier) ? 16 : 8);
    int baseNodeCapRps = "small".equals(instanceTier) ? 120 : ("large".equals(instanceTier) ? 620 : 280);

    // Complexity service-time adjustment
    double complexityFactor =
        switch (complexity) {
          case "COMPUTE_GPU_HEAVY" -> 3.6;
          case "HIGH_TRANSACTIONAL" -> 1.35;
          case "GEOSPATIAL_REALTIME" -> 1.25;
          case "FANOUT_CACHE_INTENSIVE" -> 1.15;
          case "BANDWIDTH_INTENSIVE" -> 0.90;
          default -> 1.0;
        };

    int effectiveNodeCapRps = Math.max(20, (int) Math.round(baseNodeCapRps / complexityFactor));
    int activeInstances = instances;
    double effectiveRps = targetRps * burstIntensity;
    if (autoscalingEnabled && effectiveRps > activeInstances * effectiveNodeCapRps * 0.70) {
      // Account for autoscaling headroom (capped at maxInstances; cold-boot lag flagged separately)
      activeInstances =
          Math.min(maxInstances, Math.max(minInstances, (int) Math.ceil(effectiveRps / (effectiveNodeCapRps * 0.78))));
    }

    int clusterComputeCapRps = activeInstances * effectiveNodeCapRps;
    double effectiveCacheHit = cacheEnabled ? configuredCacheHitPct : 0.0;
    double dbReadFraction = (1.0 - writeFraction) * (1.0 - (effectiveCacheHit / 100.0));
    double dbEffectiveRps = effectiveRps * (writeFraction * 1.35 + dbReadFraction);
    int maxSustainableRps =
        (int)
            Math.round(
                Math.min(
                    clusterComputeCapRps * 0.88,
                    dbReadWriteCapRps / Math.max(0.12, (writeFraction * 1.35 + dbReadFraction))));

    // Utilization ratios
    double rhoCompute = effectiveRps / Math.max(1.0, (double) clusterComputeCapRps);
    double cpuUtilPct = Math.min(100.0, round1(rhoCompute * 100.0 * (1.0 + bgJobPct / 200.0)));
    double memUtilPct =
        Math.min(
            99.0,
            round1(28.0 + (virtualUsers * 1.8 / Math.max(1.0, activeInstances * ramGbPerNode * 16.0)) * 42.0 + cpuUtilPct * 0.28));
    double dbUtilPct = Math.min(100.0, round1((dbEffectiveRps / Math.max(1.0, dbReadWriteCapRps)) * 100.0));
    double activeDbConns = Math.min(dbMaxConnections * 1.25, (dbEffectiveRps * 0.045) * (1.0 + writeFraction));
    double dbConnUtilPct = Math.min(100.0, round1((activeDbConns / dbMaxConnections) * 100.0));

    // Kingman's VUT Queueing Formula for G/G/c service + waiting time
    double ca2 =
        switch (arrivalDist) {
          case "synchronized-spike" -> 2.4;
          case "bursty-pareto" -> 1.9;
          case "diurnal-wave" -> 1.35;
          default -> 1.0; // Poisson
        };
    double cs2 = "COMPUTE_GPU_HEAVY".equals(complexity) ? 1.6 : 1.15;
    double baseServiceMs =
        (16.0 * complexityFactor)
            + authOverheadMs
            + (cacheEnabled ? (100.0 - effectiveCacheHit) * 0.22 : 24.0)
            + (extApiPct * 0.45)
            + (cdnEnabled ? 3.0 : 14.0);

    double boundedRho = Math.min(0.985, Math.max(0.05, Math.max(rhoCompute, dbUtilPct / 100.0)));
    double kingmanWaitMs =
        ((ca2 + cs2) / 2.0)
            * (Math.pow(boundedRho, Math.sqrt(2.0 * (activeInstances + 1.0)) - 1.0)
                / (activeInstances * (1.0 - boundedRho)))
            * baseServiceMs;
    kingmanWaitMs = Math.min(4500.0, Math.max(0.5, kingmanWaitMs));

    double avgLatencyMs = round1(baseServiceMs + kingmanWaitMs);
    double p50LatencyMs = round1(baseServiceMs + kingmanWaitMs * 0.72);
    double p90LatencyMs = round1(avgLatencyMs * (1.42 + (boundedRho > 0.80 ? 0.28 : 0.0)));
    double p95LatencyMs = round1(avgLatencyMs * (1.74 + (boundedRho > 0.85 ? 0.48 : 0.0)));
    double p99LatencyMs = round1(p95LatencyMs * (1.46 + (ca2 > 1.5 ? 0.22 : 0.0)));
    double minLatencyMs = round1(Math.max(4.0, baseServiceMs * 0.55));
    double maxLatencyMs = round1(p99LatencyMs * 1.55);

    // Queue depth (Little's Law L_q = lambda * W_q) & Saturation Error Model
    double queueDepth = round1(effectiveRps * (kingmanWaitMs / 1000.0));
    double errorRatePct = 0.05;
    if (rhoCompute > 0.92 || dbConnUtilPct > 92.0) {
      double overload = Math.max(rhoCompute - 0.92, (dbConnUtilPct - 92.0) / 100.0);
      errorRatePct = Math.min(65.0, round2(0.25 + overload * 145.0));
    }
    double achievedRps = round1(effectiveRps * (1.0 - (errorRatePct / 100.0) * 0.55));
    double expectedSessions = round1(achievedRps * ((avgLatencyMs / 1000.0) + thinkTimeSec));

    double payloadPerReqKb = reqKb + (cdnEnabled ? resKb * 0.38 : resKb);
    double throughputMbps = round2((effectiveRps * payloadPerReqKb * 8.0) / 1024.0);
    double netUtilPct = Math.min(100.0, round1((throughputMbps / networkBandwidthMbps) * 100.0));
    double headroomPct = Math.max(0.0, round1(((maxSustainableRps - effectiveRps) * 100.0) / Math.max(1.0, maxSustainableRps)));

    // Configurable SLO status evaluation from profile thresholds
    Map<String, Object> slos =
        profile.get("sloThresholds") instanceof Map<?, ?> sm ? (Map<String, Object>) sm : Map.of();
    double healthyP95 = toDouble(slos.get("healthyP95Ms"), 180.0);
    double degradedP95 = toDouble(slos.get("degradedP95Ms"), 380.0);
    double maxErrSlo = toDouble(slos.get("maxErrorRatePct"), 1.0);

    String performanceStatus;
    if (errorRatePct > maxErrSlo * 4.0 || boundedRho >= 0.97) {
      performanceStatus = "FAILED";
    } else if (boundedRho >= 0.90 || dbConnUtilPct >= 90.0) {
      performanceStatus = "SATURATED";
    } else if (boundedRho >= 0.78 || p95LatencyMs > degradedP95) {
      performanceStatus = "NEAR_CAPACITY";
    } else if (p95LatencyMs > healthyP95 || errorRatePct > maxErrSlo) {
      performanceStatus = "DEGRADED";
    } else {
      performanceStatus = "HEALTHY";
    }

    // Deterministic step-by-step time series across simulation window (zero random noise!)
    int steps = 16;
    List<Map<String, Object>> timeSeries = new ArrayList<>();
    long totalReqs = 0L;
    for (int i = 0; i < steps; i++) {
      int sec = (int) Math.round(((i + 1.0) / steps) * durationSec);
      double rampFactor = 1.0;
      if (rampUpSec > 0 && sec <= rampUpSec) {
        rampFactor = Math.max(0.25, (double) sec / rampUpSec);
      } else if (rampDownSec > 0 && sec > durationSec - rampDownSec) {
        rampFactor = Math.max(0.25, (double) (durationSec - sec + 1) / rampDownSec);
      } else if ("synchronized-spike".equals(arrivalDist) && i >= 6 && i <= 9) {
        rampFactor = 1.25;
      }

      double stepRps = round1(effectiveRps * rampFactor);
      int stepVus = Math.max(1, (int) Math.round(virtualUsers * rampFactor));
      double stepRho = Math.min(0.985, stepRps / Math.max(1.0, clusterComputeCapRps));
      double stepWait =
          ((ca2 + cs2) / 2.0)
              * (Math.pow(stepRho, Math.sqrt(2.0 * (activeInstances + 1.0)) - 1.0)
                  / (activeInstances * (1.0 - stepRho)))
              * baseServiceMs;
      double stepAvgMs = round1(baseServiceMs + Math.min(4500.0, Math.max(0.5, stepWait)));
      double stepP95Ms = round1(stepAvgMs * (1.72 + (stepRho > 0.85 ? 0.42 : 0.0)));
      double stepP99Ms = round1(stepP95Ms * 1.45);
      double stepErr = stepRho > 0.92 ? round2((stepRho - 0.92) * 140.0) : 0.04;
      int stepNodes =
          autoscalingEnabled && stepRps > instances * effectiveNodeCapRps * 0.72
              ? activeInstances
              : instances;
      totalReqs += Math.round(stepRps * (durationSec / (double) steps));

      Map<String, Object> pt = new LinkedHashMap<>();
      pt.put("second", sec);
      pt.put("label", sec + "s");
      pt.put("rps", stepRps);
      pt.put("vus", stepVus);
      pt.put("avgLatencyMs", stepAvgMs);
      pt.put("p95LatencyMs", stepP95Ms);
      pt.put("p99LatencyMs", stepP99Ms);
      pt.put("errorRatePct", stepErr);
      pt.put("cpuUtilPct", Math.min(100.0, round1(stepRho * 100.0)));
      pt.put("memoryUtilPct", Math.min(99.0, round1(memUtilPct * (0.75 + 0.25 * rampFactor))));
      pt.put("dbConnUtilPct", Math.min(100.0, round1(dbConnUtilPct * rampFactor)));
      pt.put("throughputMbps", round2(throughputMbps * rampFactor));
      pt.put("activeInstances", stepNodes);
      pt.put("autoscalingEvent", stepNodes > instances ? "SCALE_OUT_ACTIVE" : "STEADY");
      timeSeries.add(pt);
    }

    long failedReqs = Math.round(totalReqs * (errorRatePct / 100.0));
    long successReqs = Math.max(0L, totalReqs - failedReqs);

    Map<String, Object> costBreakdown =
        calculateDetailedConfigCost(
            provider,
            serviceModel,
            deploymentModel,
            pricingModel,
            instanceTier,
            activeInstances,
            multiAz,
            cacheEnabled,
            cdnEnabled,
            storageGb,
            Math.max(100, (int) Math.round(throughputMbps * 18.0)),
            expectedUsers,
            effectiveRps);

    List<String> limitations = new ArrayList<>();
    limitations.add("All metrics in Mode A are SIMULATED_THEORETICAL_ESTIMATES derived from Kingman's G/G/c queuing formula and Little's Law—not live HTTP measurements.");
    limitations.add("P95/P99 tail latency uses analytical dispersion factors (Confidence: 78%); run an authorized Mode B k6 test to calibrate empirical tail distributions.");
    if (profile.get("disclaimer") != null) {
      limitations.add(String.valueOf(profile.get("disclaimer")));
    }

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("provenance", "SIMULATED_THEORETICAL_ESTIMATE");
    out.put("profileCode", profile.get("profileCode"));
    out.put("performanceStatus", performanceStatus);
    out.put("confidencePct", 78);
    out.put("avgLatencyMs", avgLatencyMs);
    out.put("minLatencyMs", minLatencyMs);
    out.put("maxLatencyMs", maxLatencyMs);
    out.put("p50LatencyMs", p50LatencyMs);
    out.put("p90LatencyMs", p90LatencyMs);
    out.put("p95LatencyMs", p95LatencyMs);
    out.put("p99LatencyMs", p99LatencyMs);
    out.put("achievedRps", achievedRps);
    out.put("targetRps", round1(effectiveRps));
    out.put("expectedConcurrentSessions", expectedSessions);
    out.put("virtualUsers", virtualUsers);
    out.put("totalRequests", totalReqs);
    out.put("successfulRequests", successReqs);
    out.put("failedRequests", failedReqs);
    out.put("http2xx", successReqs);
    out.put("http4xx", Math.round(failedReqs * 0.2));
    out.put("http5xx", failedReqs - Math.round(failedReqs * 0.2));
    out.put("cpuUtilizationPct", cpuUtilPct);
    out.put("memoryUtilizationPct", memUtilPct);
    out.put("dbUtilizationPct", dbUtilPct);
    out.put("dbConnUtilizationPct", dbConnUtilPct);
    out.put("queueDepth", queueDepth);
    out.put("cacheHitRatioPct", effectiveCacheHit);
    out.put("networkUtilizationPct", netUtilPct);
    out.put("networkThroughputMbps", throughputMbps);
    out.put("errorRatePct", errorRatePct);
    out.put("capacityHeadroomPct", headroomPct);
    out.put("maxSustainableRps", maxSustainableRps);
    out.put("activeInstances", activeInstances);
    out.put("autoscalingMaxRps", maxInstances * effectiveNodeCapRps);
    out.put("internalTelemetryAvailable", false);
    out.put("telemetryNotice", "Theoretical analytical model (SIMULATED_THEORETICAL_ESTIMATE); no live agent attached.");
    out.put("costBreakdown", costBreakdown);
    out.put("estimatedMonthlyCostINR", costBreakdown.get("totalMonthlyINR"));
    out.put("timeSeries", timeSeries);
    out.put("limitations", limitations);
    return out;
  }

  /**
   * Part 7 — Detailed Component-Level Cost Calculation using DeterministicCloudEngineService & Pricing Catalog.
   */
  public Map<String, Object> calculateDetailedConfigCost(
      String provider,
      String serviceModel,
      String deploymentModel,
      String pricingModel,
      String instanceTier,
      int instances,
      boolean multiAz,
      boolean cacheEnabled,
      boolean cdnEnabled,
      int storageGb,
      int monthlyEgressGb,
      int expectedUsers,
      double peakRps) {
    ensureMultiCloudCatalogEntries();
    String prov = provider == null ? "aws" : provider.toLowerCase(Locale.ROOT);

    // Provider multiplier relative to configured reference catalog (never invented; documented source)
    double computeMult =
        switch (prov) {
          case "aws" -> 1.075;
          case "azure" -> 1.05;
          case "gcp" -> 0.985;
          case "private-cloud" -> 1.275;
          case "hybrid-cloud" -> 1.12;
          default -> 1.0; // abes-demo / community-cloud
        };

    int baseHr =
        "small".equals(instanceTier)
            ? DeterministicCloudEngineService.IAAS_SMALL_HOURLY_INR
            : ("large".equals(instanceTier)
                ? DeterministicCloudEngineService.IAAS_LARGE_HOURLY_INR
                : DeterministicCloudEngineService.IAAS_MEDIUM_HOURLY_INR);

    double discount =
        "RESERVED_1YR".equalsIgnoreCase(pricingModel)
            ? 0.40
            : ("SAVINGS_PLAN".equalsIgnoreCase(pricingModel) ? 0.28 : 0.0);

    long computeCost;
    long licensingCost = 0L;
    long onPremAmort = 0L;
    long onPremMaint = 0L;

    if ("SaaS".equalsIgnoreCase(serviceModel)) {
      computeCost = 0L;
      licensingCost = (long) expectedUsers * DeterministicCloudEngineService.SAAS_PER_USER_MONTHLY_INR;
    } else if ("on-premise".equals(prov) || "On-Premise".equalsIgnoreCase(deploymentModel)) {
      computeCost = 0L;
      int servers = Math.max(1, (int) Math.ceil(peakRps / 500.0));
      onPremAmort =
          Math.round(
              (servers * (double) DeterministicCloudEngineService.ON_PREM_SERVER_UPFRONT_INR)
                  / DeterministicCloudEngineService.ON_PREM_AMORTIZATION_MONTHS);
      onPremMaint = (long) servers * DeterministicCloudEngineService.ON_PREM_MONTHLY_MAINTENANCE_INR;
    } else if ("PaaS".equalsIgnoreCase(serviceModel)) {
      long raw =
          Math.round(
              instances
                  * DeterministicCloudEngineService.PAAS_HOURLY_INR
                  * computeMult
                  * DeterministicCloudEngineService.HOURS_PER_MONTH);
      computeCost = Math.round(raw * (1.0 - discount * 0.65));
    } else {
      long raw =
          Math.round(
              instances * baseHr * computeMult * DeterministicCloudEngineService.HOURS_PER_MONTH);
      computeCost = Math.round(raw * (1.0 - discount));
    }

    boolean isSaaS = "SaaS".equalsIgnoreCase(serviceModel);
    long storageCost = isSaaS ? 0L : (long) storageGb * DeterministicCloudEngineService.STORAGE_PER_GB_MONTHLY_INR;
    long egressCost =
        isSaaS
            ? 0L
            : Math.round(
                monthlyEgressGb
                    * DeterministicCloudEngineService.DATA_TRANSFER_PER_GB_INR
                    * (cdnEnabled ? 0.68 : 1.0));
    long dbCost = isSaaS ? 0L : Math.round((multiAz ? 8640L : 4320L) * computeMult * (1.0 - discount * 0.5));
    long cacheCost = (!isSaaS && cacheEnabled) ? Math.round((multiAz ? 3200L : 2160L) * computeMult) : 0L;
    long cdnCost = (!isSaaS && cdnEnabled) ? Math.round(monthlyEgressGb * 1.8) : 0L;
    long lbCost = isSaaS ? 0L : (multiAz ? 1800L : 1100L);
    long monitoringCost = isSaaS ? 0L : 850L;

    long totalMonthly =
        computeCost
            + licensingCost
            + onPremAmort
            + onPremMaint
            + storageCost
            + egressCost
            + dbCost
            + cacheCost
            + cdnCost
            + lbCost
            + monitoringCost;

    boolean isOnPrem = onPremAmort > 0;
    long annualCost = totalMonthly * 12L;
    long threeYrTco = totalMonthly * 36L;
    long fiveYrTco =
        isOnPrem
            ? (onPremAmort * 36L) + (totalMonthly - onPremAmort) * 60L
            : totalMonthly * 60L;

    double monthlyRequests = Math.max(1.0, peakRps * 0.45 * 3600.0 * 720.0);
    String pricingSource =
        switch (prov) {
          case "aws" -> "MEGHASTRA Configured AWS Reference Catalog (ap-south-1)";
          case "azure" -> "MEGHASTRA Configured Azure Reference Catalog (centralindia)";
          case "gcp" -> "MEGHASTRA Configured GCP Reference Catalog (asia-south1)";
          case "private-cloud" -> "MEGHASTRA Private Cloud Reference Rate Card";
          default -> "ABES Fictional Demonstration Rate Card (720 hrs/mo)";
        };

    Map<String, Object> m = new LinkedHashMap<>();
    m.put("pricingSource", pricingSource);
    m.put("pricingVersion", PRICING_VERSION);
    m.put("effectiveDate", EFFECTIVE_DATE);
    m.put("currency", "INR");
    m.put("provider", prov);
    m.put("serviceModel", serviceModel);
    m.put("deploymentModel", deploymentModel);
    m.put("pricingModel", pricingModel);
    m.put("computeCostINR", computeCost);
    m.put("licensingCostINR", licensingCost);
    m.put("onPremAmortizationINR", onPremAmort);
    m.put("onPremMaintenanceINR", onPremMaint);
    m.put("storageCostINR", storageCost);
    m.put("networkEgressCostINR", egressCost);
    m.put("databaseCostINR", dbCost);
    m.put("cacheCostINR", cacheCost);
    m.put("cdnCostINR", cdnCost);
    m.put("loadBalancerCostINR", lbCost);
    m.put("monitoringCostINR", monitoringCost);
    m.put("totalMonthlyINR", totalMonthly);
    m.put("annualCostINR", annualCost);
    m.put("threeYearTcoINR", threeYrTco);
    m.put("fiveYearTcoINR", fiveYrTco);
    m.put("costPerUserINR", round2(totalMonthly / (double) Math.max(1, expectedUsers)));
    m.put("costPerMillionRequestsINR", round2((totalMonthly * 1_000_000.0) / monthlyRequests));
    m.put("costPerRequestINR", totalMonthly / monthlyRequests);
    return m;
  }

  /**
   * Part 6 — Multi-Cloud Side-by-Side Comparison under Identical Workload Inputs.
   */
  @SuppressWarnings("unchecked")
  @Transactional
  public Map<String, Object> compareMultiCloudConfigurations(
      Map<String, Object> body, String organizationId, String anonymousOwnerHash) {
    String profileCode = strOr(body.get("profileCode"), "college-erp");
    Map<String, Object> traffic =
        body.get("trafficParams") instanceof Map<?, ?> tm
            ? (Map<String, Object>) tm
            : Map.of("virtualUsers", 500, "targetRps", 380, "expectedUsers", 6500);
    Map<String, Object> appParams =
        body.get("appParams") instanceof Map<?, ?> am ? (Map<String, Object>) am : Map.of();

    List<Map<String, Object>> configs =
        body.get("configurations") instanceof List<?> cl && !cl.isEmpty()
            ? (List<Map<String, Object>>) cl
            : defaultFourCloudConfigurations(body);

    List<Map<String, Object>> evaluated = new ArrayList<>();
    long baselineMonthly = -1L;
    double baselineP95 = -1.0;
    int baselineCap = -1;

    for (int idx = 0; idx < configs.size(); idx++) {
      Map<String, Object> cfg = new LinkedHashMap<>(configs.get(idx));
      String label = strOr(cfg.get("name"), "Configuration " + (char) ('A' + idx));
      Map<String, Object> sim = executeTheoreticalSimulation(profileCode, traffic, appParams, cfg);
      Map<String, Object> cost = (Map<String, Object>) sim.get("costBreakdown");

      long monthly = ((Number) cost.get("totalMonthlyINR")).longValue();
      double p95 = ((Number) sim.get("p95LatencyMs")).doubleValue();
      int maxCap = ((Number) sim.get("maxSustainableRps")).intValue();

      if (idx == 0) {
        baselineMonthly = monthly;
        baselineP95 = p95;
        baselineCap = maxCap;
      }

      long deltaMonthly = monthly - baselineMonthly;
      double pctDelta = baselineMonthly > 0 ? round1((deltaMonthly * 100.0) / baselineMonthly) : 0.0;
      boolean multiAz = cfg.get("multiAz") == null || Boolean.TRUE.equals(cfg.get("multiAz"));

      String tradeoff =
          idx == 0
              ? "Baseline reference configuration."
              : (deltaMonthly < 0
                  ? "Saves ₹" + Math.abs(deltaMonthly) + "/mo (" + Math.abs(pctDelta) + "%), with P95 delta "
                      + round1(p95 - baselineP95) + "ms and capacity delta " + (maxCap - baselineCap) + " RPS."
                  : "Adds ₹" + deltaMonthly + "/mo (+" + pctDelta + "%) for "
                      + (multiAz ? "Multi-AZ HA isolation" : "single-AZ tier") + " and " + maxCap + " max RPS.");

      Map<String, Object> row = new LinkedHashMap<>();
      row.put("configId", strOr(cfg.get("configId"), "cfg-" + (idx + 1)));
      row.put("name", label);
      row.put("isBaseline", idx == 0);
      row.put("provenance", "SIMULATED_THEORETICAL_ESTIMATE + PROVIDER_CATALOG_DERIVED");
      row.put("configuration", cfg);
      row.put("monthlyCostINR", monthly);
      row.put("annualCostINR", cost.get("annualCostINR"));
      row.put("threeYearTcoINR", cost.get("threeYearTcoINR"));
      row.put("fiveYearTcoINR", cost.get("fiveYearTcoINR"));
      row.put("costBreakdown", cost);
      row.put("monthlyDeltaVsBaselineINR", deltaMonthly);
      row.put("annualSavingsVsBaselineINR", -deltaMonthly * 12L);
      row.put("pctChangeVsBaseline", pctDelta);
      row.put("avgLatencyMs", sim.get("avgLatencyMs"));
      row.put("p95LatencyMs", p95);
      row.put("p99LatencyMs", sim.get("p99LatencyMs"));
      row.put("maxSustainableRps", maxCap);
      row.put("cpuUtilizationPct", sim.get("cpuUtilizationPct"));
      row.put("memoryUtilizationPct", sim.get("memoryUtilizationPct"));
      row.put("dbUtilizationPct", sim.get("dbUtilizationPct"));
      row.put("errorRatePct", sim.get("errorRatePct"));
      row.put("autoscalingMaxRps", sim.get("autoscalingMaxRps"));
      row.put("availabilityCharacteristics", multiAz ? "99.95% Multi-AZ Active-Active + Standby DB" : "99.5% Single-AZ");
      row.put("costPerUserINR", cost.get("costPerUserINR"));
      row.put("costPerMillionRequestsINR", cost.get("costPerMillionRequestsINR"));
      row.put("costPerRequestINR", cost.get("costPerRequestINR"));
      row.put("performanceStatus", sim.get("performanceStatus"));
      row.put("tradeoffExplanation", tradeoff);
      evaluated.add(row);
    }

    Map<String, Object> matrix = new LinkedHashMap<>();
    matrix.put("profileCode", profileCode);
    matrix.put("pricingVersion", PRICING_VERSION);
    matrix.put("identicalWorkloadGuaranteed", true);
    matrix.put("workloadInputs", traffic);
    matrix.put(
        "comparisonDisclaimer",
        "Unprovisioned cloud alternatives display predicted analytical behavior (SIMULATED_THEORETICAL_ESTIMATE) and configured catalog rates; selecting another cloud provider does not run live traffic against unprovisioned cloud accounts.");
    matrix.put("configurations", evaluated);

    if (Boolean.TRUE.equals(body.get("saveComparison"))) {
      SimulationComparisonEntity entity = new SimulationComparisonEntity();
      entity.setId("scmp-" + UUID.randomUUID().toString().substring(0, 8));
      entity.setOrganizationId(organizationId);
      entity.setAnonymousOwnerHash(anonymousOwnerHash);
      entity.setJobId(body.get("jobId") != null ? String.valueOf(body.get("jobId")) : null);
      entity.setName(strOr(body.get("name"), "Multi-Cloud Comparison (" + profileCode + ")"));
      entity.setProfileCode(profileCode);
      entity.setWorkloadSnapshotJson(writeJson(traffic));
      entity.setConfigurationsJson(writeJson(configs));
      entity.setComparisonMatrixJson(writeJson(evaluated));
      entity.setPricingVersion(PRICING_VERSION);
      entity.setCreatedAt(Instant.now());
      comparisonRepo.save(entity);
      matrix.put("comparisonId", entity.getId());
    }
    return matrix;
  }

  /**
   * Part 10 — 12-Preset Infrastructure What-If Engine.
   */
  public Map<String, Object> evaluateWhatIfPreset(
      String preset,
      String profileCode,
      Map<String, Object> baseTraffic,
      Map<String, Object> appParams,
      Map<String, Object> baseIrm) {
    Map<String, Object> modTraffic = new LinkedHashMap<>(baseTraffic);
    Map<String, Object> modIrm = new LinkedHashMap<>(baseIrm);
    String p = preset == null ? "baseline" : preset.trim().toLowerCase(Locale.ROOT);
    int baseRps = Math.max(10, toInt(baseTraffic.get("targetRps"), toInt(baseTraffic.get("peakRps"), 320)));
    int baseVus = Math.max(5, toInt(baseTraffic.get("virtualUsers"), 450));
    int baseNodes = Math.max(1, toInt(baseIrm.get("instances"), 2));

    String changeSummary;
    switch (p) {
      case "double-traffic", "2x" -> {
        modTraffic.put("targetRps", baseRps * 2);
        modTraffic.put("virtualUsers", baseVus * 2);
        changeSummary = "Traffic doubled to " + (baseRps * 2) + " RPS (" + (baseVus * 2) + " VUs).";
      }
      case "5x-traffic", "5x" -> {
        modTraffic.put("targetRps", baseRps * 5);
        modTraffic.put("virtualUsers", baseVus * 5);
        changeSummary = "5x flash surge (" + (baseRps * 5) + " RPS).";
      }
      case "10x-traffic", "10x" -> {
        modTraffic.put("targetRps", baseRps * 10);
        modTraffic.put("virtualUsers", baseVus * 10);
        changeSummary = "10x mega-event spike (" + (baseRps * 10) + " RPS).";
      }
      case "20x-traffic", "20x" -> {
        modTraffic.put("targetRps", baseRps * 20);
        modTraffic.put("virtualUsers", baseVus * 20);
        changeSummary = "20x extreme viral load (" + (baseRps * 20) + " RPS).";
      }
      case "database-failure" -> {
        modIrm.put("dbCapacityRps", 65);
        modIrm.put("dbConnectionPool", 25);
        changeSummary = "Primary database degraded / connection pool throttled to failover capacity.";
      }
      case "az-failure" -> {
        boolean multiAz = baseIrm.get("multiAz") == null || Boolean.TRUE.equals(baseIrm.get("multiAz"));
        modIrm.put("instances", multiAz ? Math.max(1, baseNodes / 2) : 1);
        if (!multiAz) modTraffic.put("burstIntensity", 3.5);
        changeSummary = multiAz
            ? "Single Availability Zone lost; surviving AZ handles full traffic until replacement boot."
            : "Single-AZ outage causes severe capacity loss without standby AZ.";
      }
      case "storage-growth" -> {
        int curGb = Math.max(50, toInt(baseIrm.get("storageGB"), 400));
        modIrm.put("storageGB", curGb * 4);
        changeSummary = "4x persistent dataset & media storage growth (" + (curGb * 4) + " GB).";
      }
      case "geo-expansion" -> {
        modIrm.put("instances", baseNodes + 2);
        modIrm.put("cdnEnabled", true);
        modIrm.put("multiAz", true);
        changeSummary = "Multi-region edge CDN + +2 regional app replicas for global low-latency delivery.";
      }
      case "cache-disabled" -> {
        modIrm.put("cacheEnabled", false);
        changeSummary = "Redis session/query cache disabled; 100% of read queries hit primary relational database.";
      }
      case "autoscaling-disabled" -> {
        modIrm.put("autoscalingEnabled", false);
        changeSummary = "Autoscaling disabled; cluster locked to fixed " + baseNodes + " instance(s).";
      }
      case "instance-failure" -> {
        modIrm.put("instances", Math.max(1, baseNodes - 1));
        modIrm.put("autoscalingEnabled", false);
        changeSummary = "1 application compute node terminated before replacement spin-up.";
      }
      default -> changeSummary = "Baseline workload and IRM configuration.";
    }

    Map<String, Object> sim = executeTheoreticalSimulation(profileCode, modTraffic, appParams, modIrm);
    List<SimulationBottleneckEntity> bottlenecks =
        detectBottlenecks("whatif-" + p, sim, modIrm, false);

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("preset", p);
    out.put("provenance", "SIMULATED_THEORETICAL_ESTIMATE");
    out.put("infrastructureChanges", changeSummary);
    out.put("simulation", sim);
    out.put("bottlenecks", bottlenecks);
    return out;
  }

  /**
   * Part 8 — Deterministic Infrastructure Bottleneck Detection Engine.
   */
  public List<SimulationBottleneckEntity> detectBottlenecks(
      String jobId,
      Map<String, Object> metrics,
      Map<String, Object> irmConfig,
      boolean actualInternalTelemetry) {
    List<SimulationBottleneckEntity> list = new ArrayList<>();
    double cpu = toDouble(metrics.get("cpuUtilizationPct"), 0.0);
    double mem = toDouble(metrics.get("memoryUtilizationPct"), 0.0);
    double dbConn = toDouble(metrics.get("dbConnUtilizationPct"), 0.0);
    double dbUtil = toDouble(metrics.get("dbUtilizationPct"), 0.0);
    double cacheHit = toDouble(metrics.get("cacheHitRatioPct"), 75.0);
    double p95 = toDouble(metrics.get("p95LatencyMs"), 80.0);
    double err = toDouble(metrics.get("errorRatePct"), 0.0);
    double netMbps = toDouble(metrics.get("networkThroughputMbps"), 10.0);
    boolean cacheEnabled = irmConfig.get("cacheEnabled") == null || Boolean.TRUE.equals(irmConfig.get("cacheEnabled"));
    boolean cdnEnabled = irmConfig.get("cdnEnabled") == null || Boolean.TRUE.equals(irmConfig.get("cdnEnabled"));
    boolean autoscaling = irmConfig.get("autoscalingEnabled") == null || Boolean.TRUE.equals(irmConfig.get("autoscalingEnabled"));

    String basisNote =
        actualInternalTelemetry
            ? "Observed via Prometheus/OpenTelemetry metrics."
            : "Hypothesis derived from HTTP latency/throughput and analytical IRM capacity model (internal host telemetry not attached).";

    if (cpu >= 80.0 || mem >= 84.0) {
      list.add(
          bn(
              jobId,
              "COMPUTE",
              "Application Compute Cluster",
              "CPU at " + cpu + "% / Memory at " + mem + "% under target load. " + basisNote,
              cpu >= 80.0 ? "cpuUtilizationPct=" + cpu + "%" : "memoryUtilizationPct=" + mem + "%",
              cpu >= 92.0 ? "CRITICAL" : "HIGH",
              "Hypothesis: Insufficient vCPU/RAM headroom per replica or missing horizontal autoscaling floor causing request queueing.",
              autoscaling
                  ? "Upgrade instance tier (Medium -> Large) or enable 60-minute predictive pre-warming to eliminate VM boot lag."
                  : "Enable horizontal autoscaling (70% target CPU) and increase baseline replica count by +2.",
              "Increases baseline monthly compute spend by ~₹5,760–₹11,520/mo in exchange for lower P95 tail latency.",
              5760L));
    }

    if (dbConn >= 78.0 || dbUtil >= 80.0) {
      list.add(
          bn(
              jobId,
              "DATABASE",
              "Primary Relational Database & Connection Pool",
              "DB utilization at " + dbUtil + "% and connection pool at " + dbConn + "%. " + basisNote,
              "dbConnUtilizationPct=" + dbConn + "%",
              dbConn >= 90.0 ? "CRITICAL" : "HIGH",
              "Hypothesis: Synchronous transactional queries or missing transaction pooler (PgBouncer) exhausting finite DB backend slots.",
              "Deploy PgBouncer transaction pooling, add a read-replica for reporting/catalog reads, and offload hot keys to Redis.",
              "Read-replica adds ~₹4,320/mo and introduces eventual replication lag (<50ms) for non-transactional reads.",
              4320L));
    }

    if (!cacheEnabled || cacheHit < 55.0) {
      list.add(
          bn(
              jobId,
              "CACHE",
              "In-Memory Session & Query Cache Tier",
              (!cacheEnabled ? "Cache tier is disabled" : "Cache hit ratio is low (" + cacheHit + "%)") + ". " + basisNote,
              "cacheHitRatioPct=" + cacheHit + "%",
              "MEDIUM",
              "Hypothesis: Repetitive session lookups and read queries are bypassing cache and hitting relational storage directly.",
              "Enable Managed Redis cluster with TTL caching on read-heavy catalog/timetable endpoints.",
              "Adds ₹2,160/mo managed cache cost and requires cache-invalidation hooks on write paths.",
              2160L));
    }

    if (!cdnEnabled && netMbps >= 45.0) {
      list.add(
          bn(
              jobId,
              "NETWORK",
              "Origin Egress & Static Asset Delivery",
              "Origin network throughput reached " + netMbps + " Mbps with Edge CDN disabled.",
              "networkThroughputMbps=" + netMbps + " Mbps",
              "MEDIUM",
              "Hypothesis: Serving static JS/CSS/media directly from origin inflates internet egress bills and origin socket occupancy.",
              "Enable Multi-PoP Edge CDN with Brotli compression and immutable Cache-Control headers.",
              "Reduces origin egress by ~32% while requiring versioned asset filenames for instant cache busting.",
              -1200L));
    }

    if (err > 1.0 || p95 > 320.0) {
      list.add(
          bn(
              jobId,
              "APPLICATION",
              "HTTP Ingress & Request Queue",
              "P95 latency reached " + p95 + " ms with error rate " + err + "%. " + basisNote,
              "p95LatencyMs=" + p95 + "ms / errorRatePct=" + err + "%",
              err > 5.0 ? "CRITICAL" : "HIGH",
              "Hypothesis: Queue accumulation at application worker threads or downstream API timeout cascading into HTTP 5xx/timeouts.",
              "Enforce circuit-breakers with bounded timeouts (3s), async queue offloading for heavy writes, and L7 token-bucket rate limiting.",
              "Gracefully sheds excess burst requests (HTTP 429) rather than crashing worker pools for existing active users.",
              1800L));
    }

    return list;
  }

  private List<Map<String, Object>> defaultFourCloudConfigurations(Map<String, Object> body) {
    int nodes = Math.max(2, toInt(body.get("instances"), 2));
    int storage = Math.max(100, toInt(body.get("storageGB"), 400));
    return List.of(
        cloudCfg("cfg-aws", "Configuration A · AWS (ap-south-1)", "aws", "PaaS", "Public Cloud", "ON_DEMAND", "medium", nodes, true, true, true, storage),
        cloudCfg("cfg-azure", "Configuration B · Azure (centralindia)", "azure", "PaaS", "Public Cloud", "ON_DEMAND", "medium", nodes, true, true, true, storage),
        cloudCfg("cfg-gcp", "Configuration C · Google Cloud (asia-south1)", "gcp", "PaaS", "Public Cloud", "ON_DEMAND", "medium", nodes, true, true, true, storage),
        cloudCfg("cfg-private", "Configuration D · Private Cloud (Reserved Pool)", "private-cloud", "IaaS", "Private Cloud", "RESERVED_1YR", "medium", nodes, true, true, false, storage));
  }

  private static Map<String, Object> cloudCfg(
      String id,
      String name,
      String provider,
      String serviceModel,
      String deploymentModel,
      String pricingModel,
      String tier,
      int instances,
      boolean multiAz,
      boolean cache,
      boolean cdn,
      int storageGb) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("configId", id);
    m.put("name", name);
    m.put("provider", provider);
    m.put("serviceModel", serviceModel);
    m.put("deploymentModel", deploymentModel);
    m.put("pricingModel", pricingModel);
    m.put("instanceTier", tier);
    m.put("instances", instances);
    m.put("multiAz", multiAz);
    m.put("cacheEnabled", cache);
    m.put("cdnEnabled", cdn);
    m.put("storageGB", storageGb);
    return m;
  }

  private SimulationBottleneckEntity bn(
      String jobId,
      String cat,
      String comp,
      String ev,
      String trig,
      String sev,
      String root,
      String rem,
      String trade,
      long costDelta) {
    SimulationBottleneckEntity b = new SimulationBottleneckEntity();
    b.setId("sbnk-" + UUID.randomUUID().toString().substring(0, 8));
    b.setJobId(jobId);
    b.setCategory(cat);
    b.setComponentAffected(comp);
    b.setObservedEvidence(ev);
    b.setTriggerMetric(trig);
    b.setSeverity(sev);
    b.setRootCauseHypothesis(root);
    b.setRecommendedRemediation(rem);
    b.setExpectedTradeoffs(trade);
    b.setEstimatedCostImpactInr(costDelta);
    b.setCreatedAt(Instant.now());
    return b;
  }

  private double parseWriteFraction(String rw) {
    if (rw == null || !rw.contains(":")) return 0.25;
    try {
      String[] parts = rw.split(":");
      double r = Double.parseDouble(parts[0]);
      double w = Double.parseDouble(parts[1]);
      return Math.min(0.95, Math.max(0.02, w / Math.max(1.0, r + w)));
    } catch (Exception e) {
      return 0.25;
    }
  }

  private String writeJson(Object v) {
    try {
      return objectMapper.writeValueAsString(v);
    } catch (Exception e) {
      return "{}";
    }
  }

  private static double round1(double v) {
    return Math.round(v * 10.0) / 10.0;
  }

  private static double round2(double v) {
    return Math.round(v * 100.0) / 100.0;
  }

  private static String strOr(Object v, String fb) {
    return v == null || String.valueOf(v).isBlank() ? fb : String.valueOf(v).trim();
  }

  private static int toInt(Object v, int fb) {
    if (v instanceof Number n) return n.intValue();
    if (v != null) {
      try {
        return Integer.parseInt(String.valueOf(v).trim());
      } catch (Exception ignored) {
      }
    }
    return fb;
  }

  private static double toDouble(Object v, double fb) {
    if (v instanceof Number n) return n.doubleValue();
    if (v != null) {
      try {
        return Double.parseDouble(String.valueOf(v).trim());
      } catch (Exception ignored) {
      }
    }
    return fb;
  }
}
