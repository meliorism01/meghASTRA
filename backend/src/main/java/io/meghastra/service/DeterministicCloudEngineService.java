package io.meghastra.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.PricingCatalogEntity;
import io.meghastra.domain.SimulationRecordEntity;
import io.meghastra.repository.PricingCatalogRepository;
import io.meghastra.repository.SimulationRecordRepository;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Single Authoritative Deterministic Recommendation, Cost Intelligence, and 6-Mode Simulation Engine.
 * All financial totals, sizing numbers, and scaling events are computed deterministically — never by an LLM.
 */
@Service
public class DeterministicCloudEngineService {
  // Immutable ABES Demonstration Rate Card Constants (720 hours/month, 36-month amortization)
  public static final int HOURS_PER_MONTH = 720;
  public static final int IAAS_SMALL_HOURLY_INR = 4;
  public static final int IAAS_MEDIUM_HOURLY_INR = 8;
  public static final int IAAS_LARGE_HOURLY_INR = 16;
  public static final double RESERVED_DISCOUNT = 0.40;
  public static final int PAAS_HOURLY_INR = 6;
  public static final int SAAS_PER_USER_MONTHLY_INR = 150;
  public static final long ON_PREM_SERVER_UPFRONT_INR = 240_000L;
  public static final int ON_PREM_AMORTIZATION_MONTHS = 36;
  public static final int ON_PREM_MONTHLY_MAINTENANCE_INR = 3_000;
  public static final int STORAGE_PER_GB_MONTHLY_INR = 2;
  public static final int DATA_TRANSFER_PER_GB_INR = 5;

  private static final List<Integer> DEFAULT_CURVE =
      List.of(
          38, 28, 24, 22, 26, 48, 110, 230, 365, 420, 410, 385,
          350, 370, 395, 360, 310, 265, 220, 195, 175, 140, 92, 55);

  private final PricingCatalogRepository pricingRepo;
  private final SimulationRecordRepository simulationRepo;
  private final ObjectMapper objectMapper;

  public DeterministicCloudEngineService(
      PricingCatalogRepository pricingRepo,
      SimulationRecordRepository simulationRepo,
      ObjectMapper objectMapper) {
    this.pricingRepo = pricingRepo;
    this.simulationRepo = simulationRepo;
    this.objectMapper = objectMapper;
  }

  @Transactional
  public List<PricingCatalogEntity> ensureAndListPricingCatalog() {
    if (pricingRepo.count() == 0) {
      pricingRepo.saveAll(
          List.of(
              new PricingCatalogEntity("prc-abes-iaas-s", "abes-demo", "ap-south-1", "compute", "iaas.small (2 vCPU, 4 GB, 120 RPS)", "ON_DEMAND", "INR", "hour", IAAS_SMALL_HOURLY_INR, "2026-01-01", "ABES Fictional Demonstration Rate Card", true),
              new PricingCatalogEntity("prc-abes-iaas-m", "abes-demo", "ap-south-1", "compute", "iaas.medium (4 vCPU, 8 GB, 280 RPS)", "ON_DEMAND", "INR", "hour", IAAS_MEDIUM_HOURLY_INR, "2026-01-01", "ABES Fictional Demonstration Rate Card", true),
              new PricingCatalogEntity("prc-abes-iaas-l", "abes-demo", "ap-south-1", "compute", "iaas.large (8 vCPU, 16 GB, 620 RPS)", "ON_DEMAND", "INR", "hour", IAAS_LARGE_HOURLY_INR, "2026-01-01", "ABES Fictional Demonstration Rate Card", true),
              new PricingCatalogEntity("prc-abes-iaas-res", "abes-demo", "ap-south-1", "compute", "iaas.reserved (40% Commitment Discount)", "RESERVED_1YR", "INR", "discount_ratio", RESERVED_DISCOUNT, "2026-01-01", "ABES Fictional Demonstration Rate Card", true),
              new PricingCatalogEntity("prc-abes-paas", "abes-demo", "ap-south-1", "paas-runtime", "paas.unit (Managed Container/App, 140 RPS)", "MANAGED_HOURLY", "INR", "hour", PAAS_HOURLY_INR, "2026-01-01", "ABES Fictional Demonstration Rate Card", true),
              new PricingCatalogEntity("prc-abes-saas", "abes-demo", "ap-south-1", "saas-seat", "saas.enterprise-seat", "PER_USER_MONTHLY", "INR", "user-month", SAAS_PER_USER_MONTHLY_INR, "2026-01-01", "ABES Fictional Demonstration Rate Card", true),
              new PricingCatalogEntity("prc-abes-onprem-capex", "on-premise", "campus-dc", "bare-metal", "server.rack-2u (500 RPS)", "CAPEX_36M_AMORTIZED", "INR", "server-upfront", ON_PREM_SERVER_UPFRONT_INR, "2026-01-01", "ABES Fictional Demonstration Rate Card", true),
              new PricingCatalogEntity("prc-abes-onprem-opex", "on-premise", "campus-dc", "power-cooling", "datacenter.upkeep", "MONTHLY_OPEX", "INR", "server-month", ON_PREM_MONTHLY_MAINTENANCE_INR, "2026-01-01", "ABES Fictional Demonstration Rate Card", true),
              new PricingCatalogEntity("prc-abes-storage", "abes-demo", "ap-south-1", "storage", "ssd.block-and-object", "PROVISIONED_GB", "INR", "GB-month", STORAGE_PER_GB_MONTHLY_INR, "2026-01-01", "ABES Fictional Demonstration Rate Card", true),
              new PricingCatalogEntity("prc-abes-egress", "abes-demo", "ap-south-1", "network", "egress.internet-transfer", "METERED_GB", "INR", "GB", DATA_TRANSFER_PER_GB_INR, "2026-01-01", "ABES Fictional Demonstration Rate Card", true)));
    }
    return pricingRepo.findAll();
  }

  public Map<String, Object> getHowWeDecideMethodology() {
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("engineVersion", "MEGHASTRA Deterministic Decision Matrix v2.1");
    out.put("authoritativeSource", "Deterministic Rule & Rate-Card Engine (AI never computes financial totals)");
    out.put(
        "rateCardConstants",
        Map.of(
            "hoursPerMonth", HOURS_PER_MONTH,
            "iaasSmallHourlyINR", IAAS_SMALL_HOURLY_INR,
            "iaasMediumHourlyINR", IAAS_MEDIUM_HOURLY_INR,
            "iaasLargeHourlyINR", IAAS_LARGE_HOURLY_INR,
            "reservedDiscountPct", 40,
            "paasHourlyINR", PAAS_HOURLY_INR,
            "saasPerUserMonthlyINR", SAAS_PER_USER_MONTHLY_INR,
            "onPremServerUpfrontINR", ON_PREM_SERVER_UPFRONT_INR,
            "onPremAmortizationMonths", ON_PREM_AMORTIZATION_MONTHS,
            "onPremMaintenanceMonthlyINR", ON_PREM_MONTHLY_MAINTENANCE_INR));
    out.put(
        "serviceModelRules",
        List.of(
            "IaaS is selected when OS/kernel-level control, custom GPU/CUDA drivers, or custom networking daemons are required.",
            "SaaS is selected when expectedUsers <= 250, peakRps <= 80, and zero custom runtime engineering is needed.",
            "PaaS is selected for elastic web, ERP, e-commerce, and API workloads where managed runtime velocity and lower DevOps overhead outperform raw VM management."));
    out.put(
        "deploymentModelRules",
        List.of(
            "Community Cloud is recommended for Education/Academic ERP workloads with strict national data residency.",
            "Hybrid Cloud is recommended when strict data residency or regulatory PII sovereignty coexists with elastic public burst traffic.",
            "Private Cloud / On-Premise is evaluated when steady predictable utilization exceeds 36-month CapEx break-even horizon.",
            "Public Cloud is recommended for elastic multi-AZ consumer and SaaS workloads without physical hardware constraints."));
    out.put(
        "autoscalingFormula",
        "requiredInstances(h) = ceil(RPS(h) / (instanceCapacityRps * 0.70)), subject to a mandatory 1-hour VM boot provisioning delay.");
    return out;
  }

