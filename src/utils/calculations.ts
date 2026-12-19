import {
  ABES_RATE_CARD,
  INSTANCE_SPECS,
  OFFICIAL_AUTOSCALING_DEFAULTS,
  ON_PREM_SERVER_CAPACITY_RPS,
  PAAS_UNIT_CAPACITY_RPS,
} from '@/constants/rateCard';
import {
  ArchitectureDefinition,
  ArchitectureRecommendation,
  AutoscalingHourStep,
  AutoscalingSimulationSummary,
  BreakEvenPointResult,
  CapacityPlanningMonthPoint,
  CapacityPlanningSummary,
  CloudProvider,
  CostOptionBreakdown,
  DeploymentModel,
  EightModelComparisonEntry,
  InfrastructureResource,
  InstanceSizeTier,
  SavedScenario,
  ScalingPolicyConfig,
  ServiceModel,
  WorkloadConfig,
} from '@/types/infrastructure';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function selectOptimalIaaSTier(peakRps: number): {
  tier: InstanceSizeTier;
  instancesNeeded: number;
} {
  const safeFactor = OFFICIAL_AUTOSCALING_DEFAULTS.targetUtilizationPct / 100; // 0.70
  const candidates: InstanceSizeTier[] = ['small', 'medium', 'large'];

  let bestTier: InstanceSizeTier = 'medium';
  let lowestCost = Number.POSITIVE_INFINITY;
  let bestCount = 1;

  for (const tier of candidates) {
    const spec = INSTANCE_SPECS[tier];
    const effectiveCap = spec.capacityRps * safeFactor;
    const count = Math.max(1, Math.ceil(Math.max(1, peakRps) / effectiveCap));
    // Prefer multi-instance (>=2) when peakRps > 150 for HA, while keeping cost optimal
    const monthlyCost = count * spec.hourlyRateINR * ABES_RATE_CARD.HOURS_PER_MONTH;
    const haPenalty = peakRps >= 200 && count === 1 ? 1200 : 0;
    if (monthlyCost + haPenalty < lowestCost) {
      lowestCost = monthlyCost + haPenalty;
      bestTier = tier;
      bestCount = count;
    }
  }

  return { tier: bestTier, instancesNeeded: bestCount };
}

/**
 * Deterministic Recommendation Engine (Service Model + Deployment Model)
 */
export function determineArchitectureModels(workload: WorkloadConfig): {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  serviceRationale: string[];
  deploymentRationale: string[];
} {
  const peakRps = Math.max(workload.peakRps, ...workload.hourlyTrafficRps, 1);
  const serviceRationale: string[] = [];
  const deploymentRationale: string[] = [];

  let serviceModel: ServiceModel = 'PaaS';

  if (workload.osControlRequired) {
    serviceModel = 'IaaS';
    serviceRationale.push(
      'Operating system & kernel-level control is explicitly required, ruling out managed SaaS and opinionated PaaS runtimes.'
    );
    serviceRationale.push(
      `Peak traffic of ${peakRps} RPS benefits from dedicated VM/container node sizing and custom autoscaling groups.`
    );
  } else if (
    workload.expectedUsers <= 180 &&
    peakRps <= 120 &&
    workload.templateId !== 'ai-ml' &&
    workload.templateId !== 'food-delivery'
  ) {
    serviceModel = 'SaaS';
    serviceRationale.push(
      `With ${workload.expectedUsers.toLocaleString('en-IN')} users (≤ 180 threshold) and no custom OS requirement, per-seat SaaS (₹150/user/month) eliminates infrastructure ops overhead.`
    );
    serviceRationale.push(
      'Built-in SLA management, automatic patching, and zero compute provisioning delay accelerate time-to-value.'
    );
  } else if (peakRps >= 700) {
    serviceModel = 'IaaS';
    serviceRationale.push(
      `High peak throughput (${peakRps} RPS) makes IaaS Reserved/Autoscaled instances significantly more cost-efficient per RPS than PaaS unit pricing.`
    );
    serviceRationale.push(
      'Enables fine-grained load balancer tuning, VPC networking, and dedicated Redis/database placement.'
    );
  } else {
    serviceModel = 'PaaS';
    serviceRationale.push(
      'No low-level OS control is required, making managed PaaS (₹6/hour/unit) ideal for engineering velocity and zero-downtime deployments.'
    );
    serviceRationale.push(
      `For ${workload.expectedUsers.toLocaleString('en-IN')} users, PaaS avoids expensive per-user SaaS licensing (${formatINR(workload.expectedUsers * ABES_RATE_CARD.SAAS_PER_USER_MONTHLY_INR)}/mo) while scaling cleanly to ${peakRps} RPS.`
    );
  }

  let deploymentModel: DeploymentModel = 'Public Cloud';

  if (workload.strictDataResidency && workload.osControlRequired && workload.availabilityTargetPct >= 99.95) {
    deploymentModel = 'Hybrid Cloud';
    deploymentRationale.push(
      `Strict data residency (${workload.dataResidencyRegion}) combined with ${workload.availabilityTargetPct}% availability favors keeping sensitive PII/core ledgers in sovereign private nodes while bursting stateless compute to public cloud.`
    );
    deploymentRationale.push(
      'Balances regulatory compliance with elastic public cloud autoscaling during peak traffic windows.'
    );
  } else if (workload.appCategory === 'Education' && workload.strictDataResidency) {
    deploymentModel = 'Community Cloud';
    deploymentRationale.push(
      'Academic/University ERP workloads with sovereign data residency align well with shared higher-education Community Cloud or sovereign regional partitions (shared compliance controls & AICTE/UGC audit readiness).'
    );
    deploymentRationale.push(
      'Amortizes compliance and security tooling across institutional departments while isolating student records.'
    );
  } else if (workload.strictDataResidency && workload.monthlyBudgetINR >= 120000 && workload.osControlRequired) {
    deploymentModel = 'Private Cloud';
    deploymentRationale.push(
      'High compliance isolation, full OS governance, and sufficient budget support dedicated single-tenant Private Cloud infrastructure.'
    );
  } else {
    deploymentModel = 'Public Cloud';
    deploymentRationale.push(
      `Public Cloud (${workload.dataResidencyRegion}) delivers instant horizontal elasticity, managed multi-AZ failover (${workload.availabilityTargetPct}% target), and zero upfront CapEx.`
    );
    if (workload.strictDataResidency) {
      deploymentRationale.push(
        `Region-pinned deployment in ${workload.dataResidencyRegion} satisfies residency governance without single-tenant hardware CapEx.`
      );
    }
  }

  return { serviceModel, deploymentModel, serviceRationale, deploymentRationale };
}

/**
 * Deterministic 5-Way Cost Comparison Engine using exact ABES Rate Card
 */
