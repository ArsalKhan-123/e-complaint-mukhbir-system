"use client";

import type { ChartDataDto } from "@/types/member4";

interface AnalyticsChartsGridProps {
  charts: ChartDataDto[];
}

const PALETTE = [
  "#0284c7", // sky-600
  "#059669", // emerald-600
  "#d97706", // amber-600
  "#e11d48", // rose-600
  "#7c3aed", // violet-600
  "#475569", // slate-600
];

function DonutChart({ chart }: { chart: ChartDataDto }) {
  const values = chart.series[0]?.values ?? [];
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0);

  if (chart.labels.length === 0 || total === 0) {
    return (
      <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
        No chart data recorded yet.
      </p>
    );
  }

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <svg
        viewBox="0 0 140 140"
        className="h-36 w-36 shrink-0"
        role="img"
        aria-label={chart.title}
      >
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth="18"
          className="text-zinc-100 dark:text-zinc-800"
        />
        {values.map((rawValue, idx) => {
          const val = Math.max(0, rawValue);
          if (val === 0) return null;
          const segmentLength = (val / total) * circumference;
          const dashArray = `${segmentLength} ${circumference - segmentLength}`;
          const dashOffset = -cumulativeOffset;
          cumulativeOffset += segmentLength;

          return (
            <circle
              key={chart.labels[idx] ?? idx}
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke={PALETTE[idx % PALETTE.length]}
              strokeWidth="18"
              strokeDasharray={dashArray}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 70 70)"
            />
          );
        })}
        <text
          x="70"
          y="68"
          textAnchor="middle"
          className="fill-zinc-900 text-lg font-semibold dark:fill-zinc-50"
        >
          {total}
        </text>
        <text
          x="70"
          y="85"
          textAnchor="middle"
          className="fill-zinc-500 text-[10px] uppercase dark:fill-zinc-400"
        >
          Total
        </text>
      </svg>

      <ul className="w-full space-y-2 text-sm">
        {chart.labels.map((label, idx) => {
          const val = values[idx] ?? 0;
          const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
          return (
            <li key={label} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                />
                {label}
              </span>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {val} <span className="text-xs text-zinc-500">({pct}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BarChart({ chart }: { chart: ChartDataDto }) {
  const values = chart.series[0]?.values ?? [];
  const maxVal = Math.max(1, ...values);

  if (chart.labels.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
        No chart data recorded yet.
      </p>
    );
  }

  return (
    <div className="space-y-3" role="img" aria-label={chart.title}>
      {chart.labels.map((label, idx) => {
        const val = values[idx] ?? 0;
        const widthPct = Math.round((Math.max(0, val) / maxVal) * 100);
        return (
          <div key={label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate font-medium text-zinc-700 dark:text-zinc-300">
                {label}
              </span>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">{val}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: PALETTE[idx % PALETTE.length],
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AnalyticsChartsGrid({ charts }: AnalyticsChartsGridProps) {
  if (charts.length === 0) {
    return null;
  }

  return (
    <section aria-label="Analytics charts" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {charts.map((chart) => (
        <article
          key={chart.chartKey}
          className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {chart.title}
            </h3>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {chart.series[0]?.name ?? "Count"}
            </span>
          </div>
          {chart.chartType === "donut" ? <DonutChart chart={chart} /> : <BarChart chart={chart} />}
        </article>
      ))}
    </section>
  );
}
