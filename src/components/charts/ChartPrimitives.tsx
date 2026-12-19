import React from 'react';
import { TooltipProps } from 'recharts';

export const CHART_AXIS_TICK = {
  fontSize: 11,
  fill: '#5C6B80',
  fontFamily: '"JetBrains Mono", Inter, monospace',
};

export const CHART_GRID_PROPS = {
  strokeDasharray: '3 3',
  stroke: '#E3E8EE',
  vertical: false,
};

export const CHART_LEGEND_STYLE: React.CSSProperties = {
  fontSize: '11.5px',
  fontWeight: 600,
  color: '#425466',
  paddingTop: '8px',
};

export function CloudWiseChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: TooltipProps<number, string> & {
  valueFormatter?: (value: number, name: string) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-2xl bg-[#0B0C14]/95 backdrop-blur-md border border-white/15 shadow-xl px-3.5 py-2.5 text-xs min-w-[175px] text-white">
      {label !== undefined && (
        <div className="font-mono font-medium text-[#7DB8FF] pb-1.5 mb-1.5 border-b border-white/10 text-[11px]">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const val = Number(entry.value ?? 0);
          const name = String(entry.name ?? entry.dataKey ?? '');
          const formatted = valueFormatter
            ? valueFormatter(val, name)
            : val.toLocaleString('en-IN');
          return (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#CFE8FF] font-medium">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color || '#5AD1FF' }}
                />
                {name}
              </span>
              <span className="font-mono font-semibold text-white">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