  public Map<String, Object> calculateEstimate(Map<String, Object> req) {
    String appName =
        String.valueOf(
            req.getOrDefault("applicationName", req.getOrDefault("appName", "Cloud Workload")));
    String appCategory = String.valueOf(req.getOrDefault("appCategory", "Education"));
    int expectedUsers = Math.max(1, toInt(req.get("expectedUsers"), 6500));
    int peakRps = Math.max(1, toInt(req.get("peakRps"), 420));
    int storageGB = Math.max(0, toInt(req.get("storageGB"), 800));
    int transferGB = Math.max(0, toInt(req.get("monthlyDataTransferGB"), 1200));
    boolean osControl = Boolean.TRUE.equals(req.get("osControlRequired"));
    boolean strictResidency = Boolean.TRUE.equals(req.get("strictDataResidency"));
    double slaTarget = toDouble(req.get("availabilityTargetPct"), 99.95);

    String recommendedServiceModel =
        osControl ? "IaaS" : (expectedUsers <= 250 && peakRps <= 80 ? "SaaS" : "PaaS");
    String recommendedDeploymentModel =
        strictResidency
            ? ("Education".equalsIgnoreCase(appCategory) ? "Community Cloud" : "Hybrid Cloud")
            : (slaTarget >= 99.99 ? "Public Cloud" : "Public Cloud");

    String tierName;
    String tierId;
    int hourlyRate;
    int rawCap;
    if (peakRps <= 160) {
      tierName = "IaaS Small";
      tierId = "small";
      hourlyRate = IAAS_SMALL_HOURLY_INR;
      rawCap = 120;
    } else if (peakRps <= 600) {
      tierName = "IaaS Medium";
      tierId = "medium";
      hourlyRate = IAAS_MEDIUM_HOURLY_INR;
      rawCap = 280;
    } else {
      tierName = "IaaS Large";
      tierId = "large";
      hourlyRate = IAAS_LARGE_HOURLY_INR;
      rawCap = 620;
    }

    int safeCapPerNode = Math.max(1, (int) Math.floor(rawCap * 0.70));
    int iaasUnits = Math.max(1, (int) Math.ceil((double) peakRps / safeCapPerNode));
    long storageCost = (long) storageGB * STORAGE_PER_GB_MONTHLY_INR;
    long transferCost = (long) transferGB * DATA_TRANSFER_PER_GB_INR;

    long iaasOnDemandCompute = (long) iaasUnits * hourlyRate * HOURS_PER_MONTH;
    long iaasReservedCompute = Math.round(iaasOnDemandCompute * (1.0 - RESERVED_DISCOUNT));

    int paasUnits = Math.max(1, (int) Math.ceil((double) peakRps / 140.0));
    long paasCompute = (long) paasUnits * PAAS_HOURLY_INR * HOURS_PER_MONTH;

    long saasLicensing = (long) expectedUsers * SAAS_PER_USER_MONTHLY_INR;

    int onPremServers = Math.max(1, (int) Math.ceil((double) peakRps / 500.0));
    long onPremUpfront = onPremServers * ON_PREM_SERVER_UPFRONT_INR;
    long onPremAmortized = Math.round((double) onPremUpfront / ON_PREM_AMORTIZATION_MONTHS);
    long onPremMaintenance = (long) onPremServers * ON_PREM_MONTHLY_MAINTENANCE_INR;
    long onPremInfraMonthly = onPremAmortized + onPremMaintenance;

    double monthlyRequests = Math.max(1.0, peakRps * 0.45 * 3600.0 * HOURS_PER_MONTH);

    long iaasOdTotal = iaasOnDemandCompute + storageCost + transferCost;
    long iaasResTotal = iaasReservedCompute + storageCost + transferCost;
    long paasTotal = paasCompute + storageCost + transferCost;
    long saasTotal = saasLicensing;
    long onPremTotal = onPremInfraMonthly + storageCost + transferCost;

    long recommendedTotal =
        "IaaS".equals(recommendedServiceModel)
            ? iaasResTotal
            : ("SaaS".equals(recommendedServiceModel) ? saasTotal : paasTotal);

    List<Map<String, Object>> options = new ArrayList<>();
    options.add(
        optionRow(
            "iaas-ondemand",
            "On-Demand IaaS (" + iaasUnits + "x " + tierName + ")",
            "IaaS",
            tierName,
            iaasUnits,
            iaasOdTotal,
            iaasOnDemandCompute,
            storageCost,
            transferCost,
            0L,
            0L,
            0L,
            0L,
            iaasUnits * rawCap,
            expectedUsers,
            monthlyRequests,
            false));
    options.add(
        optionRow(
            "iaas-reserved",
            "Reserved IaaS (40% Discount)",
            "IaaS",
            tierName + " Reserved",
            iaasUnits,
            iaasResTotal,
            iaasReservedCompute,
            storageCost,
            transferCost,
            0L,
            0L,
            0L,
            0L,
            iaasUnits * rawCap,
            expectedUsers,
            monthlyRequests,
            "IaaS".equals(recommendedServiceModel)));
    options.add(
        optionRow(
            "paas",
            "Managed PaaS (" + paasUnits + "x Units)",
            "PaaS",
            "Managed Runtime",
            paasUnits,
            paasTotal,
            paasCompute,
            storageCost,
            transferCost,
            0L,
            0L,
            0L,
            0L,
            paasUnits * 200,
            expectedUsers,
            monthlyRequests,
            "PaaS".equals(recommendedServiceModel)));
    options.add(
        optionRow(
            "saas",
            "Managed SaaS Subscription",
            "SaaS",
            "Per-User Seat",
            expectedUsers,
            saasTotal,
            0L,
            0L,
            0L,
            saasLicensing,
            0L,
            0L,
            0L,
            peakRps,
            expectedUsers,
            monthlyRequests,
            "SaaS".equals(recommendedServiceModel)));
    options.add(
        optionRow(
            "on-premise",
            "On-Premise Infrastructure (" + onPremServers + "x Servers)",
            "On-Premise",
            "Dedicated Rack",
            onPremServers,
            onPremTotal,
            0L,
            storageCost,
            transferCost,
            0L,
            onPremInfraMonthly,
            onPremAmortized,
            onPremMaintenance,
            onPremServers * 500,
            expectedUsers,
            monthlyRequests,
            false));

    // 48-month Break-even timeline: Cloud vs On-Premise CapEx + Monthly OpEx
    long onPremMonthlyOpEx = onPremMaintenance + storageCost + transferCost;
    Integer breakEvenMonth = null;
    List<Map<String, Object>> breakEvenTimeline = new ArrayList<>();
    for (int m = 0; m <= 48; m += 3) {
      long cloudCum = recommendedTotal * m;
      long onPremCum = onPremUpfront + (onPremMonthlyOpEx * m);
      if (breakEvenMonth == null && m > 0 && onPremCum <= cloudCum) {
        // Refine exact month
        for (int exact = Math.max(1, m - 2); exact <= m; exact++) {
          if (onPremUpfront + (onPremMonthlyOpEx * exact) <= recommendedTotal * exact) {
            breakEvenMonth = exact;
            break;
          }
        }
      }
      breakEvenTimeline.add(
          Map.of(
              "month", m,
              "cloudCumulativeINR", cloudCum,
              "onPremCumulativeINR", onPremCum,
              "deltaINR", cloudCum - onPremCum));
    }

    Map<String, Object> breakEven = new LinkedHashMap<>();
    breakEven.put("cloudMonthlyINR", recommendedTotal);
    breakEven.put("onPremUpfrontINR", onPremUpfront);
    breakEven.put("onPremMonthlyOpExINR", onPremMonthlyOpEx);
    breakEven.put("breakEvenMonth", breakEvenMonth);
    breakEven.put("serverCount", onPremServers);
    breakEven.put("timeline", breakEvenTimeline);

    long recommendedThreeYearTco =
        "On-Premise".equals(recommendedServiceModel)
            ? onPremUpfront + (onPremMonthlyOpEx * 36L)
            : recommendedTotal * 36L;
    long recommendedFiveYearTco =
        "On-Premise".equals(recommendedServiceModel)
            ? onPremUpfront + (onPremMonthlyOpEx * 60L)
            : recommendedTotal * 60L;

    long managedDbMonthly = slaTarget >= 99.95 ? 8640L : 4320L;
    long managedCacheMonthly = peakRps > 80 ? 2160L : 0L;
    long loadBalancerMonthly = 1800L;
    long managedServicesTotal = managedDbMonthly + managedCacheMonthly + loadBalancerMonthly;

    Map<String, Object> result = new LinkedHashMap<>();
    result.put("applicationName", appName);
    result.put("pricingSource", "ABES Fictional Demonstration Rate Card (720 hrs/mo)");
    result.put("recommendedServiceModel", recommendedServiceModel);
    result.put("recommendedDeploymentModel", recommendedDeploymentModel);
    result.put("recommendedTier", tierId);
    result.put("estimatedMonthlyCostINR", recommendedTotal);
    result.put("annualEstimatedCostINR", recommendedTotal * 12L);
    result.put("threeYearTcoINR", recommendedThreeYearTco);
    result.put("fiveYearTcoINR", recommendedFiveYearTco);
    result.put("onPremiseUpfrontINR", onPremUpfront);
    result.put("onPremiseMonthlyAmortizationINR", onPremAmortized);
    result.put("onPremiseMonthlyMaintenanceINR", onPremMaintenance);
    result.put("onPremiseThreeYearTcoINR", onPremUpfront + (onPremMonthlyOpEx * 36L));
    result.put("onPremiseFiveYearTcoINR", onPremUpfront + (onPremMonthlyOpEx * 60L));
    result.put(
        "managedServicesBreakdown",
        Map.of(
            "managedDbMonthlyINR", managedDbMonthly,
            "managedCacheMonthlyINR", managedCacheMonthly,
            "loadBalancerMonthlyINR", loadBalancerMonthly,
            "totalManagedServicesMonthlyINR", managedServicesTotal));
    result.put("costPerUserINR", Math.round((recommendedTotal * 100.0) / Math.max(1, expectedUsers)) / 100.0);
    result.put("costPerRequestINR", recommendedTotal / monthlyRequests);
    result.put("costPerMillionRequestsINR", Math.round((recommendedTotal * 1_000_000.0) / monthlyRequests * 100.0) / 100.0);
    result.put("options", options);
    result.put("breakEven", breakEven);
    result.put("eightModelComparison", buildEightModelMatrix(iaasResTotal, paasTotal, saasTotal, onPremTotal, osControl, strictResidency, appCategory, recommendedServiceModel, recommendedDeploymentModel));
    return result;
  }

