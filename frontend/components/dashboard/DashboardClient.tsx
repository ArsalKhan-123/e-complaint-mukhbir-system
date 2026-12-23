"use client";

import { useState } from "react";
import { useMember4Dashboard } from "@/hooks/useMember4Dashboard";
import { AnalyticsChartsGrid } from "./AnalyticsChartsGrid";
import { HistorySectionList } from "./HistorySectionList";
import { StationKpiPanel } from "./StationKpiPanel";
import { SummaryCardsGrid } from "./SummaryCardsGrid";

export function DashboardClient() {
  const {
    isLoading,
    isSignedIn,
    error,
    profile,
    summaryCards,
    charts,
    history,
    stationKpi,
    overallKpi,
    reload,
  } = useMember4Dashboard();

  const [selectedSectionKey, setSelectedSectionKey] = useState<string | null>(null);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-6xl space-y-6 p-6" role="status" aria-label="Loading dashboard">
        <div className="h-10 w-72 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-28 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      </main>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <h1 className="text-lg font-semibold">Sign In Required</h1>
          <p className="mt-1 text-sm">
            Authenticate with Clerk to access your role-specific E-Complaint &amp; Mukhbir dashboard.
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <h1 className="text-lg font-semibold">Could Not Load Dashboard</h1>
          <p className="mt-1 text-sm">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-medium hover:bg-rose-100 dark:border-rose-800 dark:hover:bg-rose-900/40"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  const sections = profile?.sections ?? [];
  const activeSection =
    sections.find((s) => s.key === selectedSectionKey) ?? sections[0] ?? null;

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-6">
      <header className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-5 sm:flex-row sm:items-center dark:border-zinc-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
            {profile?.role ?? "Dashboard"} Workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Welcome, {profile?.fullName ?? "User"}
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            {profile?.stationName ? `Station: ${profile.stationName}` : null}
            {profile?.badgeNumber ? ` · Badge: ${profile.badgeNumber}` : null}
            {!profile?.stationName && profile?.areaId ? `Assigned Area ID: ${profile.areaId}` : null}
          </p>
        </div>

        <button
          type="button"
          onClick={reload}
          className="inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 shadow-xs hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          Refresh Analytics
        </button>
      </header>

      {/* Sections rendered dynamically from the backend's polymorphic User.GetDashboardSections() */}
      <nav aria-label="Dashboard sections" className="flex flex-wrap gap-2">
        {sections.map((section) => {
          const isActive = activeSection?.key === section.key;
          return (
            <button
              key={section.key}
              type="button"
              onClick={() => setSelectedSectionKey(section.key)}
              aria-current={isActive ? "page" : undefined}
              className={`rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                isActive
                  ? "border-sky-600 bg-sky-600 text-white dark:border-sky-500 dark:bg-sky-500 dark:text-zinc-950"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              {section.title}
            </button>
          );
        })}
      </nav>

      <SummaryCardsGrid cards={summaryCards} />

      <StationKpiPanel stationKpi={stationKpi} overallKpi={overallKpi} />

      <HistorySectionList activeSection={activeSection} history={history} />

      <AnalyticsChartsGrid charts={charts} />
    </main>
  );
}
