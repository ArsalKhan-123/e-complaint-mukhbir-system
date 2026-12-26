"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileSearch,
  FileText,
  FolderOpen,
  History,
  Layers,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { EmptyState } from "@/components/shared/data-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { DashboardSectionDto, HistoryItemDto } from "@/types/member4";
import { cn, formatDate } from "@/lib/utils";

const SECTION_ICONS: Record<string, LucideIcon> = {
  "my-complaints": FolderOpen,
  "complaint-timeline": History,
  "my-firs": FileText,
  evidence: FileSearch,
  "upcoming-schedules": CalendarClock,
  "pending-verifications": ShieldCheck,
  "verification-log": History,
  "area-statistics": BarChart3,
  "response-history": Clock,
  "assigned-cases": FolderOpen,
  "inquiry-schedule": CalendarClock,
  "case-status-overview": CheckCircle2,
  "station-kpis": BarChart3,
};

function matchesSection(sectionKey: string, item: HistoryItemDto): boolean {
  const lifecycle = item.derivedLifecycleStatus?.toLowerCase() ?? "";
  const response = item.mukhbirResponseStatus?.toLowerCase() ?? "";
  switch (sectionKey) {
    case "pending-verifications":
      return response === "pending" || lifecycle === "pending";
    case "verification-log":
    case "response-history":
      return response !== "" && response !== "pending";
    case "my-firs":
      return item.firId !== null && item.firId !== undefined;
    case "evidence":
      return Array.isArray(item.evidenceFiles) && item.evidenceFiles.length > 0;
    case "upcoming-schedules":
    case "inquiry-schedule":
      return Boolean(item.scheduleId) && (item.caseStatus?.toLowerCase() === "pending" || !item.caseStatus);
    case "assigned-cases":
      return Boolean(item.scheduleId);
    case "case-status-overview":
    case "area-statistics":
    case "station-kpis":
    case "my-complaints":
    case "complaint-timeline":
    default:
      return true;
  }
}

function sectionHref(sectionKey: string): string {
  if (sectionKey === "pending-verifications") return "/verification";
  if (sectionKey === "inquiry-schedule" || sectionKey === "assigned-cases") return "/schedules";
  return "/complaints";
}

export function RoleWorkspace({
  sections,
  history,
}: {
  sections: DashboardSectionDto[];
  history: HistoryItemDto[];
}) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const activeSection = sections.find((section) => section.key === selectedKey) ?? sections[0] ?? null;

  if (sections.length === 0) return null;

  const activeHistory = activeSection ? history.filter((item) => matchesSection(activeSection.key, item)) : [];

  return (
    <section aria-labelledby="sections-heading" className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="sections-heading" className="text-base font-semibold tracking-tight text-zinc-50">
            Your workspace sections
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Section definitions come from the backend&apos;s role-specific dashboard response.
          </p>
        </div>
        <Badge variant="secondary" className="w-fit gap-1.5">
          <Layers className="size-3" />
          {sections.length} sections for your role
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {sections.map((section) => {
          const Icon = SECTION_ICONS[section.key] ?? Layers;
          const active = activeSection?.key === section.key;
          return (
            <button
              key={section.key}
              type="button"
              onClick={() => setSelectedKey(section.key)}
              aria-pressed={active}
              className={cn(
                "group flex h-full flex-col rounded-2xl border p-4 text-left outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring/60",
                active
                  ? "border-[#7c5cff]/40 bg-gradient-to-b from-[#7c5cff]/[0.14] to-[#111114] shadow-[0_0_40px_-18px_rgba(124,92,255,0.75)]"
                  : "border-white/[0.07] bg-card hover:border-white/[0.14] hover:bg-[#1a1a20]"
              )}
            >
              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-xl border transition-colors",
                  active
                    ? "border-[#7c5cff]/30 bg-[#7c5cff]/15 text-[#c4b5fd]"
                    : "border-white/[0.07] bg-white/[0.03] text-zinc-400 group-hover:text-zinc-200"
                )}
              >
                <Icon className="size-4" />
              </span>
              <span className="mt-3 text-sm font-medium text-zinc-100">{section.title}</span>
              <span className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                {section.description}
              </span>
            </button>
          );
        })}
      </div>

      {activeSection ? (
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-white/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a78bfa]">
                Focus section
              </p>
              <h3 className="mt-1 text-sm font-semibold text-zinc-50">{activeSection.title}</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {activeSection.description}
              </p>
            </div>
            <Link
              href={sectionHref(activeSection.key)}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/15 hover:bg-white/[0.06] sm:self-auto"
            >
              Open module
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {activeHistory.length === 0 ? (
            <EmptyState
              compact
              className="border-0 bg-transparent"
              icon={FolderOpen}
              title="Nothing here yet"
              description={`No records in your scoped history currently match "${activeSection.title}".`}
            />
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {activeHistory.slice(0, 5).map((item) => (
                <li key={item.complaintId}>
                  <Link
                    href={`/complaints/${item.complaintId}`}
                    className="group flex flex-col gap-2 px-5 py-3.5 outline-none transition-colors hover:bg-white/[0.025] focus-visible:bg-white/[0.035] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-zinc-500">#{item.complaintId}</span>
                        <span className="truncate text-sm font-medium text-zinc-100">
                          {item.categoryName}
                        </span>
                        <StatusBadge status={item.derivedLifecycleStatus} />
                      </div>
                      <p className="mt-1 truncate text-xs text-zinc-500">
                        {item.areaName} · {item.stationName}
                        {item.firNumber ? ` · FIR ${item.firNumber}` : ""}
                        {item.incidentDateTime ? ` · ${formatDate(item.incidentDateTime)}` : ""}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#c4b5fd] opacity-80 transition-opacity group-hover:opacity-100">
                      Timeline
                      <ArrowRight className="size-3.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </section>
  );
}
