import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import { SoundFieldCanvas } from '@/components/common/SoundFieldCanvas';

export type EpistemicSource =
  | 'deterministic'
  | 'simulated'
  | 'demo-telemetry'
  | 'ai-advisory'
  | 'connected-api';

/**
 * Exact 5-Bar Vertical Waveform Brand & Pill Glyph from the Reference Screenshots
 */
export function WaveformGlyph({
  colorClass = 'bg-current',
  size = 'md',
}: {
  colorClass?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const heights =
    size === 'sm'
      ? [5, 10, 13, 8, 5]
      : size === 'lg'
      ? [10, 20, 26, 17, 10]
      : [7, 14, 18, 12, 7];
  const barW = size === 'sm' ? 'w-[2px]' : size === 'lg' ? 'w-[3px]' : 'w-[2.5px]';
  const gap = size === 'sm' ? 'gap-[2px]' : 'gap-[2.5px]';

  return (
    <span className={`inline-flex items-center ${gap} shrink-0`} aria-hidden="true">
      {heights.map((h, idx) => (
        <span
          key={idx}
          className={`${barW} rounded-full ${colorClass}`}
          style={{ height: `${h}px` }}
        />
      ))}
    </span>
  );
}

/**
 * Exact Architectural 1px Section Rule with Left & Right Square Intersection Nodes
 * (Reproduced from Screenshots 1, 3, 4 & `framer-5gbWm`)
 */
export function SectionRule({ flush = false }: { flush?: boolean }) {
  return (
    <div
      className={`relative h-px bg-[#E3E8EE] my-2 ${
        flush ? '-mx-4 sm:-mx-7 lg:-mx-10' : 'w-full'
      }`}
      aria-hidden="true"
    >
      <span className="absolute -left-[4px] -top-[3px] w-[7px] h-[7px] rounded-[1.5px] bg-white border border-[#D1D9E2]" />
      <span className="absolute -right-[4px] -top-[3px] w-[7px] h-[7px] rounded-[1.5px] bg-white border border-[#D1D9E2]" />
      <div
        className="absolute top-0 left-[14%] h-px w-56 opacity-85"
        style={{
          background:
            'linear-gradient(90deg, rgba(216,244,255,0) 0%, #7DB8FF 50%, #2459C9 88%, rgba(36,89,201,0) 100%)',
        }}
      />
    </div>
  );
}

export function EyebrowPill({
  label,
  variant = 'light',
}: {
  label: string;
  variant?: 'light' | 'dark';
}) {
  if (variant === 'dark') {
    return (
      <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.08] border border-white/[0.18] text-[12px] font-medium text-[#CFE8FF] backdrop-blur-md">
        <WaveformGlyph size="sm" colorClass="bg-[#7DB8FF]" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EAF4FF] border border-[#CFE8FF] text-[12px] font-semibold text-[#2459C9]">
      <WaveformGlyph size="sm" colorClass="bg-[#2459C9]" />
      {label}
    </span>
  );
}

export function EpistemicBadge({
  source,
  onDark = false,
}: {
  source: EpistemicSource;
  onDark?: boolean;
}) {
  if (onDark) {
    const darkLabels: Record<EpistemicSource, string> = {
      deterministic: 'Deterministic Formula',
      simulated: 'Simulated Outcome',
      'demo-telemetry': 'Demo Telemetry',
      'ai-advisory': 'AI Advisory',
      'connected-api': 'Verified Backend API',
    };
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-medium bg-white/[0.1] border border-white/[0.2] text-[#E4F6FF]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#5AD1FF]" />
        {darkLabels[source]}
      </span>
    );
  }

  const styles: Record<
    EpistemicSource,
    { label: string; className: string; dot: string }
  > = {
    deterministic: {
      label: 'Deterministic Formula',
      className: 'bg-[#EAF4FF] text-[#1D4ED8] border-[#CFE8FF]',
      dot: 'bg-[#2459C9]',
    },
    simulated: {
      label: 'Simulated Outcome',
      className: 'bg-sky-50 text-sky-800 border-sky-200',
      dot: 'bg-[#5AD1FF]',
    },
    'demo-telemetry': {
      label: 'DEMO TELEMETRY',
      className: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-[#FF8A6B]',
    },
    'ai-advisory': {
      label: 'AI Advisory',
      className: 'bg-[#EEEAFF] text-[#4C35B5] border-[#D8CEFF]',
      dot: 'bg-[#8F7BFF]',
    },
    'connected-api': {
      label: 'LIVE BACKEND API',
      className: 'bg-[#D3F6EE] text-[#065F46] border-[#9FE6D8]',
      dot: 'bg-[#10B981]',
    },
  };

  const item = styles[source];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium border ${item.className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
      {item.label}
    </span>
  );
}

/**
 * Module PageHeader — Reconstructs the Signature Midnight-to-Cobalt-to-Ice
 * SoundField Sky Banner from Screenshots 5 & 6 so every module shares the
 * authentic Undertone background atmosphere and typography!
 */
export function PageHeader({
  section,
  title,
  description,
  epistemic,
  actions,
}: {
  section: string;
  title: string;
  description: string;
  epistemic?: EpistemicSource;
  actions?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-[24px] ut-hero-sky border border-[#1A3B8B]/40 px-6 sm:px-8 py-6 sm:py-7 mb-6 text-white shadow-[0_16px_40px_-14px_rgba(10,31,77,0.35)]">
      {/* Horizon radial glow + Authentic SoundField vertical bar canvas */}
      <div className="pointer-events-none absolute inset-0 ut-horizon-glow" />
      <SoundFieldCanvas
        clear={0.58}
        step={14}
        speed={0.75}
        className="absolute inset-0 w-full h-full opacity-95"
      />
      {/* Left-aligned title readability scrim so SoundField bars shine on the right & horizon without crossing text */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(5, 14, 41, 0.94) 0%, rgba(10, 31, 77, 0.86) 46%, rgba(18, 52, 128, 0.18) 76%, rgba(18, 52, 128, 0) 100%)',
        }}
      />
      {/* Subtle horizon line */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.85) 30%, rgba(255,255,255,0.85) 70%, transparent 100%)',
        }}
      />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
            <EyebrowPill label={section} variant="dark" />
            {epistemic && <EpistemicBadge source={epistemic} onDark />}
          </div>
          <h1 className="text-2xl sm:text-[28px] font-semibold font-display !text-white tracking-[-0.03em] leading-[1.15]">
            {title}
          </h1>
          <p className="text-xs sm:text-[13.5px] text-[#E4F2FF]/90 mt-2 max-w-3xl leading-relaxed">
            {description}
          </p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 text-[#0A2540] [&_.cw-btn-primary]:!bg-white [&_.cw-btn-primary]:!text-[#0A2540] [&_.cw-btn-primary]:!border-white [&_.cw-btn-secondary]:!bg-[#0B1739]/55 [&_.cw-btn-secondary]:!text-white [&_.cw-btn-secondary]:!border-white/25 [&_.cw-btn-secondary]:backdrop-blur-md">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Clean Undertone Architectural Metric Card (Screenshots 3 & 4 style:
 * crisp `#0A2540` Hanken Grotesk tabular figures, `#5C6B80` captions,
 * soft rounded-xl `#FFFFFF` bordered icon badge, zero rainbow top stripes)
 */
export function MetricCard({
  label,
  value,
  subtext,
  trend,
  trendTone = 'neutral',
  icon,
}: {
  label: string;
  value: string;
  subtext?: string;
  trend?: string;
  trendTone?: 'positive' | 'warning' | 'critical' | 'neutral';
  icon?: ReactNode;
}) {
  const toneClasses = {
    positive: 'bg-[#D3F6EE] text-[#065F46] border-[#9FE6D8]',
    warning: 'bg-[#FFF4D6] text-[#92400E] border-[#FDE68A]',
    critical: 'bg-[#FFE8E2] text-[#9A2B15] border-[#FFC7B8]',
    neutral: 'bg-[#EEF2F7] text-[#425466] border-[#D1D9E2]',
  };

  return (
    <div className="cw-card cw-card-interactive p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[12.5px] font-medium text-[#425466] leading-snug">{label}</span>
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-[#F6F9FC] border border-[#E3E8EE] shadow-[0_2px_6px_rgba(10,37,64,0.04)] flex items-center justify-center text-[#0A2540] shrink-0">
            {icon}
          </div>
        )}
      </div>
      <div className="mt-3.5">
        <div
          className="text-2xl sm:text-[28px] font-semibold font-display text-[#0A2540] leading-none tracking-[-0.03em]"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {value}
        </div>
        <div className="mt-3 pt-2.5 border-t border-[#EEF2F7] flex items-center justify-between gap-2 flex-wrap">
          {subtext && (
            <span className="text-[11.5px] text-[#5C6B80] truncate max-w-full">{subtext}</span>
          )}
          {trend && (
            <span
              className={`text-[10.5px] font-mono font-medium px-2.5 py-0.5 rounded-full border ${toneClasses[trendTone]}`}
            >
              {trend}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function StatusPill({
  status,
  tone = 'indigo',
}: {
  status: string;
  tone?: 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate' | 'obsidian';
}) {
  const map = {
    emerald: 'bg-[#D3F6EE] text-[#065F46] border-[#9FE6D8]',
    amber: 'bg-[#FFF4D6] text-[#92400E] border-[#FDE68A]',
    rose: 'bg-[#FFE8E2] text-[#9A2B15] border-[#FFC7B8]',
    indigo: 'bg-[#EAF4FF] text-[#2459C9] border-[#CFE8FF]',
    slate: 'bg-[#EEF2F7] text-[#425466] border-[#D1D9E2]',
    obsidian: 'bg-[#0B0C14] text-white border-[#0B0C14]',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${map[tone]}`}
    >
      {status}
    </span>
  );
}

export function NoticeBanner({
  title,
  children,
  tone = 'info',
}: {
  title: string;
  children: ReactNode;
  tone?: 'info' | 'warning' | 'success';
}) {
  const cfg = {
    info: {
      bg: 'bg-[#F6F9FC] border-[#CFE8FF] text-[#0A2540]',
      icon: <Info className="w-4 h-4 text-[#2459C9] shrink-0 mt-0.5" />,
    },
    warning: {
      bg: 'bg-[#FFF9EB] border-[#FDE68A] text-[#78350F]',
      icon: <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />,
    },
    success: {
      bg: 'bg-[#ECFDF5] border-[#9FE6D8] text-[#065F46]',
      icon: <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />,
    },
  }[tone];

  return (
    <div className={`rounded-2xl border px-4 py-3.5 flex items-start gap-3 text-xs ${cfg.bg}`}>
      {cfg.icon}
      <div>
        <div className="font-semibold mb-0.5">{title}</div>
        <div className="leading-relaxed text-[#425466]">{children}</div>
      </div>
    </div>
  );
}

export function EmptyStateBox({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="cw-card p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-2xl bg-[#0B0C14] text-white flex items-center justify-center mb-3.5 shadow-md">
        <WaveformGlyph size="md" colorClass="bg-white" />
      </div>
      <h3 className="text-base font-semibold font-display text-[#0A2540]">{title}</h3>
      <p className="text-xs text-[#425466] max-w-md mt-1.5 mb-5 leading-relaxed">{description}</p>
      {action}
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CloudWise UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F9FC]">
          <div className="cw-card max-w-lg w-full p-6">
            <div className="flex items-center gap-2 text-rose-600 font-bold text-base mb-2">
              <Sparkles className="w-5 h-5" />
              CloudWise Module Recovery
            </div>
            <p className="text-xs text-[#425466] mb-3">
              A component encountered an unexpected state error:{' '}
              <code className="font-mono text-rose-700">{this.state.message}</code>
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="cw-btn-primary px-4 py-2 text-xs font-semibold"
              >
                Retry Render
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('cloudwise-platform-store-v1');
                  window.location.href = '/';
                }}
                className="cw-btn-secondary px-4 py-2 text-xs font-semibold"
              >
                Reset Local Workspace Cache
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
