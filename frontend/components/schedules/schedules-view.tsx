"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  UserRound,
  X,
} from "lucide-react";
import { useForm } from "react-hook-form";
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
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyHistory } from "@/hooks/use-member4";
import {
  useCompleteCaseSchedules,
  useCompleteSchedule,
  useCreateSchedule,
  useSchedules,
} from "@/hooks/use-schedules";
import { getErrorMessage } from "@/lib/api/client";
import { cn, formatDateTime, toDateTimeLocalValue } from "@/lib/utils";
import type { CaseSchedule } from "@/types/operations";

const PAGE_SIZE = 10;

const scheduleSchema = z.object({
  firId: z.string().trim().regex(/^[1-9]\d*$/, "Enter a positive whole FIR ID."),
  scheduleDateTime: z
    .string()
    .min(1, "Pick a schedule date and time.")
    .refine((value) => !Number.isNaN(new Date(value).getTime()), "Enter a valid date and time."),
  type: z
    .string()
    .trim()
    .min(2, "Type must contain at least 2 characters.")
    .max(120, "Type must be 120 characters or fewer."),
});

type ScheduleFormValues = z.infer<typeof scheduleSchema>;

const TYPE_SUGGESTIONS = ["Inquiry", "Site visit", "Evidence collection", "Follow-up", "Witness statement"];

function fieldErrorId(field: string) {
  return `schedule-${field}-error`;
}

/* -------------------------------------------------------------------------- */
/* Create dialog                                                              */
/* -------------------------------------------------------------------------- */

