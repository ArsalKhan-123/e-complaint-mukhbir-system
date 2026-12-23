"use client";

import Link from "next/link";
import type { DashboardSectionDto, HistoryItemDto } from "@/types/member4";
import { StatusBadge } from "./StatusBadge";

interface HistorySectionListProps {
  activeSection: DashboardSectionDto | null;
  history: HistoryItemDto[];
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

function filterHistoryForSection(
  sectionKey: string | undefined,
  history: HistoryItemDto[]
): HistoryItemDto[] {
  switch (sectionKey) {
    case "my-firs":
      return history.filter((item) => Boolean(item.firNumber));
    case "evidence":
      return history.filter((item) => item.evidenceFiles.length > 0);
    case "upcoming-schedules":
    case "inquiry-schedule":
      return history.filter((item) => Boolean(item.scheduleId));
    case "pending-verifications":
      return history.filter(
        (item) =>
          item.derivedLifecycleStatus === "Pending" ||
          item.mukhbirResponseStatus === "Pending"
      );
    case "verification-log":
    case "response-history":
      return history.filter((item) => Boolean(item.notificationId));
    case "assigned-cases":
      return history.filter((item) => Boolean(item.firId || item.scheduleId));
    default:
      return history;
  }
}

export function HistorySectionList({ activeSection, history }: HistorySectionListProps) {
  const filtered = filterHistoryForSection(activeSection?.key, history);

  return (
    <section
      aria-label={activeSection?.title ?? "Record History"}
      className="rounded-xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              {activeSection?.title ?? "Record History"}
            </h2>
            {activeSection?.description ? (
              <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                {activeSection.description}
              </p>
            ) : null}
          </div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {filtered.length} {filtered.length === 1 ? "record" : "records"}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
          No records match this dashboard section yet.
        </div>
      ) : (
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {filtered.map((item) => (
            <li key={item.complaintId} className="px-5 py-4 transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                      Complaint #{item.complaintId}
                    </span>
                    <StatusBadge status={item.derivedLifecycleStatus} />
                    {item.firNumber ? (
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        FIR: {item.firNumber}
                      </span>
                    ) : null}
                    {item.caseStatus ? <StatusBadge status={item.caseStatus} /> : null}
                  </div>

                  <p className="text-sm text-zinc-700 dark:text-zinc-300">
                    <span className="font-medium">{item.categoryName}</span> ({item.severityLevel})
                    {" · "}
                    <span>{item.areaName}</span>
                    {" · "}
                    <span>{item.stationName}</span>
                  </p>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>Filed: {formatDateTime(item.complaintCreatedAt)}</span>
                    <span>Incident: {formatDateTime(item.incidentDateTime)}</span>
                    {item.mukhbirResponseStatus ? (
                      <span>
                        Mukhbir Log: {item.mukhbirResponseStatus}
                        {item.mukhbirRemarks ? ` — "${item.mukhbirRemarks}"` : ""}
                      </span>
                    ) : null}
                    {item.officerName ? (
                      <span>
                        Officer: {item.officerRank ?? ""} {item.officerName} ({item.badgeNumber})
                      </span>
                    ) : null}
                    {item.scheduledDateTime ? (
                      <span>
                        Schedule ({item.scheduleType ?? "Inquiry"}):{" "}
                        {formatDateTime(item.scheduledDateTime)}
                      </span>
                    ) : null}
                    {item.nextReminderAt ? (
                      <span>
                        Reminder ({item.reminderStatus}, #{item.reminderCount ?? 0}):{" "}
                        {formatDateTime(item.nextReminderAt)}
                      </span>
                    ) : null}
                  </div>

                  {item.evidenceFiles.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                      <span className="font-medium text-zinc-600 dark:text-zinc-300">
                        Evidence:
                      </span>
                      {item.evidenceFiles.map((ev) => (
                        <a
                          key={ev.evidenceId}
                          href={ev.filePath}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-sky-700 underline-offset-2 hover:underline dark:border-zinc-700 dark:bg-zinc-800 dark:text-sky-400"
                        >
                          {ev.fileType || `File #${ev.evidenceId}`}
                        </a>
                      ))}
                    </div>
                  ) : null}
                </div>

                <Link
                  href={`/dashboard/complaints/${item.complaintId}`}
                  className="inline-flex shrink-0 items-center justify-center rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  View Timeline
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
