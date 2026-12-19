import {
  Activity,
  AlertTriangle,
  Bot,
  Boxes,
  Building2,
  Calculator,
  CalendarRange,
  CheckCircle2,
  CloudCog,
  Compass,
  Cpu,
  CreditCard,
  Database,
  FileClock,
  Flame,
  FolderKanban,
  Gauge,
  GitBranch,
  Globe,
  HeartPulse,
  Layers,
  LayoutDashboard,
  Lightbulb,
  LineChart,
  Network,
  PiggyBank,
  Plug,
  Radar,
  Rocket,
  Scale,
  Server,
  Settings,
  Sliders,
  Sparkles,
  TrendingUp,
  Users,
  Workflow,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

export interface NavItemConfig {
  label: string;
  path: string;
  icon: LucideIcon;
  badgeKey?: 'approvals' | 'recommendations' | 'incidents';
  keywords?: string[];
}

export interface NavGroupConfig {
  id: string;
  title: string;
  items: NavItemConfig[];
}

export const SIDEBAR_NAVIGATION: NavGroupConfig[] = [
  {
    id: 'overview',
    title: 'Overview',
    items: [
      {
        label: 'Command Center',
        path: '/platform/overview/command-center',
        icon: LayoutDashboard,
        keywords: ['dashboard', 'home', 'summary', 'health', 'spend'],
      },
      {
        label: 'Workspace Overview',
        path: '/platform/overview/workspace',
        icon: Layers,
        keywords: ['tenant', 'portfolio', 'workspace'],
      },
    ],
  },
  {
    id: 'design',
    title: 'Infrastructure Intelligence',
    items: [
      {
        label: 'Workload Intelligence',
        path: '/platform/design/workload',
        icon: Sliders,
        keywords: ['form', 'traffic', 'rps', 'templates', 'college erp', 'estimate'],
      },
      {
        label: 'Architecture Designer',
        path: '/platform/design/architecture',
        icon: Network,
        keywords: ['react flow', 'graph', 'diagram', 'nodes', 'iaas', 'paas'],
      },
      {
        label: 'Cloud Recommendation Engine',
        path: '/platform/design/recommendations',
        icon: Sparkles,
        keywords: ['iaas', 'paas', 'saas', 'hybrid', 'explainable'],
      },
      {
        label: 'Architecture Explorer',
        path: '/platform/design/explorer',
        icon: Compass,
        keywords: ['blueprints', 'reference', 'versions', 'resource model'],
      },
    ],
  },
  {
    id: 'simulate',
    title: 'Simulation',
    items: [
      {
        label: 'Workload Simulation',
        path: '/platform/simulate/workload',
        icon: TrendingUp,
        keywords: ['24-hour', 'spike', 'curve', 'diurnal'],
      },
      {
        label: 'Autoscaling Simulation',
        path: '/platform/simulate/autoscaling',
        icon: Scale,
        keywords: ['70%', '1-hour delay', 'sla breach', 'instances', 'overprovisioning'],
      },
      {
        label: 'Performance Simulation',
        path: '/platform/simulate/performance',
        icon: Gauge,
        keywords: ['latency', 'cpu', 'memory', 'throughput'],
      },
      {
        label: 'Failure Simulation',
        path: '/platform/simulate/failure',
        icon: Flame,
        keywords: ['chaos', 'outage', 'overload', 'disruption'],
      },
      {
        label: 'Capacity Planning',
        path: '/platform/simulate/capacity',
        icon: CalendarRange,
        keywords: ['growth', '12 months', '24 months', 'headroom', 'reserved'],
      },
      {
        label: 'Scenario Comparison',
        path: '/platform/simulate/compare',
        icon: Boxes,
        keywords: ['diff', 'side-by-side', 'compare scenarios'],
      },
    ],
  },
  {
    id: 'operate',
    title: 'Cloud Operations',
    items: [
      {
        label: 'Infrastructure Inventory',
        path: '/platform/operate/infrastructure',
        icon: Server,
        keywords: ['inventory', 'resources', 'instances', 'database'],
      },
      {
        label: 'Resource Provisioning & IaC',
        path: '/platform/operate/provisioning',
        icon: Rocket,
        keywords: ['wizard', 'terraform', 'opentofu', 'deploy'],
      },
      {
        label: 'Orchestration & Approvals',
        path: '/platform/operate/orchestration',
        icon: Workflow,
        badgeKey: 'approvals',
        keywords: ['approvals', 'rollback', 'policy', 'workflow'],
      },
      {
        label: 'Autoscaling Policies',
        path: '/platform/operate/autoscaling-policies',
        icon: CloudCog,
        keywords: ['cooldown', 'min', 'max', 'scaling rules'],
      },
      {
        label: 'Cloud Provider Integrations',
        path: '/platform/operate/integrations',
        icon: Plug,
        keywords: ['aws', 'azure', 'gcp', 'supabase', 'github', 'jenkins'],
      },
    ],
  },
  {
    id: 'monitor',
    title: 'Monitoring',
    items: [
      {
        label: 'Infrastructure Monitoring',
        path: '/platform/monitor/infrastructure',
        icon: Cpu,
        keywords: ['cpu', 'disk', 'memory', 'network', 'utilization'],
      },
      {
        label: 'Application Monitoring',
        path: '/platform/monitor/application',
        icon: Activity,
        keywords: ['apm', 'response time', 'error rate', 'api'],
      },
      {
        label: 'Service Health',
        path: '/platform/monitor/service-health',
        icon: HeartPulse,
        keywords: ['service map', 'dependencies', 'slo'],
      },
      {
        label: 'Incident Management',
        path: '/platform/monitor/incidents',
        icon: AlertTriangle,
        badgeKey: 'incidents',
        keywords: ['sev-1', 'alerts', 'root cause', 'outage'],
      },
    ],
  },
  {
    id: 'finops',
    title: 'FinOps',
    items: [
      {
        label: 'Cost Overview',
        path: '/platform/finops/overview',
        icon: CreditCard,
        keywords: ['rate card', 'abes', 'break-even', 'on-premise', 'comparison'],
      },
      {
        label: 'Cost Explorer',
        path: '/platform/finops/explorer',
        icon: Calculator,
        keywords: ['filter', 'service spend', 'daily cost'],
      },
      {
        label: 'Budget Management',
        path: '/platform/finops/budgets',
        icon: PiggyBank,
        keywords: ['limits', 'thresholds', 'alerts'],
      },
      {
        label: 'Forecasting & Anomalies',
        path: '/platform/finops/forecasting',
        icon: LineChart,
        keywords: ['projection', 'anomalies', 'trend'],
      },
      {
        label: 'Optimization Recommendations',
        path: '/platform/finops/recommendations',
        icon: CheckCircle2,
        badgeKey: 'recommendations',
        keywords: ['savings', 'idle', 'reserved', 'optimization history'],
      },
    ],
  },
  {
    id: 'devops',
    title: 'DevOps Intelligence',
    items: [
      {
        label: 'CI/CD Pipeline Integration',
        path: '/platform/devops/pipelines',
        icon: GitBranch,
        keywords: ['github actions', 'gitlab', 'jenkins'],
      },
      {
        label: 'Build & Deployment Monitoring',
        path: '/platform/devops/builds',
        icon: Radar,
        keywords: ['safety checks', 'build duration', 'deployments'],
      },
      {
        label: 'Failure Analysis',
        path: '/platform/devops/failure-analysis',
        icon: Wrench,
        keywords: ['logs', 'flyway', 'root cause', 'errors'],
      },
      {
        label: 'AI Model Deployment Monitoring',
        path: '/platform/devops/ai-models',
        icon: Database,
        keywords: ['gpu', 'vram', 'inference', 'canary', 'llm'],
      },
    ],
  },
  {
    id: 'intelligence',
    title: 'AI Intelligence',
    items: [
      {
        label: 'Website Intelligence',
        path: '/platform/intelligence/website-audit',
        icon: Globe,
        keywords: [
          'crawler',
          'website audit',
          'qwen',
          'url',
          'questionnaire',
          'pdf report',
          'dns',
          'tls',
        ],
      },
      {
        label: 'AI Operations Assistant',
        path: '/platform/intelligence/assistant',
        icon: Bot,
        keywords: ['chat', 'ask', 'copilot', 'advisor', 'predictive'],
      },
      {
        label: 'Intelligent Recommendations',
        path: '/platform/intelligence/recommendations',
        icon: Lightbulb,
        badgeKey: 'recommendations',
        keywords: ['insights', 'actions', 'risks'],
      },
      {
        label: 'Activity & Audit Trails',
        path: '/platform/intelligence/audit-logs',
        icon: FileClock,
        keywords: ['history', 'compliance', 'events', 'security'],
      },
    ],
  },
  {
    id: 'enterprise',
    title: 'Enterprise & Business',
    items: [
      {
        label: 'Organization & ERP Depts',
        path: '/platform/enterprise/organization',
        icon: Building2,
        keywords: ['organization', 'departments', 'abes', 'erp', 'rbac'],
      },
      {
        label: 'Projects',
        path: '/platform/workspace/projects',
        icon: FolderKanban,
        keywords: ['environments', 'create project'],
      },
      {
        label: 'Saved Scenarios',
        path: '/platform/workspace/scenarios',
        icon: Boxes,
        keywords: ['share', 'url', 'library', 'snapshots', 'transferred'],
      },
      {
        label: 'Team Members & RBAC',
        path: '/platform/workspace/team',
        icon: Users,
        keywords: ['rbac', 'roles', 'invite', 'permissions'],
      },
      {
        label: 'Integrations',
        path: '/platform/workspace/integrations',
        icon: Plug,
        keywords: ['connectors', 'webhooks', 'credentials'],
      },
      {
        label: 'Settings',
        path: '/platform/workspace/settings',
        icon: Settings,
        keywords: ['api keys', 'profile', 'backend url', 'preferences'],
      },
    ],
  },
];
