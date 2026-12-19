import { ApplicationTemplateId, InstanceSizeTier, WorkloadConfig } from '@/types/infrastructure';

/**
 * Official CloudWise / ABES Hackathon Rate Card (Immutable Constants)
 * Do not modify these figures.
 */
export const ABES_RATE_CARD = {
  HOURS_PER_MONTH: 720,
  IAAS_HOURLY_INR: {
    small: 4,   // ₹4/hour -> ₹2,880/month
    medium: 8,  // ₹8/hour -> ₹5,760/month
    large: 16,  // ₹16/hour -> ₹11,520/month
  } as Record<InstanceSizeTier, number>,
  RESERVED_IAAS_DISCOUNT: 0.40, // 40% discount
  PAAS_HOURLY_INR: 6,           // ₹6/hour -> ₹4,320/month per dyno/container unit
  SAAS_PER_USER_MONTHLY_INR: 150, // ₹150/user/month
  ON_PREM_SERVER_UPFRONT_INR: 240000, // ₹2,40,000 upfront per server
  ON_PREM_AMORTIZATION_MONTHS: 36,    // 36 months amortization
  ON_PREM_MONTHLY_POWER_UPKEEP_INR: 3000, // ₹3,000/month power & upkeep
  STORAGE_PER_GB_MONTHLY_INR: 2,      // ₹2/GB/month
  DATA_TRANSFER_PER_GB_INR: 5,        // ₹5/GB
} as const;

/**
 * Deterministic Instance & Platform Capacity Specifications
 * Used across Cost Comparison, Autoscaling Simulator, and Performance Simulator.
 */
export const INSTANCE_SPECS: Record<
  InstanceSizeTier,
  {
    label: string;
    vcpu: number;
    memoryGB: number;
    capacityRps: number;
    hourlyRateINR: number;
  }
> = {
  small: {
    label: 'IaaS Small (2 vCPU · 4 GB)',
    vcpu: 2,
    memoryGB: 4,
    capacityRps: 120,
    hourlyRateINR: ABES_RATE_CARD.IAAS_HOURLY_INR.small,
  },
  medium: {
    label: 'IaaS Medium (4 vCPU · 8 GB)',
    vcpu: 4,
    memoryGB: 8,
    capacityRps: 280,
    hourlyRateINR: ABES_RATE_CARD.IAAS_HOURLY_INR.medium,
  },
  large: {
    label: 'IaaS Large (8 vCPU · 16 GB)',
    vcpu: 8,
    memoryGB: 16,
    capacityRps: 620,
    hourlyRateINR: ABES_RATE_CARD.IAAS_HOURLY_INR.large,
  },
};

export const PAAS_UNIT_CAPACITY_RPS = 200;
export const ON_PREM_SERVER_CAPACITY_RPS = 500;

export const OFFICIAL_AUTOSCALING_DEFAULTS = {
  targetUtilizationPct: 70,
  minInstances: 1,
  maxInstances: 16,
  scaleUpDelayHours: 1,
  cooldownMinutes: 15,
} as const;

export const TRAFFIC_PRESETS: Record<
  string,
  { name: string; description: string; pattern: number[] }
> = {
  campusDiurnal: {
    name: 'Academic / Business Hours',
    description: 'Morning attendance & exam registration surge (08:00–17:00), quiet overnight.',
    pattern: [18, 14, 12, 12, 16, 35, 85, 190, 340, 420, 390, 360, 310, 350, 380, 330, 260, 190, 140, 110, 85, 60, 38, 24],
  },
  mealRush: {
    name: 'Dual Peak (Lunch & Dinner)',
    description: 'Sharp midday lunch rush (12:00–14:00) and evening dinner surge (19:00–22:00).',
    pattern: [45, 25, 18, 14, 15, 22, 48, 95, 140, 165, 230, 480, 640, 520, 260, 190, 220, 340, 590, 820, 760, 510, 240, 95],
  },
  flashSale: {
    name: 'Flash Sale / Sudden 4x Spike',
    description: 'Baseline steady traffic interrupted by an abrupt 10:00 AM campaign spike.',
    pattern: [90, 75, 65, 60, 65, 80, 120, 180, 240, 290, 1120, 980, 680, 490, 440, 420, 460, 520, 580, 610, 540, 390, 230, 130],
  },
  saasGlobal: {
    name: 'Global Multi-Region SaaS',
    description: 'Sustained multi-timezone B2B API load with low variance.',
    pattern: [180, 175, 190, 210, 230, 250, 280, 310, 340, 360, 375, 380, 370, 385, 395, 390, 365, 340, 310, 285, 260, 235, 210, 195],
  },
  batchInference: {
    name: 'AI Inference + Nightly Batch',
    description: 'Daytime interactive LLM/vision requests plus 01:00–04:00 batch embedding pipeline.',
    pattern: [320, 540, 580, 510, 290, 160, 180, 240, 350, 430, 460, 480, 450, 470, 490, 465, 430, 380, 320, 280, 250, 240, 260, 290],
  },
};