  public Map<String, Object> evaluateRecommendations(Map<String, Object> req) {
    Map<String, Object> cost = calculateEstimate(req);
    boolean osControl = Boolean.TRUE.equals(req.get("osControlRequired"));
    boolean strictResidency = Boolean.TRUE.equals(req.get("strictDataResidency"));
    int expectedUsers = Math.max(1, toInt(req.get("expectedUsers"), 6500));
    int peakRps = Math.max(1, toInt(req.get("peakRps"), 420));
    double sla = toDouble(req.get("availabilityTargetPct"), 99.95);

    String svc = String.valueOf(cost.get("recommendedServiceModel"));
    String dep = String.valueOf(cost.get("recommendedDeploymentModel"));
    long recCost = ((Number) cost.get("estimatedMonthlyCostINR")).longValue();

    List<String> reasons = new ArrayList<>();
    if (osControl) {
      reasons.add("OS-level kernel/driver control requirement mandates IaaS virtual machines over opinionated PaaS runtimes.");
    } else if ("SaaS".equals(svc)) {
      reasons.add("Compact user footprint (" + expectedUsers + " seats) makes turnkey SaaS cheaper than operating dedicated cloud clusters.");
    } else {
      reasons.add("Managed PaaS eliminates OS patching overhead while scaling elastically to " + peakRps + " peak RPS.");
    }
    if (strictResidency) {
      reasons.add("Strict data residency compliance is satisfied by anchoring stateful PostgreSQL storage in ap-south-1 (" + dep + ").");
    }
    reasons.add("Multi-AZ deployment satisfies the " + sla + "% availability target without ₹" + cost.get("onPremiseUpfrontINR") + " upfront hardware CapEx.");

    List<String> advantages =
        List.of(
            "Zero upfront hardware CapEx compared to ₹" + cost.get("onPremiseUpfrontINR") + " on-premise servers.",
            "Automated horizontal scaling across diurnal traffic peaks with 70% target utilization headroom.",
            "Managed TLS 1.3, WAF perimeter, and automated PITR database backups.");
    List<String> disadvantages =
        List.of(
            "1-hour VM cold-boot provisioning lag requires scheduled pre-warming before sharp morning surges.",
            "Metered internet data transfer (₹5/GB) requires CDN caching to control egress bills.");

    @SuppressWarnings("unchecked")
    List<Map<String, Object>> opts = (List<Map<String, Object>>) cost.get("options");
    List<Map<String, Object>> alternatives = new ArrayList<>();
    for (Map<String, Object> o : opts) {
      if (!Boolean.TRUE.equals(o.get("recommended"))) {
        long altMonthly = ((Number) o.get("monthlyCostINR")).longValue();
        alternatives.add(
            Map.of(
                "alternative", String.valueOf(o.get("name")),
                "monthlyCostINR", altMonthly,
                "costDeltaINR", altMonthly - recCost,
                "reasonRejected",
                    altMonthly > recCost
                        ? "Costs ₹" + (altMonthly - recCost) + "/mo more than recommended " + svc + " topology."
                        : "Lacks required elasticity or OS/runtime compatibility for " + peakRps + " RPS."));
      }
    }

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("recommendedServiceModel", svc);
    out.put("recommendedDeploymentModel", dep);
    out.put("recommendedTier", cost.get("recommendedTier"));
    out.put("estimatedMonthlyCostINR", recCost);
    out.put("confidencePct", osControl || strictResidency ? 94 : 91);
    out.put("reasons", reasons);
    out.put("advantages", advantages);
    out.put("disadvantages", disadvantages);
    out.put("alternatives", alternatives);
    out.put("eightModelComparison", cost.get("eightModelComparison"));
    return out;
  }

