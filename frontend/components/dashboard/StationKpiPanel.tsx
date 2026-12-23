"use client";

import type { StationKpiDto } from "@/types/member4";

interface StationKpiPanelProps {
  stationKpi: StationKpiDto | null;
  overallKpi: StationKpiDto | null;
}

function KpiCard({ kpi }: { kpi: StationKpiDto }) {
  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {kpi.isOverall ? "System-Wide Benchmark" : "Assigned Police Station"}
          </span>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {kpi.stationName}
          </h3>
        </div>
        <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
          {kpi.totalComplaints} Complaints
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-zinc-500 dark:text-zinc-400">Verified FIRs</dt>
          <dd className="mt-1 font-semibold text-emerald-700 dark:text-emerald-400">
            {kpi.verifiedFirCount} ({kpi.verifiedFirRatePercent}%)
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500 dark:text-zinc-400">False Reports</dt>
          <dd className="mt-1 font-semibold text-rose-700 dark:text-rose-400">
            {kpi.falseReportCount} ({kpi.falseReportRejectionRatePercent}%)
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500 dark:text-zinc-400">Avg Mukhbir Response</dt>
          <dd className="mt-1 font-semibold text-zinc-900 dark:text-zinc-100">
            {kpi.avgMukhbirResponseMinutes} min ({kpi.avgMukhbirResponseHours} hr)
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500 dark:text-zinc-400">Pending Schedules</dt>
          <dd className="mt-1 font-semibold text-amber-700 dark:text-amber-400">
            {kpi.pendingCasesCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500 dark:text-zinc-400">Completed Cases</dt>
          <dd className="mt-1 font-semibold text-sky-700 dark:text-sky-400">
            {kpi.completedCasesCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500 dark:text-zinc-400">Completion Rate</dt>
          <dd className="mt-1 font-semibold text-zinc-900 dark:text-zinc-100">
            {kpi.caseCompletionRatePercent}%
          </dd>
        </div>
      </dl>
    </article>
  );
}

export function StationKpiPanel({ stationKpi, overallKpi }: StationKpiPanelProps) {
  if (!stationKpi && !overallKpi) {
    return null;
  }

  return (
    <section aria-label="Station KPI metrics" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {stationKpi ? <KpiCard kpi={stationKpi} /> : null}
      {overallKpi ? <KpiCard kpi={overallKpi} /> : null}
    </section>
  );
}