function ScheduleFormDialog({
  defaultScheduleDateTime,
  defaultFirId,
  onClose,
  onCreated,
}: {
  defaultScheduleDateTime: string;
  defaultFirId?: string;
  onClose: () => void;
  onCreated: (message: string) => void;
}) {
  const createMutation = useCreateSchedule();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      firId: defaultFirId ?? "",
      scheduleDateTime: defaultScheduleDateTime,
      type: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const responseText = await createMutation.mutateAsync({
        firId: Number(values.firId),
        scheduleDateTime: new Date(values.scheduleDateTime).toISOString(),
        type: values.type.trim(),
      });
      onCreated(responseText || "Schedule added successfully.");
    } catch (error) {
      setServerError(getErrorMessage(error, "The schedule could not be created."));
    }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="size-5 text-[#c4b5fd]" />
            New case schedule
          </DialogTitle>
          <DialogDescription>
            Schedules reference an existing FIR at your station area and are assigned to your
            Police Officer account. Enter the FIR ID shown on the case.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate>
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="firId">FIR ID</Label>
              <Input
                id="firId"
                inputMode="numeric"
                placeholder="e.g. 12"
                autoComplete="off"
                aria-invalid={Boolean(errors.firId)}
                aria-describedby={errors.firId ? fieldErrorId("firId") : undefined}
                disabled={createMutation.isPending}
                {...register("firId")}
              />
              {errors.firId ? (
                <p id={fieldErrorId("firId")} role="alert" className="text-xs text-red-300">
                  {errors.firId.message}
                </p>
              ) : (
                <p className="text-[11px] text-zinc-500">
                  Enter the FIR ID shown on the case. Only FIRs from your station area can be
                  scheduled.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="scheduleDateTime">Schedule date &amp; time</Label>
              <Input
                id="scheduleDateTime"
                type="datetime-local"
                aria-invalid={Boolean(errors.scheduleDateTime)}
                aria-describedby={errors.scheduleDateTime ? fieldErrorId("scheduleDateTime") : undefined}
                disabled={createMutation.isPending}
                {...register("scheduleDateTime")}
              />
              {errors.scheduleDateTime ? (
                <p id={fieldErrorId("scheduleDateTime")} role="alert" className="text-xs text-red-300">
                  {errors.scheduleDateTime.message}
                </p>
              ) : (
                <p className="text-[11px] text-zinc-500">
                  The schedule date and time are saved in your local time.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">Schedule type</Label>
              <Input
                id="type"
                list="schedule-type-suggestions"
                placeholder="e.g. Inquiry"
                autoComplete="off"
                aria-invalid={Boolean(errors.type)}
                aria-describedby={errors.type ? fieldErrorId("type") : undefined}
                disabled={createMutation.isPending}
                {...register("type")}
              />
              <datalist id="schedule-type-suggestions">
                {TYPE_SUGGESTIONS.map((suggestion) => (
                  <option key={suggestion} value={suggestion} />
                ))}
              </datalist>
              {errors.type ? (
                <p id={fieldErrorId("type")} role="alert" className="text-xs text-red-300">
                  {errors.type.message}
                </p>
              ) : (
                <p className="text-[11px] text-zinc-500">
                  Optional label such as Inquiry or Follow-up. New schedules start as Pending.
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
                  <p className="font-medium text-red-100">Schedule was not created</p>
                  <p className="mt-0.5 break-words">{serverError}</p>
                </div>
              </div>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={createMutation.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
              {createMutation.isPending ? "Creating…" : "Create schedule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* View                                                                       */
/* -------------------------------------------------------------------------- */

function StatTile({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-card px-4 py-3.5">
      <p className="text-[11px] font-medium text-zinc-500">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tracking-tight", tone)}>{value}</p>
    </div>
  );
}

function SchedulesSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading schedules">
      <div className="space-y-3">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-9 w-60" />
        <Skeleton className="h-4 w-[440px] max-w-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-20 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-11 w-full rounded-xl" />
      <Skeleton className="h-[380px] w-full rounded-2xl" />
    </div>
  );
}

export function SchedulesView() {
  const { data, isLoading, isError, error, refetch, isFetching } = useSchedules();
  const { data: history = [] } = useMyHistory();
  const completeMutation = useCompleteSchedule();
  const completeCaseMutation = useCompleteCaseSchedules();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [createDialog, setCreateDialog] = useState<{
    scheduleDateTime: string;
    firId?: string;
  } | null>(null);
  const [completeTarget, setCompleteTarget] = useState<CaseSchedule | null>(null);
  const [completeCaseTarget, setCompleteCaseTarget] = useState<{ firId: number; scheduleCount: number } | null>(null);

  function openCreateDialog(firId?: number) {
    setCreateDialog({
      scheduleDateTime: toDateTimeLocalValue(new Date(Date.now() + 60 * 60 * 1000)),
      firId: firId && firId > 0 ? String(firId) : undefined,
    });
  }

  useEffect(() => {
    const firParam = new URLSearchParams(window.location.search).get("firId");
    if (!firParam) return;
    const parsed = Number(firParam);
    if (!Number.isInteger(parsed) || parsed <= 0) return;
    setCreateDialog({
      scheduleDateTime: toDateTimeLocalValue(new Date(Date.now() + 60 * 60 * 1000)),
      firId: String(parsed),
    });
  }, []);

  const schedules = useMemo(() => data ?? [], [data]);
  const awaitingScheduling = useMemo(
    () =>
      history.filter(
        (item) =>
          typeof item.firId === "number" &&
          item.firId > 0 &&
          item.scheduleId === null
      ),
    [history]
  );

  const counts = useMemo(() => {
    let pending = 0;
    let completed = 0;
    const firs = new Set<number>();
    for (const schedule of schedules) {
      if (schedule.status?.toLowerCase() === "pending") pending += 1;
      else if (schedule.status?.toLowerCase() === "completed") completed += 1;
      firs.add(schedule.firId);
    }
    return { pending, completed, firs: firs.size };
  }, [schedules]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return schedules.filter((schedule) => {
      if (statusFilter !== "all" && schedule.status?.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (!query) return true;
      return [
        schedule.scheduleId,
        schedule.firId,
        schedule.assignedOfficerId,
        schedule.type,
        schedule.status,
      ]
        .filter((value) => value !== null && value !== undefined)
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [schedules, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const paged = filtered.slice(pageStart, pageStart + PAGE_SIZE);
  const hasFilters = search.trim().length > 0 || statusFilter !== "all";

  const pendingCountForFir = (firId: number) =>
    schedules.filter(
      (schedule) => schedule.firId === firId && schedule.status?.toLowerCase() === "pending"
    ).length;

  async function handleCompleteSchedule() {
    if (!completeTarget) return;
    const target = completeTarget;
    setCompleteTarget(null);
    try {
      const responseText = await completeMutation.mutateAsync(target.scheduleId);
      toast.success("Schedule completed", {
        description: responseText || `Schedule #${target.scheduleId} marked as completed.`,
      });
    } catch (mutationError) {
      toast.error("Could not complete schedule", {
        description: getErrorMessage(mutationError),
      });
    }
  }

  async function handleCompleteCase() {
    if (!completeCaseTarget) return;
    const target = completeCaseTarget;
    setCompleteCaseTarget(null);
    try {
      const responseText = await completeCaseMutation.mutateAsync(target.firId);
      toast.success("Case schedules completed", {
        description: responseText || `All pending schedules for FIR #${target.firId} were completed.`,
      });
    } catch (mutationError) {
      toast.error("Could not complete case schedules", {
        description: getErrorMessage(mutationError),
      });
    }
  }

  if (isLoading) return <SchedulesSkeleton />;

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Case operations"
          title="Case schedules"
          description="Create and complete inquiry schedules for FIRs at your station."
        />
        <ErrorState
          title="Could not load case schedules"
          message={getErrorMessage(error, "Case schedules could not be loaded.")}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Case operations"
        title="Case schedules"
        description="Create schedules against a FIR at your station and complete individual schedules or every pending schedule for a case. Every list and action is scoped to your signed-in Police Officer account."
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
            <Button type="button" size="sm" onClick={() => openCreateDialog()}>
              <Plus className="size-3.5" />
              New schedule
            </Button>
          </>
        }
      />

      <Notice tone="info" title="Your assigned schedules">
        Schedules shown here belong to your Police Officer account. New schedules are assigned to
        you automatically. Each schedule can be completed individually, or you can complete all
        pending schedules for a case together.
      </Notice>

      {awaitingScheduling.length > 0 ? (
        <Card className="border-[#7c5cff]/20 bg-[#7c5cff]/[0.04] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <FileText className="mt-0.5 size-4 shrink-0 text-[#c4b5fd]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-zinc-100">FIRs awaiting a schedule</p>
              <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                Verified FIRs at your station that do not have a schedule yet. Open the case details
                or create a schedule directly.
              </p>
              <ul className="mt-3 space-y-2">
                {awaitingScheduling.map((item) => {
                  if (!item.firId) return null;
                  return (
                    <li
                      key={item.complaintId}
                      className="flex flex-col gap-3 rounded-xl border border-white/[0.07] bg-black/20 p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-zinc-100">
                          {item.firNumber ?? `FIR #${item.firId}`}
                          <span className="ml-2 font-mono text-[10px] font-normal text-zinc-500">
                            Complaint #{item.complaintId}
                          </span>
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                          {item.categoryName} · {item.areaName} · {item.stationName} ·{" "}
                          {formatDateTime(item.incidentDateTime)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button asChild variant="secondary" size="sm">
                          <Link href={`/complaints/${item.complaintId}`}>View case</Link>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openCreateDialog(item.firId ?? undefined)}
                        >
                          <Plus className="size-3.5" />
                          Create schedule
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Total schedules" value={schedules.length} tone="text-zinc-50" />
        <StatTile label="Pending" value={counts.pending} tone="text-amber-300" />
        <StatTile label="Completed" value={counts.completed} tone="text-emerald-300" />
        <StatTile label="Distinct FIRs" value={counts.firs} tone="text-[#c4b5fd]" />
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
              placeholder="Search by schedule, FIR, officer ID or type…"
              aria-label="Search schedules"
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
            <span className="hidden text-xs font-medium text-zinc-500 sm:inline">Status</span>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[170px]" aria-label="Filter by schedule status">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
              </SelectContent>
            </Select>
            {hasFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setPage(1);
                }}
              >
                Clear
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {schedules.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No case schedules yet"
          description="Create a schedule for an existing FIR at your station."
          action={
            <Button type="button" size="sm" onClick={() => openCreateDialog()}>
              <Plus className="size-3.5" />
              New schedule
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No schedules match these filters"
          description="Adjust the search text or status filter."
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-sm">
                <caption className="sr-only">Case schedules with completion actions</caption>
                <thead>
                  <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-500">
                    <th scope="col" className="px-5 py-3.5 font-medium">Schedule</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">FIR</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Officer</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Scheduled for</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Status</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {paged.map((schedule) => {
                    const isPending = schedule.status?.toLowerCase() === "pending";
                    const firPending = pendingCountForFir(schedule.firId);
                    return (
                      <tr key={schedule.scheduleId} className="transition-colors hover:bg-white/[0.025]">
                        <td className="px-5 py-4 align-top">
                          <p className="font-mono text-[11px] text-zinc-500">
                            Schedule #{schedule.scheduleId}
                          </p>
                          <p className="mt-1 text-sm font-medium text-zinc-100">{schedule.type}</p>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <p className="font-mono text-xs text-zinc-200">FIR #{schedule.firId}</p>
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {firPending} pending schedule{firPending === 1 ? "" : "s"}
                          </p>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <p className="flex items-center gap-1.5 text-xs text-zinc-200">
                            <UserRound className="size-3.5 text-zinc-500" />
                            Officer user #{schedule.assignedOfficerId}
                          </p>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <p className="text-xs text-zinc-300">{formatDateTime(schedule.scheduleDateTime)}</p>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <StatusBadge status={schedule.status} />
                        </td>
                        <td className="px-5 py-4 align-top">
                          <div className="flex flex-wrap justify-end gap-2">
                            {isPending ? (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="success"
                                  onClick={() => setCompleteTarget(schedule)}
                                >
                                  <CheckCircle2 className="size-3.5" />
                                  Complete
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    setCompleteCaseTarget({
                                      firId: schedule.firId,
                                      scheduleCount: firPending,
                                    })
                                  }
                                  title="Mark every pending schedule for this FIR complete"
                                >
                                  <ClipboardList className="size-3.5" />
                                  Complete FIR
                                </Button>
                              </>
                            ) : (
                              <span className="text-[11px] text-zinc-600">No pending action</span>
                            )}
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
            {paged.map((schedule) => {
              const isPending = schedule.status?.toLowerCase() === "pending";
              const firPending = pendingCountForFir(schedule.firId);
              return (
                <Card key={schedule.scheduleId} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-zinc-500">
                        Schedule #{schedule.scheduleId}
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-zinc-100">{schedule.type}</p>
                    </div>
                    <StatusBadge status={schedule.status} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-zinc-500">FIR</dt>
                      <dd className="mt-0.5 font-mono text-zinc-200">#{schedule.firId}</dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Officer user</dt>
                      <dd className="mt-0.5 text-zinc-200">#{schedule.assignedOfficerId}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-zinc-500">Scheduled for</dt>
                      <dd className="mt-0.5 text-zinc-200">{formatDateTime(schedule.scheduleDateTime)}</dd>
                    </div>
                  </dl>
                  {isPending ? (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="success"
                        onClick={() => setCompleteTarget(schedule)}
                      >
                        <CheckCircle2 className="size-3.5" />
                        Complete
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setCompleteCaseTarget({ firId: schedule.firId, scheduleCount: firPending })
                        }
                      >
                        <ClipboardList className="size-3.5" />
                        Complete FIR
                      </Button>
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>

          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-xs text-zinc-500">
              Showing <span className="text-zinc-300">{pageStart + 1}</span>–
              <span className="text-zinc-300">{Math.min(pageStart + PAGE_SIZE, filtered.length)}</span> of{" "}
              <span className="text-zinc-300">{filtered.length}</span> schedule
              {filtered.length === 1 ? "" : "s"}
              {hasFilters ? ` (from ${schedules.length} total)` : ""}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
              >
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
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Create dialog */}
      {createDialog !== null ? (
        <ScheduleFormDialog
          defaultScheduleDateTime={createDialog.scheduleDateTime}
          defaultFirId={createDialog.firId}
          onClose={() => setCreateDialog(null)}
          onCreated={(message) => {
            setCreateDialog(null);
            toast.success("Schedule created", { description: message });
          }}
        />
      ) : null}

      {/* Complete one schedule */}
      <AlertDialog open={completeTarget !== null} onOpenChange={(open) => !open && setCompleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-300" />
              Mark schedule complete?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Schedule <span className="font-mono text-zinc-300">#{completeTarget?.scheduleId}</span>{" "}
              ({completeTarget?.type}) for FIR{" "}
              <span className="font-mono text-zinc-300">#{completeTarget?.firId}</span> will be marked{" "}
              <span className="text-zinc-300">Completed</span>. Its active reminders will also be
              completed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={completeMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={completeMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleCompleteSchedule();
              }}
            >
              {completeMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Completing…
                </>
              ) : (
                "Complete schedule"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Complete all for FIR */}
      <AlertDialog
        open={completeCaseTarget !== null}
        onOpenChange={(open) => !open && setCompleteCaseTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ClipboardList className="size-4 text-emerald-300" />
              Complete every pending schedule for this FIR?
            </AlertDialogTitle>
            <AlertDialogDescription>
              All pending schedules for FIR{" "}
              <span className="font-mono text-zinc-300">#{completeCaseTarget?.firId}</span> will be
              marked Completed, along with their active reminders. There{" "}
              {(completeCaseTarget?.scheduleCount ?? 0) === 1 ? "is" : "are"}{" "}
              {completeCaseTarget?.scheduleCount ?? 0} pending schedule
              {(completeCaseTarget?.scheduleCount ?? 0) === 1 ? "" : "s"} for this FIR right now.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={completeCaseMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={completeCaseMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleCompleteCase();
              }}
            >
              {completeCaseMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Completing…
                </>
              ) : (
                "Complete FIR schedules"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