  @Transactional
  public Map<String, Object> runSimulation(
      String rawType, Map<String, Object> params, String organizationId, String projectId, String actorEmail) {
    return runAuditLinkedSimulation(null, rawType, params, organizationId, projectId, actorEmail);
  }

  @Transactional
  public Map<String, Object> runAuditLinkedSimulation(
      String auditId,
      String rawType,
      Map<String, Object> params,
      String organizationId,
      String projectId,
      String actorEmail) {
    String type = rawType == null ? "autoscaling" : rawType.trim().toLowerCase(Locale.ROOT);
    Map<String, Object> envelope =
        switch (type) {
          case "workload" -> simulateWorkload(params);
          case "autoscaling" -> simulateAutoscaling(params);
          case "performance" -> simulatePerformance(params);
          case "failure" -> simulateFailure(params);
          case "capacity" -> simulateCapacityPlanning(params);
          case "compare" -> simulateScenarioComparison(params);
          default ->
              throw new ResponseStatusException(
                  HttpStatus.BAD_REQUEST,
                  "Unsupported simulation type: " + type + ". Expected workload, autoscaling, performance, failure, capacity, or compare.");
        };

    int breaches = toInt(envelope.get("slaBreachCount"), 0);
    long estInr = toLong(envelope.get("estimatedMonthlyINR"), 0L);

    SimulationRecordEntity record =
        new SimulationRecordEntity(
            "sim-" + UUID.randomUUID().toString().substring(0, 8),
            organizationId,
            projectId,
            type.toUpperCase(Locale.ROOT),
            writeJson(envelope.getOrDefault("inputs", params)),
            writeJson(envelope.getOrDefault("assumptions", Map.of())),
            writeJson(envelope.getOrDefault("results", Map.of())),
            breaches,
            estInr,
            actorEmail != null ? actorEmail : "anonymous-calculator");
    record.setAuditId(auditId);
    simulationRepo.save(record);

    envelope.put("simulationId", record.getId());
    if (auditId != null) {
      envelope.put("auditId", auditId);
    }
    envelope.put("executedAt", record.getCreatedAt().toString());
    return envelope;
  }

  // --- 6 Deterministic Simulators ---

  private Map<String, Object> simulateWorkload(Map<String, Object> params) {
    List<Integer> curve = extractCurve(params);
    int peakRps = curve.stream().mapToInt(Integer::intValue).max().orElse(420);
    double avgRps = curve.stream().mapToInt(Integer::intValue).average().orElse(210.0);
    int concurrentUsers = toInt(params.get("concurrentUsers"), Math.max(50, peakRps * 2));
    double burstMultiplier = Math.max(0.5, toDouble(params.get("burstMultiplier"), 1.0));

    List<Map<String, Object>> hourly = new ArrayList<>();
    long totalDailyRequests = 0L;
    for (int h = 0; h < 24; h++) {
      int rps = Math.max(1, (int) Math.round(curve.get(h) * burstMultiplier));
      totalDailyRequests += rps * 3600L;
      int estCpuCores = Math.max(2, (int) Math.ceil(rps / 85.0));
      int estRamGb = estCpuCores * 2;
      double bandwidthMbps = Math.round((rps * 42.0 * 8.0 / 1000.0) * 10.0) / 10.0;
      hourly.add(
          Map.of(
              "hour", h,
              "label", String.format("%02d:00", h),
              "rps", rps,
              "activeSessions", (int) Math.round(concurrentUsers * (rps / (double) Math.max(1, peakRps))),
              "requiredVcpu", estCpuCores,
              "requiredMemoryGB", estRamGb,
              "networkMbps", bandwidthMbps));
    }

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("simulationType", "WORKLOAD");
    out.put("provenance", "SIMULATED_THEORETICAL_ESTIMATE");
    out.put("inputs", Map.of("concurrentUsers", concurrentUsers, "burstMultiplier", burstMultiplier));
    out.put(
        "assumptions",
        Map.of(
            "avgPayloadKb", 42,
            "vcpuPer85Rps", 1,
            "telemetryDisclaimer", "Theoretical diurnal envelope modeled from configured 24h RPS curve; not live telemetry."));
    out.put(
        "results",
        Map.of(
            "peakRps", (int) Math.round(peakRps * burstMultiplier),
            "averageRps", Math.round(avgRps * burstMultiplier * 10.0) / 10.0,
            "peakToAverageRatio", Math.round((peakRps / Math.max(1.0, avgRps)) * 100.0) / 100.0,
            "totalDailyRequests", totalDailyRequests,
            "hourlyProfile", hourly));
    out.put("slaBreachCount", 0);
    out.put("estimatedMonthlyINR", ((Number) calculateEstimate(params).get("estimatedMonthlyCostINR")).longValue());
    out.put(
        "recommendations",
        List.of(
            "Enable CDN edge caching to absorb static payload bandwidth during peak diurnal hours.",
            "Size connection-pool limits for peak concurrent sessions (" + concurrentUsers + ")."));
    return out;
  }

