'use client';

import React, { useState } from 'react';
import { AnalyzedPoint } from '@/lib/anomaly-engine';

interface AnomalyChartProps {
  points: AnalyzedPoint[];
  metricName: string;
}

export function AnomalyChart({ points, metricName }: AnomalyChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 text-slate-400">
        No data points to visualize.
      </div>
    );
  }

  const width = 900;
  const height = 320;
  const pad = { top: 24, right: 24, bottom: 42, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allValues = points.flatMap((p) => [p.value, p.upperBound, p.lowerBound]);
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const margin = (rawMax - rawMin) * 0.1 || 10;
  const yMin = Math.max(0, rawMin - margin);
  const yMax = rawMax + margin;

  const xFor = (i: number) =>
    pad.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const yFor = (v: number) =>
    pad.top + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.value).toFixed(1)}`)
    .join(' ');

  const baselinePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.baseline).toFixed(1)}`)
    .join(' ');

  const upperPoints = points.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.upperBound).toFixed(1)}`);
  const lowerPoints = [...points]
    .reverse()
    .map((p, i) => {
      const origIdx = points.length - 1 - i;
      return `${xFor(origIdx).toFixed(1)},${yFor(p.lowerBound).toFixed(1)}`;
    });
  const bandPolygon = [...upperPoints, ...lowerPoints].join(' ');

  const yTicks = 5;
  const tickValues = Array.from({ length: yTicks }, (_, i) =>
    yMin + ((yMax - yMin) / (yTicks - 1)) * i
  );

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-indigo-400" />
            {metricName}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t border-dashed border-slate-400" />
            Expected Baseline
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-indigo-500/20 border border-indigo-500/30" />
            Normal Confidence Band
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-500" />
            Critical Anomaly
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
            Warning
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible select-none"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {/* Horizontal grid lines */}
        {tickValues.map((val, idx) => {
          const y = yFor(val);
          return (
            <g key={idx}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke="#1e293b"
                strokeWidth="1"
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[11px]"
              >
                {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* Confidence band */}
        <polygon points={bandPolygon} fill="rgba(99, 102, 241, 0.10)" />

        {/* Baseline dashed line */}
        <path
          d={baselinePath}
          fill="none"
          stroke="#64748b"
          strokeWidth="1.5"
          strokeDasharray="5 5"
        />

        {/* Actual metric line */}
        <path
          d={linePath}
          fill="none"
          stroke="#818cf8"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {points.map((p, i) => {
          const cx = xFor(i);
          const cy = yFor(p.value);
          const fill = p.isAnomaly
            ? p.severity === 'critical'
              ? '#f43f5e'
              : '#fbbf24'
            : '#818cf8';
          const r = p.isAnomaly ? 6 : hoveredIdx === i ? 5 : 3;

          return (
            <g key={p.date + i}>
              {p.isAnomaly && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={11}
                  fill={p.severity === 'critical' ? 'rgba(244,63,94,0.22)' : 'rgba(251,191,36,0.22)'}
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={fill}
                stroke="#0f172a"
                strokeWidth="1.5"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredIdx(i)}
              />
            </g>
          );
        })}

        {/* X-axis labels (sampled) */}
        {points.map((p, i) => {
          const step = Math.max(1, Math.floor(points.length / 6));
          if (i % step !== 0 && i !== points.length - 1) return null;
          return (
            <text
              key={p.date + i}
              x={xFor(i)}
              y={height - 12}
              textAnchor="middle"
              className="fill-slate-500 text-[11px]"
            >
              {p.date.slice(5)}
            </text>
          );
        })}
      </svg>

      {hovered && (
        <div className="mt-2 rounded-lg border border-slate-700 bg-slate-900/95 px-4 py-2.5 text-xs text-slate-200 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-white">{hovered.date}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                hovered.isAnomaly
                  ? hovered.severity === 'critical'
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-amber-500/20 text-amber-300'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              {hovered.isAnomaly
                ? `${hovered.severity.toUpperCase()} ${hovered.direction.toUpperCase()}`
                : 'NORMAL'}
            </span>
          </div>
          <p className="mt-1 text-slate-300">{hovered.explanation}</p>
        </div>
      )}
    </div>
  );
}
