import {
  Activity,
  AlertTriangle,
  Bot,
  Boxes,
  Calculator,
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
        path: '/overview/command-center',
        icon: LayoutDashboard,
        keywords: ['dashboard', 'home', 'summary', 'health', 'spend'],
      },
      {
        label: 'Workspace Overview',
        path: '/overview/workspace',
        icon: Layers,
        keywords: ['tenant', 'portfolio', 'workspace'],
      },
    ],
  },
  {
    id: 'design',
    title: 'CloudWise Design',
    items: [
      {
        label: 'Workload Intelligence',
        path: '/design/workload',
        icon: Sliders,
        keywords: ['form', 'traffic', 'rps', 'templates', 'college erp', 'estimate'],
      },
      {
        label: 'Architecture Designer',
        path: '/design/architecture',
        icon: Network,
        keywords: ['react flow', 'graph', 'diagram', 'nodes', 'iaas', 'paas'],
      },
      {
        label: 'Resource Recommendations',
        path: '/design/recommendations',
        icon: Sparkles,
        keywords: ['iaas', 'paas', 'saas', 'hybrid', 'explainable'],
      },
      {
        label: 'Architecture Explorer',
        path: '/design/explorer',
        icon: Compass,
        keywords: ['blueprints', 'reference', 'versions'],
      },
    ],
  },
  {
    id: 'simulate',
    title: 'CloudWise Simulate',
    items: [
      {
        label: 'Workload Simulator',
        path: '/simulate/workload',
        icon: TrendingUp,
        keywords: ['24-hour', 'spike', 'curve', 'diurnal'],
      },
      {
        label: 'Autoscaling Simulator',
        path: '/simulate/autoscaling',
        icon: Scale,
        keywords: ['70%', '1-hour delay', 'sla breach', 'instances', 'overprovisioning'],
      },
      {
        label: 'Performance Simulator',
        path: '/simulate/performance',
        icon: Gauge,
        keywords: ['latency', 'cpu', 'memory', 'throughput'],
      },
      {
        label: 'Failure Simulator',
        path: '/simulate/failure',
        icon: Flame,
        keywords: ['chaos', 'outage', 'overload', 'disruption'],
      },
      {
        label: 'Scenario Comparison',
        path: '/simulate/compare',
        icon: Boxes,
        keywords: ['diff', 'side-by-side', 'compare scenarios'],
      },
    ],
  },
  {
    id: 'operate',
    title: 'CloudWise Operate',
    items: [
      {
        label: 'Infrastructure',
        path: '/operate/infrastructure',
        icon: Server,
        keywords: ['inventory', 'resources', 'instances', 'database'],
      },
      {
        label: 'Resource Provisioning',
        path: '/operate/provisioning',
        icon: Rocket,
        keywords: ['wizard', 'terraform', 'opentofu', 'deploy'],
      },
      {
        label: 'Deployment Orchestration',
        path: '/operate/orchestration',
        icon: Workflow,
        badgeKey: 'approvals',
        keywords: ['approvals', 'rollback', 'policy', 'workflow'],
      },
      {
        label: 'Autoscaling Policies',
        path: '/operate/autoscaling-policies',
        icon: CloudCog,
        keywords: ['cooldown', 'min', 'max', 'scaling rules'],
      },
      {
        label: 'Cloud Integrations',
        path: '/operate/integrations',
        icon: Plug,
        keywords: ['aws', 'azure', 'gcp', 'supabase', 'github', 'jenkins'],
      },
    ],
  },
  {
    id: 'monitor',
    title: 'CloudWise Monitor',
    items: [
      {
        label: 'Infrastructure Monitoring',
        path: '/monitor/infrastructure',
        icon: Cpu,
        keywords: ['cpu', 'disk', 'memory', 'network'],
      },
      {
        label: 'Application Monitoring',
        path: '/monitor/application',
        icon: Activity,
        keywords: ['apm', 'response time', 'error rate', 'api'],
      },
      {
        label: 'Service Health',
        path: '/monitor/service-health',
        icon: HeartPulse,
        keywords: ['service map', 'dependencies', 'slo'],
      },
      {
        label: 'Incident Management',
        path: '/monitor/incidents',
        icon: AlertTriangle,
        badgeKey: 'incidents',
        keywords: ['sev-1', 'alerts', 'root cause', 'outage'],
      },
    ],
  },
  {
    id: 'finops',
    title: 'CloudWise FinOps',
    items: [
      {
        label: 'Cost Overview',
        path: '/finops/overview',
        icon: CreditCard,
        keywords: ['rate card', 'abes', 'break-even', 'on-premise', 'comparison'],
      },
      {
        label: 'Cost Explorer',
        path: '/finops/explorer',
        icon: Calculator,
        keywords: ['filter', 'service spend', 'daily cost'],
      },
      {
        label: 'Budget Management',
        path: '/finops/budgets',
        icon: PiggyBank,
        keywords: ['limits', 'thresholds', 'alerts'],
      },
      {
        label: 'Cost Forecasting',
        path: '/finops/forecasting',
        icon: LineChart,
        keywords: ['projection', 'anomalies', 'trend'],
      },
      {
        label: 'Optimization Recommendations',
        path: '/finops/recommendations',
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
        label: 'CI/CD Pipelines',
        path: '/devops/pipelines',
        icon: GitBranch,
        keywords: ['github actions', 'gitlab', 'jenkins'],
      },
      {
        label: 'Build & Deployment Monitoring',
        path: '/devops/builds',
        icon: Radar,
        keywords: ['safety checks', 'build duration', 'deployments'],
      },
      {
        label: 'Failure Analysis',
        path: '/devops/failure-analysis',
        icon: Wrench,
        keywords: ['logs', 'flyway', 'root cause', 'errors'],
      },
      {
        label: 'AI Model Deployment Monitoring',
        path: '/devops/ai-models',
        icon: Database,
        keywords: ['gpu', 'vram', 'inference', 'canary', 'llm'],
      },
    ],
  },
  {
    id: 'intelligence',
    title: 'Intelligence',
    items: [
      {
        label: 'AI Operations Assistant',
        path: '/intelligence/assistant',
        icon: Bot,
        keywords: ['chat', 'ask', 'copilot', 'advisor'],
      },
      {
        label: 'Recommendations',
        path: '/intelligence/recommendations',
        icon: Lightbulb,
        badgeKey: 'recommendations',
        keywords: ['insights', 'actions', 'risks'],
      },
      {
        label: 'Activity & Audit Logs',
        path: '/intelligence/audit-logs',
        icon: FileClock,
        keywords: ['history', 'compliance', 'events', 'security'],
      },
    ],
  },
  {
    id: 'workspace',
    title: 'Workspace',
    items: [
      {
        label: 'Projects',
        path: '/workspace/projects',
        icon: FolderKanban,
        keywords: ['environments', 'create project'],
      },
      {
        label: 'Saved Scenarios',
        path: '/workspace/scenarios',
        icon: Boxes,
        keywords: ['share', 'url', 'library', 'snapshots'],
      },
      {
        label: 'Integrations',
        path: '/workspace/integrations',
        icon: Plug,
        keywords: ['connectors', 'webhooks', 'credentials'],
      },
      {
        label: 'Team Members',
        path: '/workspace/team',
        icon: Users,
        keywords: ['rbac', 'roles', 'invite', 'permissions'],
      },
      {
        label: 'Settings',
        path: '/workspace/settings',
        icon: Settings,
        keywords: ['api keys', 'profile', 'backend url', 'preferences'],
      },
    ],
  },
];
