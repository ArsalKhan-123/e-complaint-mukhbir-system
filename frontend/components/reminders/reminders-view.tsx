"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  Timer,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useCompleteReminder,
  useCreateReminder,
  useRemindersOverview,
} from "@/hooks/use-reminders";
import { getErrorMessage } from "@/lib/api/client";
import { cn, formatDateTime, toDateTimeLocalValue } from "@/lib/utils";
import type { ReminderItem } from "@/types/operations";

const reminderSchema = z.object({
  scheduleId: z.string().trim().regex(/^[1-9]\d*$/, "Enter a positive whole schedule ID."),
  nextReminderAt: z
    .string()
    .min(1, "Pick the next reminder date and time.")
    .refine((value) => !Number.isNaN(new Date(value).getTime()), "Enter a valid date and time."),
});

type ReminderFormValues = z.infer<typeof reminderSchema>;

/* -------------------------------------------------------------------------- */
/* Create dialog                                                              */
/* -------------------------------------------------------------------------- */

function ReminderFormDialog({
  defaultNextReminderAt,
  onClose,
  onCreated,
}: {
  defaultNextReminderAt: string;
  onClose: () => void;
  onCreated: (message: string) => void;
}) {
  const createMutation = useCreateReminder();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReminderFormValues>({
    resolver: zodResolver(reminderSchema),
    defaultValues: {
      scheduleId: "",
      nextReminderAt: defaultNextReminderAt,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const responseText = await createMutation.mutateAsync({
        scheduleId: Number(values.scheduleId),
        nextReminderAt: new Date(values.nextReminderAt).toISOString(),
      });
      onCreated(responseText || "Reminder added.");
    } catch (error) {
      setServerError(getErrorMessage(error, "The reminder could not be created."));
    }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BellRing className="size-5 text-[#c4b5fd]" />
            New case reminder
          </DialogTitle>
          <DialogDescription>
            The API verifies that the schedule exists, is still Pending, and is assigned to your
            signed-in Police Officer account (identity comes from your Clerk token). It then calls{" "}
            <code className="font-mono text-[11px]">dbo.AddCaseReminder</code>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate>
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reminder-schedule-id">Schedule ID</Label>
              <Input
                id="reminder-schedule-id"
                inputMode="numeric"
                placeholder="e.g. 4"
                autoComplete="off"
                aria-invalid={Boolean(errors.scheduleId)}
                aria-describedby={errors.scheduleId ? "reminder-schedule-id-error" : undefined}
                disabled={createMutation.isPending}
                {...register("scheduleId")}
              />
              {errors.scheduleId ? (
                <p id="reminder-schedule-id-error" role="alert" className="text-xs text-red-300">
                  {errors.scheduleId.message}
                </p>
              ) : (
                <p className="text-[11px] text-zinc-500">
                  Must be a Pending schedule assigned to you. Reminders are created for your own
                  officer account.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="reminder-next-at">Next reminder at</Label>
              <Input
                id="reminder-next-at"
                type="datetime-local"
                aria-invalid={Boolean(errors.nextReminderAt)}
                aria-describedby={errors.nextReminderAt ? "reminder-next-at-error" : undefined}
                disabled={createMutation.isPending}
                {...register("nextReminderAt")}
              />
              {errors.nextReminderAt ? (
                <p id="reminder-next-at-error" role="alert" className="text-xs text-red-300">
                  {errors.nextReminderAt.message}
                </p>
              ) : (
                <p className="text-[11px] text-zinc-500">
                  Converted from your local time and sent as an ISO-8601 UTC timestamp.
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
                  <p className="font-medium text-red-100">Reminder was not created</p>
                  <p className="mt-0.5 break-words">{serverError}</p>
                  <p className="mt-1.5 text-[11px] text-red-200/70">
                    Creation requires a Pending schedule assigned to your officer account and the{" "}
                    <code className="font-mono">dbo.AddCaseReminder</code> procedure — see
                    Documentation.
                  </p>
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
              {createMutation.isPending ? "Creating…" : "Create reminder"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Row renderers                                                              */
/* -------------------------------------------------------------------------- */

function ReminderTable({
  reminders,
  onComplete,
  pendingId,
}: {
  reminders: ReminderItem[];
  onComplete: (reminder: ReminderItem) => void;
  pendingId: number | null;
}) {
  return (
    <>
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Case reminders and completion actions</caption>
            <thead>
              <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-500">
                <th scope="col" className="px-5 py-3.5 font-medium">Reminder</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Officer</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Next reminder</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Interval</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Status</th>
                <th scope="col" className="px-5 py-3.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {reminders.map((reminder) => {
                const active = reminder.status?.toLowerCase() === "active";
                return (
                  <tr key={reminder.reminderId} className="transition-colors hover:bg-white/[0.025]">
                    <td className="px-5 py-4 align-top">
                      <p className="font-mono text-[11px] text-zinc-500">
                        Reminder #{reminder.reminderId}
                      </p>
                      <p className="mt-1 text-xs text-zinc-200">Schedule #{reminder.scheduleId}</p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <p className="flex items-center gap-1.5 text-xs text-zinc-200">
                        <UserRound className="size-3.5 text-zinc-500" />
                        User #{reminder.userId}
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <p className="flex items-center gap-1.5 text-xs text-zinc-300">
                        <Clock className="size-3.5 text-zinc-500" />
                        {formatDateTime(reminder.nextReminderAt)}
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <p className="flex items-center gap-1.5 text-xs text-zinc-300">
                        <Timer className="size-3.5 text-zinc-500" />
                        Every {reminder.reminderIntervalHours}h
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <StatusBadge status={reminder.status} />
                    </td>
                    <td className="px-5 py-4 text-right align-top">
                      {active ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="success"
                          onClick={() => onComplete(reminder)}
                          disabled={pendingId === reminder.reminderId}
                        >
                          <CheckCircle2 className="size-3.5" />
                          Complete
                        </Button>
                      ) : (
                        <span className="text-[11px] text-zinc-600">No action needed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="space-y-3 md:hidden">
        {reminders.map((reminder) => {
          const active = reminder.status?.toLowerCase() === "active";
          return (
            <Card key={reminder.reminderId} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] text-zinc-500">Reminder #{reminder.reminderId}</p>
                  <p className="mt-0.5 text-sm font-medium text-zinc-100">Schedule #{reminder.scheduleId}</p>
                </div>
                <StatusBadge status={reminder.status} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-zinc-500">Officer</dt>
                  <dd className="mt-0.5 text-zinc-200">User #{reminder.userId}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Interval</dt>
                  <dd className="mt-0.5 text-zinc-200">Every {reminder.reminderIntervalHours}h</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-zinc-500">Next reminder</dt>
                  <dd className="mt-0.5 text-zinc-200">{formatDateTime(reminder.nextReminderAt)}</dd>
                </div>
              </dl>
              {active ? (
                <Button
                  type="button"
                  size="sm"
                  variant="success"
                  className="mt-4 w-full"
                  onClick={() => onComplete(reminder)}
                  disabled={pendingId === reminder.reminderId}
                >
                  <CheckCircle2 className="size-3.5" />
                  Complete reminder
                </Button>
              ) : null}
            </Card>
          );
        })}
      </div>
    </>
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

/* -------------------------------------------------------------------------- */
/* View                                                                       */
/* -------------------------------------------------------------------------- */

export function RemindersView() {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useRemindersOverview();
  const completeMutation = useCompleteReminder();

  const [search, setSearch] = useState("");
  const [createDefault, setCreateDefault] = useState<string | null>(null);
  const [completeTarget, setCompleteTarget] = useState<ReminderItem | null>(null);

  function openCreateDialog() {
    setCreateDefault(toDateTimeLocalValue(new Date(Date.now() + 24 * 60 * 60 * 1000)));
  }

  const all = useMemo(() => data?.all ?? [], [data]);
  const active = useMemo(() => data?.active ?? [], [data]);

  const counts = useMemo(() => {
    const completed = all.filter((item) => item.status?.toLowerCase() === "completed").length;
    const schedules = new Set(all.map((item) => item.scheduleId)).size;
    return { completed, schedules };
  }, [all]);

  const filteredAll = useMemo(() => filterReminders(all, search), [all, search]);
  const filteredActive = useMemo(() => filterReminders(active, search), [active, search]);

  async function handleCompleteReminder() {
    if (!completeTarget) return;
    const target = completeTarget;
    setCompleteTarget(null);
    try {
      const responseText = await completeMutation.mutateAsync(target.reminderId);
      toast.success("Reminder completed", {
        description: responseText || `Reminder #${target.reminderId} marked as completed.`,
      });
    } catch (mutationError) {
      toast.error("Could not complete reminder", {
        description: getErrorMessage(mutationError),
      });
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading reminders">
        <div className="space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-4 w-[440px] max-w-full" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-[360px] w-full rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Module 5 · Follow-ups"
          title="Reminders"
          description="Create follow-up reminders for your pending schedules and mark them complete."
        />
        <ErrorState
          title="Could not load reminders"
          message={getErrorMessage(error, "The Reminder endpoint did not respond.")}
          hint="Only active Police Officer accounts can load reminders, and each officer only sees reminders for their own schedules. Confirm the backend is running and your account has an active officer record."
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 5 · Follow-ups"
        title="Reminders"
        description="Inspect all or active reminders for your Police Officer account, create follow-ups for your pending schedules, and mark reminders complete."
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
            <Button type="button" size="sm" onClick={openCreateDialog}>
              <Plus className="size-3.5" />
              New reminder
            </Button>
          </>
        }
      />

      <Notice tone="info" title="Scoped to your Police Officer account">
        The API resolves your identity from the Clerk token and only accepts active Police Officer
        accounts. Every reminder listed here belongs to your own schedules. Creation and completion
        call <code className="font-mono text-[11px]">dbo.AddCaseReminder</code> and{" "}
        <code className="font-mono text-[11px]">dbo.CompleteCaseReminder</code>; both procedures
        must exist in the database. A registered background worker polls due reminders every
        minute, advances the next reminder time and inserts a persistent notification into{" "}
        <code className="font-mono text-[11px]">dbo.AppNotifications</code>. API errors are shown
        verbatim.
      </Notice>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="All reminders" value={all.length} tone="text-zinc-50" />
        <StatTile label="Active" value={active.length} tone="text-amber-300" />
        <StatTile label="Completed" value={counts.completed} tone="text-emerald-300" />
        <StatTile label="Schedules covered" value={counts.schedules} tone="text-[#c4b5fd]" />
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filter reminders by reminder ID, schedule ID, status or next reminder time…"
            aria-label="Filter reminders"
            className="pl-9 pr-9"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              aria-label="Clear reminder filter"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      </Card>

      {all.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="No reminders recorded"
          description="The reminders endpoint returned an empty list for your officer account. Reminders can only be created for a Pending schedule assigned to you."
          action={
            <Button type="button" size="sm" onClick={openCreateDialog}>
              <Plus className="size-3.5" />
              New reminder
            </Button>
          }
        />
      ) : (
        <Tabs defaultValue="all">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <TabsList>
              <TabsTrigger value="all">
                All reminders
                <span className="rounded-full bg-white/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                  {all.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="active">
                Active
                <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                  {active.length}
                </span>
              </TabsTrigger>
            </TabsList>
            <p className="text-xs text-zinc-500">
              {search.trim()
                ? `${filteredAll.length} match${filteredAll.length === 1 ? "" : "es"} for "${search.trim()}"`
                : "Only your own officer reminders are returned by the API."}
            </p>
          </div>

          <TabsContent value="all">
            {filteredAll.length === 0 ? (
              <EmptyState
                compact
                icon={SearchX}
                title="No reminders match that filter"
                description="Clear the filter text to see all reminders returned by the API."
                action={
                  <Button type="button" variant="secondary" size="sm" onClick={() => setSearch("")}>
                    Clear filter
                  </Button>
                }
              />
            ) : (
              <ReminderTable
                reminders={filteredAll}
                onComplete={setCompleteTarget}
                pendingId={completeMutation.isPending ? completeMutation.variables ?? null : null}
              />
            )}
          </TabsContent>

          <TabsContent value="active">
            {filteredActive.length === 0 ? (
              <EmptyState
                compact
                icon={BellOff}
                title={active.length === 0 ? "No active reminders" : "No active reminders match that filter"}
                description={
                  active.length === 0
                    ? "The active reminders endpoint returned an empty list. Create a reminder for a pending schedule to see it here."
                    : "Clear the filter text to see every active reminder."
                }
              />
            ) : (
              <ReminderTable
                reminders={filteredActive}
                onComplete={setCompleteTarget}
                pendingId={completeMutation.isPending ? completeMutation.variables ?? null : null}
              />
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* Dialogs */}
      <AlertDialog
        open={completeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCompleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-300" />
              Mark reminder complete?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Reminder <span className="font-mono text-zinc-300">#{completeTarget?.reminderId}</span>{" "}
              for schedule <span className="font-mono text-zinc-300">#{completeTarget?.scheduleId}</span>{" "}
              on your officer account will be completed through{" "}
              <code className="font-mono text-[11px] text-zinc-300">
                PUT /api/Reminder/{completeTarget?.reminderId}/complete
              </code>
              .
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={completeMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={completeMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleCompleteReminder();
              }}
            >
              {completeMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Completing…
                </>
              ) : (
                "Complete reminder"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {createDefault !== null ? (
        <ReminderFormDialog
          defaultNextReminderAt={createDefault}
          onClose={() => setCreateDefault(null)}
          onCreated={(message) => {
            setCreateDefault(null);
            toast.success("Reminder created", { description: message });
          }}
        />
      ) : null}
    </div>
  );
}

function filterReminders(reminders: ReminderItem[], search: string): ReminderItem[] {
  const query = search.trim().toLowerCase();
  if (!query) return reminders;
  return reminders.filter((reminder) =>
    [
      reminder.reminderId,
      reminder.scheduleId,
      reminder.userId,
      reminder.status,
      reminder.reminderIntervalHours,
      reminder.nextReminderAt,
    ]
      .filter((value) => value !== null && value !== undefined)
      .join(" ")
      .toLowerCase()
      .includes(query)
  );
}
