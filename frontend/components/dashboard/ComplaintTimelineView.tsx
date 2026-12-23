"use client";

import Link from "next/link";
import { useComplaintTimeline } from "@/hooks/useMember4Dashboard";
import { StatusBadge } from "./StatusBadge";

interface ComplaintTimelineViewProps {
  complaintId: number;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function ComplaintTimelineView({ complaintId }: ComplaintTimelineViewProps) {
  const { isLoading, isSignedIn, error, errorStatus, timeline } =
    useComplaintTimeline(complaintId);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-6" role="status" aria-label="Loading complaint timeline">
        <div className="h-8 w-64 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-40 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-64 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <h1 className="text-lg font-semibold">Authentication Required</h1>
          <p className="mt-1 text-sm">
            Please sign in with your Clerk account to view complaint timelines.
          </p>
        </div>
      </main>
    );
  }

  if (error || !timeline) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <h1 className="text-lg font-semibold">
            {errorStatus === 403
              ? "Access Forbidden"
              : errorStatus === 404
                ? "Complaint Not Found"
                : "Unable to Load Timeline"}
          </h1>
          <p className="mt-1 text-sm">{error ?? "Timeline data is unavailable."}</p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-medium hover:bg-rose-100 dark:border-rose-800 dark:hover:bg-rose-900/40"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard"
            className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
          >
            ← Back to Dashboard
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Complaint #{timeline.complaintId} Timeline
            </h1>
            <StatusBadge status={timeline.derivedLifecycleStatus} />
            {timeline.firNumber ? (
              <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {timeline.firNumber}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 md:grid-cols-3">
          <div>
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Complainant</dt>
            <dd className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
              {timeline.complainantName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Area & Station</dt>
            <dd className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
              {timeline.areaName} ({timeline.stationName})
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Category / Severity</dt>
            <dd className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
              {timeline.categoryName} · {timeline.severityLevel}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Incident Time</dt>
            <dd className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
              {formatDateTime(timeline.incidentDateTime)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Landmark</dt>
            <dd className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
              {timeline.landmark ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Assigned Officer</dt>
            <dd className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
              {timeline.assignedOfficerName
                ? `${timeline.assignedOfficerName} (${timeline.assignedOfficerBadge ?? ""})`
                : "Not assigned yet"}
            </dd>
          </div>
        </dl>

        {timeline.chatSummary ? (
          <div className="mt-4 border-t border-zinc-100 pt-3 text-sm dark:border-zinc-800">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Intake Summary
            </p>
            <p className="mt-1 text-zinc-700 dark:text-zinc-300">{timeline.chatSummary}</p>
          </div>
        ) : null}
      </section>

      <section
        aria-label="Chronological case events"
        className="rounded-xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
      >
        <h2 className="mb-5 text-base font-semibold text-zinc-900 dark:text-zinc-50">
          Case History Timeline
        </h2>

        {timeline.events.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">No timeline events recorded.</p>
        ) : (
          <ol className="relative space-y-6 border-l border-zinc-200 pl-6 dark:border-zinc-700">
            {timeline.events.map((ev, index) => (
              <li key={`${ev.eventType}-${ev.relatedId ?? index}-${ev.timestamp}`} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[29px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-sky-600 dark:border-zinc-900 dark:bg-sky-400"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                      {ev.title}
                    </h3>
                    <StatusBadge status={ev.statusBadge} />
                  </div>
                  <time className="text-xs text-zinc-500 dark:text-zinc-400" dateTime={ev.timestamp}>
                    {formatDateTime(ev.timestamp)}
                  </time>
                </div>

                <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{ev.description}</p>

                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                  {ev.actorName ? (
                    <span>
                      Actor: {ev.actorName}
                      {ev.actorRole ? ` (${ev.actorRole})` : ""}
                    </span>
                  ) : null}
                  {ev.filePath ? (
                    <a
                      href={ev.filePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                    >
                      Open Evidence File →
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
