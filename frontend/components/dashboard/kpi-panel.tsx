import { Building2, Gauge, MapPinned } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { Notice } from "@/components/shared/notice";
import { Card } from "@/components/ui/card";
import type { StationKpiDto } from "@/types/member4";
import { formatNumber } from "@/lib/utils";

function KpiColumn({
  kpi,
  fallbackLabel,
  accent,
}: {
  kpi: StationKpiDto;
  fallbackLabel: string;
  accent: "violet" | "sky";
}) {
  const metrics = [
    {
      label: "Total complaints",
      value: formatNumber(kpi.totalComplaints),
      helper: "Complaints recorded in scope",
    },
    {
      label: "Verified FIRs",
      value: formatNumber(kpi.verifiedFirCount),
      helper: `${formatNumber(kpi.verifiedFirRatePercent)}% verification rate`,
    },
    {
      label: "False reports",
      value: formatNumber(kpi.falseReportCount),
      helper: `${formatNumber(kpi.falseReportRejectionRatePercent)}% rejection rate`,
    },
    {
      label: "Avg. Mukhbir response",
      value: `${formatNumber(kpi.avgMukhbirResponseMinutes)} min`,
      helper: `${formatNumber(kpi.avgMukhbirResponseHours)} hours average`,
    },
    {
      label: "Scheduled cases",
      value: formatNumber(kpi.totalScheduledCases),
      helper: `${formatNumber(kpi.pendingCasesCount)} pending · ${formatNumber(kpi.completedCasesCount)} completed`,
    },
    {
      label: "Case completion",
      value: `${formatNumber(kpi.caseCompletionRatePercent)}%`,
      helper: `${formatNumber(kpi.completedCasesCount)} of ${formatNumber(kpi.totalScheduledCases)} completed`,
    },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={
              accent === "violet"
                ? "flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#7c5cff]/25 bg-[#7c5cff]/10 text-[#c4b5fd]"
                : "flex size-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 text-sky-300"
            }
          >
            {kpi.isOverall ? <MapPinned className="size-[18px]" /> : <Building2 className="size-[18px]" />}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-zinc-50">
              {kpi.stationName || fallbackLabel}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {kpi.isOverall ? "System-wide aggregate" : "Your station scope"}
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-1 text-[10px] font-medium text-zinc-400">
          <Gauge className="size-3" />
          KPI
        </span>
      </div>

      <div className="grid grid-cols-2 gap-px bg-white/[0.05]">
        {metrics.map((metric) => (
          <div key={metric.label} className="bg-card px-4 py-4 sm:px-5">
            <p className="text-[11px] font-medium text-zinc-500">{metric.label}</p>
            <p className="mt-1.5 text-lg font-semibold tracking-tight text-zinc-50">{metric.value}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">{metric.helper}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function KpiPanel({
  stationKpi,
  overallKpi,
  kpiError,
}: {
  stationKpi: StationKpiDto | null;
  overallKpi: StationKpiDto | null;
  kpiError: string | null;
}) {
  if (!stationKpi && !overallKpi && !kpiError) return null;

  return (
    <FadeIn delay={0.05}>
      <section aria-labelledby="kpi-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="kpi-heading" className="text-base font-semibold tracking-tight text-zinc-50">
              Operational KPIs
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Officer-only metrics returned by the station and overall KPI endpoints.
            </p>
          </div>
        </div>

        {kpiError ? (
          <Notice tone="warning" title="Some KPI data could not be loaded">
            {kpiError}
          </Notice>
        ) : null}

        <div className="grid gap-4 xl:grid-cols-2">
          {stationKpi ? <KpiColumn kpi={stationKpi} fallbackLabel="Your station" accent="violet" /> : null}
          {overallKpi ? <KpiColumn kpi={overallKpi} fallbackLabel="All stations" accent="sky" /> : null}
        </div>
      </section>
    </FadeIn>
  );
}