  private Map<String, Object> simulateAutoscaling(Map<String, Object> params) {
    List<Integer> curve = extractCurve(params);
    String tier = String.valueOf(params.getOrDefault("instanceTier", "medium")).toLowerCase(Locale.ROOT);
    int instanceCap = "small".equals(tier) ? 120 : ("large".equals(tier) ? 620 : 280);
    int hourlyRate =
        "small".equals(tier)
            ? IAAS_SMALL_HOURLY_INR
            : ("large".equals(tier) ? IAAS_LARGE_HOURLY_INR : IAAS_MEDIUM_HOURLY_INR);

    int minInstances = Math.max(1, toInt(params.get("minInstances"), 1));
    int maxInstances = Math.max(minInstances, toInt(params.get("maxInstances"), 10));
    int targetUtilPct = Math.min(95, Math.max(30, toInt(params.get("targetUtilizationPct"), 70)));
    int scaleUpDelayHours = Math.max(0, Math.min(6, toInt(params.get("scaleUpDelayHours"), 1)));
    boolean predictivePrewarm = Boolean.TRUE.equals(params.get("predictivePrewarm"));

    double safeCapPerInstance = Math.max(1.0, instanceCap * (targetUtilPct / 100.0));
    int peakRequired =
        curve.stream()
            .mapToInt(rps -> Math.min(maxInstances, Math.max(minInstances, (int) Math.ceil(rps / safeCapPerInstance))))
            .max()
            .orElse(minInstances);

    int[] scheduledArrivals = new int[32];
    int active = Math.max(minInstances, (int) Math.ceil(curve.get(0) / safeCapPerInstance));
    int pending = 0;

    int slaBreachHours = 0;
    int totalUnderprovisionedRps = 0;
    int overprovisionedInstanceHours = 0;
    int scaleUpEvents = 0;
    int scaleDownEvents = 0;
    long dailyDynamicCost = 0L;
    long dailyFixedCost = (long) peakRequired * hourlyRate * 24L;

    List<Map<String, Object>> steps = new ArrayList<>();
    for (int h = 0; h < 24; h++) {
      String scaleEvent = "steady";
      if (scheduledArrivals[h] > 0) {
        active = Math.min(maxInstances, active + scheduledArrivals[h]);
        pending = Math.max(0, pending - scheduledArrivals[h]);
        scaleEvent = "scale-up-ready";
      }

      int rps = curve.get(h);
      int lookaheadRps =
          predictivePrewarm && h + scaleUpDelayHours < 24
              ? Math.max(rps, curve.get(h + scaleUpDelayHours))
              : rps;
      int requiredNow =
          Math.min(maxInstances, Math.max(minInstances, (int) Math.ceil(rps / safeCapPerInstance)));
      int targetDesired =
          Math.min(maxInstances, Math.max(minInstances, (int) Math.ceil(lookaheadRps / safeCapPerInstance)));

      if (targetDesired > active + pending) {
        int delta = targetDesired - (active + pending);
        if (scaleUpDelayHours == 0) {
          active = Math.min(maxInstances, active + delta);
          scaleEvent = "scale-up-ready";
        } else {
          scheduledArrivals[h + scaleUpDelayHours] += delta;
          pending += delta;
          scaleEvent = "scale-up-requested";
        }
        scaleUpEvents++;
      } else if (targetDesired < active && pending == 0) {
        active = Math.max(minInstances, targetDesired);
        scaleEvent = "scale-down";
        scaleDownEvents++;
      }

      int rawCapAvailable = active * instanceCap;
      int safeCapAvailable = (int) Math.round(active * safeCapPerInstance);
      int utilPct = Math.min(200, (int) Math.round((rps * 100.0) / Math.max(1, rawCapAvailable)));
      int underRps = Math.max(0, rps - rawCapAvailable);
      int overInstances = Math.max(0, active - requiredNow);
      boolean breach = rps > rawCapAvailable;

      if (breach) slaBreachHours++;
      totalUnderprovisionedRps += underRps;
      overprovisionedInstanceHours += overInstances;

      long hrDyn = (long) active * hourlyRate;
      long hrFix = (long) peakRequired * hourlyRate;
      dailyDynamicCost += hrDyn;

      Map<String, Object> step = new LinkedHashMap<>();
      step.put("hour", h);
      step.put("label", String.format("%02d:00", h));
      step.put("trafficRps", rps);
      step.put("requiredInstances", requiredNow);
      step.put("activeInstances", active);
      step.put("pendingInstances", pending);
      step.put("availableRawCapacityRps", rawCapAvailable);
      step.put("targetSafeCapacityRps", safeCapAvailable);
      step.put("utilizationPct", utilPct);
      step.put("underprovisionedRps", underRps);
      step.put("overprovisionedInstances", overInstances);
      step.put("slaBreach", breach);
      step.put("scaleEvent", scaleEvent);
      step.put("hourlyDynamicCostINR", hrDyn);
      step.put("hourlyFixedCostINR", hrFix);
      steps.add(step);
    }

    long monthlyDynamic = dailyDynamicCost * 30L;
    long monthlyFixed = dailyFixedCost * 30L;
    long monthlySavings = Math.max(0L, monthlyFixed - monthlyDynamic);
    double savingsPct =
        monthlyFixed > 0 ? Math.round((monthlySavings * 1000.0) / monthlyFixed) / 10.0 : 0.0;

    Map<String, Object> summary = new LinkedHashMap<>();
    summary.put("steps", steps);
    summary.put("instanceTier", tier);
    summary.put("instanceCapacityRps", instanceCap);
    summary.put("hourlyUnitRateINR", hourlyRate);
    summary.put("fixedPeakInstances", peakRequired);
    summary.put("dailyDynamicCostINR", dailyDynamicCost);
    summary.put("dailyFixedCostINR", dailyFixedCost);
    summary.put("monthlyDynamicCostINR", monthlyDynamic);
    summary.put("monthlyFixedCostINR", monthlyFixed);
    summary.put("monthlySavingsINR", monthlySavings);
    summary.put("savingsPct", savingsPct);
    summary.put("slaBreachHours", slaBreachHours);
    summary.put("totalUnderprovisionedRpsHours", totalUnderprovisionedRps);
    summary.put("overprovisionedInstanceHours", overprovisionedInstanceHours);
    summary.put("scaleUpEvents", scaleUpEvents);
    summary.put("scaleDownEvents", scaleDownEvents);

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("simulationType", "AUTOSCALING");
    out.put("provenance", "SIMULATED_THEORETICAL_ESTIMATE");
    out.put(
        "inputs",
        Map.of(
            "instanceTier", tier,
            "minInstances", minInstances,
            "maxInstances", maxInstances,
            "targetUtilizationPct", targetUtilPct,
            "scaleUpDelayHours", scaleUpDelayHours,
            "predictivePrewarm", predictivePrewarm));
    out.put(
        "assumptions",
        Map.of(
            "formula", "ceil(RPS / (instanceCapacity * targetUtilization))",
            "vmBootProvisioningDelayHours", scaleUpDelayHours,
            "billingCycleHours", HOURS_PER_MONTH));
    out.put("results", summary);
    out.put("slaBreachCount", slaBreachHours);
    out.put("estimatedMonthlyINR", monthlyDynamic);
    out.put(
        "recommendations",
        slaBreachHours > 0
            ? List.of(
                "Detected " + slaBreachHours + " SLA breach hour(s) caused by the " + scaleUpDelayHours + "-hour VM boot delay.",
                "Enable predictive pre-warming (+1 instance 60m prior to ramp) or raise minInstances to absorb sudden spikes.")
            : List.of(
                "Zero SLA breaches detected; dynamic autoscaling saves ₹" + monthlySavings + "/mo (" + savingsPct + "%) vs fixed peak sizing."));
    return out;
  }