export function calculateCostComparison(workload: WorkloadConfig): CostOptionBreakdown[] {
  const peakRps = Math.max(workload.peakRps, ...workload.hourlyTrafficRps, 10);
  const safeUtilization = OFFICIAL_AUTOSCALING_DEFAULTS.targetUtilizationPct / 100; // 0.70

  const storageMonthly = workload.storageGB * ABES_RATE_CARD.STORAGE_PER_GB_MONTHLY_INR;
  const transferMonthly = workload.monthlyDataTransferGB * ABES_RATE_CARD.DATA_TRANSFER_PER_GB_INR;

  // 1. On-demand IaaS
  const { tier: iaasTier, instancesNeeded: iaasUnits } = selectOptimalIaaSTier(peakRps);
  const iaasSpec = INSTANCE_SPECS[iaasTier];
  const iaasOnDemandCompute = iaasUnits * iaasSpec.hourlyRateINR * ABES_RATE_CARD.HOURS_PER_MONTH;
  const iaasCapacityRps = iaasUnits * iaasSpec.capacityRps;
  const iaasOnDemandTotal = iaasOnDemandCompute + storageMonthly + transferMonthly;

  // 2. Reserved IaaS (40% discount on compute)
  const iaasReservedCompute = iaasOnDemandCompute * (1 - ABES_RATE_CARD.RESERVED_IAAS_DISCOUNT);
  const iaasReservedTotal = iaasReservedCompute + storageMonthly + transferMonthly;

  // 3. PaaS (₹6/hour)
  const paasUnits = Math.max(1, Math.ceil(peakRps / (PAAS_UNIT_CAPACITY_RPS * safeUtilization)));
  const paasCompute = paasUnits * ABES_RATE_CARD.PAAS_HOURLY_INR * ABES_RATE_CARD.HOURS_PER_MONTH;
  const paasCapacityRps = paasUnits * PAAS_UNIT_CAPACITY_RPS;
  const paasTotal = paasCompute + storageMonthly + transferMonthly;

  // 4. SaaS (₹150/user/month — storage & standard bandwidth bundled up to baseline, extra storage/transfer billed transparently or 0 compute)
  const saasLicensing = Math.max(1, workload.expectedUsers) * ABES_RATE_CARD.SAAS_PER_USER_MONTHLY_INR;
  const saasTotal = saasLicensing;

  // 5. On-Premise (₹2,40,000 upfront / server amortized over 36 months + ₹3,000 monthly power & upkeep)
  const onPremServers = Math.max(1, Math.ceil(peakRps / (ON_PREM_SERVER_CAPACITY_RPS * safeUtilization)));
  const onPremUpfront = onPremServers * ABES_RATE_CARD.ON_PREM_SERVER_UPFRONT_INR;
  const onPremAmortizedMonthly = onPremUpfront / ABES_RATE_CARD.ON_PREM_AMORTIZATION_MONTHS;
  const onPremPowerUpkeep = onPremServers * ABES_RATE_CARD.ON_PREM_MONTHLY_POWER_UPKEEP_INR;
  const onPremInfraMonthly = onPremAmortizedMonthly + onPremPowerUpkeep;
  const onPremTotal = onPremInfraMonthly + storageMonthly + transferMonthly;
  const onPremCapacityRps = onPremServers * ON_PREM_SERVER_CAPACITY_RPS;

  const { serviceModel: recModel } = determineArchitectureModels(workload);

  const avgHourlyRps =
    workload.hourlyTrafficRps.length > 0
      ? workload.hourlyTrafficRps.reduce((s, r) => s + r, 0) / workload.hourlyTrafficRps.length
      : peakRps * 0.45;
  const monthlyTotalRequests = Math.max(
    1,
    avgHourlyRps * 3600 * ABES_RATE_CARD.HOURS_PER_MONTH
  );

  const rawOptions: Omit<CostOptionBreakdown, 'efficiencyScore' | 'recommended'>[] = [
    {
      id: 'iaas-ondemand',
      label: 'On-Demand IaaS',
      serviceModel: 'IaaS',
      tierLabel: `${iaasUnits}× ${iaasSpec.label} @ ₹${iaasSpec.hourlyRateINR}/hr`,
      unitCount: iaasUnits,
      computeMonthlyINR: Math.round(iaasOnDemandCompute),
      storageMonthlyINR: Math.round(storageMonthly),
      dataTransferMonthlyINR: Math.round(transferMonthly),
      licensingMonthlyINR: 0,
      infrastructureMonthlyINR: 0,
      amortizationMonthlyINR: 0,
      maintenanceMonthlyINR: 0,
      upfrontInvestmentINR: 0,
      totalMonthlyINR: Math.round(iaasOnDemandTotal),
      provisionedCapacityRps: iaasCapacityRps,
      costPerUserINR: Number((iaasOnDemandTotal / Math.max(1, workload.expectedUsers)).toFixed(2)),
      costPerRequestINR: Number((iaasOnDemandTotal / monthlyTotalRequests).toFixed(7)),
      costPerMillionRequestsINR: Number(((iaasOnDemandTotal * 1_000_000) / monthlyTotalRequests).toFixed(2)),
      notes: 'Pay-as-you-go hourly compute (720 hrs/mo). Zero lock-in; pairs with dynamic autoscaling.',
    },
    {
      id: 'iaas-reserved',
      label: 'Reserved IaaS (40% Off)',
      serviceModel: 'IaaS',
      tierLabel: `${iaasUnits}× ${iaasSpec.label} Reserved`,
      unitCount: iaasUnits,
      computeMonthlyINR: Math.round(iaasReservedCompute),
      storageMonthlyINR: Math.round(storageMonthly),
      dataTransferMonthlyINR: Math.round(transferMonthly),
      licensingMonthlyINR: 0,
      infrastructureMonthlyINR: 0,
      amortizationMonthlyINR: 0,
      maintenanceMonthlyINR: 0,
      upfrontInvestmentINR: 0,
      totalMonthlyINR: Math.round(iaasReservedTotal),
      provisionedCapacityRps: iaasCapacityRps,
      costPerUserINR: Number((iaasReservedTotal / Math.max(1, workload.expectedUsers)).toFixed(2)),
      costPerRequestINR: Number((iaasReservedTotal / monthlyTotalRequests).toFixed(7)),
      costPerMillionRequestsINR: Number(((iaasReservedTotal * 1_000_000) / monthlyTotalRequests).toFixed(2)),
      notes: '40% deterministic commitment discount on steady baseline IaaS compute instances.',
    },
    {
      id: 'paas',
      label: 'Managed PaaS',
      serviceModel: 'PaaS',
      tierLabel: `${paasUnits}× Managed Container Units @ ₹${ABES_RATE_CARD.PAAS_HOURLY_INR}/hr`,
      unitCount: paasUnits,
      computeMonthlyINR: Math.round(paasCompute),
      storageMonthlyINR: Math.round(storageMonthly),
      dataTransferMonthlyINR: Math.round(transferMonthly),
      licensingMonthlyINR: 0,
      infrastructureMonthlyINR: 0,
      amortizationMonthlyINR: 0,
      maintenanceMonthlyINR: 0,
      upfrontInvestmentINR: 0,
      totalMonthlyINR: Math.round(paasTotal),
      provisionedCapacityRps: paasCapacityRps,
      costPerUserINR: Number((paasTotal / Math.max(1, workload.expectedUsers)).toFixed(2)),
      costPerRequestINR: Number((paasTotal / monthlyTotalRequests).toFixed(7)),
      costPerMillionRequestsINR: Number(((paasTotal * 1_000_000) / monthlyTotalRequests).toFixed(2)),
      notes: 'Managed runtime, automated SSL/TLS, zero OS patching overhead (₹6/hr × 720 hrs/unit).',
    },
    {
      id: 'saas',
      label: 'Managed SaaS Subscription',
      serviceModel: 'SaaS',
      tierLabel: `${workload.expectedUsers.toLocaleString('en-IN')} Users @ ₹${ABES_RATE_CARD.SAAS_PER_USER_MONTHLY_INR}/user/mo`,
      unitCount: workload.expectedUsers,
      computeMonthlyINR: 0,
      storageMonthlyINR: 0,
      dataTransferMonthlyINR: 0,
      licensingMonthlyINR: Math.round(saasLicensing),
      infrastructureMonthlyINR: 0,
      amortizationMonthlyINR: 0,
      maintenanceMonthlyINR: 0,
      upfrontInvestmentINR: 0,
      totalMonthlyINR: Math.round(saasTotal),
      provisionedCapacityRps: Math.max(peakRps, 500),
      costPerUserINR: ABES_RATE_CARD.SAAS_PER_USER_MONTHLY_INR,
      costPerRequestINR: Number((saasTotal / monthlyTotalRequests).toFixed(7)),
      costPerMillionRequestsINR: Number(((saasTotal * 1_000_000) / monthlyTotalRequests).toFixed(2)),
      notes: workload.osControlRequired
        ? 'Ineligible for custom OS kernel control; shown for financial baseline comparison.'
        : 'All-inclusive per-seat SaaS licensing. Economical for small teams; costly at high user scale.',
    },
    {
      id: 'on-premise',
      label: 'On-Premise Infrastructure',
      serviceModel: 'On-Premise',
      tierLabel: `${onPremServers}× Dedicated Server${onPremServers > 1 ? 's' : ''} (36-mo Amortization)`,
      unitCount: onPremServers,
      computeMonthlyINR: 0,
      storageMonthlyINR: Math.round(storageMonthly),
      dataTransferMonthlyINR: Math.round(transferMonthly),
      licensingMonthlyINR: 0,
      infrastructureMonthlyINR: Math.round(onPremInfraMonthly),
      amortizationMonthlyINR: Math.round(onPremAmortizedMonthly),
      maintenanceMonthlyINR: Math.round(onPremPowerUpkeep),
      upfrontInvestmentINR: onPremUpfront,
      totalMonthlyINR: Math.round(onPremTotal),
      provisionedCapacityRps: onPremCapacityRps,
      costPerUserINR: Number((onPremTotal / Math.max(1, workload.expectedUsers)).toFixed(2)),
      costPerRequestINR: Number((onPremTotal / monthlyTotalRequests).toFixed(7)),
      costPerMillionRequestsINR: Number(((onPremTotal * 1_000_000) / monthlyTotalRequests).toFixed(2)),
      notes: `₹2,40,000 upfront/server amortized over 36 months (${formatINR(onPremAmortizedMonthly)}/mo) + ${formatINR(onPremPowerUpkeep)}/mo power & upkeep.`,
    },
  ];

  const minMonthly = Math.min(...rawOptions.map((o) => o.totalMonthlyINR));

  return rawOptions.map((opt) => {
    const costRatio = minMonthly / Math.max(1, opt.totalMonthlyINR);
    const budgetFit = opt.totalMonthlyINR <= workload.monthlyBudgetINR ? 15 : 0;
    const osPenalty = workload.osControlRequired && (opt.id === 'saas' || opt.id === 'paas') ? -28 : 0;
    const upfrontPenalty = opt.upfrontInvestmentINR > 0 ? -12 : 0;
    const rawScore = Math.round(costRatio * 82 + budgetFit + osPenalty + upfrontPenalty);
    const efficiencyScore = Math.max(18, Math.min(99, rawScore));

    const recommended =
      (recModel === 'IaaS' && opt.id === 'iaas-reserved') ||
      (recModel === 'PaaS' && opt.id === 'paas') ||
      (recModel === 'SaaS' && opt.id === 'saas');

    return {
      ...opt,
      efficiencyScore,
      recommended,
    };
  });
}

