"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarClock,
  FolderOpen,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { AnalyticsCharts } from "@/components/dashboard/analytics-charts";
import { KpiPanel } from "@/components/dashboard/kpi-panel";
import { RoleWorkspace } from "@/components/dashboard/role-workspace";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { ErrorState } from "@/components/shared/data-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardAnalytics } from "@/hooks/use-member4";
import { getApiErrorHint, getErrorStatus, getErrorMessage } from "@/lib/api/client";
import { cn, formatDate } from "@/lib/utils";
import type { HistoryItemDto } from "@/types/member4";

function DashboardSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading dashboard">
      <div className="space-y-3">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-4 w-[420px] max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-40 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-32 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

function MetaChip({
  icon: Icon,
  children,
}: {
  icon: typeof MapPin;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-zinc-300">
      <Icon className="size-3 text-zinc-500" />
      {children}
    </span>
  );
}

function RecentHistory({ history }: { history: HistoryItemDto[] }) {
  const recent = history.slice(0, 6);

  return (
    <FadeIn delay={0.1}>
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Recent complaint activity</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Latest items from your role-scoped <code className="font-mono text-[11px]">/api/history</code> response.
            </p>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link href="/complaints">
              View all
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="px-0 pb-0 pt-1 sm:px-0 sm:pb-0">
          {recent.length === 0 ? (
            <div className="px-5 pb-6 text-sm leading-relaxed text-muted-foreground sm:px-6">
              No complaint records are visible for this account yet. Once complaints are linked to
              your role and the database views return rows, they will appear here.
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {recent.map((item) => (
                <li key={item.complaintId}>
                  <Link
                    href={`/complaints/${item.complaintId}`}
                    className="group flex flex-col gap-2 px-5 py-3.5 outline-none transition-colors hover:bg-white/[0.025] focus-visible:bg-white/[0.035] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-zinc-500">#{item.complaintId}</span>
                        <span className="text-sm font-medium text-zinc-100">{item.categoryName}</span>
                        <StatusBadge status={item.derivedLifecycleStatus} />
                      </div>
                      <p className="mt-1 truncate text-xs text-zinc-500">
                        {item.areaName} · {item.stationName}
                        {item.firNumber ? ` · FIR ${item.firNumber}` : ""}
                        {item.complainantName ? ` · ${item.complainantName}` : ""}
                        {item.incidentDateTime ? ` · ${formatDate(item.incidentDateTime)}` : ""}
                      </p>
                    </div>
                    <ArrowRight className="hidden size-3.5 shrink-0 text-zinc-600 transition-colors group-hover:text-zinc-300 sm:block" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </FadeIn>
  );
}

function QuickLinks({ role }: { role: string }) {
  const links =
    role === "PoliceOfficer"
      ? [
          { href: "/complaints", label: "Complaint history", icon: FolderOpen },
          { href: "/schedules", label: "Case schedules", icon: CalendarClock },
          { href: "/reminders", label: "Reminders", icon: BadgeCheck },
        ]
      : role === "Mukhbir"
        ? [
            { href: "/verification", label: "Verification queue", icon: ShieldCheck },
            { href: "/complaints", label: "Area history", icon: FolderOpen },
            { href: "/notifications", label: "Notifications", icon: BadgeCheck },
          ]
        : [
            { href: "/complaints", label: "My complaints", icon: FolderOpen },
            { href: "/schedules", label: "Schedules", icon: CalendarClock },
            { href: "/notifications", label: "Notifications", icon: BadgeCheck },
          ];

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="group flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-card px-4 py-3.5 text-sm font-medium text-zinc-200 outline-none transition-colors hover:border-white/[0.14] hover:bg-[#1a1a20] focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <span className="inline-flex items-center gap-2.5">
            <link.icon className="size-4 text-[#c4b5fd]" />
            {link.label}
          </span>
          <ArrowRight className="size-3.5 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-300" />
        </Link>
      ))}
    </div>
  );
}

export function DashboardClient() {
  const { data, isLoading, isError, error, refetch, isFetching } = useDashboardAnalytics();

  if (isLoading) return <DashboardSkeleton />;

  if (isError) {
    const status = getErrorStatus(error);
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Workspace"
          title="Dashboard"
          description="Role-aware analytics, complaint history and key performance indicators."
        />
        <ErrorState
          title="Could not load your dashboard"
          message={getErrorMessage(error, "The dashboard endpoints did not respond.")}
          hint={getApiErrorHint(status)}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  if (!data) return null;

  const { profile, summaryCards, charts, history, stationKpi, overallKpi, kpiError } = data;
  const roleLabel = profile.role || "User";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={`${roleLabel} workspace`}
        title={`Welcome, ${profile.fullName}`}
        description="Your role, sections and analytics are resolved by the API from the active Clerk session."
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link href="/complaints">
                <FolderOpen className="size-3.5" />
                History
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
              {isFetching ? "Refreshing…" : "Refresh"}
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="default" className="gap-1.5">
          <ShieldCheck className="size-3" />
          {roleLabel}
        </Badge>
        {profile.areaId ? (
          <MetaChip icon={MapPin}>Area ID {profile.areaId}</MetaChip>
        ) : null}
        {profile.stationName ? (
          <MetaChip icon={Building2}>{profile.stationName}</MetaChip>
        ) : null}
        {profile.badgeNumber ? (
          <MetaChip icon={BadgeCheck}>Badge {profile.badgeNumber}</MetaChip>
        ) : null}
        <span className="ml-auto text-[11px] text-zinc-500">
          {history.length} complaint record{history.length === 1 ? "" : "s"} in scope
        </span>
      </div>

      <SummaryCards cards={summaryCards} />

      <KpiPanel stationKpi={stationKpi} overallKpi={overallKpi} kpiError={kpiError} />

      <QuickLinks role={profile.role} />

      <RoleWorkspace sections={profile.sections} history={history} />

      <AnalyticsCharts charts={charts} />

      <RecentHistory history={history} />
    </div>
  );
}