  private Map<String, Object> simulatePerformance(Map<String, Object> params) {
    int rps = Math.max(1, toInt(params.get("peakRps"), 420));
    int replicas = Math.max(1, toInt(params.get("replicas"), 3));
    String tier = String.valueOf(params.getOrDefault("instanceTier", "medium")).toLowerCase(Locale.ROOT);
    boolean cacheEnabled = params.get("cacheEnabled") == null || Boolean.TRUE.equals(params.get("cacheEnabled"));
    int dbMaxConnections = Math.max(50, toInt(params.get("dbMaxConnections"), 400));

    int perNodeCap = "small".equals(tier) ? 120 : ("large".equals(tier) ? 620 : 280);
    int totalComputeCap = replicas * perNodeCap;
    double computeUtil = Math.min(100.0, Math.round((rps * 1000.0) / Math.max(1, totalComputeCap)) / 10.0);
    double memUtil = Math.min(98.0, Math.round((34.0 + computeUtil * 0.52) * 10.0) / 10.0);
    double dbHitRatio = cacheEnabled ? 0.28 : 0.85;
    double dbLoadPct = Math.min(100.0, Math.round(((rps * dbHitRatio) / Math.max(1.0, dbMaxConnections * 1.4)) * 1000.0) / 10.0);

    // M/M/c queuing latency approximation (strictly labeled as theoretical estimate)
    double rho = Math.min(0.97, rps / Math.max(1.0, (double) totalComputeCap));
    int baseMs = cacheEnabled ? 28 : 54;
    int p50Ms = (int) Math.round(baseMs + (18.0 * rho / (1.0 - rho * 0.65)));
    int p95Ms = (int) Math.round(p50Ms * (1.65 + (dbLoadPct > 80 ? 0.75 : 0.15)));
    int p99Ms = (int) Math.round(p95Ms * 1.48);
    String bottleneck =
        computeUtil >= 85
            ? "Compute Tier Saturation"
            : (dbLoadPct >= 80 ? "Primary PostgreSQL IOPS / Connection Pool" : "Balanced (No Saturation)");

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("simulationType", "PERFORMANCE");
    out.put("provenance", "SIMULATED_THEORETICAL_ESTIMATE");
    out.put(
        "inputs",
        Map.of("peakRps", rps, "replicas", replicas, "instanceTier", tier, "cacheEnabled", cacheEnabled));
    out.put(
        "assumptions",
        Map.of(
            "queuingModel", "M/M/c analytical latency approximation",
            "redisCacheOffloadPct", cacheEnabled ? 72 : 0,
            "disclaimer", "Estimated theoretical response times — NOT measured live production latency."));
    out.put(
        "results",
        Map.of(
            "maxThroughputRps", totalComputeCap,
            "cpuUtilizationPct", computeUtil,
            "memoryUtilizationPct", memUtil,
            "databaseLoadPct", dbLoadPct,
            "estimatedP50LatencyMs", p50Ms,
            "estimatedP95LatencyMs", p95Ms,
            "estimatedP99LatencyMs", p99Ms,
            "primaryBottleneck", bottleneck));
    out.put("slaBreachCount", p95Ms > toInt(params.get("maxLatencyMs"), 180) ? 1 : 0);
    out.put("estimatedMonthlyINR", (long) replicas * ("small".equals(tier) ? 4 : ("large".equals(tier) ? 16 : 8)) * HOURS_PER_MONTH);
    out.put(
        "recommendations",
        List.of(
            !cacheEnabled
                ? "Enable Redis query cache to offload ~72% of read queries from primary PostgreSQL."
                : "Redis cache active; keep connection pooler (PgBouncer) enabled above 350 RPS.",
            computeUtil > 75
                ? "Add +1 compute replica or upgrade tier to maintain p95 latency under target."
                : "Compute headroom is healthy at " + computeUtil + "% utilization."));
    return out;
  }

  private Map<String, Object> simulateFailure(Map<String, Object> params) {
    String scenario =
        String.valueOf(params.getOrDefault("faultType", "compute-node-crash")).toLowerCase(Locale.ROOT);
    boolean multiAz = params.get("multiAz") == null || Boolean.TRUE.equals(params.get("multiAz"));
    int replicas = Math.max(1, toInt(params.get("replicas"), 3));

    String impactSummary;
    List<String> affectedServices;
    double degradedAvailability;
    int capacityLossPct;
    int estimatedRtoMinutes;
    List<String> recoveryActions;

    switch (scenario) {
      case "db-overload", "database-overload" -> {
        impactSummary = "Connection pool exhaustion causes HTTP 503 timeouts on write-heavy transactions.";
        affectedServices = List.of("PostgreSQL Primary", "Checkout / Exam Submission API", "Auth Token Store");
        degradedAvailability = multiAz ? 98.4 : 94.0;
        capacityLossPct = 55;
        estimatedRtoMinutes = multiAz ? 4 : 25;
        recoveryActions =
            List.of(
                "Enable PgBouncer transaction pooling and shed non-critical analytics queries.",
                "Promote Multi-AZ standby replica if primary WAL lock persists > 120s.");
      }
      case "az-outage", "regional-disruption" -> {
        impactSummary =
            multiAz
                ? "Single Availability Zone loss absorbed by cross-AZ ALB & standby DB promotion."
                : "Single-AZ deployment suffers complete outage until manual snapshot restore in secondary AZ.";
        affectedServices = List.of("AZ-1 Compute Nodes", "Subnet NAT Gateway", "Primary DB Instance");
        degradedAvailability = multiAz ? 99.91 : 0.0;
        capacityLossPct = multiAz ? 35 : 100;
        estimatedRtoMinutes = multiAz ? 2 : 95;
        recoveryActions =
            List.of(
                "Enable Multi-AZ across compute ASG and PostgreSQL synchronous standby.",
                "Configure Route53 health-checked failover routing.");
      }
      case "traffic-spike", "sudden-traffic-spike" -> {
        impactSummary = "300% flash crowd exceeds active warm capacity during the 1-hour VM boot window.";
        affectedServices = List.of("Ingress ALB", "App Runtime Cluster", "Redis Session Cache");
        degradedAvailability = 96.8;
        capacityLossPct = 42;
        estimatedRtoMinutes = 60;
        recoveryActions =
            List.of(
                "Configure scheduled pre-warm policy 1 hour before announced events.",
                "Enable WAF token-bucket rate limiting and static queue waiting room.");
      }
      default -> {
        impactSummary =
            replicas > 1
                ? "Single VM termination isolated by ALB health checks within 15 seconds."
                : "Single-instance compute crash causes total service downtime until reboot.";
        affectedServices = List.of("App Compute Node #1", "In-Flight HTTP Requests");
        degradedAvailability = replicas > 1 ? 99.95 : 88.0;
        capacityLossPct = Math.round(100.0f / replicas);
        estimatedRtoMinutes = replicas > 1 ? 1 : 12;
        recoveryActions =
            List.of(
                "Maintain minimum >= 2 compute replicas behind L7 health-checked load balancer.",
                "Externalize user session state to Redis so node replacement is stateless.");
      }
    }

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("simulationType", "FAILURE");
    out.put("provenance", "SIMULATED_THEORETICAL_ESTIMATE");
    out.put("inputs", Map.of("faultType", scenario, "multiAz", multiAz, "replicas", replicas));
    out.put("assumptions", Map.of("albHealthCheckIntervalSec", 15, "vmColdBootMinutes", 60));
    out.put(
        "results",
        Map.of(
            "faultType", scenario,
            "expectedImpact", impactSummary,
            "affectedServices", affectedServices,
            "degradedAvailabilityPct", degradedAvailability,
            "capacityLossPct", capacityLossPct,
            "estimatedRtoMinutes", estimatedRtoMinutes));
    out.put("slaBreachCount", degradedAvailability < 99.9 ? 1 : 0);
    out.put("estimatedMonthlyINR", 0L);
    out.put("recommendations", recoveryActions);
    return out;
  }

