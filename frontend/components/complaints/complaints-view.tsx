"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  FolderOpen,
  RefreshCw,
  Search,
  SearchX,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState, ErrorState } from "@/components/shared/data-state";
import { PageHeader } from "@/components/shared/page-header";
import { SeverityBadge, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FirReceiptDialog,
  VerifyDialog,
  isPendingMukhbirNotification,
  type VerificationDecision,
} from "@/components/verification/verification-workbench";
import { useMe } from "@/hooks/use-account";
import { useMyHistory } from "@/hooks/use-member4";
import { useMyMukhbirNotifications } from "@/hooks/use-mukhbir";
import { getApiErrorHint, getErrorStatus, getErrorMessage } from "@/lib/api/client";
import { cn, formatDate } from "@/lib/utils";
import type { FirRecord, MukhbirNotification } from "@/types/operations";

const PAGE_SIZE = 8;

function ComplaintsSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading complaints">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-[460px] max-w-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-20 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-11 w-full rounded-xl" />
      <Skeleton className="h-[420px] w-full rounded-2xl" />
    </div>
  );
}

function StatTile({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-card px-4 py-3.5">
      <p className="text-[11px] font-medium text-zinc-500">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tracking-tight", tone)}>{value}</p>
    </div>
  );
}

export function ComplaintsView() {
  const { data, isLoading, isError, error, refetch, isFetching } = useMyHistory();
  const { data: profile } = useMe();
  const isComplainant = profile?.role === "Complainant";
  const isMukhbir = profile?.role === "Mukhbir";
  const { data: mukhbirNotifications = [] } = useMyMukhbirNotifications({ enabled: isMukhbir });
  const [search, setSearch] = useState("");
  const [lifecycle, setLifecycle] = useState("all");
  const [page, setPage] = useState(1);
  const [verifyTarget, setVerifyTarget] = useState<{
    notification: MukhbirNotification;
    decision: VerificationDecision;
  } | null>(null);
  const [receipt, setReceipt] = useState<{ fir: FirRecord; message: string } | null>(null);

  const history = useMemo(() => data ?? [], [data]);
  const pendingByComplaint = useMemo(() => {
    const map = new Map<number, MukhbirNotification>();
    if (!isMukhbir) return map;
    for (const notification of mukhbirNotifications) {
      if (isPendingMukhbirNotification(notification)) {
        map.set(notification.complaintId, notification);
      }
    }
    return map;
  }, [isMukhbir, mukhbirNotifications]);

  const lifecycleOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of history) {
      if (item.derivedLifecycleStatus) set.add(item.derivedLifecycleStatus);
    }
    return Array.from(set).sort();
  }, [history]);

  const counts = useMemo(() => {
    const result = { verified: 0, pending: 0, completed: 0, falseReport: 0 };
    for (const item of history) {
      const status = item.derivedLifecycleStatus.toLowerCase();
      if (status === "verified") result.verified += 1;
      else if (status === "pending") result.pending += 1;
      else if (status === "completed") result.completed += 1;
      else if (status === "falsereport" || status === "false report") result.falseReport += 1;
    }
    return result;
  }, [history]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return history.filter((item) => {
      if (lifecycle !== "all" && item.derivedLifecycleStatus.toLowerCase() !== lifecycle.toLowerCase()) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        item.complaintId,
        item.complainantName,
        item.areaName,
        item.stationName,
        item.categoryName,
        item.severityLevel,
        item.firNumber,
        item.landmark,
        item.mukhbirName,
        item.officerName,
        item.derivedLifecycleStatus,
      ]
        .filter((value) => value !== null && value !== undefined)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [history, lifecycle, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const paged = filtered.slice(pageStart, pageStart + PAGE_SIZE);
  const hasFilters = search.trim().length > 0 || lifecycle !== "all";

  function clearFilters() {
    setSearch("");
    setLifecycle("all");
    setPage(1);
  }

  if (isLoading) return <ComplaintsSkeleton />;

  if (isError) {
    const status = getErrorStatus(error);
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="History"
          title="Complaints"
          description="Every complaint visible to your role with search, lifecycle filtering and pagination."
        />
        <ErrorState
          title="Could not load complaint history"
          message={getErrorMessage(error, "Complaint history could not be loaded.")}
          hint={getApiErrorHint(status)}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="History"
        title="Complaints"
        description="Every complaint visible to your role. Use search, lifecycle filters and page controls to find a case."
        actions={
          <>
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
            {isComplainant ? (
              <Button asChild size="sm">
                <Link href="/complaints/new">
                  <FilePlus2 className="size-4" />
                  File a complaint
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="In your scope" value={history.length} tone="text-zinc-50" />
        <StatTile label="Verified" value={counts.verified} tone="text-emerald-300" />
        <StatTile label="Pending" value={counts.pending} tone="text-amber-300" />
        <StatTile label="Completed" value={counts.completed} tone="text-sky-300" />
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by complaint, category, area, FIR, Mukhbir or officer…"
              aria-label="Search complaints"
              className="pl-9 pr-9"
            />
            {search ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label="Clear search"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs font-medium text-zinc-500 sm:inline">Lifecycle</span>
            <Select
              value={lifecycle}
              onValueChange={(value) => {
                setLifecycle(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[190px]" aria-label="Filter by lifecycle status">
                <SelectValue placeholder="All lifecycles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All lifecycles</SelectItem>
                {lifecycleOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option === "FalseReport" ? "False report" : option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasFilters ? (
              <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                Clear
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {history.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No complaints in your scope"
          description="No complaints fall within your role's scope yet. New complaints will appear here when they are linked to your account."
          action={
            <Button type="button" variant="secondary" size="sm" onClick={() => void refetch()}>
              <RefreshCw className="size-3.5" />
              Check again
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No complaints match these filters"
          description="Try a different search term or lifecycle status."
          action={
            <Button type="button" variant="secondary" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <caption className="sr-only">
                  Complaint history scoped to your role. Select a complaint to view its timeline.
                </caption>
                <thead>
                  <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-500">
                    <th scope="col" className="px-5 py-3.5 font-medium">Complaint</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Location</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Lifecycle</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">FIR &amp; officer</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Incident</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {paged.map((item) => {
                    const pendingNotification = pendingByComplaint.get(item.complaintId);
                    return (
                    <tr key={item.complaintId} className="group transition-colors hover:bg-white/[0.025]">
                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-zinc-500">#{item.complaintId}</span>
                          <SeverityBadge severity={item.severityLevel} />
                        </div>
                        <p className="mt-1 text-sm font-medium text-zinc-100">{item.categoryName}</p>
                        <p className="mt-0.5 text-xs text-zinc-500">{item.complainantName}</p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <p className="text-sm text-zinc-200">{item.areaName}</p>
                        <p className="mt-0.5 text-xs text-zinc-500">{item.stationName}</p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <StatusBadge status={item.derivedLifecycleStatus} />
                        <p className="mt-1.5 text-[11px] text-zinc-500">
                          {item.mukhbirResponseStatus
                            ? `Mukhbir: ${item.mukhbirResponseStatus}`
                            : "Awaiting Mukhbir review"}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        {item.firNumber ? (
                          <p className="font-mono text-xs text-zinc-200">{item.firNumber}</p>
                        ) : (
                          <p className="text-xs text-zinc-500">No FIR registered</p>
                        )}
                        <p className="mt-1 text-xs text-zinc-500">
                          {item.officerName ? `${item.officerName}${item.badgeNumber ? ` · ${item.badgeNumber}` : ""}` : "No officer assigned"}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <p className="text-xs text-zinc-300">{formatDate(item.incidentDateTime)}</p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {item.scheduleType ? item.scheduleType : "No schedule"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-right align-top">
                        <div className="flex flex-col items-end gap-2">
                          <Button asChild variant="secondary" size="sm">
                            <Link href={`/complaints/${item.complaintId}`}>
                              View
                              <ArrowRight className="size-3.5" />
                            </Link>
                          </Button>
                          {pendingNotification ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() =>
                                  setVerifyTarget({
                                    notification: pendingNotification,
                                    decision: "Rejected",
                                  })
                                }
                              >
                                <XCircle className="size-3.5" />
                                Reject
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() =>
                                  setVerifyTarget({
                                    notification: pendingNotification,
                                    decision: "Verified",
                                  })
                                }
                              >
                                <ShieldCheck className="size-3.5" />
                                Verify
                              </Button>
                            </div>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {paged.map((item) => {
              const pendingNotification = pendingByComplaint.get(item.complaintId);
              return (
                <div
                  key={item.complaintId}
                  className="rounded-2xl border border-white/[0.07] bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-zinc-500">#{item.complaintId}</p>
                      <p className="mt-0.5 text-sm font-medium text-zinc-100">{item.categoryName}</p>
                    </div>
                    <StatusBadge status={item.derivedLifecycleStatus} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={item.severityLevel} />
                    {item.firNumber ? (
                      <span className="font-mono text-[11px] text-zinc-400">{item.firNumber}</span>
                    ) : null}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-zinc-400">
                    {item.areaName} · {item.stationName}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {formatDate(item.incidentDateTime)}
                    {item.officerName ? ` · ${item.officerName}` : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/complaints/${item.complaintId}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c4b5fd] hover:text-white"
                    >
                      Open timeline
                      <ArrowRight className="size-3.5" />
                    </Link>
                    {pendingNotification ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() =>
                            setVerifyTarget({
                              notification: pendingNotification,
                              decision: "Rejected",
                            })
                          }
                        >
                          <XCircle className="size-3.5" />
                          Reject
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            setVerifyTarget({
                              notification: pendingNotification,
                              decision: "Verified",
                            })
                          }
                        >
                          <ShieldCheck className="size-3.5" />
                          Verify
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-xs text-zinc-500">
              Showing <span className="text-zinc-300">{pageStart + 1}</span>–
              <span className="text-zinc-300">{Math.min(pageStart + PAGE_SIZE, filtered.length)}</span> of{" "}
              <span className="text-zinc-300">{filtered.length}</span> complaint
              {filtered.length === 1 ? "" : "s"}
              {hasFilters ? ` (from ${history.length} in scope)` : ""}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
              >
                <ChevronLeft className="size-3.5" />
                Previous
              </Button>
              <span className="min-w-16 text-center text-xs text-zinc-400">
                {currentPage} / {totalPages}
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage >= totalPages}
              >
                Next
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </>
      )}

      {verifyTarget ? (
        <VerifyDialog
          key={`${verifyTarget.notification.notificationId}-${verifyTarget.decision}`}
          notification={verifyTarget.notification}
          decision={verifyTarget.decision}
          onClose={() => setVerifyTarget(null)}
          onVerified={(message, fir) => {
            setVerifyTarget(null);
            toast.success(message || "Decision recorded.");
            if (fir) setReceipt({ fir, message });
          }}
        />
      ) : null}

      {receipt ? <FirReceiptDialog receipt={receipt} onClose={() => setReceipt(null)} /> : null}
    </div>
  );
}
