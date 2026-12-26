"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  Inbox,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState, ErrorState } from "@/components/shared/data-state";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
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
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useDeleteNotification,
  useMarkNotificationRead,
  useNotificationsOverview,
} from "@/hooks/use-notifications";
import { getErrorMessage } from "@/lib/api/client";
import { cn, formatDateTime } from "@/lib/utils";
import type { AppNotification } from "@/types/operations";

function StatTile({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-card px-4 py-3.5">
      <p className="text-[11px] font-medium text-zinc-500">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tracking-tight", tone)}>{value}</p>
    </div>
  );
}

function NotificationList({
  notifications,
  emptyState,
  onMarkRead,
  onDelete,
  markingId,
  deletingId,
}: {
  notifications: AppNotification[];
  emptyState: ReactNode;
  onMarkRead: (notification: AppNotification) => void;
  onDelete: (notification: AppNotification) => void;
  markingId: number | null;
  deletingId: number | null;
}) {
  if (notifications.length === 0) return <>{emptyState}</>;

  return (
    <ul className="space-y-3">
      {notifications.map((notification) => (
        <li key={notification.notificationId}>
          <Card
            className={cn(
              "flex flex-col gap-4 p-4 transition-colors sm:flex-row sm:items-start sm:justify-between sm:p-5",
              !notification.isRead && "border-[#7c5cff]/25 bg-gradient-to-r from-[#7c5cff]/[0.06] to-card"
            )}
          >
            <div className="flex min-w-0 items-start gap-3.5">
              <span
                className={cn(
                  "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border",
                  notification.isRead
                    ? "border-white/[0.07] bg-white/[0.03] text-zinc-500"
                    : "border-[#7c5cff]/25 bg-[#7c5cff]/10 text-[#c4b5fd]"
                )}
              >
                <Bell className="size-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={notification.isRead ? "muted" : "default"}>
                    {notification.isRead ? "Read" : "Unread"}
                  </Badge>
                  <span className="font-mono text-[10px] text-zinc-600">
                    Notification #{notification.notificationId}
                    {notification.reminderId !== null
                      ? ` · Reminder #${notification.reminderId}`
                      : ""}
                  </span>
                </div>
                <p className="mt-2 break-words text-sm leading-relaxed text-zinc-100">
                  {notification.message}
                </p>
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  Created {formatDateTime(notification.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
              {!notification.isRead ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => onMarkRead(notification)}
                  disabled={markingId === notification.notificationId}
                >
                  {markingId === notification.notificationId ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Check className="size-3.5" />
                  )}
                  Mark read
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => onDelete(notification)}
                disabled={deletingId === notification.notificationId}
              >
                {deletingId === notification.notificationId ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
                Delete
              </Button>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function NotificationsView() {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useNotificationsOverview();
  const markRead = useMarkNotificationRead();
  const deleteMutation = useDeleteNotification();

  const [deleteTarget, setDeleteTarget] = useState<AppNotification | null>(null);

  const all = useMemo(() => data?.all ?? [], [data]);
  const unread = useMemo(() => data?.unread ?? [], [data]);
  const readCount = Math.max(0, all.length - unread.length);

  async function handleMarkRead(notification: AppNotification) {
    try {
      const responseText = await markRead.mutateAsync(notification.notificationId);
      toast.success("Notification marked as read", {
        description: responseText || `Notification #${notification.notificationId} updated.`,
      });
    } catch (mutationError) {
      toast.error("Could not mark notification as read", {
        description: getErrorMessage(mutationError),
      });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      const responseText = await deleteMutation.mutateAsync(target.notificationId);
      toast.success("Notification deleted", {
        description: responseText || `Notification #${target.notificationId} removed.`,
      });
    } catch (mutationError) {
      toast.error("Could not delete notification", {
        description: getErrorMessage(mutationError),
      });
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading notifications">
        <div className="space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-[440px] max-w-full" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Module 5 · Inbox"
          title="Notifications"
          description="Unread and read reminder notifications for your signed-in account."
        />
        <ErrorState
          title="Could not load notifications"
          message={getErrorMessage(error, "The Notification endpoint did not respond.")}
          hint="Confirm the backend is running, your Clerk account has an active dbo.Users profile, and the dbo.AppNotifications table exists."
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const markingId = markRead.isPending ? markRead.variables ?? null : null;
  const deletingId = deleteMutation.isPending ? deleteMutation.variables ?? null : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 5 · Inbox"
        title="Notifications"
        description="Read, mark or remove notifications for your signed-in account. The unread count also drives the topbar bell and sidebar badge."
        actions={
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
        }
      />

      <Notice tone="info" title="Persisted per-user notifications">
        Notifications are stored in{" "}
        <code className="font-mono text-[11px]">dbo.AppNotifications</code> and scoped to your
        signed-in account by the API, so they survive API restarts. A background worker polls due
        case reminders every minute, advances the follow-up schedule and inserts a notification for
        the assigned officer. Marking read or deleting only affects your own notifications.
      </Notice>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="All notifications" value={all.length} tone="text-zinc-50" />
        <StatTile label="Unread" value={unread.length} tone="text-[#c4b5fd]" />
        <StatTile label="Read" value={readCount} tone="text-emerald-300" />
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">
            All
            <span className="rounded-full bg-white/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              {all.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="unread">
            Unread
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 font-mono text-[10px]",
                unread.length > 0
                  ? "bg-[#7c5cff]/25 text-[#c4b5fd]"
                  : "bg-white/[0.07] text-zinc-400"
              )}
            >
              {unread.length}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <NotificationList
            notifications={all}
            markingId={markingId}
            deletingId={deletingId}
            onMarkRead={(notification) => void handleMarkRead(notification)}
            onDelete={setDeleteTarget}
            emptyState={
              <EmptyState
                icon={Inbox}
                title="No notifications in this server session"
                description="The notification list is empty right now. Once a reminder is processed and a notification is created in the running API process, it will appear here and in the topbar bell."
                action={
                  <Button type="button" variant="secondary" size="sm" onClick={() => void refetch()}>
                    <RefreshCw className="size-3.5" />
                    Check again
                  </Button>
                }
              />
            }
          />
        </TabsContent>

        <TabsContent value="unread">
          <NotificationList
            notifications={unread}
            markingId={markingId}
            deletingId={deletingId}
            onMarkRead={(notification) => void handleMarkRead(notification)}
            onDelete={setDeleteTarget}
            emptyState={
              <EmptyState
                icon={all.length === 0 ? BellOff : CheckCircle2}
                title={all.length === 0 ? "Nothing unread" : "You're all caught up"}
                description={
                  all.length === 0
                    ? "There are no notifications in your inbox, so none are unread."
                    : "Every notification currently in the inbox has been marked as read."
                }
              />
            }
          />
        </TabsContent>
      </Tabs>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="size-4 text-red-300" />
              Delete notification?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Notification{" "}
              <span className="font-mono text-zinc-300">#{deleteTarget?.notificationId}</span> will be
              removed from your persisted notification inbox via{" "}
              <code className="font-mono text-[11px] text-zinc-300">
                DELETE /api/Notification/{deleteTarget?.notificationId}
              </code>
              . This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting…
                </>
              ) : (
                "Delete notification"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