  private Map<String, Object> simulateCapacityPlanning(Map<String, Object> params) {
    int baseUsers = Math.max(100, toInt(params.get("expectedUsers"), 6500));
    int baseRps = Math.max(10, toInt(params.get("peakRps"), 420));
    int baseStorage = Math.max(20, toInt(params.get("storageGB"), 800));
    int maxInstances = Math.max(2, toInt(params.get("maxInstances"), 8));
    long monthlyBudget = Math.max(5000L, toLong(params.get("monthlyBudgetINR"), 45000L));
    int horizonMonths = Math.min(36, Math.max(6, toInt(params.get("horizonMonths"), 12)));
    double growthPct = Math.max(1.0, Math.min(40.0, toDouble(params.get("monthlyGrowthPct"), 8.0)));

    Integer saturationMonth = null;
    Integer budgetBreachMonth = null;
    long cumulativeReservedSavings = 0L;
    List<Map<String, Object>> points = new ArrayList<>();

    for (int m = 1; m <= horizonMonths; m++) {
      double factor = Math.pow(1.0 + (growthPct / 100.0), m - 1);
      int projUsers = (int) Math.round(baseUsers * factor);
      int projRps = (int) Math.round(baseRps * factor);
      int projStorage = (int) Math.round(baseStorage * (1.0 + (growthPct * 0.65 / 100.0) * (m - 1)));
      int reqInstances = Math.max(1, (int) Math.ceil(projRps / (280.0 * 0.70)));

      long onDemandInr =
          (long) reqInstances * IAAS_MEDIUM_HOURLY_INR * HOURS_PER_MONTH
              + (long) projStorage * STORAGE_PER_GB_MONTHLY_INR;
      long reservedHybridInr =
          Math.round(reqInstances * IAAS_MEDIUM_HOURLY_INR * HOURS_PER_MONTH * (1.0 - RESERVED_DISCOUNT))
              + (long) projStorage * STORAGE_PER_GB_MONTHLY_INR;

      cumulativeReservedSavings += (onDemandInr - reservedHybridInr);
      boolean exceedsMax = reqInstances > maxInstances;
      boolean exceedsBudget = reservedHybridInr > monthlyBudget;
      if (exceedsMax && saturationMonth == null) saturationMonth = m;
      if (exceedsBudget && budgetBreachMonth == null) budgetBreachMonth = m;

      Map<String, Object> pt = new LinkedHashMap<>();
      pt.put("month", m);
      pt.put("label", "M" + m);
      pt.put("projectedUsers", projUsers);
      pt.put("projectedPeakRps", projRps);
      pt.put("projectedStorageGB", projStorage);
      pt.put("requiredInstances", reqInstances);
      pt.put("onDemandMonthlyINR", onDemandInr);
      pt.put("reservedHybridMonthlyINR", reservedHybridInr);
      pt.put("exceedsCurrentMaxInstances", exceedsMax);
      pt.put("exceedsBudget", exceedsBudget);
      points.add(pt);
    }

    Map<String, Object> last = points.get(points.size() - 1);
    Map<String, Object> summary = new LinkedHashMap<>();
    summary.put("horizonMonths", horizonMonths);
    summary.put("monthlyGrowthPct", growthPct);
    summary.put("saturationMonth", saturationMonth);
    summary.put("budgetBreachMonth", budgetBreachMonth);
    summary.put("finalMonthUsers", last.get("projectedUsers"));
    summary.put("finalMonthPeakRps", last.get("projectedPeakRps"));
    summary.put("finalMonthInstances", last.get("requiredInstances"));
    summary.put("cumulativeReservedSavingsINR", cumulativeReservedSavings);
    summary.put("points", points);

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("simulationType", "CAPACITY_PLANNING");
    out.put("provenance", "SIMULATED_THEORETICAL_ESTIMATE");
    out.put("inputs", Map.of("horizonMonths", horizonMonths, "monthlyGrowthPct", growthPct, "maxInstances", maxInstances));
    out.put("assumptions", Map.of("nodeSafeCapacityRps", 196, "reservedCommitmentDiscountPct", 40));
    out.put("results", summary);
    out.put("slaBreachCount", saturationMonth != null ? 1 : 0);
    out.put("estimatedMonthlyINR", ((Number) last.get("reservedHybridMonthlyINR")).longValue());
    out.put(
        "recommendations",
        List.of(
            saturationMonth != null
                ? "Cluster maxInstances (" + maxInstances + ") saturates in Month " + saturationMonth + "; raise ASG ceiling or upgrade to Large tier."
                : "Current ASG maxInstances ceiling accommodates full " + horizonMonths + "-month growth horizon.",
            "Committing baseline capacity to 1-Year Reserved saves ₹" + cumulativeReservedSavings + " cumulatively."));
    return out;
  }

  @SuppressWarnings("unchecked")
  private Map<String, Object> simulateScenarioComparison(Map<String, Object> params) {
    Map<String, Object> scA =
        params.get("scenarioA") instanceof Map<?, ?> m ? (Map<String, Object>) m : params;
    Map<String, Object> scB =
        params.get("scenarioB") instanceof Map<?, ?> m
            ? (Map<String, Object>) m
            : Map.of("expectedUsers", 12000, "peakRps", 720, "storageGB", 1200, "monthlyDataTransferGB", 2000, "osControlRequired", true);

    Map<String, Object> estA = calculateEstimate(scA);
    Map<String, Object> estB = calculateEstimate(scB);
    Map<String, Object> autoA = simulateAutoscaling(scA);
    Map<String, Object> autoB = simulateAutoscaling(scB);

    long costA = ((Number) estA.get("estimatedMonthlyCostINR")).longValue();
    long costB = ((Number) estB.get("estimatedMonthlyCostINR")).longValue();
    int breachA = toInt(autoA.get("slaBreachCount"), 0);
    int breachB = toInt(autoB.get("slaBreachCount"), 0);

    String recommendedWinner =
        (breachA < breachB)
            ? "Scenario A"
            : (breachB < breachA ? "Scenario B" : (costA <= costB ? "Scenario A" : "Scenario B"));

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("simulationType", "SCENARIO_COMPARISON");
    out.put("provenance", "SIMULATED_THEORETICAL_ESTIMATE");
    out.put("inputs", Map.of("scenarioA", scA, "scenarioB", scB));
    out.put("assumptions", Map.of("comparisonBasis", "ABES Rate Card + 24h Autoscaling SLA Evaluation"));
    out.put(
        "results",
        Map.of(
            "scenarioA", Map.of("estimate", estA, "autoscaling", autoA.get("results")),
            "scenarioB", Map.of("estimate", estB, "autoscaling", autoB.get("results")),
            "monthlyCostDeltaINR", costB - costA,
            "slaBreachDelta", breachB - breachA,
            "recommendedScenario", recommendedWinner));
    out.put("slaBreachCount", Math.min(breachA, breachB));
    out.put("estimatedMonthlyINR", Math.min(costA, costB));
    out.put(
        "recommendations",
        List.of(
            recommendedWinner + " offers the optimal balance of SLA compliance and deterministic monthly TCO."));
    return out;
  }