/**
 * Deterministic Break-Even Analysis (Cloud vs On-Premise over 60 Months)
 */
export function calculateBreakEven(
  workload: WorkloadConfig,
  cloudMonthlyINR: number
): BreakEvenPointResult {
  const peakRps = Math.max(workload.peakRps, ...workload.hourlyTrafficRps, 10);
  const safeUtilization = OFFICIAL_AUTOSCALING_DEFAULTS.targetUtilizationPct / 100;
  const serverCount = Math.max(1, Math.ceil(peakRps / (ON_PREM_SERVER_CAPACITY_RPS * safeUtilization)));

  const onPremUpfrontINR = serverCount * ABES_RATE_CARD.ON_PREM_SERVER_UPFRONT_INR;
  const storageAndTransfer =
    workload.storageGB * ABES_RATE_CARD.STORAGE_PER_GB_MONTHLY_INR +
    workload.monthlyDataTransferGB * ABES_RATE_CARD.DATA_TRANSFER_PER_GB_INR;
  const onPremMonthlyOpExINR =
    serverCount * ABES_RATE_CARD.ON_PREM_MONTHLY_POWER_UPKEEP_INR + storageAndTransfer;

  let breakEvenMonth: number | null = null;
  if (cloudMonthlyINR > onPremMonthlyOpExINR) {
    const exactMonth = onPremUpfrontINR / (cloudMonthlyINR - onPremMonthlyOpExINR);
    if (exactMonth <= 60) {
      breakEvenMonth = Math.ceil(exactMonth);
    }
  }

  const timeline = Array.from({ length: 61 }, (_, month) => {
    const cloudCumulativeINR = Math.round(month * cloudMonthlyINR);
    // Hardware refresh after 36 months is avoided in simple 0..60 linear OpEx curve unless noted, keeping strict 36-mo comparison exact
    const onPremCumulativeINR = Math.round(onPremUpfrontINR + month * onPremMonthlyOpExINR);
    return {
      month,
      cloudCumulativeINR,
      onPremCumulativeINR,
      deltaINR: cloudCumulativeINR - onPremCumulativeINR,
    };
  });

  return {
    cloudMonthlyINR: Math.round(cloudMonthlyINR),
    onPremUpfrontINR,
    onPremMonthlyOpExINR: Math.round(onPremMonthlyOpExINR),
    breakEvenMonth,
    serverCount,
    timeline,
  };
}

/**
 * Mandatory Deterministic Autoscaling Simulator
 * Formula: ceil(RPS / (instanceCapacity * targetUtilization))
 * Strictly models scaleUpDelayHours (Official default = 1 hour) before newly requested instances come online!
 */
