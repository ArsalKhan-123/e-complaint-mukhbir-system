"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bell,
  BellRing,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSearch,
  FileText,
  History,
  MapPin,
  Paperclip,
  RefreshCw,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { EmptyState, ErrorState } from "@/components/shared/data-state";
import { Notice } from "@/components/shared/notice";
import { SeverityBadge, StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FirReceiptDialog,
  VerifyDialog,
  isPendingMukhbirNotification,
  type VerificationDecision,
} from "@/components/verification/verification-workbench";
import { useMe } from "@/hooks/use-account";
import { useComplaintTimeline } from "@/hooks/use-member4";
import { useMyMukhbirNotifications } from "@/hooks/use-mukhbir";
import { getApiErrorHint, getErrorStatus, getErrorMessage } from "@/lib/api/client";
import { cn, formatDate, formatDateTime, humanize } from "@/lib/utils";
import type { ComplaintTimelineDto, TimelineEventDto } from "@/types/member4";
import type { FirRecord, MukhbirNotification } from "@/types/operations";

function eventStyle(eventType: string): { Icon: LucideIcon; tone: string } {
  const normalized = eventType.toLowerCase();
  if (normalized.includes("evidenc")) {
    return { Icon: Paperclip, tone: "border-violet-400/25 bg-violet-400/10 text-violet-300" };
  }
  if (normalized.includes("false") || normalized.includes("reject")) {
    return { Icon: AlertTriangle, tone: "border-red-400/25 bg-red-400/10 text-red-300" };
  }
  if (normalized.includes("verif") || normalized.includes("fir")) {
    return { Icon: ShieldCheck, tone: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" };
  }
  if (normalized.includes("reminder")) {
    return { Icon: BellRing, tone: "border-fuchsia-400/25 bg-fuchsia-400/10 text-fuchsia-300" };
  }
  if (normalized.includes("schedule")) {
    return { Icon: CalendarClock, tone: "border-amber-400/25 bg-amber-400/10 text-amber-300" };
  }
  if (normalized.includes("complete")) {
    return { Icon: CheckCircle2, tone: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" };
  }
  if (normalized.includes("notif") || normalized.includes("mukhbir")) {
    return { Icon: Bell, tone: "border-sky-400/25 bg-sky-400/10 text-sky-300" };
  }
  if (normalized.includes("submit")) {
    return { Icon: FileText, tone: "border-sky-400/25 bg-sky-400/10 text-sky-300" };
  }
  return { Icon: Activity, tone: "border-white/10 bg-white/[0.04] text-zinc-300" };
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading complaint timeline">
      <Skeleton className="h-4 w-28" />
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-96 max-w-full" />
        <Skeleton className="h-4 w-[420px] max-w-full" />
      </div>
      <Skeleton className="h-36 w-full rounded-2xl" />
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-[420px] rounded-2xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

function MetaItem({
  icon: Icon,
  label,
  value,
  mono = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-black/15 px-3.5 py-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.035] text-zinc-400">
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">{label}</p>
        <p className={cn("mt-0.5 break-words text-sm text-zinc-200", mono && "font-mono text-xs")}>{value}</p>
      </div>
    </div>
  );
}

function EventRow({ event, index, total }: { event: TimelineEventDto; index: number; total: number }) {
  const { Icon, tone } = eventStyle(event.eventType);
  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.3), ease: [0.16, 1, 0.3, 1] }}
      className="relative flex gap-4 pb-6 last:pb-0"
    >
      {index < total - 1 ? (
        <span
          aria-hidden="true"
          className="absolute left-[17px] top-9 h-[calc(100%-28px)] w-px bg-gradient-to-b from-white/15 to-white/[0.03]"
        />
      ) : null}
      <span
        className={cn(
          "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]",
          tone
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium leading-snug text-zinc-100">{event.title}</p>
            <p className="mt-0.5 text-[10px] font-mono uppercase tracking-wider text-zinc-600">
              {humanize(event.eventType)}
            </p>
          </div>
          <time className="shrink-0 text-[11px] tabular-nums text-zinc-500" dateTime={event.timestamp}>
            {formatDateTime(event.timestamp)}
          </time>
        </div>
        {event.description ? (
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-400">
            {event.description}
          </p>
        ) : null}
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {event.statusBadge ? <StatusBadge status={event.statusBadge} /> : null}
          {event.actorName || event.actorRole ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500">
              <UserRound className="size-3" />
              {[event.actorName, event.actorRole].filter(Boolean).join(" · ")}
            </span>
          ) : null}
          {event.relatedId !== null && event.relatedId !== undefined ? (
            <span className="font-mono text-[10px] text-zinc-600">Ref #{event.relatedId}</span>
          ) : null}
        </div>
        {event.filePath ? (
          <code className="mt-2 block break-all rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-1.5 font-mono text-[10px] text-zinc-400">
            {event.filePath}
          </code>
        ) : null}
      </div>
    </motion.li>
  );
}