  private List<Map<String, Object>> buildEightModelMatrix(
      long iaasRes,
      long paas,
      long saas,
      long onPrem,
      boolean osControl,
      boolean strictResidency,
      String category,
      String recSvc,
      String recDep) {
    boolean isEdu = "Education".equalsIgnoreCase(category);
    return List.of(
        eightRow("iaas", "Infrastructure as a Service (IaaS)", "Service Model", iaasRes, osControl ? 95 : 78, "Full OS & Kernel", "High Elastic", "Custom runtimes, GPU nodes & strict OS tuning", "40% Reserved commitment balances full VM control with predictable spend.", "IaaS".equals(recSvc)),
        eightRow("paas", "Platform as a Service (PaaS)", "Service Model", paas, !osControl && !"SaaS".equals(recSvc) ? 94 : 74, "Managed Runtime", "High Elastic", "Web apps, ERPs, APIs & agile engineering teams", "Managed container/runtime units eliminate OS patching overhead.", "PaaS".equals(recSvc)),
        eightRow("saas", "Software as a Service (SaaS)", "Service Model", saas, "SaaS".equals(recSvc) ? 92 : 42, "Vendor Managed", "Per-Seat", "Small teams (<250 users) needing turnkey tools", "₹150/user/mo seat licensing scales linearly and becomes costly at high user counts.", "SaaS".equals(recSvc)),
        eightRow("public-cloud", "Public Cloud", "Deployment Model", paas, !strictResidency ? 93 : 72, "Managed Runtime", "High Elastic", "Global elastic SaaS, e-commerce & startups", "Zero CapEx with instant multi-AZ elasticity.", "Public Cloud".equals(recDep)),
        eightRow("private-cloud", "Private Cloud", "Deployment Model", Math.round(iaasRes * 1.25), strictResidency ? 82 : 60, "Full OS & Kernel", "Moderate Elastic", "Regulated banking, defense & isolated VPCs", "Single-tenant isolation with higher baseline cluster overhead.", "Private Cloud".equals(recDep)),
        eightRow("hybrid-cloud", "Hybrid Cloud", "Deployment Model", Math.round((paas + iaasRes) / 2.0), "Hybrid Cloud".equals(recDep) ? 94 : 79, "Full OS & Kernel", "High Elastic", "Sovereign DB residency + elastic public edge burst", "Keeps regulated PII in sovereign zone while bursting stateless web tiers.", "Hybrid Cloud".equals(recDep)),
        eightRow("community-cloud", "Community Cloud", "Deployment Model", paas, isEdu && strictResidency ? 95 : 64, "Managed Runtime", "Moderate Elastic", "Universities, academic ERPs & research consortia", "Shared compliance governance across academic institutions.", "Community Cloud".equals(recDep)),
        eightRow("on-premise", "On-Premise Infrastructure", "Deployment Model", onPrem, 55, "Dedicated Hardware", "Fixed Hardware", "36+ month steady-state workloads with datacenter staff", "Requires ₹2,40,000/server upfront CapEx + ₹3,000/mo power & maintenance.", false));
  }

  private Map<String, Object> eightRow(
      String id,
      String name,
      String axis,
      long cost,
      int score,
      String control,
      String elasticity,
      String bestFor,
      String rationale,
      boolean rec) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", id);
    m.put("name", name);
    m.put("axis", axis);
    m.put("estimatedMonthlyINR", cost);
    m.put("annualCostINR", cost * 12L);
    m.put("threeYearTcoINR", cost * 36L);
    m.put("fiveYearTcoINR", cost * 60L);
    m.put("suitabilityScore", score);
    m.put("controlLevel", control);
    m.put("elasticity", elasticity);
    m.put("bestFor", bestFor);
    m.put("rationale", rationale);
    m.put("recommended", rec);
    return m;
  }

  private Map<String, Object> optionRow(
      String id,
      String name,
      String serviceModel,
      String tierLabel,
      int unitCount,
      long total,
      long compute,
      long storage,
      long transfer,
      long licensing,
      long infraAmort,
      long amortOnly,
      long maintOnly,
      int capRps,
      int users,
      double monthlyRequests,
      boolean recommended) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", id);
    m.put("name", name);
    m.put("label", name);
    m.put("serviceModel", serviceModel);
    m.put("tierLabel", tierLabel);
    m.put("unitCount", unitCount);
    m.put("monthlyCostINR", total);
    m.put("totalMonthlyINR", total);
    m.put("annualCostINR", total * 12L);
    boolean isOnPrem = "on-premise".equals(id);
    long threeYr = isOnPrem ? (amortOnly * 36L) + (maintOnly + storage + transfer) * 36L : total * 36L;
    long fiveYr = isOnPrem ? (amortOnly * 36L) + (maintOnly + storage + transfer) * 60L : total * 60L;
    m.put("threeYearTcoINR", threeYr);
    m.put("fiveYearTcoINR", fiveYr);
    m.put("computeCostINR", compute);
    m.put("computeMonthlyINR", compute);
    m.put("storageCostINR", storage);
    m.put("storageMonthlyINR", storage);
    m.put("transferCostINR", transfer);
    m.put("dataTransferMonthlyINR", transfer);
    m.put("licensingCostINR", licensing);
    m.put("licensingMonthlyINR", licensing);
    m.put("infrastructureAmortizationINR", infraAmort);
    m.put("infrastructureMonthlyINR", infraAmort);
    m.put("amortizationMonthlyINR", amortOnly);
    m.put("maintenanceMonthlyINR", maintOnly);
    m.put("provisionedCapacityRps", capRps);
    m.put("costPerUserINR", Math.round((total * 100.0) / Math.max(1, users)) / 100.0);
    m.put("costPerRequestINR", total / monthlyRequests);
    m.put("recommended", recommended);
    return m;
  }

  private List<Integer> extractCurve(Map<String, Object> params) {
    if (params.get("hourlyTrafficRps") instanceof List<?> raw && raw.size() == 24) {
      return raw.stream().map(v -> Math.max(1, toInt(v, 50))).toList();
    }
    int peak = Math.max(10, toInt(params.get("peakRps"), 420));
    double scale = peak / 420.0;
    return DEFAULT_CURVE.stream().map(v -> Math.max(1, (int) Math.round(v * scale))).toList();
  }

  private String writeJson(Object val) {
    try {
      return objectMapper.writeValueAsString(val);
    } catch (Exception ex) {
      return "{}";
    }
  }

  private int toInt(Object val, int fallback) {
    if (val instanceof Number n) return n.intValue();
    if (val != null) {
      try {
        return Integer.parseInt(String.valueOf(val));
      } catch (NumberFormatException ignored) {
      }
    }
    return fallback;
  }

  private long toLong(Object val, long fallback) {
    if (val instanceof Number n) return n.longValue();
    if (val != null) {
      try {
        return Long.parseLong(String.valueOf(val));
      } catch (NumberFormatException ignored) {
      }
    }
    return fallback;
  }

  private double toDouble(Object val, double fallback) {
    if (val instanceof Number n) return n.doubleValue();
    if (val != null) {
      try {
        return Double.parseDouble(String.valueOf(val));
      } catch (NumberFormatException ignored) {
      }
    }
    return fallback;
  }
}