export function runAutoscalingSimulation(
  hourlyTrafficRps: number[],
  policy: ScalingPolicyConfig
): AutoscalingSimulationSummary {
  const spec = INSTANCE_SPECS[policy.instanceTier];
  const instanceCapacityRps = spec.capacityRps;
  const hourlyUnitRateINR = spec.hourlyRateINR;
  const targetFraction = Math.max(0.1, Math.min(1, policy.targetUtilizationPct / 100));
  const safeCapacityPerInstance = instanceCapacityRps * targetFraction;
  const delayHours = Math.max(0, Math.round(policy.scaleUpDelayHours));

  // Compute required instances per hour using official formula: ceil(RPS / (instanceCapacity * 0.70))
  const desiredPerHour = hourlyTrafficRps.map((rps) => {
    if (rps <= 0) return policy.minInstances;
    const raw = Math.ceil(rps / safeCapacityPerInstance);
    return Math.max(policy.minInstances, Math.min(policy.maxInstances, raw));
  });

  const fixedPeakInstances = Math.max(...desiredPerHour, policy.minInstances);

  let activeInstances = desiredPerHour[0];
  let pendingQueue: Array<{ readyAtHour: number; count: number }> = [];

  let scaleUpEvents = 0;
  let scaleDownEvents = 0;
  let slaBreachHours = 0;
  let totalUnderprovisionedRpsHours = 0;
  let overprovisionedInstanceHours = 0;
  let dailyDynamicCostINR = 0;

  const steps: AutoscalingHourStep[] = [];

  for (let hour = 0; hour < 24; hour++) {
    const rps = hourlyTrafficRps[hour] ?? 0;
    const requiredInstances = desiredPerHour[hour];
    let scaleEvent: AutoscalingHourStep['scaleEvent'] = 'steady';

    // 1. Activate any instances whose boot/scale-up delay has completed at this hour
    const readyBatches = pendingQueue.filter((b) => b.readyAtHour <= hour);
    if (readyBatches.length > 0) {
      const newlyReady = readyBatches.reduce((sum, b) => sum + b.count, 0);
      activeInstances = Math.min(policy.maxInstances, activeInstances + newlyReady);
      pendingQueue = pendingQueue.filter((b) => b.readyAtHour > hour);
      scaleEvent = 'scale-up-ready';
    }

    if (!policy.enabled) {
      activeInstances = fixedPeakInstances;
      pendingQueue = [];
    } else {
      const totalScheduled = activeInstances + pendingQueue.reduce((s, b) => s + b.count, 0);

      if (requiredInstances > totalScheduled) {
        const toRequest = requiredInstances - totalScheduled;
        scaleUpEvents += 1;
        if (delayHours === 0) {
          activeInstances = Math.min(policy.maxInstances, activeInstances + toRequest);
          scaleEvent = 'scale-up-ready';
        } else {
          pendingQueue.push({ readyAtHour: hour + delayHours, count: toRequest });
          scaleEvent = 'scale-up-requested';
        }
      } else if (requiredInstances < activeInstances) {
        activeInstances = Math.max(policy.minInstances, requiredInstances);
        // Cancel surplus unbooted instances if demand already subsided
        pendingQueue = [];
        scaleDownEvents += 1;
        scaleEvent = 'scale-down';
      }
    }

    const pendingInstances = pendingQueue.reduce((s, b) => s + b.count, 0);
    const availableRawCapacityRps = activeInstances * instanceCapacityRps;
    const targetSafeCapacityRps = Math.round(activeInstances * safeCapacityPerInstance);
    const utilizationPct =
      availableRawCapacityRps > 0
        ? Math.min(180, Math.round((rps / availableRawCapacityRps) * 100))
        : 100;

    // Underprovisioning & SLA Breach check:
    // Breach occurs when traffic exceeds raw capacity OR utilization exceeds 95% saturation threshold during scale-up lag
    const underprovisionedRps = Math.max(0, Math.round(rps - targetSafeCapacityRps));
    const slaBreach = rps > availableRawCapacityRps || utilizationPct > 95;
    if (slaBreach) {
      slaBreachHours += 1;
    }
    if (underprovisionedRps > 0) {
      totalUnderprovisionedRpsHours += underprovisionedRps;
    }

    const overprovisionedInstances = Math.max(0, activeInstances - requiredInstances);
    overprovisionedInstanceHours += overprovisionedInstances;

    const hourlyDynamicCostINR = activeInstances * hourlyUnitRateINR;
    const hourlyFixedCostINR = fixedPeakInstances * hourlyUnitRateINR;
    dailyDynamicCostINR += hourlyDynamicCostINR;

    steps.push({
      hour,
      label: `${String(hour).padStart(2, '0')}:00`,
      trafficRps: rps,
      requiredInstances,
      activeInstances,
      pendingInstances,
      availableRawCapacityRps,
      targetSafeCapacityRps,
      utilizationPct,
      underprovisionedRps,
      overprovisionedInstances,
      slaBreach,
      scaleEvent,
      hourlyDynamicCostINR,
      hourlyFixedCostINR,
    });
  }

  const dailyFixedCostINR = fixedPeakInstances * hourlyUnitRateINR * 24;
  // 30 days × 24 hours = 720 hours/month (matches ABES_RATE_CARD.HOURS_PER_MONTH)
  const monthlyDynamicCostINR = dailyDynamicCostINR * 30;
  const monthlyFixedCostINR = dailyFixedCostINR * 30;
  const monthlySavingsINR = Math.max(0, monthlyFixedCostINR - monthlyDynamicCostINR);
  const savingsPct =
    monthlyFixedCostINR > 0 ? Math.round((monthlySavingsINR / monthlyFixedCostINR) * 100) : 0;

  return {
    steps,
    instanceTier: policy.instanceTier,
    instanceCapacityRps,
    hourlyUnitRateINR,
    fixedPeakInstances,
    dailyDynamicCostINR,
    dailyFixedCostINR,
    monthlyDynamicCostINR,
    monthlyFixedCostINR,
    monthlySavingsINR,
    savingsPct,
    slaBreachHours,
    totalUnderprovisionedRpsHours,
    overprovisionedInstanceHours,
    scaleUpEvents,
    scaleDownEvents,
  };
}

/**
 * Explainable Architecture Recommendation Engine
 */
export function buildArchitectureRecommendation(
  workload: WorkloadConfig,
  costOptions: CostOptionBreakdown[],
  autoscaling: AutoscalingSimulationSummary
): ArchitectureRecommendation {
  const { serviceModel, deploymentModel, serviceRationale, deploymentRationale } =
    determineArchitectureModels(workload);
  const { tier, instancesNeeded } = selectOptimalIaaSTier(
    Math.max(workload.peakRps, ...workload.hourlyTrafficRps)
  );
  const spec = INSTANCE_SPECS[tier];

  const chosenOption =
    costOptions.find((o) => o.recommended) ?? costOptions[0];

  const whyPreferredOverAlternatives = costOptions
    .filter((o) => o.id !== chosenOption.id)
    .map((alt) => {
      const delta = alt.totalMonthlyINR - chosenOption.totalMonthlyINR;
      let reasonRejected = '';
      if (alt.id === 'saas' && workload.osControlRequired) {
        reasonRejected = 'Violates mandatory OS/kernel control requirement and locks out custom runtime configuration.';
      } else if (alt.id === 'saas' && delta > 0) {
        reasonRejected = `Per-user SaaS pricing scales linearly to ${formatINR(alt.totalMonthlyINR)}/mo (${formatINR(delta)} more expensive than ${chosenOption.label}).`;
      } else if (alt.id === 'on-premise') {
        reasonRejected = `Requires ${formatINR(alt.upfrontInvestmentINR)} upfront CapEx, lacks elastic autoscaling for peak surges, and incurs ₹3,000/server/mo power & upkeep.`;
      } else if (alt.id === 'iaas-ondemand' && chosenOption.id === 'iaas-reserved') {
        reasonRejected = `Costs ${formatINR(delta)}/mo more than Reserved IaaS for predictable baseline capacity.`;
      } else if (alt.id === 'paas' && workload.osControlRequired) {
        reasonRejected = 'Managed PaaS abstracts host OS access required by this workload.';
      } else {
        reasonRejected =
          delta > 0
            ? `Higher monthly TCO (+${formatINR(delta)}/mo) without proportional SLA or operational advantage.`
            : 'Lower operational fit for workload elasticity, compliance, and runtime requirements.';
      }
      return {
        alternative: alt.label,
        reasonRejected,
        costDeltaINR: delta,
      };
    });

  const securityConsiderations = [
    workload.strictDataResidency
      ? `Enforce sovereign region pinning in ${workload.dataResidencyRegion} with KMS envelope encryption at rest.`
      : `Deploy VPC network segmentation with TLS 1.3 termination at the edge load balancer.`,
    'Enable WAF rate-limiting and DDoS shield ahead of public ingress endpoints.',
    workload.availabilityTargetPct >= 99.95
      ? 'Configure synchronous Multi-AZ standby database failover and immutable point-in-time backups.'
      : 'Schedule automated daily encrypted snapshots with 14-day retention.',
    'Enforce least-privilege IAM roles and human-in-the-loop approval gates for destructive Terraform changes.',
  ];

  return {
    recommendedServiceModel: serviceModel,
    recommendedDeploymentModel: deploymentModel,
    recommendedTier: tier,
    recommendedComputeSummary:
      serviceModel === 'SaaS'
        ? `Managed Multi-Tenant SaaS Subscription (${workload.expectedUsers.toLocaleString('en-IN')} seats)`
        : serviceModel === 'PaaS'
        ? `${Math.max(2, Math.ceil(workload.peakRps / 140))}× Managed PaaS App Containers (Auto-scaled)`
        : `${ autoscaling.steps.reduce((m, s) => Math.max(m, s.requiredInstances), instancesNeeded) }× Peak / ${autoscaling.steps[0]?.requiredInstances ?? 1}× Baseline ${spec.label}`,
    recommendedDatabase:
      workload.availabilityTargetPct >= 99.95
        ? 'Managed PostgreSQL 16 (Primary + Multi-AZ Read/Failover Replica) + PgBouncer'
        : 'Managed PostgreSQL 16 Single-Primary with Automated WAL Archiving',
    recommendedStorage: `${workload.storageGB} GB Object + NVMe Block Storage (${formatINR(workload.storageGB * ABES_RATE_CARD.STORAGE_PER_GB_MONTHLY_INR)}/mo) + Edge CDN`,
    scalingSummary: `Target 70% CPU/RPS utilization · Min ${OFFICIAL_AUTOSCALING_DEFAULTS.minInstances} instance · 1-hr scale-up lag mitigated via predictive pre-warming (${autoscaling.savingsPct}% compute savings vs fixed peak).`,
    securityConsiderations,
    estimatedMonthlyCostINR: chosenOption.totalMonthlyINR,
    confidencePct: 94,
    serviceModelRationale: serviceRationale,
    deploymentModelRationale: deploymentRationale,
    whyPreferredOverAlternatives,
  };
}

