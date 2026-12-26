import { BarChart3, PieChart } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { EmptyState } from "@/components/shared/data-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ChartDataDto } from "@/types/member4";
import { cn, formatNumber } from "@/lib/utils";

const CHART_COLORS = ["#8b6eff", "#60a5fa", "#34d399", "#fbbf24", "#f472b6", "#a1a1aa"];

function DonutChart({ chart }: { chart: ChartDataDto }) {
  const series = chart.series[0];
  const values = series?.values ?? [];
  const labels = chart.labels ?? [];
  const rows = labels.map((label, index) => ({
    label,
    value: Math.max(0, Number(values[index] ?? 0)),
  }));
  const total = rows.reduce((sum, row) => sum + row.value, 0);

  if (rows.length === 0 || total <= 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No values to chart yet.
      </div>
    );
  }

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const segments = rows.map((row, index) => {
    const preceding = rows.slice(0, index).reduce((sum, entry) => sum + entry.value, 0);
    const fraction = row.value / total;
    return {
      ...row,
      index,
      dash: fraction * circumference,
      offset: -(preceding / total) * circumference,
    };
  });

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
      <div className="relative size-44 shrink-0">
        <svg
          viewBox="0 0 140 140"
          className="size-full -rotate-90"
          role="img"
          aria-label={`${chart.title}: ${rows.map((row) => `${row.label} ${row.value}`).join(", ")}`}
        >
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#222228" strokeWidth="14" />
          {segments.map((segment) => {
            if (segment.value <= 0) return null;
            return (
              <circle
                key={`${segment.label}-${segment.index}`}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={CHART_COLORS[segment.index % CHART_COLORS.length]}
                strokeWidth="14"
                strokeDasharray={`${segment.dash} ${circumference - segment.dash}`}
                strokeDashoffset={segment.offset}
                strokeLinecap="butt"
                className="transition-[stroke-dasharray] duration-500"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tracking-tight text-zinc-50">{formatNumber(total)}</span>
          <span className="mt-0.5 text-[10px] uppercase tracking-wider text-zinc-500">Total</span>
        </div>
      </div>

      <ul className="w-full min-w-0 space-y-2.5">
        {rows.map((row, index) => {
          const percent = total > 0 ? (row.value / total) * 100 : 0;
          return (
            <li key={`${row.label}-${index}`} className="flex items-center gap-2.5 text-xs">
              <span
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate text-zinc-300" title={row.label}>
                {row.label || "Unlabelled"}
              </span>
              <span className="shrink-0 font-medium tabular-nums text-zinc-100">{formatNumber(row.value)}</span>
              <span className="w-11 shrink-0 text-right tabular-nums text-zinc-500">
                {percent.toFixed(0)}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BarChart({ chart }: { chart: ChartDataDto }) {
  const labels = chart.labels ?? [];
  const series = (chart.series ?? []).filter((entry) => entry && Array.isArray(entry.values));
  const allValues = series.flatMap((entry) => entry.values.map((value) => Math.max(0, Number(value) || 0)));
  const max = Math.max(0, ...allValues);

  if (labels.length === 0 || series.length === 0 || max <= 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No values to chart yet.
      </div>
    );
  }

  return (
    <div>
      <div className="relative h-56 pl-8">
        {/* Horizontal guides */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-8 right-0 flex flex-col justify-between">
          {[max, max * 0.75, max * 0.5, max * 0.25, 0].map((tick, index) => (
            <div key={index} className="relative flex items-center">
              <span className="absolute -left-8 w-7 text-right font-mono text-[9px] text-zinc-600">
                {formatNumber(Math.round(tick * 10) / 10)}
              </span>
              <span className="h-px w-full bg-white/[0.055]" />
            </div>
          ))}
        </div>

        <div className="relative flex h-full items-end gap-2">
          {labels.map((label, labelIndex) => (
            <div key={`${label}-${labelIndex}`} className="flex h-full min-w-0 flex-1 flex-col justify-end">
              <div className="flex h-[calc(100%-22px)] items-end justify-center gap-1">
                {series.map((entry, seriesIndex) => {
                  const raw = Math.max(0, Number(entry.values[labelIndex] ?? 0));
                  const heightPercent = max > 0 ? Math.max(raw > 0 ? 3 : 0, (raw / max) * 100) : 0;
                  return (
                    <div
                      key={`${entry.name}-${seriesIndex}`}
                      className="group relative flex h-full max-w-6 flex-1 items-end justify-center"
                      title={`${entry.name} · ${label}: ${formatNumber(raw)}`}
                    >
                      <span
                        className="w-full rounded-t-[4px] transition-all duration-500 group-hover:opacity-80"
                        style={{
                          height: `${heightPercent}%`,
                          background: `linear-gradient(180deg, ${CHART_COLORS[seriesIndex % CHART_COLORS.length]}, ${CHART_COLORS[seriesIndex % CHART_COLORS.length]}66)`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <span
                className="mt-1.5 block h-[18px] truncate text-center text-[10px] leading-[18px] text-zinc-500"
                title={label}
              >
                {label || "—"}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-3">
        {series.map((entry, index) => (
          <span key={`${entry.name}-${index}`} className="inline-flex items-center gap-2 text-[11px] text-zinc-400">
            <span
              className="size-2.5 rounded-[3px]"
              style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
              aria-hidden="true"
            />
            {entry.name}
          </span>
        ))}
        <span className="ml-auto text-[10px] text-zinc-600">Labels: {labels.length}</span>
      </div>
    </div>
  );
}

function ChartCard({ chart, index }: { chart: ChartDataDto; index: number }) {
  const isDonut = chart.chartType?.toLowerCase() === "donut";
  const Icon = isDonut ? PieChart : BarChart3;

  return (
    <FadeIn delay={0.05 + index * 0.06} className="h-full">
      <Card className="flex h-full flex-col">
        <CardHeader className="flex-row items-start justify-between gap-3 pb-1">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.035] text-zinc-300">
                <Icon className="size-4" />
              </span>
              <span className="truncate">{chart.title}</span>
            </CardTitle>
            <CardDescription className="mt-1.5">Aggregated from your role-scoped history.</CardDescription>
          </div>
          <Badge variant="secondary" className="shrink-0 text-[10px] capitalize">
            {chart.chartType || "chart"}
          </Badge>
        </CardHeader>
        <CardContent className={cn("flex-1 pt-4")}>
          {isDonut ? <DonutChart chart={chart} /> : <BarChart chart={chart} />}
        </CardContent>
      </Card>
    </FadeIn>
  );
}

export function AnalyticsCharts({ charts }: { charts: ChartDataDto[] }) {
  return (
    <section aria-labelledby="charts-heading" className="space-y-4">
      <div>
        <h2 id="charts-heading" className="text-base font-semibold tracking-tight text-zinc-50">
          Analytics
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Donut and bar datasets returned by <code className="font-mono text-[11px]">/api/dashboard/charts</code>.
        </p>
      </div>

      {charts.length === 0 ? (
        <EmptyState
          compact
          icon={BarChart3}
          title="No chart datasets yet"
          description="The charts endpoint returned an empty set. Charts will appear as complaints and decisions are recorded."
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {charts.map((chart, index) => (
            <ChartCard key={`${chart.chartKey}-${index}`} chart={chart} index={index} />
          ))}
        </div>
      )}
    </section>
  );
}