function DetailContent({ timeline }: { timeline: ComplaintTimelineDto }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetaItem icon={UserRound} label="Complainant" value={timeline.complainantName || "—"} />
        <MetaItem
          icon={Building2}
          label="Area & station"
          value={`${timeline.areaName || "—"}${timeline.stationName ? ` · ${timeline.stationName}` : ""}`}
        />
        <MetaItem icon={Clock} label="Incident" value={formatDateTime(timeline.incidentDateTime)} />
        <MetaItem icon={MapPin} label="Landmark" value={timeline.landmark || "Not recorded"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2">
                <FileText className="size-4 text-zinc-400" />
                Complaint summary
              </CardTitle>
              <StatusBadge status={timeline.derivedLifecycleStatus} />
            </CardHeader>
            <CardContent>
              {timeline.chatSummary ? (
                <p className="whitespace-pre-wrap break-words rounded-xl border border-white/[0.06] bg-black/20 p-4 text-sm leading-relaxed text-zinc-300">
                  {timeline.chatSummary}
                </p>
              ) : (
                <p className="rounded-xl border border-dashed border-white/10 bg-black/10 p-4 text-sm leading-relaxed text-zinc-500">
                  No chat summary was recorded for this complaint.
                </p>
              )}
              <p className="mt-3 text-[11px] leading-relaxed text-zinc-600">
                The summary is read-only and protected from modification once the complaint has
                been verified or rejected.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2">
                <History className="size-4 text-zinc-400" />
                Case timeline
              </CardTitle>
              <Badge variant="secondary">{timeline.events.length} events</Badge>
            </CardHeader>
            <CardContent>
              {timeline.events.length === 0 ? (
                <EmptyState
                  compact
                  className="py-8"
                  icon={History}
                  title="No timeline events"
                  description="No timeline events have been recorded for this complaint yet."
                />
              ) : (
                <ol className="space-y-0">
                  {timeline.events.map((event, index) => (
                    <EventRow
                      key={`${event.eventType}-${event.timestamp}-${index}`}
                      event={event}
                      index={index}
                      total={timeline.events.length}
                    />
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="min-w-0 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="size-4 text-zinc-400" />
                FIR details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {timeline.firNumber ? (
                <>
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                      FIR number
                    </p>
                    <p className="mt-1 break-all font-mono text-lg font-semibold tracking-tight text-emerald-300">
                      {timeline.firNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                      Registered at
                    </p>
                    <p className="mt-1 text-sm text-zinc-200">{formatDateTime(timeline.firRegisteredAt)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                      Assigned officer
                    </p>
                    <p className="mt-1 text-sm text-zinc-200">
                      {timeline.assignedOfficerName || "Not assigned yet"}
                      {timeline.assignedOfficerBadge ? (
                        <span className="ml-2 font-mono text-[11px] text-zinc-500">
                          {timeline.assignedOfficerBadge}
                        </span>
                      ) : null}
                    </p>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-white/10 bg-black/10 p-4">
                  <p className="text-sm font-medium text-zinc-300">No FIR registered</p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                    An FIR is created only after a Mukhbir verifies the complaint. Current lifecycle:{" "}
                    <span className="text-zinc-300">{humanize(timeline.derivedLifecycleStatus)}</span>.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2">
                <FileSearch className="size-4 text-zinc-400" />
                Evidence
              </CardTitle>
              <Badge variant="secondary">{timeline.evidence.length} files</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {timeline.evidence.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/10 bg-black/10 p-4 text-xs leading-relaxed text-zinc-500">
                  No evidence metadata is attached to this complaint.
                </p>
              ) : (
                <>
                  <ul className="space-y-2.5">
                    {timeline.evidence.map((evidence) => (
                      <li
                        key={evidence.evidenceId}
                        className="rounded-xl border border-white/[0.06] bg-black/20 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="min-w-0 break-all font-mono text-[11px] leading-relaxed text-zinc-300">
                            {evidence.filePath}
                          </span>
                          <Badge variant="muted" className="shrink-0 text-[10px]">
                            {evidence.fileType || "file"}
                          </Badge>
                        </div>
                        <p className="mt-2 text-[10px] text-zinc-500">
                          Uploaded {formatDateTime(evidence.uploadedAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] leading-relaxed text-zinc-600">
                    File names and paths are shown for reference. Uploading and downloading
                    evidence files is not available yet.
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Record metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-4">
                <span className="text-zinc-500">Complaint ID</span>
                <span className="font-mono text-zinc-200">#{timeline.complaintId}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-zinc-500">Category</span>
                <span className="text-zinc-200">{timeline.categoryName}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-zinc-500">Severity</span>
                <SeverityBadge severity={timeline.severityLevel} />
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-zinc-500">Lifecycle</span>
                <StatusBadge status={timeline.derivedLifecycleStatus} />
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-zinc-500">Created</span>
                <span className="text-zinc-200">{formatDate(timeline.complaintCreatedAt)}</span>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export function ComplaintDetailView({ complaintId }: { complaintId: number }) {
  const validId = Number.isInteger(complaintId) && complaintId > 0;
  const { data, isLoading, isError, error, refetch, isFetching } = useComplaintTimeline(complaintId);
  const { data: profile } = useMe();
  const isMukhbir = profile?.role === "Mukhbir";
  const isOfficer = profile?.role === "PoliceOfficer";
  const { data: mukhbirNotifications = [] } = useMyMukhbirNotifications({ enabled: isMukhbir });
  const [verifyTarget, setVerifyTarget] = useState<{
    notification: MukhbirNotification;
    decision: VerificationDecision;
  } | null>(null);
  const [receipt, setReceipt] = useState<{ fir: FirRecord; message: string } | null>(null);

  const pendingNotification = useMemo(() => {
    if (
      !isMukhbir ||
      !data ||
      data.complaintId !== complaintId ||
      data.derivedLifecycleStatus.toLowerCase() !== "pending"
    ) {
      return null;
    }
    return (
      mukhbirNotifications.find(
        (notification) =>
          notification.complaintId === complaintId &&
          isPendingMukhbirNotification(notification)
      ) ?? null
    );
  }, [complaintId, data, isMukhbir, mukhbirNotifications]);

  const backLink = (
    <Link
      href="/complaints"
      className="inline-flex w-fit items-center gap-1.5 rounded-lg text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      <ArrowLeft className="size-3.5" />
      Back to complaints
    </Link>
  );

  if (!validId) {
    return (
      <div className="space-y-6">
        {backLink}
        <ErrorState
          title="Invalid complaint ID"
          message="The complaint identifier in this URL is not a positive whole number."
        />
      </div>
    );
  }

  if (isLoading) return <DetailSkeleton />;

  if (isError) {
    const status = getErrorStatus(error);
    const title =
      status === 403
        ? "You are not authorised to view this timeline"
        : status === 404
          ? "Complaint not found"
          : "Could not load the complaint timeline";
    const hint =
      status === 403
        ? "Timelines are limited to the complainant who filed the complaint, a Mukhbir for that area or who acted on it, and an officer assigned to the case or matching the station."
        : status === 404
          ? "Check the complaint ID and confirm that the complaint still exists."
          : getApiErrorHint(status);
    return (
      <div className="space-y-6">
        {backLink}
        <ErrorState
          title={title}
          message={getErrorMessage(error, "This complaint's timeline could not be loaded.")}
          hint={hint}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      {backLink}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="font-mono">
              Complaint #{data.complaintId}
            </Badge>
            <StatusBadge status={data.derivedLifecycleStatus} />
            <SeverityBadge severity={data.severityLevel} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-[28px]">
            {data.categoryName}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {data.areaName}
            {data.stationName ? ` · ${data.stationName}` : ""}
            {data.firNumber ? ` · FIR ${data.firNumber}` : " · No FIR registered"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isOfficer && data.firId ? (
            <Button asChild size="sm">
              <Link
                href={
                  data.events.some((event) => event.eventType === "ScheduleCreated")
                    ? "/schedules"
                    : `/schedules?firId=${data.firId}`
                }
              >
                <CalendarClock className="size-3.5" />
                {data.events.some((event) => event.eventType === "ScheduleCreated")
                  ? "View schedules"
                  : "Create schedule"}
              </Link>
            </Button>
          ) : null}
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
        </div>
      </div>

      {pendingNotification ? (
        <Card className="flex flex-col gap-4 border-amber-500/25 bg-amber-500/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-medium text-zinc-100">
              <ShieldCheck className="size-4 text-amber-300" />
              Mukhbir decision required
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              This complaint is waiting for your review. Verify it to generate an FIR, or reject it
              as a false report with remarks.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() =>
                setVerifyTarget({ notification: pendingNotification, decision: "Rejected" })
              }
            >
              <XCircle className="size-3.5" />
              Reject
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                setVerifyTarget({ notification: pendingNotification, decision: "Verified" })
              }
            >
              <ShieldCheck className="size-3.5" />
              Verify &amp; generate FIR
            </Button>
          </div>
        </Card>
      ) : null}

      {data.derivedLifecycleStatus.toLowerCase() === "falsereport" ? (
        <Notice tone="danger" title="Recorded as a false report">
          A Mukhbir rejected or flagged this complaint, so no FIR was generated. The timeline below
          preserves the decision trail.
        </Notice>
      ) : null}

      <DetailContent timeline={data} />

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
