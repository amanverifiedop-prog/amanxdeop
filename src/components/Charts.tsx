import React, { useState } from 'react';

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
  subLabel?: string;
}

export const DonutChart: React.FC<{
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  centerLabel?: string;
  subLabel?: string;
}> = ({
  percentage,
  size = 160,
  strokeWidth = 14,
  color = '#06B6D4',
  centerLabel,
  subLabel,
}) => {
  const clamped = Math.min(100, Math.max(0, percentage));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-800"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
          {centerLabel ?? `${clamped}%`}
        </span>
        {subLabel && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {subLabel}
          </span>
        )}
      </div>
    </div>
  );
};

export const BarChartSVG: React.FC<{
  data: BarDatum[];
  maxValue?: number;
  unit?: string;
  height?: number;
  emptyText?: string;
}> = ({
  data,
  maxValue,
  unit = '',
  height = 220,
  emptyText = 'No data recorded yet.',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-xs text-slate-500 dark:text-slate-400"
        style={{ height }}
      >
        {emptyText}
      </div>
    );
  }

  const computedMax = Math.max(
    maxValue ?? 0,
    ...data.map((d) => d.value),
    1
  );

  const svgWidth = 600;
  const padLeft = 40;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 34;
  const chartW = svgWidth - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const barStep = chartW / data.length;
  const barW = Math.min(44, Math.max(10, barStep * 0.56));

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${svgWidth} ${height}`}
        className="w-full h-auto overflow-visible select-none"
        role="img"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padTop + chartH - ratio * chartH;
          const val = Math.round(computedMax * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                y1={y}
                x2={svgWidth - padRight}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray={ratio === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
              >
                {val}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const barH = Math.max(0, (d.value / computedMax) * chartH);
          const x = padLeft + idx * barStep + (barStep - barW) / 2;
          const y = padTop + chartH - barH;
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={`${d.label}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(barH, d.value > 0 ? 3 : 0)}
                rx={4}
                fill={d.color || '#06B6D4'}
                opacity={hoveredIdx === null || isHovered ? 0.92 : 0.45}
                className="transition-opacity duration-150"
              />
              <text
                x={x + barW / 2}
                y={height - 12}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[10px]"
              >
                {d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label}
              </text>
              {isHovered && (
                <g>
                  <rect
                    x={Math.min(Math.max(x + barW / 2 - 46, 4), svgWidth - 96)}
                    y={Math.max(4, y - 30)}
                    width={92}
                    height={22}
                    rx={6}
                    className="fill-slate-900 dark:fill-slate-100"
                  />
                  <text
                    x={Math.min(Math.max(x + barW / 2, 50), svgWidth - 50)}
                    y={Math.max(19, y - 15)}
                    textAnchor="middle"
                    className="fill-white dark:fill-slate-900 text-[10px] font-mono font-semibold"
                  >
                    {d.value}
                    {unit}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export interface LinePoint {
  label: string;
  value: number;
  detail?: string;
}

export const LineChartSVG: React.FC<{
  points: LinePoint[];
  maxValue?: number;
  unit?: string;
  color?: string;
  height?: number;
  emptyText?: string;
}> = ({
  points,
  maxValue = 100,
  unit = '%',
  color = '#8B5CF6',
  height = 220,
  emptyText = 'Add entries to view trend chart.',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-xs text-slate-500 dark:text-slate-400"
        style={{ height }}
      >
        {emptyText}
      </div>
    );
  }

  const svgWidth = 600;
  const padLeft = 40;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 34;
  const chartW = svgWidth - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const computedMax = Math.max(maxValue, ...points.map((p) => p.value), 1);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? padLeft + chartW / 2
        : padLeft + (idx / (points.length - 1)) * chartW;
    const y = padTop + chartH - (p.value / computedMax) * chartH;
    return { x, y, ...p };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `M ${coords[0].x},${padTop + chartH} L ${coords
          .map((c) => `${c.x},${c.y}`)
          .join(' L ')} L ${coords[coords.length - 1].x},${padTop + chartH} Z`
      : '';

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${svgWidth} ${height}`}
        className="w-full h-auto overflow-visible select-none"
        role="img"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padTop + chartH - ratio * chartH;
          const val = Math.round(computedMax * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                y1={y}
                x2={svgWidth - padRight}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray={ratio === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
              >
                {val}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill={color} opacity={0.12} />}

        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke={color}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polylinePoints}
          />
        )}

        {coords.map((c, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={`${c.label}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle
                cx={c.x}
                cy={c.y}
                r={isHovered ? 6 : 4}
                fill={color}
                className="stroke-white dark:stroke-[#0F172A]"
                strokeWidth={2}
              />
              {(points.length <= 10 || idx === 0 || idx === points.length - 1 || idx % 2 === 0) && (
                <text
                  x={c.x}
                  y={height - 12}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px]"
                >
                  {c.label}
                </text>
              )}
              {isHovered && (
                <g>
                  <rect
                    x={Math.min(Math.max(c.x - 58, 4), svgWidth - 120)}
                    y={Math.max(4, c.y - 34)}
                    width={116}
                    height={24}
                    rx={6}
                    className="fill-slate-900 dark:fill-slate-100"
                  />
                  <text
                    x={Math.min(Math.max(c.x, 62), svgWidth - 62)}
                    y={Math.max(20, c.y - 18)}
                    textAnchor="middle"
                    className="fill-white dark:fill-slate-900 text-[10px] font-mono font-semibold"
                  >
                    {c.value}
                    {unit} {c.detail ? `· ${c.detail.slice(0, 10)}` : ''}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