/**
 * Generates unified Central Infrastructure Resource Model nodes from Workload + Architecture config
 */
export function generateResourcesFromWorkload(
  workload: WorkloadConfig,
  meta: {
    workspaceId: string;
    projectId: string;
    provider: CloudProvider;
    region: string;
    serviceModel: ServiceModel;
    cdnEnabled: boolean;
    wafEnabled: boolean;
    cacheEnabled: boolean;
    multiAz: boolean;
    automatedBackups: boolean;
    monitoringEnabled: boolean;
    autoscaling: ScalingPolicyConfig;
  }
): InfrastructureResource[] {
  const spec = INSTANCE_SPECS[meta.autoscaling.instanceTier];
  const peakRps = Math.max(workload.peakRps, ...workload.hourlyTrafficRps, 20);
  const safeCap = spec.capacityRps * (meta.autoscaling.targetUtilizationPct / 100);
  const computeCount = Math.max(meta.autoscaling.minInstances, Math.ceil(peakRps / safeCap));

  const resources: InfrastructureResource[] = [];

  // 1. Users ingress node
  resources.push({
    id: 'res-users',
    name: 'Client Traffic & Users',
    resourceId: 'ingress-client-pool',
    category: 'users',
    provider: meta.provider,
    region: 'Global Edge',
    projectId: meta.projectId,
    workspaceId: meta.workspaceId,
    environment: 'simulation',
    serviceModel: meta.serviceModel,
    replicas: 1,
    capacityRps: peakRps,
    status: 'simulated',
    health: 'healthy',
    utilizationPct: 62,
    monthlyCostINR: 0,
    dependencies: ['res-dns'],
    position: { x: 40, y: 220 },
    config: { expectedUsers: workload.expectedUsers, concurrentUsers: workload.concurrentUsers },
    isSimulated: true,
  });

  // 2. DNS
  const dnsNext = meta.cdnEnabled ? ['res-cdn'] : meta.wafEnabled ? ['res-security'] : ['res-lb'];
  resources.push({
    id: 'res-dns',
    name: 'Cloud DNS & Geo-Routing',
    resourceId: 'dns-zone-primary',
    category: 'dns',
    provider: meta.provider,
    region: 'Global Anycast',
    projectId: meta.projectId,
    workspaceId: meta.workspaceId,
    environment: 'simulation',
    serviceModel: 'PaaS',
    replicas: 1,
    status: 'simulated',
    health: 'healthy',
    utilizationPct: 18,
    monthlyCostINR: 450,
    dependencies: dnsNext,
    position: { x: 260, y: 220 },
    config: { ttlSeconds: 60, dnssec: true },
    isSimulated: true,
  });

  // 3. Optional CDN
  if (meta.cdnEnabled) {
    resources.push({
      id: 'res-cdn',
      name: 'Edge CDN & Media Cache',
      resourceId: 'cdn-edge-dist-01',
      category: 'cdn',
      provider: meta.provider,
      region: 'Global PoPs',
      projectId: meta.projectId,
      workspaceId: meta.workspaceId,
      environment: 'simulation',
      serviceModel: 'PaaS',
      replicas: 1,
      capacityRps: peakRps * 3,
      status: 'simulated',
      health: 'healthy',
      utilizationPct: 44,
      monthlyCostINR: Math.round(workload.monthlyDataTransferGB * ABES_RATE_CARD.DATA_TRANSFER_PER_GB_INR * 0.65),
      dependencies: meta.wafEnabled ? ['res-security', 'res-storage'] : ['res-lb', 'res-storage'],
      position: { x: 480, y: 110 },
      config: { cacheHitRatioPct: 84, brotliCompression: true },
      isSimulated: true,
    });
  }

  // 4. Optional WAF / Security
  if (meta.wafEnabled) {
    resources.push({
      id: 'res-security',
      name: 'WAF & DDoS Shield',
      resourceId: 'sec-waf-perimeter',
      category: 'security',
      provider: meta.provider,
      region: meta.region,
      projectId: meta.projectId,
      workspaceId: meta.workspaceId,
      environment: 'simulation',
      serviceModel: 'PaaS',
      replicas: 1,
      status: 'simulated',
      health: 'healthy',
      utilizationPct: 31,
      monthlyCostINR: 1500,
      dependencies: ['res-lb'],
      position: { x: 480, y: 310 },
      config: { owaspRuleset: 'v3.3', rateLimitRps: peakRps * 2 },
      isSimulated: true,
    });
  }

  // 5. Load Balancer
  resources.push({
    id: 'res-lb',
    name: 'Application Load Balancer',
    resourceId: 'alb-ingress-01',
    category: 'load-balancer',
    provider: meta.provider,
    region: meta.region,
    projectId: meta.projectId,
    workspaceId: meta.workspaceId,
    environment: 'simulation',
    serviceModel: meta.serviceModel === 'IaaS' ? 'IaaS' : 'PaaS',
    replicas: meta.multiAz ? 2 : 1,
    capacityRps: peakRps * 2,
    status: 'simulated',
    health: 'healthy',
    utilizationPct: 52,
    monthlyCostINR: 1800,
    dependencies: ['res-compute'],
    position: { x: 720, y: 220 },
    config: { tlsVersion: '1.3', healthCheckPath: '/health', multiAz: meta.multiAz },
    isSimulated: true,
  });

  // 6. Compute / App Server Pool
  const computeDeps = ['res-db'];
  if (meta.cacheEnabled) computeDeps.push('res-cache');
  if (!meta.cdnEnabled) computeDeps.push('res-storage');
  if (meta.monitoringEnabled) computeDeps.push('res-monitoring');

  const computeMonthlyCost =
    meta.serviceModel === 'PaaS'
      ? Math.max(1, Math.ceil(peakRps / 140)) * ABES_RATE_CARD.PAAS_HOURLY_INR * ABES_RATE_CARD.HOURS_PER_MONTH
      : computeCount * spec.hourlyRateINR * ABES_RATE_CARD.HOURS_PER_MONTH;

  resources.push({
    id: 'res-compute',
    name: meta.serviceModel === 'PaaS' ? 'Managed App Server Pool' : `Autoscaled ${spec.label} Pool`,
    resourceId: 'asg-app-compute-01',
    category: meta.serviceModel === 'PaaS' ? 'app-server' : 'compute',
    provider: meta.provider,
    region: meta.region,
    projectId: meta.projectId,
    workspaceId: meta.workspaceId,
    environment: 'simulation',
    serviceModel: meta.serviceModel,
    tier: meta.autoscaling.instanceTier,
    replicas: computeCount,
    vcpu: spec.vcpu * computeCount,
    memoryGB: spec.memoryGB * computeCount,
    capacityRps: computeCount * spec.capacityRps,
    status: 'simulated',
    health: 'healthy',
    utilizationPct: 68,
    monthlyCostINR: Math.round(computeMonthlyCost),
    dependencies: computeDeps,
    position: { x: 980, y: 220 },
    config: {
      minInstances: meta.autoscaling.minInstances,
      maxInstances: meta.autoscaling.maxInstances,
      targetUtilizationPct: meta.autoscaling.targetUtilizationPct,
      scaleUpDelayHours: meta.autoscaling.scaleUpDelayHours,
    },
    isSimulated: true,
  });

  // 7. Cache
  if (meta.cacheEnabled) {
    resources.push({
      id: 'res-cache',
      name: 'Redis In-Memory Cache',
      resourceId: 'cache-redis-cluster',
      category: 'cache',
      provider: meta.provider,
      region: meta.region,
      projectId: meta.projectId,
      workspaceId: meta.workspaceId,
      environment: 'simulation',
      serviceModel: 'PaaS',
      replicas: meta.multiAz ? 2 : 1,
      memoryGB: 8,
      status: 'simulated',
      health: 'healthy',
      utilizationPct: 47,
      monthlyCostINR: 2880,
      dependencies: [],
      position: { x: 1260, y: 70 },
      config: { evictionPolicy: 'allkeys-lru', clusterMode: meta.multiAz },
      isSimulated: true,
    });
  }

  // 8. Database
  resources.push({
    id: 'res-db',
    name: meta.multiAz ? 'PostgreSQL 16 (Multi-AZ HA)' : 'PostgreSQL 16 Primary',
    resourceId: 'db-postgres-core',
    category: 'database',
    provider: meta.provider === 'aws' ? 'aws' : meta.provider,
    region: meta.region,
    projectId: meta.projectId,
    workspaceId: meta.workspaceId,
    environment: 'simulation',
    serviceModel: 'PaaS',
    tier: workload.peakRps > 500 ? 'large' : 'medium',
    replicas: meta.multiAz ? 2 : 1,
    vcpu: workload.peakRps > 500 ? 8 : 4,
    memoryGB: workload.peakRps > 500 ? 32 : 16,
    storageGB: Math.round(workload.storageGB * 0.4),
    status: 'simulated',
    health: 'healthy',
    utilizationPct: 58,
    monthlyCostINR: meta.multiAz ? 8640 : 5760,
    dependencies: meta.automatedBackups ? ['res-backup'] : [],
    position: { x: 1260, y: 220 },
    config: { engine: 'PostgreSQL 16.4', multiAz: meta.multiAz, connectionPooling: true },
    isSimulated: true,
  });

  // 9. Object Storage
  resources.push({
    id: 'res-storage',
    name: 'Object & Media Storage',
    resourceId: 'obj-bucket-assets',
    category: 'storage',
    provider: meta.provider,
    region: meta.region,
    projectId: meta.projectId,
    workspaceId: meta.workspaceId,
    environment: 'simulation',
    serviceModel: 'PaaS',
    replicas: 3,
    storageGB: workload.storageGB,
    status: 'simulated',
    health: 'healthy',
    utilizationPct: 61,
    monthlyCostINR: Math.round(workload.storageGB * ABES_RATE_CARD.STORAGE_PER_GB_MONTHLY_INR),
    dependencies: meta.automatedBackups ? ['res-backup'] : [],
    position: { x: 1260, y: 380 },
    config: { versioning: true, encryption: 'AES-256-GCM', storageGB: workload.storageGB },
    isSimulated: true,
  });

  // 10. Backup Vault
  if (meta.automatedBackups) {
    resources.push({
      id: 'res-backup',
      name: 'Immutable Backup Vault',
      resourceId: 'vault-pitr-snapshots',
      category: 'backup',
      provider: meta.provider,
      region: meta.region,
      projectId: meta.projectId,
      workspaceId: meta.workspaceId,
      environment: 'simulation',
      serviceModel: 'PaaS',
      replicas: 1,
      storageGB: Math.round(workload.storageGB * 0.5),
      status: 'simulated',
      health: 'healthy',
      utilizationPct: 39,
      monthlyCostINR: Math.round(workload.storageGB * 0.5 * ABES_RATE_CARD.STORAGE_PER_GB_MONTHLY_INR),
      dependencies: [],
      position: { x: 1510, y: 300 },
      config: { retentionDays: 30, pitrEnabled: true },
      isSimulated: true,
    });
  }

  // 11. Observability & Telemetry
  if (meta.monitoringEnabled) {
    resources.push({
      id: 'res-monitoring',
      name: 'OpenTelemetry & FinOps Collector',
      resourceId: 'otel-metrics-collector',
      category: 'monitoring',
      provider: meta.provider,
      region: meta.region,
      projectId: meta.projectId,
      workspaceId: meta.workspaceId,
      environment: 'simulation',
      serviceModel: 'PaaS',
      replicas: 1,
      status: 'simulated',
      health: 'healthy',
      utilizationPct: 29,
      monthlyCostINR: 1200,
      dependencies: [],
      position: { x: 980, y: 410 },
      config: { scrapeIntervalSec: 15, logRetentionDays: 14 },
      isSimulated: true,
    });
  }

  return resources;
}