export const APPLICATION_TEMPLATES: Record<
  ApplicationTemplateId,
  {
    id: ApplicationTemplateId;
    name: string;
    badge: string;
    summary: string;
    workload: WorkloadConfig;
  }
> = {
  'college-erp': {
    id: 'college-erp',
    name: 'College ERP',
    badge: 'ABES Benchmark',
    summary: 'Campus attendance, fee portal, LMS & exam result publishing with strict Indian data residency.',
    workload: {
      appName: 'ABES CampusOne ERP',
      templateId: 'college-erp',
      appType: 'Enterprise Portal',
      description: 'Unified university ERP handling student attendance, timetable scheduling, fee collection, and high-concurrency semester result publication.',
      appCategory: 'Education',
      expectedUsers: 6500,
      concurrentUsers: 950,
      peakRps: 420,
      storageGB: 800,
      monthlyDataTransferGB: 1200,
      osControlRequired: false,
      strictDataResidency: true,
      dataResidencyRegion: 'ap-south-1 (Mumbai)',
      monthlyBudgetINR: 45000,
      availabilityTargetPct: 99.9,
      maxLatencyMs: 180,
      hourlyTrafficRps: [...TRAFFIC_PRESETS.campusDiurnal.pattern],
    },
  },
  'food-delivery': {
    id: 'food-delivery',
    name: 'Food Delivery Platform',
    badge: 'High Burst',
    summary: 'Real-time order dispatch, rider GPS telemetry & dual lunch/dinner traffic spikes.',
    workload: {
      appName: 'QuickBite Hyperlocal',
      templateId: 'food-delivery',
      appType: 'Mobile + API Backend',
      description: 'Real-time restaurant discovery, live courier tracking, and payment checkout experiencing sharp lunch and dinner surges.',
      appCategory: 'Logistics & Commerce',
      expectedUsers: 45000,
      concurrentUsers: 3800,
      peakRps: 820,
      storageGB: 1500,
      monthlyDataTransferGB: 3400,
      osControlRequired: true,
      strictDataResidency: true,
      dataResidencyRegion: 'ap-south-1 (Mumbai)',
      monthlyBudgetINR: 85000,
      availabilityTargetPct: 99.95,
      maxLatencyMs: 120,
      hourlyTrafficRps: [...TRAFFIC_PRESETS.mealRush.pattern],
    },
  },
  ecommerce: {
    id: 'ecommerce',
    name: 'E-commerce Platform',
    badge: 'Flash Spikes',
    summary: 'Catalog search, cart checkout, CDN media & promotional campaign burst resilience.',
    workload: {
      appName: 'CartPulse Storefront',
      templateId: 'ecommerce',
      appType: 'Microservices Platform',
      description: 'Multi-vendor storefront with Redis cart state, Elastic product catalog, and sudden flash-sale traffic bursts.',
      appCategory: 'Retail E-Commerce',
      expectedUsers: 80000,
      concurrentUsers: 5200,
      peakRps: 1120,
      storageGB: 2400,
      monthlyDataTransferGB: 5200,
      osControlRequired: true,
      strictDataResidency: false,
      dataResidencyRegion: 'ap-south-1 (Mumbai)',
      monthlyBudgetINR: 110000,
      availabilityTargetPct: 99.99,
      maxLatencyMs: 100,
      hourlyTrafficRps: [...TRAFFIC_PRESETS.flashSale.pattern],
    },
  },
  'saas-app': {
    id: 'saas-app',
    name: 'SaaS Application',
    badge: 'Steady Multi-Tenant',
    summary: 'B2B multi-tenant workflow API, PostgreSQL RLS, background workers & steady global traffic.',
    workload: {
      appName: 'FlowLedger B2B SaaS',
      templateId: 'saas-app',
      appType: 'Web Application',
      description: 'Multi-tenant B2B billing and workflow automation SaaS with predictable API traffic and strict tenant isolation.',
      appCategory: 'B2B SaaS',
      expectedUsers: 4200,
      concurrentUsers: 620,
      peakRps: 395,
      storageGB: 650,
      monthlyDataTransferGB: 950,
      osControlRequired: false,
      strictDataResidency: false,
      dataResidencyRegion: 'us-east-1 (N. Virginia)',
      monthlyBudgetINR: 38000,
      availabilityTargetPct: 99.95,
      maxLatencyMs: 150,
      hourlyTrafficRps: [...TRAFFIC_PRESETS.saasGlobal.pattern],
    },
  },
  cms: {
    id: 'cms',
    name: 'Content Management System',
    badge: 'Read-Heavy + CDN',
    summary: 'Editorial publishing portal with high cache hit ratio and low origin compute footprint.',
    workload: {
      appName: 'VergePress Editorial CMS',
      templateId: 'cms',
      appType: 'Web Application',
      description: 'Digital media publishing engine offloading 88% of static & media traffic to edge CDN nodes.',
      appCategory: 'Media & Publishing',
      expectedUsers: 12000,
      concurrentUsers: 480,
      peakRps: 210,
      storageGB: 1100,
      monthlyDataTransferGB: 2800,
      osControlRequired: false,
      strictDataResidency: false,
      dataResidencyRegion: 'eu-central-1 (Frankfurt)',
      monthlyBudgetINR: 28000,
      availabilityTargetPct: 99.9,
      maxLatencyMs: 140,
      hourlyTrafficRps: [40, 32, 28, 25, 30, 45, 80, 130, 175, 200, 210, 195, 185, 190, 205, 195, 170, 150, 135, 120, 95, 75, 58, 46],
    },
  },
  'ai-ml': {
    id: 'ai-ml',
    name: 'AI/ML Application',
    badge: 'Compute & Memory Intensive',
    summary: 'RAG document pipeline, vector search & model inference gateway requiring custom OS/runtime.',
    workload: {
      appName: 'CortexServe Inference Gateway',
      templateId: 'ai-ml',
      appType: 'AI/ML Inference Service',
      description: 'Custom containerized Python/FastAPI inference gateway with GPU/SIMD kernel tuning and vector embeddings store.',
      appCategory: 'AI / Data Intensive',
      expectedUsers: 3500,
      concurrentUsers: 540,
      peakRps: 580,
      storageGB: 3200,
      monthlyDataTransferGB: 2100,
      osControlRequired: true,
      strictDataResidency: true,
      dataResidencyRegion: 'ap-south-1 (Mumbai)',
      monthlyBudgetINR: 95000,
      availabilityTargetPct: 99.95,
      maxLatencyMs: 220,
      hourlyTrafficRps: [...TRAFFIC_PRESETS.batchInference.pattern],
    },
  },
  custom: {
    id: 'custom',
    name: 'Custom Application',
    badge: 'Blank Blueprint',
    summary: 'Define custom RPS, concurrency, compliance, and OS control requirements from scratch.',
    workload: {
      appName: 'Custom Cloud Workload',
      templateId: 'custom',
      appType: 'Web Application',
      description: 'Custom application workload tailored to bespoke organizational SLAs and cost targets.',
      appCategory: 'General',
      expectedUsers: 120,
      concurrentUsers: 45,
      peakRps: 95,
      storageGB: 150,
      monthlyDataTransferGB: 200,
      osControlRequired: false,
      strictDataResidency: false,
      dataResidencyRegion: 'ap-south-1 (Mumbai)',
      monthlyBudgetINR: 20000,
      availabilityTargetPct: 99.9,
      maxLatencyMs: 200,
      hourlyTrafficRps: [20, 18, 15, 15, 18, 25, 42, 65, 85, 95, 92, 88, 80, 86, 90, 84, 72, 60, 48, 40, 35, 30, 25, 22],
    },
  },
};
