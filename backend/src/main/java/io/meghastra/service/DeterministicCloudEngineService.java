package io.meghastra.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class DeterministicCloudEngineService {
  // Exact ABES Rate Card Constants (720 hours/month, 36-month amortization)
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

  public Map<String, Object> calculateEstimate(Map<String, Object> req) {
    String appName = String.valueOf(req.getOrDefault("applicationName", "Cloud Workload"));
    int expectedUsers = toInt(req.get("expectedUsers"), 6500);
    int peakRps = Math.max(1, toInt(req.get("peakRps"), 420));
    int storageGB = Math.max(0, toInt(req.get("storageGB"), 800));
    int transferGB = Math.max(0, toInt(req.get("monthlyDataTransferGB"), 1200));
    boolean osControl = Boolean.TRUE.equals(req.get("osControlRequired"));
    boolean strictResidency = Boolean.TRUE.equals(req.get("strictDataResidency"));

    String recommendedServiceModel =
        osControl ? "IaaS" : (expectedUsers <= 250 && peakRps <= 80 ? "SaaS" : "PaaS");
    String recommendedDeploymentModel =
        strictResidency ? "Hybrid Cloud" : (expectedUsers > 50_000 ? "Public Cloud" : "Public Cloud");

    // Tier selection for IaaS
    String tierName;
    int hourlyRate;
    int rawCap;
    if (peakRps <= 160) {
      tierName = "IaaS Small";
      hourlyRate = IAAS_SMALL_HOURLY_INR;
      rawCap = 120;
    } else if (peakRps <= 600) {
      tierName = "IaaS Medium";
      hourlyRate = IAAS_MEDIUM_HOURLY_INR;
      rawCap = 280;
    } else {
      tierName = "IaaS Large";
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

    // Monthly request volume from average RPS (~45% of peak across 720h)
    double monthlyRequests = Math.max(1.0, peakRps * 0.45 * 3600.0 * HOURS_PER_MONTH);

    List<Map<String, Object>> options = new ArrayList<>();
    options.add(
        optionRow(
            "On-Demand IaaS (" + iaasUnits + "x " + tierName + ")",
            iaasOnDemandCompute + storageCost + transferCost,
            iaasOnDemandCompute,
            storageCost,
            transferCost,
            0L,
            0L,
            expectedUsers,
            monthlyRequests));
    options.add(
        optionRow(
            "Reserved IaaS (40% Discount)",
            iaasReservedCompute + storageCost + transferCost,
            iaasReservedCompute,
            storageCost,
            transferCost,
            0L,
            0L,
            expectedUsers,
            monthlyRequests));
    options.add(
        optionRow(
            "Managed PaaS (" + paasUnits + "x Units)",
            paasCompute + storageCost + transferCost,
            paasCompute,
            storageCost,
            transferCost,
            0L,
            0L,
            expectedUsers,
            monthlyRequests));
    options.add(
        optionRow(
            "Managed SaaS Subscription",
            saasLicensing,
            0L,
            0L,
            0L,
            saasLicensing,
            0L,
            expectedUsers,
            monthlyRequests));
    options.add(
        optionRow(
            "On-Premise Infrastructure (" + onPremServers + "x Servers)",
            onPremInfraMonthly + storageCost + transferCost,
            0L,
            storageCost,
            transferCost,
            0L,
            onPremInfraMonthly,
            expectedUsers,
            monthlyRequests));

    long recommendedTotal =
        "IaaS".equals(recommendedServiceModel)
            ? iaasReservedCompute + storageCost + transferCost
            : ("SaaS".equals(recommendedServiceModel)
                ? saasLicensing
                : paasCompute + storageCost + transferCost);

    Map<String, Object> result = new LinkedHashMap<>();
    result.put("applicationName", appName);
    result.put("pricingSource", "ABES Fictional Demonstration Rate Card (720 hrs/mo)");
    result.put("recommendedServiceModel", recommendedServiceModel);
    result.put("recommendedDeploymentModel", recommendedDeploymentModel);
    result.put("estimatedMonthlyCostINR", recommendedTotal);
    result.put("onPremiseUpfrontINR", onPremUpfront);
    result.put("onPremiseMonthlyAmortizationINR", onPremAmortized);
    result.put("onPremiseMonthlyMaintenanceINR", onPremMaintenance);
    result.put("costPerUserINR", Math.round((recommendedTotal * 100.0) / Math.max(1, expectedUsers)) / 100.0);
    result.put("costPerMillionRequestsINR", Math.round((recommendedTotal * 1_000_000.0) / monthlyRequests * 100.0) / 100.0);
    result.put("options", options);
    return result;
  }

  private Map<String, Object> optionRow(
      String name,
      long total,
      long compute,
      long storage,
      long transfer,
      long licensing,
      long infraAmort,
      int users,
      double monthlyRequests) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("name", name);
    m.put("monthlyCostINR", total);
    m.put("computeCostINR", compute);
    m.put("storageCostINR", storage);
    m.put("transferCostINR", transfer);
    m.put("licensingCostINR", licensing);
    m.put("infrastructureAmortizationINR", infraAmort);
    m.put("costPerUserINR", Math.round((total * 100.0) / Math.max(1, users)) / 100.0);
    m.put("costPerRequestINR", total / monthlyRequests);
    return m;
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
}