/**
 * URL-Safe Shareable Scenario Encoding & Decoding
 */
export function encodeScenarioSharePayload(scenario: SavedScenario): string {
  const compact = {
    n: scenario.name,
    d: scenario.description,
    w: scenario.workload,
    sm: scenario.recommendedModel,
    dm: scenario.deploymentModel,
    tier: scenario.architecture.autoscaling.instanceTier,
    delay: scenario.architecture.autoscaling.scaleUpDelayHours,
    util: scenario.architecture.autoscaling.targetUtilizationPct,
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeScenarioSharePayload(token: string): Partial<SavedScenario> | null {
  try {
    const base64 = token.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || !parsed.w || !Array.isArray(parsed.w.hourlyTrafficRps)) {
      return null;
    }
    return {
      name: String(parsed.n || 'Shared Scenario'),
      description: String(parsed.d || 'Imported via shareable MEGHASTRA scenario URL'),
      workload: parsed.w as WorkloadConfig,
      recommendedModel: parsed.sm as ServiceModel,
      deploymentModel: parsed.dm as DeploymentModel,
    };
  } catch {
    return null;
  }
}

/**
 * 8-Way Cloud Service & Deployment Model Comparison Engine
 * Compares IaaS, PaaS, SaaS, Public Cloud, Private Cloud, Hybrid Cloud, Community Cloud, and On-Premise
 */
export function compareAllEightModels(
  workload: WorkloadConfig,
  costs: CostOptionBreakdown[]
): EightModelComparisonEntry[] {
  const { serviceModel, deploymentModel } = determineArchitectureModels(workload);
  const iaasRes = costs.find((c) => c.id === 'iaas-reserved') ?? costs[0];
  const paas = costs.find((c) => c.id === 'paas') ?? costs[0];
  const saas = costs.find((c) => c.id === 'saas') ?? costs[0];
  const onPrem = costs.find((c) => c.id === 'on-premise') ?? costs[0];

  const baseCloud = serviceModel === 'IaaS' ? iaasRes.totalMonthlyINR : paas.totalMonthlyINR;

  return [
    {
      id: 'iaas',
      name: 'IaaS (Infrastructure as a Service)',
      axis: 'Service Model',
      estimatedMonthlyINR: iaasRes.totalMonthlyINR,
      suitabilityScore: serviceModel === 'IaaS' ? 96 : workload.osControlRequired ? 94 : 81,
      controlLevel: 'Full OS & Kernel',
      elasticity: 'High Elastic',
      bestFor: 'Custom OS tuning, Docker/K8s clusters, high RPS (>700 RPS), GPU & VPC workloads',
      rationale: workload.osControlRequired
        ? 'Selected because OS-level kernel/runtime control is required.'
        : 'Provides maximum compute flexibility and 40% Reserved baseline savings.',
      recommended: serviceModel === 'IaaS',
    },
    {
      id: 'paas',
      name: 'PaaS (Platform as a Service)',
      axis: 'Service Model',
      estimatedMonthlyINR: paas.totalMonthlyINR,
      suitabilityScore: serviceModel === 'PaaS' ? 95 : workload.osControlRequired ? 48 : 86,
      controlLevel: 'Managed Runtime',
      elasticity: 'High Elastic',
      bestFor: 'Web portals, College ERPs, SaaS backends, and teams prioritizing zero-ops velocity',
      rationale: workload.osControlRequired
        ? 'Not ideal when custom OS/kernel access is mandated.'
        : 'Eliminates OS patching and load-balancer boilerplate at ₹6/hr per managed unit.',
      recommended: serviceModel === 'PaaS',
    },
    {
      id: 'saas',
      name: 'SaaS (Software as a Service)',
      axis: 'Service Model',
      estimatedMonthlyINR: saas.totalMonthlyINR,
      suitabilityScore: serviceModel === 'SaaS' ? 94 : workload.expectedUsers > 500 ? 28 : 68,
      controlLevel: 'Vendor Managed',
      elasticity: 'Per-Seat',
      bestFor: 'Small organizations (≤ 180 users) using standardized turnkey workflows',
      rationale:
        workload.expectedUsers > 250
          ? `Per-seat pricing (₹150 × ${workload.expectedUsers.toLocaleString('en-IN')} users) exceeds self-hosted PaaS/IaaS.`
          : 'Zero infrastructure management and instant onboarding for compact teams.',
      recommended: serviceModel === 'SaaS',
    },
    {
      id: 'public-cloud',
      name: 'Public Cloud',
      axis: 'Deployment Model',
      estimatedMonthlyINR: baseCloud,
      suitabilityScore: deploymentModel === 'Public Cloud' ? 95 : 84,
      controlLevel: 'Managed Runtime',
      elasticity: 'High Elastic',
      bestFor: 'Elastic consumer apps, startups, e-commerce flash sales, and multi-AZ availability',
      rationale:
        'Zero upfront hardware CapEx with instant horizontal autoscaling across availability zones.',
      recommended: deploymentModel === 'Public Cloud',
    },
    {
      id: 'private-cloud',
      name: 'Private Cloud',
      axis: 'Deployment Model',
      estimatedMonthlyINR: Math.round(baseCloud * 1.38),
      suitabilityScore: deploymentModel === 'Private Cloud' ? 93 : workload.strictDataResidency ? 78 : 56,
      controlLevel: 'Full OS & Kernel',
      elasticity: 'Moderate Elastic',
      bestFor: 'Single-tenant regulated banking, defense, and strict isolation mandates',
      rationale:
        'Dedicated single-tenant isolation (+38% dedicated cluster overhead vs multi-tenant public cloud).',
      recommended: deploymentModel === 'Private Cloud',
    },
    {
      id: 'hybrid-cloud',
      name: 'Hybrid Cloud',
      axis: 'Deployment Model',
      estimatedMonthlyINR: Math.round(baseCloud * 0.65 + onPrem.totalMonthlyINR * 0.45),
      suitabilityScore: deploymentModel === 'Hybrid Cloud' ? 95 : workload.strictDataResidency ? 88 : 72,
      controlLevel: 'Full OS & Kernel',
      elasticity: 'High Elastic',
      bestFor: 'Sovereign PII databases on private nodes + elastic stateless burst on public cloud',
      rationale:
        'Keeps sensitive data resident locally while bursting peak diurnal RPS into public cloud compute.',
      recommended: deploymentModel === 'Hybrid Cloud',
    },
    {
      id: 'community-cloud',
      name: 'Community Cloud',
      axis: 'Deployment Model',
      estimatedMonthlyINR: Math.round(baseCloud * 1.08),
      suitabilityScore:
        deploymentModel === 'Community Cloud' ? 94 : workload.appCategory === 'Education' ? 89 : 64,
      controlLevel: 'Managed Runtime',
      elasticity: 'Moderate Elastic',
      bestFor: 'Universities, academic ERPs, healthcare consortia, and shared regulatory sectors',
      rationale:
        'Shares sovereign compliance controls and audit frameworks across peer institutions.',
      recommended: deploymentModel === 'Community Cloud',
    },
    {
      id: 'on-premise',
      name: 'On-Premise Infrastructure',
      axis: 'Deployment Model',
      estimatedMonthlyINR: onPrem.totalMonthlyINR,
      suitabilityScore: !workload.strictDataResidency ? 52 : 74,
      controlLevel: 'Dedicated Hardware',
      elasticity: 'Fixed Hardware',
      bestFor: 'Steady 24×7 predictable workloads with multi-year capital horizons (>36 months)',
      rationale: `Requires ${formatINR(onPrem.upfrontInvestmentINR)} upfront CapEx (36-month amortization + ₹3,000/server/mo upkeep); cannot autoscale beyond physical rack limits.`,
      recommended: false,
    },
  ];
}

/**
 * Deterministic Multi-Month Capacity Planning Simulator (5th Simulator Tool)
 */
export function runCapacityPlanningSimulation(
  workload: WorkloadConfig,
  monthlyGrowthPct: number,
  horizonMonths: number,
  policy: ScalingPolicyConfig
): CapacityPlanningSummary {
  const spec = INSTANCE_SPECS[policy.instanceTier];
  const safePerNodeRps = Math.max(
    1,
    spec.capacityRps * (policy.targetUtilizationPct / 100)
  );
  const basePeakRps = Math.max(workload.peakRps, ...workload.hourlyTrafficRps, 10);
  const growthFactor = 1 + monthlyGrowthPct / 100;

  const points: CapacityPlanningMonthPoint[] = [];
  let saturationMonth: number | null = null;
  let budgetBreachMonth: number | null = null;
  let cumulativeReservedSavingsINR = 0;

  for (let m = 1; m <= horizonMonths; m++) {
    const mult = Math.pow(growthFactor, m - 1);
    const projectedUsers = Math.round(workload.expectedUsers * mult);
    const projectedPeakRps = Math.round(basePeakRps * mult);
    const projectedStorageGB = Math.round(workload.storageGB * Math.pow(1 + monthlyGrowthPct / 180, m - 1));
    const projectedTransferGB = Math.round(workload.monthlyDataTransferGB * mult);

    const requiredInstances = Math.max(
      policy.minInstances,
      Math.ceil(projectedPeakRps / safePerNodeRps)
    );
    const exceedsCurrentMaxInstances = requiredInstances > policy.maxInstances;
    if (exceedsCurrentMaxInstances && saturationMonth === null) {
      saturationMonth = m;
    }

    const storageAndTransfer =
      projectedStorageGB * ABES_RATE_CARD.STORAGE_PER_GB_MONTHLY_INR +
      projectedTransferGB * ABES_RATE_CARD.DATA_TRANSFER_PER_GB_INR;

    const onDemandCompute =
      requiredInstances * spec.hourlyRateINR * ABES_RATE_CARD.HOURS_PER_MONTH;
    // Hybrid FinOps strategy: 60% steady baseline on 40%-discounted Reserved + 40% elastic On-Demand
    const reservedNodes = Math.max(1, Math.floor(requiredInstances * 0.65));
    const burstNodes = Math.max(0, requiredInstances - reservedNodes);
    const reservedHybridCompute =
      reservedNodes *
        spec.hourlyRateINR *
        (1 - ABES_RATE_CARD.RESERVED_IAAS_DISCOUNT) *
        ABES_RATE_CARD.HOURS_PER_MONTH +
      burstNodes * spec.hourlyRateINR * ABES_RATE_CARD.HOURS_PER_MONTH * 0.55;

    const onDemandMonthlyINR = Math.round(onDemandCompute + storageAndTransfer);
    const reservedHybridMonthlyINR = Math.round(reservedHybridCompute + storageAndTransfer);

    if (reservedHybridMonthlyINR > workload.monthlyBudgetINR && budgetBreachMonth === null) {
      budgetBreachMonth = m;
    }

    cumulativeReservedSavingsINR += Math.max(0, onDemandMonthlyINR - reservedHybridMonthlyINR);

    points.push({
      month: m,
      label: `M${m}`,
      projectedUsers,
      projectedPeakRps,
      projectedStorageGB,
      requiredInstances,
      onDemandMonthlyINR,
      reservedHybridMonthlyINR,
      exceedsCurrentMaxInstances,
      exceedsBudget: reservedHybridMonthlyINR > workload.monthlyBudgetINR,
    });
  }

  const last = points[points.length - 1];
  return {
    horizonMonths,
    monthlyGrowthPct,
    saturationMonth,
    budgetBreachMonth,
    finalMonthUsers: last?.projectedUsers ?? workload.expectedUsers,
    finalMonthPeakRps: last?.projectedPeakRps ?? basePeakRps,
    finalMonthInstances: last?.requiredInstances ?? policy.minInstances,
    cumulativeReservedSavingsINR,
    points,
  };
}

export function runPerformanceSimulation(
  workload: WorkloadConfig,
  tier: InstanceSizeTier,
  nodeCount: number,
  cacheEnabled: boolean
): {
  cpuUtilizationPct: number;
  memoryUtilizationPct: number;
  dbLoadPct: number;
  estimatedP95LatencyMs: number;
  maxSustainableRps: number;
  bottleneckComponent: string;
} {
  const spec = INSTANCE_SPECS[tier];
  const maxSustainableRps = Math.max(1, nodeCount * spec.capacityRps);
  const ratio = workload.peakRps / maxSustainableRps;
  const cpuUtilizationPct = Math.min(99, Math.round(ratio * 74));
  const memoryUtilizationPct = Math.min(97, Math.round(38 + ratio * 44));
  const dbLoadPct = Math.min(
    99,
    Math.round((cacheEnabled ? 0.35 : 0.85) * ratio * 88)
  );
  const queueingPenalty = ratio > 0.78 ? Math.pow(ratio - 0.72, 2) * 520 : ratio * 42;
  const estimatedP95LatencyMs = Math.round(38 + queueingPenalty + (cacheEnabled ? 0 : 28));
  const bottleneckComponent =
    dbLoadPct >= cpuUtilizationPct && dbLoadPct > 70
      ? 'PostgreSQL Pool'
      : cpuUtilizationPct > 80
      ? 'Compute vCPU'
      : 'Healthy Headroom';
  return {
    cpuUtilizationPct,
    memoryUtilizationPct,
    dbLoadPct,
    estimatedP95LatencyMs,
    maxSustainableRps,
    bottleneckComponent,
  };
}

export function runFailureSimulation(
  faultId:
    | 'instance-crash'
    | 'db-overload'
    | 'network-partition'
    | 'traffic-spike-300'
    | 'storage-full'
    | 'regional-outage',
  workload: WorkloadConfig,
  architecture: ArchitectureDefinition
): {
  severity: 'Moderate' | 'High' | 'Critical';
  projectedAvailabilityPct: number;
  capacityLossPct: number;
  estimatedRtoMinutes: number;
  affectedServices: string[];
  impactSummary: string;
  recoveryRecommendations: string[];
} {
  const ha = architecture.multiAz;
  switch (faultId) {
    case 'instance-crash':
      return {
        severity: 'Moderate',
        projectedAvailabilityPct: ha ? 99.96 : 94.2,
        capacityLossPct: 33,
        estimatedRtoMinutes: ha ? 1 : 8,
        affectedServices: ['Compute Pool', 'Ingress ALB'],
        impactSummary: 'Loss of 1 compute host during active diurnal traffic window.',
        recoveryRecommendations: [
          'Maintain >= 2 instances across distinct availability zones.',
          'Keep session state in Redis rather than local instance memory.',
        ],
      };
    case 'db-overload':
      return {
        severity: 'Critical',
        projectedAvailabilityPct: architecture.cacheEnabled ? 99.2 : 86.5,
        capacityLossPct: 65,
        estimatedRtoMinutes: 6,
        affectedServices: ['PostgreSQL Primary', 'API Compute'],
        impactSummary: `Connection pool saturation at ${workload.concurrentUsers} concurrent users.`,
        recoveryRecommendations: [
          'Enable PgBouncer transaction-mode connection pooling.',
          'Offload read-heavy queries to Redis cache & read replica.',
        ],
      };
    case 'network-partition':
      return {
        severity: 'High',
        projectedAvailabilityPct: architecture.cdnEnabled ? 99.7 : 91.4,
        capacityLossPct: 42,
        estimatedRtoMinutes: 4,
        affectedServices: ['DNS', 'Edge CDN', 'VPC Subnet'],
        impactSummary: 'Elevated RTT and packet loss between edge PoP and origin subnet.',
        recoveryRecommendations: [
          'Serve cached static & API responses via CDN stale-while-revalidate.',
          'Configure multi-AZ NAT & load balancer cross-zone routing.',
        ],
      };
    case 'storage-full':
      return {
        severity: 'High',
        projectedAvailabilityPct: 95.8,
        capacityLossPct: 50,
        estimatedRtoMinutes: 10,
        affectedServices: ['Object Storage', 'WAL Volume'],
        impactSummary: 'Write rejections when transactional WAL or media volume reaches 100%.',
        recoveryRecommendations: [
          'Set storage auto-expansion policy and 80% disk utilization alerts.',
          'Archive cold logs to object storage lifecycle tiers.',
        ],
      };
    case 'regional-outage':
      return {
        severity: 'Critical',
        projectedAvailabilityPct: ha ? 98.9 : 72.0,
        capacityLossPct: 80,
        estimatedRtoMinutes: 25,
        affectedServices: ['Primary Region', 'Compute', 'Database'],
        impactSummary: `Control/data-plane disruption in ${workload.dataResidencyRegion}.`,
        recoveryRecommendations: [
          'Replicate PITR backups to a secondary sovereign region.',
          'Maintain OpenTofu blueprint ready for warm-standby promotion.',
        ],
      };
    default:
      return {
        severity: 'Critical',
        projectedAvailabilityPct: architecture.autoscaling.scaleUpDelayHours === 0 ? 99.9 : 96.4,
        capacityLossPct: 58,
        estimatedRtoMinutes: architecture.autoscaling.scaleUpDelayHours * 60 || 5,
        affectedServices: ['Autoscaling Group', 'Load Balancer', 'Database'],
        impactSummary: `Sudden 4× surge (${workload.peakRps * 4} RPS) hits 1-hour VM provisioning delay.`,
        recoveryRecommendations: [
          'Schedule predictive pre-warming 60 minutes ahead of expected surges.',
          'Enable Edge CDN caching and API rate-limiting burst queues.',
        ],
      };
  }
}
