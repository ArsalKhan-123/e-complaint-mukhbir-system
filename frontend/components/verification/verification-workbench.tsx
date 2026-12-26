"use client";

import { useMemo, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  BellOff,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { EmptyState, ErrorState } from "@/components/shared/data-state";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  useMyMukhbirNotifications,
  useTamperLockDiagnostic,
  useVerifyMukhbir,
} from "@/hooks/use-mukhbir";
import { getErrorMessage } from "@/lib/api/client";
import { cn, formatDateTime } from "@/lib/utils";
import type { FirRecord, MukhbirNotification, TamperLockResponse } from "@/types/operations";

type Decision = "Verified" | "Rejected";

const remarksSchema = z.object({
  remarks: z
    .string()
    .trim()
    .min(10, "Remarks must contain at least 10 characters.")
    .max(2000, "Remarks must be 2,000 characters or fewer."),
});

type RemarksForm = z.infer<typeof remarksSchema>;

function isPending(notification: MukhbirNotification): boolean {
  return notification.responseStatus?.toLowerCase() === "pending";
}

/* -------------------------------------------------------------------------- */
/* Verify dialog                                                              */
/* -------------------------------------------------------------------------- */

function VerifyDialog({
  notification,
  decision,
  onClose,
  onVerified,
}: {
  notification: MukhbirNotification;
  decision: Decision;
  onClose: () => void;
  onVerified: (message: string, fir: FirRecord | null) => void;
}) {
  const verifyMutation = useVerifyMukhbir();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RemarksForm>({
    resolver: zodResolver(remarksSchema),
    defaultValues: { remarks: "" },
  });

  const remarksValue = useWatch({ control, name: "remarks" });
  const remarksLength = remarksValue?.trim().length ?? 0;
  const isReject = decision === "Rejected";

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const result = await verifyMutation.mutateAsync({
        notificationId: notification.notificationId,
        responseStatus: decision,
        remarks: values.remarks,
      });
      if (!result.success) {
        setServerError(result.message || "The verification was not accepted.");
        return;
      }
      onVerified(result.message || (isReject ? "Complaint rejected." : "Complaint verified."), result.fir ?? null);
    } catch (error) {
      setServerError(getErrorMessage(error, "The verification request failed."));
    }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isReject ? (
              <XCircle className="size-5 text-red-300" />
            ) : (
              <ShieldCheck className="size-5 text-emerald-300" />
            )}
            {isReject ? "Reject as false report" : "Verify complaint & generate FIR"}
          </DialogTitle>
          <DialogDescription>
            Complaint #{notification.complaintId}
            {notification.areaName ? ` · ${notification.areaName}` : ""} · Notification #
            {notification.notificationId}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate>
          <DialogBody className="space-y-4">
            <div className="rounded-xl border border-white/[0.07] bg-black/20 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={isReject ? "danger" : "success"}>
                  Decision: {decision}
                </Badge>
                <span className="text-[11px] text-zinc-500">
                  Recorded against your signed-in Mukhbir account
                </span>
              </div>
              {notification.landmark ? (
                <p className="mt-3 flex items-start gap-2 text-xs text-zinc-400">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-zinc-500" />
                  {notification.landmark}
                </p>
              ) : null}
              {notification.chatSummary ? (
                <p className="mt-2 max-h-24 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-white/[0.05] bg-black/20 p-2.5 text-xs leading-relaxed text-zinc-400">
                  {notification.chatSummary}
                </p>
              ) : null}
              <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
                {isReject
                  ? "Rejecting records the complaint as a false report and closes it without generating an FIR."
                  : "Verifying closes the complaint and writes a new FIR with a generated FIR number and station instruction."}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="verification-remarks">Remarks (required)</Label>
                <span
                  className={cn(
                    "font-mono text-[10px]",
                    remarksLength >= 10 ? "text-emerald-300/80" : "text-zinc-500"
                  )}
                >
                  {remarksLength}/10 min
                </span>
              </div>
              <Textarea
                id="verification-remarks"
                rows={5}
                placeholder={
                  isReject
                    ? "Explain why this complaint is a false report or unverifiable (minimum 10 characters)…"
                    : "Record what was confirmed on the ground and any instruction for the station (minimum 10 characters)…"
                }
                aria-invalid={Boolean(errors.remarks)}
                aria-describedby={errors.remarks ? "verification-remarks-error" : undefined}
                disabled={verifyMutation.isPending}
                {...register("remarks")}
              />
              {errors.remarks ? (
                <p id="verification-remarks-error" role="alert" className="text-xs text-red-300">
                  {errors.remarks.message}
                </p>
              ) : (
                <p className="text-[11px] leading-relaxed text-zinc-500">
                  The API enforces a minimum of 10 characters after trimming whitespace.
                </p>
              )}
            </div>

            {serverError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/[0.07] px-3.5 py-3 text-xs leading-relaxed text-red-200"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-300" />
                <div>
                  <p className="font-medium text-red-100">Verification was not completed</p>
                  <p className="mt-0.5 break-words">{serverError}</p>
                </div>
              </div>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={verifyMutation.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant={isReject ? "destructive" : "default"}
              disabled={verifyMutation.isPending}
            >
              {verifyMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : isReject ? (
                <XCircle className="size-4" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
              {verifyMutation.isPending
                ? "Submitting…"
                : isReject
                  ? "Reject complaint"
                  : "Verify & generate FIR"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* FIR receipt dialog                                                         */
/* -------------------------------------------------------------------------- */

function FirReceiptDialog({
  receipt,
  onClose,
}: {
  receipt: { fir: FirRecord; message: string };
  onClose: () => void;
}) {
  const { fir } = receipt;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <div className="mb-1 flex size-11 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-300">
            <CheckCircle2 className="size-5" />
          </div>
          <DialogTitle>FIR generated</DialogTitle>
          <DialogDescription>
            The complaint was verified and an FIR record was created in the same transaction.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-300/80">
              FIR number
            </p>
            <p className="mt-1 break-all font-mono text-lg font-semibold tracking-tight text-emerald-200">
              {fir.firNumber}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-white/[0.06] bg-black/20 p-3">
              <dt className="text-zinc-500">FIR ID</dt>
              <dd className="mt-1 font-mono text-zinc-200">#{fir.firId}</dd>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-black/20 p-3">
              <dt className="text-zinc-500">Complaint ID</dt>
              <dd className="mt-1 font-mono text-zinc-200">#{fir.complaintId}</dd>
            </div>
            <div className="col-span-2 rounded-lg border border-white/[0.06] bg-black/20 p-3">
              <dt className="text-zinc-500">Registered at</dt>
              <dd className="mt-1 text-zinc-200">{formatDateTime(fir.registeredAt)}</dd>
            </div>
          </dl>
          {fir.stationInstruction ? (
            <div className="rounded-xl border border-white/[0.07] bg-black/20 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                Station instruction
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
                {fir.stationInstruction}
              </p>
            </div>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button">Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Diagnostic result dialog                                                   */
/* -------------------------------------------------------------------------- */

function DiagnosticResultDialog({
  result,
  complaintId,
  onClose,
}: {
  result: TamperLockResponse;
  complaintId: number;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {result.blockedByTrigger ? (
              <ShieldCheck className="size-5 text-emerald-300" />
            ) : (
              <AlertTriangle className="size-5 text-red-300" />
            )}
            Diagnostic result
          </DialogTitle>
          <DialogDescription>Complaint #{complaintId}</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <div
            className={cn(
              "rounded-xl border p-4 text-sm leading-relaxed",
              result.blockedByTrigger
                ? "border-emerald-500/25 bg-emerald-500/[0.06] text-emerald-100"
                : "border-red-500/25 bg-red-500/[0.06] text-red-100"
            )}
          >
            <p className="font-medium">
              {result.blockedByTrigger ? "Blocked by database trigger" : "Update was not blocked"}
            </p>
            <p className="mt-1 break-words text-zinc-300">{result.message}</p>
          </div>
          <p className="text-[11px] leading-relaxed text-zinc-500">
            This diagnostic attempts to overwrite <code className="font-mono">ChatSummary</code>. It
            is intended only to confirm that the completed-complaint lock trigger is active.
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Workbench                                                                  */
/* -------------------------------------------------------------------------- */

function NotificationCard({
  notification,
  footer,
}: {
  notification: MukhbirNotification;
  footer: ReactNode;
}) {
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] text-zinc-500">
                Complaint #{notification.complaintId}
              </span>
              <StatusBadge status={notification.responseStatus} />
            </div>
            <CardTitle className="mt-2 truncate text-base">
              {notification.areaName || "Area not recorded"}
            </CardTitle>
          </div>
          <span className="shrink-0 font-mono text-[10px] text-zinc-600">
            N#{notification.notificationId}
          </span>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-500">
          <Clock className="size-3" />
          Incident {formatDateTime(notification.incidentDateTime || notification.createdAt)}
        </p>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3 pt-1">
        {notification.landmark ? (
          <p className="flex items-start gap-2 text-xs leading-relaxed text-zinc-400">
            <MapPin className="mt-0.5 size-3.5 shrink-0 text-zinc-500" />
            <span className="break-words">{notification.landmark}</span>
          </p>
        ) : null}

        {notification.chatSummary ? (
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              <MessageSquare className="size-3" />
              Recorded chat summary
            </p>
            <p className="max-h-32 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-zinc-300">
              {notification.chatSummary}
            </p>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-white/10 bg-black/10 p-3 text-xs text-zinc-500">
            No chat summary was recorded for this complaint.
          </p>
        )}

        {!isPending(notification) ? (
          <div className="space-y-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Decision record
            </p>
            {notification.remarks ? (
              <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-zinc-300">
                {notification.remarks}
              </p>
            ) : (
              <p className="text-xs text-zinc-500">No remarks returned.</p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-500">
              <span>Responded {formatDateTime(notification.respondedAt)}</span>
              {notification.firNumber ? (
                <span className="font-mono text-emerald-300">FIR {notification.firNumber}</span>
              ) : (
                <span>No FIR</span>
              )}
            </div>
          </div>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.06] pt-3">
          {footer}
        </div>
      </CardContent>
    </Card>
  );
}

export function VerificationWorkbench() {
  const [verifyTarget, setVerifyTarget] = useState<{
    notification: MukhbirNotification;
    decision: Decision;
  } | null>(null);
  const [receipt, setReceipt] = useState<{ fir: FirRecord; message: string } | null>(null);
  const [diagnosticTarget, setDiagnosticTarget] = useState<MukhbirNotification | null>(null);
  const [diagnosticResult, setDiagnosticResult] = useState<{
    complaintId: number;
    result: TamperLockResponse;
  } | null>(null);
  const tamperMutation = useTamperLockDiagnostic();

  const {
    data: notifications = [],
    isLoading: notificationsLoading,
    isError: notificationsError,
    error: notificationsErrorObject,
    refetch: refetchNotifications,
    isFetching: notificationsFetching,
  } = useMyMukhbirNotifications();

  const pending = useMemo(
    () => notifications.filter(isPending),
    [notifications]
  );
  const history = useMemo(
    () => notifications.filter((notification) => !isPending(notification)),
    [notifications]
  );

  async function refreshAll() {
    await refetchNotifications();
  }

  async function handleDiagnostic() {
    if (!diagnosticTarget) return;
    try {
      const result = await tamperMutation.mutateAsync(diagnosticTarget.complaintId);
      setDiagnosticTarget(null);
      setDiagnosticResult({ complaintId: diagnosticTarget.complaintId, result });
    } catch (error) {
      setDiagnosticTarget(null);
      toast.error("Diagnostic could not run", { description: getErrorMessage(error) });
    }
  }

  const refreshing = notificationsFetching;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Mukhbir operations"
        title="Verification workbench"
        description="Review area alerts, record a verified or rejected decision with mandatory remarks, and surface the FIR receipt generated on approval."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshAll()}
            disabled={refreshing}
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
        }
      />

      <Notice tone="info" title="Identity comes from your Clerk session">
        This screen loads only the alerts assigned to your own Mukhbir account through{" "}
        <code className="font-mono">GET /api/mukhbir/notifications</code>. The API resolves your
        identity and role from the bearer token, so there is no Mukhbir selector and other
        Mukhbirs&apos; queues are not accessible. If requests fail, confirm the backend is running
        and that the SQL prerequisites in{" "}
        <span className="font-medium text-zinc-100">Documentation</span> are installed.
      </Notice>

      {/* Notifications */}
      {notificationsLoading ? (
        <div className="grid gap-4 xl:grid-cols-2" role="status" aria-label="Loading notifications">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : notificationsError ? (
        <ErrorState
          title="Could not load notifications"
          message={getErrorMessage(notificationsErrorObject, "The Mukhbir notifications endpoint did not respond.")}
          hint="This endpoint reads from dbo.MukhbirNotifications joined with complaints and areas. Confirm the backend is running, that your account is an active Mukhbir, and that the database is seeded."
          onRetry={() => void refetchNotifications()}
        />
      ) : (
        <Tabs defaultValue="pending" className="space-y-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <TabsList>
              <TabsTrigger value="pending">
                Pending queue
                <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                  {pending.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="history">
                Decision history
                <span className="rounded-full bg-white/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                  {history.length}
                </span>
              </TabsTrigger>
            </TabsList>
            <p className="text-xs text-zinc-500">
              Your Mukhbir queue · <span className="text-zinc-300">{notifications.length}</span>{" "}
              total
            </p>
          </div>

          <TabsContent value="pending">
            {pending.length === 0 ? (
              <EmptyState
                icon={BellOff}
                title="No pending verifications"
                description={
                  notifications.length === 0
                    ? "No complaints have been routed to your Mukhbir account yet. The API returns an empty array when nothing is assigned to you."
                    : "You have answered every alert assigned to your account. Review the decision history tab."
                }
              />
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {pending.map((notification) => (
                  <NotificationCard
                    key={notification.notificationId}
                    notification={notification}
                    footer={
                      <>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setVerifyTarget({ notification, decision: "Rejected" })}
                        >
                          <XCircle className="size-3.5" />
                          Reject
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setVerifyTarget({ notification, decision: "Verified" })}
                        >
                          <ShieldCheck className="size-3.5" />
                          Verify &amp; generate FIR
                        </Button>
                      </>
                    }
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history">
            {history.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No decisions recorded yet"
                description="Verified and rejected alerts assigned to your Mukhbir account will appear here with their remarks and FIR number."
              />
            ) : (
              <>
                <div className="mb-4">
                  <Notice tone="neutral" title="Tamper-lock diagnostic">
                    Responded notifications expose a diagnostic endpoint that tries to overwrite
                    <code className="mx-1 font-mono">ChatSummary</code>. The database trigger should
                    block it once the complaint is complete. Results are shown as returned by the API.
                  </Notice>
                </div>
                <div className="grid gap-4 xl:grid-cols-2">
                  {history.map((notification) => (
                    <NotificationCard
                      key={notification.notificationId}
                      notification={notification}
                      footer={
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setDiagnosticTarget(notification)}
                              className="text-zinc-400 hover:text-zinc-100"
                            >
                              <ShieldAlert className="size-3.5" />
                              Run tamper diagnostic
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            Attempts to overwrite ChatSummary for complaint #{notification.complaintId} to
                            confirm the completed-complaint lock trigger.
                          </TooltipContent>
                        </Tooltip>
                      }
                    />
                  ))}
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* Dialogs */}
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

      <AlertDialog
        open={diagnosticTarget !== null}
        onOpenChange={(open) => !open && setDiagnosticTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-300" />
              Run tamper-lock diagnostic?
            </AlertDialogTitle>
            <AlertDialogDescription>
              For complaint{" "}
              <span className="font-mono text-zinc-300">#{diagnosticTarget?.complaintId}</span>, this
              calls{" "}
              <code className="font-mono text-[11px] text-zinc-300">
                POST /api/mukhbir/test-tamper-lock/{diagnosticTarget?.complaintId}
              </code>
              , which attempts to overwrite the stored chat summary. If the complaint is not complete,
              the update is not blocked and the data can change.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={tamperMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={tamperMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleDiagnostic();
              }}
            >
              {tamperMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Running…
                </>
              ) : (
                "Run diagnostic"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {diagnosticResult ? (
        <DiagnosticResultDialog
          result={diagnosticResult.result}
          complaintId={diagnosticResult.complaintId}
          onClose={() => setDiagnosticResult(null)}
        />
      ) : null}
    </div>
  );
}
