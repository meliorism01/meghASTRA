import React, { useCallback, useMemo, useState } from 'react';
import {
  Background,
  Connection,
  Controls,
  Edge,
  Handle,
  MarkerType,
  MiniMap,
  Node,
  NodeChange,
  NodeProps,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import {
  Activity,
  AlertTriangle,
  Archive,
  Boxes,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  Download,
  GitFork,
  Globe,
  HardDrive,
  Maximize2,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  Unlink,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { PageHeader, StatusPill } from '@/components/common/UIPrimitives';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';
import {
  DeploymentModel,
  HealthStatus,
  InfrastructureResource,
  ResourceCategory,
  ServiceModel,
} from '@/types/infrastructure';
import { formatINR } from '@/utils/calculations';

const CATEGORY_META: Record<
  ResourceCategory,
  {
    label: string;
    edgeProtocol: string;
    icon: React.ReactNode;
  }
> = {
  users: {
    label: 'Client Ingress',
    edgeProtocol: 'HTTPS',
    icon: <Users className="w-4 h-4" />,
  },
  dns: {
    label: 'Anycast DNS',
    edgeProtocol: 'DNSSEC',
    icon: <Globe className="w-4 h-4" />,
  },
  cdn: {
    label: 'Edge CDN',
    edgeProtocol: 'TLS 1.3',
    icon: <Zap className="w-4 h-4" />,
  },
  security: {
    label: 'WAF & Shield',
    edgeProtocol: 'WAF Inspect',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
  'load-balancer': {
    label: 'Load Balancer',
    edgeProtocol: 'HTTP/2',
    icon: <GitFork className="w-4 h-4" />,
  },
  compute: {
    label: 'Compute IaaS',
    edgeProtocol: 'RPC / TCP',
    icon: <Cpu className="w-4 h-4" />,
  },
  'app-server': {
    label: 'Managed PaaS',
    edgeProtocol: 'App Mesh',
    icon: <Boxes className="w-4 h-4" />,
  },
  cache: {
    label: 'Redis Cache',
    edgeProtocol: 'RESP3',
    icon: <Zap className="w-4 h-4" />,
  },
  database: {
    label: 'PostgreSQL HA',
    edgeProtocol: 'SQL :5432',
    icon: <Database className="w-4 h-4" />,
  },
  storage: {
    label: 'Object Storage',
    edgeProtocol: 'S3 API',
    icon: <HardDrive className="w-4 h-4" />,
  },
  backup: {
    label: 'Backup Vault',
    edgeProtocol: 'PITR Sync',
    icon: <Archive className="w-4 h-4" />,
  },
  monitoring: {
    label: 'OpenTelemetry',
    edgeProtocol: 'OTLP gRPC',
    icon: <Activity className="w-4 h-4" />,
  },
};

function CloudResourceNode({ data, selected }: NodeProps) {
  const res = data.resource as InfrastructureResource;
  const darkCanvas = Boolean(data.darkCanvas);
  const meta = CATEGORY_META[res.category] ?? CATEGORY_META.compute;

  const isCrit = res.health === 'critical';
  const isWarn = !isCrit && (res.health === 'degraded' || res.utilizationPct >= 85);

  const statusDot = isCrit
    ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]'
    : isWarn
    ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]'
    : 'bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.75)]';

  const utilBar = isCrit
    ? 'bg-rose-500'
    : isWarn
    ? 'bg-amber-400'
    : darkCanvas
    ? 'bg-gradient-to-r from-[#2459C9] to-[#5AD1FF]'
    : 'bg-[#2459C9]';

  if (darkCanvas) {
    return (
      <div
        className={`w-[238px] rounded-[18px] bg-[#0B1533]/92 backdrop-blur-md border transition-all overflow-hidden text-white ${
          selected
            ? 'border-[#5AD1FF] ring-2 ring-[#5AD1FF]/40 shadow-[0_0_28px_rgba(90,209,255,0.38)]'
            : isCrit
            ? 'border-rose-400/75 shadow-[0_8px_24px_rgba(244,63,94,0.2)]'
            : isWarn
            ? 'border-amber-400/70'
            : 'border-white/[0.16] hover:border-[#7DB8FF]/60 shadow-[0_10px_26px_rgba(3,10,31,0.45)]'
        }`}
      >
        <Handle
          type="target"
          position={Position.Left}
          className="!w-3 !h-3 !bg-[#050B1F] !border-2 !border-[#5AD1FF] hover:!scale-125 transition-transform"
        />

        <div className="p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#15295E] border border-[#7DB8FF]/30 text-[#7DB8FF] flex items-center justify-center shrink-0">
                {meta.icon}
              </div>
              <div className="min-w-0">
                <div className="text-[9.5px] font-mono uppercase tracking-wider text-[#8FB5EC] leading-none">
                  {meta.label}
                </div>
                <div className="text-[12.5px] font-semibold font-display text-white truncate mt-0.5">
                  {res.name}
                </div>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-white/[0.08] border border-white/15 text-[#E4F2FF] shrink-0">
              <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
              {res.replicas}×
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono text-[#BDD5F7]">
            <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 truncate max-w-[125px]">
              {res.resourceId}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10">
              {res.region.split(' ')[0]}
            </span>
            {res.vcpu && (
              <span className="px-1.5 py-0.5 rounded bg-[#2459C9]/40 border border-[#7DB8FF]/35 text-[#CFE8FF] font-semibold">
                {res.vcpu}vCPU
              </span>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-[#8FB5EC]">Load / Util</span>
              <span className="font-mono font-semibold text-white">{res.utilizationPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/[0.10] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${utilBar}`}
                style={{ width: `${Math.min(100, res.utilizationPct)}%` }}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
            <span className="font-mono font-semibold text-[#7DB8FF]">
              {res.monthlyCostINR > 0 ? `${formatINR(res.monthlyCostINR)}/mo` : 'Client Edge'}
            </span>
            <span className="text-[10px] font-mono text-[#8FB5EC] uppercase">
              {res.provider}
            </span>
          </div>
        </div>

        <Handle
          type="source"
          position={Position.Right}
          className="!w-3 !h-3 !bg-[#5AD1FF] !border-2 !border-[#050B1F] hover:!scale-125 transition-transform"
        />
      </div>
    );
  }

  return (
    <div
      className={`w-[238px] rounded-[18px] bg-white border transition-all overflow-hidden ${
        selected
          ? 'border-[1.5px] border-[#2459C9] ring-3 ring-[#2459C9]/15 shadow-[0_12px_28px_-6px_rgba(36,89,201,0.22)]'
          : isCrit
          ? 'border-rose-400'
          : isWarn
          ? 'border-amber-300'
          : 'border-[#E3E8EE] shadow-[0_6px_18px_-4px_rgba(10,37,64,0.07)] hover:border-[#9CC3FF]'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-3 !h-3 !bg-white !border-2 !border-[#2459C9] hover:!scale-125 transition-transform"
      />

      <div className="p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#EAF4FF] border border-[#CFE8FF] text-[#2459C9] flex items-center justify-center shrink-0">
              {meta.icon}
            </div>
            <div className="min-w-0">
              <div className="text-[9.5px] font-mono uppercase tracking-wider text-[#5C6B80] leading-none">
                {meta.label}
              </div>
              <div className="text-[12.5px] font-semibold font-display text-[#0A2540] truncate mt-0.5">
                {res.name}
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#F6F9FC] border border-[#E3E8EE] text-[#0A2540] shrink-0">
            <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
            {res.replicas}×
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono text-[#425466]">
          <span className="px-1.5 py-0.5 rounded bg-[#F6F9FC] border border-[#E3E8EE] truncate max-w-[125px]">
            {res.resourceId}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#F6F9FC] border border-[#E3E8EE]">
            {res.region.split(' ')[0]}
          </span>
          {res.vcpu && (
            <span className="px-1.5 py-0.5 rounded bg-[#EAF4FF] text-[#2459C9] font-semibold">
              {res.vcpu}vCPU
            </span>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-[#5C6B80]">Load / Util</span>
            <span className="font-mono font-semibold text-[#0A2540]">{res.utilizationPct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#EEF2F7] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${utilBar}`}
              style={{ width: `${Math.min(100, res.utilizationPct)}%` }}
            />
          </div>
        </div>

        <div className="pt-2 border-t border-[#EEF2F7] flex items-center justify-between text-[11px]">
          <span className="font-mono font-semibold text-[#0A2540]">
            {res.monthlyCostINR > 0 ? `${formatINR(res.monthlyCostINR)}/mo` : 'Client Edge'}
          </span>
          <span className="text-[10px] font-mono text-[#5C6B80] uppercase">
            {res.provider}
          </span>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-3 !h-3 !bg-[#2459C9] !border-2 !border-white hover:!scale-125 transition-transform"
      />
    </div>
  );
}

const nodeTypes = { cloudResource: CloudResourceNode };

function CanvasViewportToolbar({
  darkCanvas,
  onToggleTheme,
  onResetLayout,
}: {
  darkCanvas: boolean;
  onToggleTheme: () => void;
  onResetLayout: () => void;
}) {
  const { fitView, zoomIn, zoomOut } = useReactFlow();
  return (
    <Panel position="top-right" className="!m-3 flex items-center gap-1.5">
      <div
        className={`rounded-full backdrop-blur-md border shadow-md px-2 py-1 flex items-center gap-1 text-xs ${
          darkCanvas
            ? 'bg-[#0B1638]/88 border-white/15 text-white'
            : 'bg-white/95 border-[#E3E8EE] text-[#0A2540]'
        }`}
      >
        <button
          onClick={onToggleTheme}
          className={`px-2.5 py-1 rounded-full font-semibold inline-flex items-center gap-1.5 transition-colors ${
            darkCanvas
              ? 'bg-white/10 hover:bg-white/16 text-[#CFE8FF]'
              : 'bg-[#EEF2F7] hover:bg-[#E3E8EE] text-[#0A2540]'
          }`}
          title="Switch between Midnight Cosmos and Light Blueprint"
        >
          {darkCanvas ? <Moon className="w-3 h-3 text-[#5AD1FF]" /> : <Sun className="w-3 h-3 text-[#2459C9]" />}
          {darkCanvas ? 'Cosmos' : 'Blueprint'}
        </button>
        <button
          onClick={() => zoomOut({ duration: 200 })}
          className="px-2 py-1 rounded-full hover:bg-white/10 font-mono font-bold"
          title="Zoom Out"
        >
          −
        </button>
        <button
          onClick={() => zoomIn({ duration: 200 })}
          className="px-2 py-1 rounded-full hover:bg-white/10 font-mono font-bold"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={() => fitView({ padding: 0.16, duration: 300 })}
          className="px-2.5 py-1 rounded-full hover:bg-white/10 font-semibold inline-flex items-center gap-1"
          title="Fit Topology to Viewport"
        >
          <Maximize2 className="w-3 h-3 text-[#5AD1FF]" /> Fit
        </button>
        <button
          onClick={() => {
            onResetLayout();
            setTimeout(() => fitView({ padding: 0.16, duration: 300 }), 60);
          }}
          className="px-2.5 py-1 rounded-full hover:bg-white/10 font-semibold inline-flex items-center gap-1"
          title="Re-synthesize Layout from Workload"
        >
          <RefreshCw className="w-3 h-3" /> Align
        </button>
      </div>
    </Panel>
  );
}

export function ArchitectureDesignerPage() {
  const {
    workload,
    architecture,
    updateArchitectureMeta,
    regenerateArchitectureGraph,
    addArchitectureNode,
    updateResourceNode,
    removeResourceNode,
    connectResourceNodes,
    updateResourcePosition,
  } = useCloudWiseStore();

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('res-compute');
  const [addCategory, setAddCategory] = useState<ResourceCategory>('compute');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [darkCanvas, setDarkCanvas] = useState(true);

  const selectedResource = useMemo(
    () => architecture.resources.find((r) => r.id === selectedNodeId) ?? null,
    [architecture.resources, selectedNodeId]
  );

  const rfNodes = useMemo<Node[]>(
    () =>
      architecture.resources.map((res) => ({
        id: res.id,
        type: 'cloudResource',
        position: res.position,
        selected: res.id === selectedNodeId,
        data: { resource: res, darkCanvas },
      })),
    [architecture.resources, selectedNodeId, darkCanvas]
  );

  const rfEdges = useMemo<Edge[]>(() => {
    const edges: Edge[] = [];
    for (const res of architecture.resources) {
      for (const targetId of res.dependencies) {
        const targetNode = architecture.resources.find((r) => r.id === targetId);
        if (!targetNode) continue;
        const targetMeta = CATEGORY_META[targetNode.category] ?? CATEGORY_META.compute;
        const isCrit = res.health === 'critical' || targetNode.health === 'critical';
        const isWarn =
          !isCrit &&
          (res.health === 'degraded' ||
            targetNode.health === 'degraded' ||
            targetNode.utilizationPct >= 85);

        const strokeColor = isCrit
          ? '#F43F5E'
          : isWarn
          ? '#FBBF24'
          : darkCanvas
          ? '#5AD1FF'
          : '#2459C9';

        edges.push({
          id: `e-${res.id}-${targetId}`,
          source: res.id,
          target: targetId,
          type: 'smoothstep',
          animated: !isCrit,
          label: targetMeta.edgeProtocol,
          labelStyle: {
            fontSize: 9.5,
            fontWeight: 600,
            fill: darkCanvas ? '#DCEEFF' : '#0A2540',
            fontFamily: '"JetBrains Mono", monospace',
          },
          labelBgStyle: {
            fill: darkCanvas ? 'rgba(9, 21, 56, 0.88)' : '#FFFFFF',
            stroke: darkCanvas ? 'rgba(125, 184, 255, 0.25)' : '#E3E8EE',
          },
          labelBgPadding: [6, 3],
          labelBgBorderRadius: 999,
          style: { stroke: strokeColor, strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: strokeColor, width: 16, height: 16 },
        });
      }
    }
    return edges;
  }, [architecture.resources, darkCanvas]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      for (const ch of changes) {
        if (ch.type === 'position' && ch.position && ch.id) {
          updateResourcePosition(ch.id, Math.round(ch.position.x), Math.round(ch.position.y));
        }
      }
    },
    [updateResourcePosition]
  );

  const onConnect = useCallback(
    (conn: Connection) => {
      if (conn.source && conn.target) {
        connectResourceNodes(conn.source, conn.target);
      }
    },
    [connectResourceNodes]
  );

  const disconnectDependency = (sourceId: string, depId: string) => {
    const node = architecture.resources.find((r) => r.id === sourceId);
    if (!node) return;
    updateResourceNode(sourceId, {
      dependencies: node.dependencies.filter((d) => d !== depId),
    });
  };

  const validationChecks = useMemo(() => {
    const cats = new Set(architecture.resources.map((r) => r.category));
    return [
      {
        ok: cats.has('load-balancer'),
        label: 'Ingress Load Balancing',
        detail: cats.has('load-balancer')
          ? 'Application Load Balancer distributes traffic across compute nodes.'
          : 'Single-node direct exposure — add a Load Balancer node.',
      },
      {
        ok: cats.has('security'),
        label: 'Perimeter WAF & DDoS Protection',
        detail: cats.has('security')
          ? 'OWASP WAF & rate limiting active ahead of ingress.'
          : 'Unprotected public ingress — enable WAF Security layer.',
      },
      {
        ok: workload.availabilityTargetPct < 99.95 || architecture.multiAz,
        label: `SLA Alignment (${workload.availabilityTargetPct}%)`,
        detail:
          workload.availabilityTargetPct < 99.95 || architecture.multiAz
            ? 'Multi-AZ redundancy satisfies target availability SLO.'
            : 'Target SLA ≥ 99.95% requires Multi-AZ redundancy.',
      },
      {
        ok: cats.has('backup'),
        label: 'Point-in-Time Disaster Recovery',
        detail: cats.has('backup')
          ? 'Immutable Backup Vault linked to stateful tiers.'
          : 'Stateful database/storage lacks automated backup vault.',
      },
    ];
  }, [architecture.resources, architecture.multiAz, workload.availabilityTargetPct]);

  const totalGraphMonthlyINR = useMemo(
    () => architecture.resources.reduce((sum, r) => sum + r.monthlyCostINR, 0),
    [architecture.resources]
  );

  const healthCounts = useMemo(() => {
    let healthy = 0;
    let warning = 0;
    let critical = 0;
    for (const r of architecture.resources) {
      if (r.health === 'critical') critical++;
      else if (r.health === 'degraded' || r.utilizationPct >= 85) warning++;
      else healthy++;
    }
    return { healthy, warning, critical };
  }, [architecture.resources]);

  const generatedTerraformSnippet = useMemo(() => {
    return `# Generated by CloudWise Architecture Engine (${architecture.version})
# Workload: ${workload.appName} | Model: ${architecture.serviceModel} (${architecture.deploymentModel})

terraform {
  required_version = ">= 1.6.0"
}

locals {
  project_name = "${workload.appName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}"
  region       = "${architecture.primaryRegion.split(' ')[0]}"
  multi_az     = ${architecture.multiAz}
}

${architecture.resources
  .filter((r) => r.category !== 'users')
  .map(
    (r) => `resource "cloudwise_${r.category.replace('-', '_')}" "${r.id.replace(/[^a-z0-9_]/gi, '_')}" {
  name         = "${r.resourceId}"
  replicas     = ${r.replicas}
  monthly_inr  = ${r.monthlyCostINR}
  dependencies = [${r.dependencies.map((d) => `"${d}"`).join(', ')}]
}`
  )
  .join('\n\n')}`;
  }, [architecture, workload.appName]);

  const downloadArchitectureJson = () => {
    const blob = new Blob([JSON.stringify({ workload, architecture }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workload.appName.toLowerCase().replace(/\s+/g, '-')}-architecture.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        section="CloudWise Design · Interactive Topology"
        title="Cloud Architecture Designer &amp; Dependency Graph"
        description="Live React Flow topology backed by the Central Infrastructure Resource Model. Configure service models, inspect protocol streams, and export OpenTofu HCL."
        epistemic="deterministic"
        actions={
          <>
            <button
              onClick={() => setExportModalOpen(true)}
              className="cw-btn-secondary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Code2 className="w-3.5 h-3.5" /> OpenTofu HCL
            </button>
            <button
              onClick={downloadArchitectureJson}
              className="cw-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON Blueprint
            </button>
          </>
        }
      />

      {/* Model Selectors & Layer Toggles Bar */}
      <div className="cw-card p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1.5">Service Model</label>
            <div className="grid grid-cols-3 gap-1 bg-[#EEF2F7] p-1 rounded-full border border-[#E3E8EE]">
              {(['IaaS', 'PaaS', 'SaaS'] as ServiceModel[]).map((sm) => (
                <button
                  key={sm}
                  onClick={() => updateArchitectureMeta({ serviceModel: sm })}
                  className={`py-1 rounded-full font-semibold transition-all ${
                    architecture.serviceModel === sm
                      ? 'bg-[#0B0C14] text-white shadow-2xs'
                      : 'text-[#5C6B80] hover:text-[#0A2540]'
                  }`}
                >
                  {sm}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block font-semibold text-[#0A2540] mb-1.5">Deployment Model</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-[#EEF2F7] p-1 rounded-full border border-[#E3E8EE]">
              {(
                [
                  'Public Cloud',
                  'Private Cloud',
                  'Hybrid Cloud',
                  'Community Cloud',
                ] as DeploymentModel[]
              ).map((dm) => (
                <button
                  key={dm}
                  onClick={() => updateArchitectureMeta({ deploymentModel: dm })}
                  className={`py-1 px-2 rounded-full font-semibold text-[11px] truncate transition-all ${
                    architecture.deploymentModel === dm
                      ? 'bg-[#0B0C14] text-white shadow-2xs'
                      : 'text-[#5C6B80] hover:text-[#0A2540]'
                  }`}
                >
                  {dm.replace(' Cloud', '')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1.5">Add Architecture Node</label>
            <div className="flex gap-1.5">
              <select
                value={addCategory}
                onChange={(e) => setAddCategory(e.target.value as ResourceCategory)}
                className="flex-1 px-3 py-1.5 rounded-full border text-xs font-medium"
              >
                <option value="compute">Compute Instance</option>
                <option value="app-server">Managed App Server</option>
                <option value="database">Database Replica</option>
                <option value="cache">Redis Cache</option>
                <option value="cdn">Edge CDN</option>
                <option value="load-balancer">Load Balancer</option>
                <option value="storage">Object Storage</option>
                <option value="security">WAF / Security</option>
                <option value="backup">Backup Vault</option>
                <option value="monitoring">OpenTelemetry</option>
              </select>
              <button
                onClick={() =>
                  addArchitectureNode(
                    addCategory,
                    `Custom ${CATEGORY_META[addCategory].label}`
                  )
                }
                className="cw-btn-primary px-3.5 py-1.5 inline-flex items-center gap-1 font-semibold shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            {[
              { key: 'multiAz', label: 'Multi-AZ HA' },
              { key: 'cdnEnabled', label: 'Edge CDN' },
              { key: 'wafEnabled', label: 'WAF Shield' },
              { key: 'cacheEnabled', label: 'Redis Cache' },
              { key: 'automatedBackups', label: 'PITR Backup' },
              { key: 'monitoringEnabled', label: 'OpenTelemetry' },
            ].map((toggle) => {
              const checked = Boolean(architecture[toggle.key as keyof typeof architecture]);
              return (
                <label
                  key={toggle.key}
                  className="inline-flex items-center gap-1.5 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      updateArchitectureMeta({ [toggle.key]: e.target.checked })
                    }
                    className="accent-[#2459C9] rounded"
                  />
                  <span className="font-medium text-[#0A2540]">{toggle.label}</span>
                </label>
              );
            })}
          </div>
          <div className="font-mono text-xs font-semibold text-[#2459C9] bg-[#EAF4FF] px-3.5 py-1 rounded-full border border-[#CFE8FF]">
            Topology Rollup: {formatINR(totalGraphMonthlyINR)}/mo
          </div>
        </div>
      </div>

      {/* Main Architecture Canvas + Sticky Configuration & Validation Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div
          className={`xl:col-span-8 2xl:col-span-9 rounded-[24px] overflow-hidden h-[620px] relative border ${
            darkCanvas
              ? 'ut-dark-cosmos cw-dark-flow border-[#1B3A7A]/50'
              : 'bg-white border-[#E3E8EE] shadow-xs'
          }`}
        >
          <ReactFlowProvider>
            <ReactFlow
              nodes={rfNodes}
              edges={rfEdges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onConnect={onConnect}
              onNodeClick={(_, node) => setSelectedNodeId(node.id)}
              fitView
              fitViewOptions={{ padding: 0.16 }}
              minZoom={0.35}
              maxZoom={1.75}
            >
              <Background
                color={darkCanvas ? 'rgba(148, 198, 255, 0.22)' : '#D1D9E2'}
                gap={24}
                size={1.4}
              />

              {/* Top-Left Live Status & Dependency Legend */}
              <Panel position="top-left" className="!m-3">
                <div
                  className={`rounded-full backdrop-blur-md border px-3.5 py-1.5 flex flex-wrap items-center gap-3 text-[11px] ${
                    darkCanvas
                      ? 'bg-[#0B1638]/88 border-white/15 text-white'
                      : 'bg-white/95 border-[#E3E8EE] text-[#0A2540]'
                  }`}
                >
                  <span className="font-semibold font-mono">
                    {architecture.resources.length} Nodes · {rfEdges.length} Streams
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" /> {healthCounts.healthy} Healthy
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-400 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-amber-400" /> {healthCounts.warning} Warning
                  </span>
                  {healthCounts.critical > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-rose-400 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-rose-400" /> {healthCounts.critical} Failed
                    </span>
                  )}
                </div>
              </Panel>

              <CanvasViewportToolbar
                darkCanvas={darkCanvas}
                onToggleTheme={() => setDarkCanvas((v) => !v)}
                onResetLayout={regenerateArchitectureGraph}
              />
              <Controls showInteractive={false} />
              <MiniMap
                nodeStrokeColor={darkCanvas ? '#5AD1FF' : '#2459C9'}
                nodeColor={darkCanvas ? '#153885' : '#EAF4FF'}
                maskColor={
                  darkCanvas ? 'rgba(5, 11, 31, 0.72)' : 'rgba(246, 249, 252, 0.75)'
                }
              />
            </ReactFlow>
          </ReactFlowProvider>
        </div>

        {/* Polished Resource Configuration & Policy Validation Inspector */}
        <div className="xl:col-span-4 2xl:col-span-3 space-y-4">
          <div className="cw-card p-5">
            <div className="flex items-center justify-between border-b border-[#EEF2F7] pb-2.5 mb-3.5">
              <h2 className="text-sm font-semibold font-display text-[#0A2540]">
                Resource Configuration
              </h2>
              {selectedResource && (
                <StatusPill status={selectedResource.category.toUpperCase()} tone="indigo" />
              )}
            </div>

            {selectedResource ? (
              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-[#0A2540] mb-1">Display Name</label>
                  <input
                    value={selectedResource.name}
                    onChange={(e) =>
                      updateResourceNode(selectedResource.id, { name: e.target.value })
                    }
                    className="w-full px-3 py-1.5 border rounded-xl font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0A2540] mb-1">
                    Visual Health State
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['healthy', 'Healthy', 'emerald'],
                        ['degraded', 'Warning', 'amber'],
                        ['critical', 'Failed', 'rose'],
                      ] as const
                    ).map(([val, label, tone]) => {
                      const active = selectedResource.health === val;
                      const activeCls =
                        tone === 'emerald'
                          ? 'bg-[#D3F6EE] border-[#9FE6D8] text-[#065F46]'
                          : tone === 'amber'
                          ? 'bg-[#FFF4D6] border-[#FDE68A] text-[#92400E]'
                          : 'bg-[#FFE8E2] border-[#FFC7B8] text-[#9A2B15]';
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            updateResourceNode(selectedResource.id, { health: val })
                          }
                          className={`py-1.5 rounded-full border text-[11px] font-semibold transition-colors ${
                            active
                              ? activeCls
                              : 'bg-white border-[#E3E8EE] text-[#5C6B80] hover:bg-[#F6F9FC]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">Replicas</label>
                    <input
                      type="number"
                      min={1}
                      max={64}
                      value={selectedResource.replicas}
                      onChange={(e) =>
                        updateResourceNode(selectedResource.id, {
                          replicas: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-full px-2.5 py-1.5 border rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Utilization (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={selectedResource.utilizationPct}
                      onChange={(e) =>
                        updateResourceNode(selectedResource.id, {
                          utilizationPct: Math.max(0, Math.min(100, Number(e.target.value))),
                        })
                      }
                      className="w-full px-2.5 py-1.5 border rounded-xl font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">
                      Monthly Cost (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={200}
                      value={selectedResource.monthlyCostINR}
                      onChange={(e) =>
                        updateResourceNode(selectedResource.id, {
                          monthlyCostINR: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full px-2.5 py-1.5 border rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0A2540] mb-1">Region</label>
                    <input
                      value={selectedResource.region}
                      onChange={(e) =>
                        updateResourceNode(selectedResource.id, { region: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border rounded-xl font-mono text-[11px]"
                    />
                  </div>
                </div>

                <div className="cw-surface-subtle p-3 space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#0A2540]">
                    Downstream Dependencies ({selectedResource.dependencies.length})
                  </div>
                  {selectedResource.dependencies.length === 0 ? (
                    <p className="text-[11px] text-[#5C6B80]">
                      Drag from right port to another node to create a dependency stream.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {selectedResource.dependencies.map((depId) => {
                        const target = architecture.resources.find((x) => x.id === depId);
                        return (
                          <div
                            key={depId}
                            className="flex items-center justify-between bg-white px-2.5 py-1 rounded-lg border border-[#E3E8EE] text-[11px]"
                          >
                            <span className="truncate font-medium text-[#0A2540]">
                              {target?.name || depId}
                            </span>
                            <button
                              onClick={() =>
                                disconnectDependency(selectedResource.id, depId)
                              }
                              className="text-rose-600 hover:text-rose-800 p-0.5"
                              title="Disconnect dependency"
                            >
                              <Unlink className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {selectedResource.id !== 'res-users' && (
                  <button
                    onClick={() => {
                      removeResourceNode(selectedResource.id);
                      setSelectedNodeId(null);
                    }}
                    className="w-full py-1.5 rounded-full border border-rose-200 bg-rose-50/70 hover:bg-rose-50 text-rose-700 font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove Resource Node
                  </button>
                )}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-[#5C6B80]">
                Select any node on the architecture graph to configure sizing, health state, and dependencies.
              </div>
            )}
          </div>

          {/* Policy Validation Suite */}
          <div className="cw-card p-5 space-y-2.5">
            <h2 className="text-sm font-semibold font-display text-[#0A2540]">
              Topology Policy Guardrails
            </h2>
            {validationChecks.map((chk, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-2xl border text-[11px] flex items-start gap-2 ${
                  chk.ok
                    ? 'bg-[#ECFDF5] border-[#9FE6D8] text-[#065F46]'
                    : 'bg-[#FFF9EB] border-[#FDE68A] text-[#78350F]'
                }`}
              >
                {chk.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold">{chk.label}</div>
                  <div className="opacity-90 leading-snug mt-0.5">{chk.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* HCL Export Modal */}
      {exportModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2540]/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setExportModalOpen(false)}
        >
          <div
            className="cw-card max-w-2xl w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-semibold font-display text-[#0A2540]">
                  Generated OpenTofu / Terraform Blueprint
                </h3>
                <p className="text-xs text-[#5C6B80]">
                  Synthesized directly from the active Central Infrastructure Resource Model
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(generatedTerraformSnippet);
                  }}
                  className="cw-btn-primary px-3.5 py-1.5 text-xs font-semibold"
                >
                  Copy HCL
                </button>
                <button
                  onClick={() => setExportModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-[#EEF2F7]"
                >
                  <XCircle className="w-4 h-4 text-[#5C6B80]" />
                </button>
              </div>
            </div>
            <pre className="ut-obsidian-card text-[#E4F2FF] p-4 rounded-2xl text-[11px] font-mono overflow-auto max-h-96">
              {generatedTerraformSnippet}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
