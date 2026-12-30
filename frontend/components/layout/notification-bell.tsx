"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bell, Check, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getErrorMessage } from "@/lib/api/client";
import { getNotificationTarget } from "@/lib/notification-links";
import { cn, formatDateTime } from "@/lib/utils";
import { useMarkNotificationRead, useUnreadNotifications } from "@/hooks/use-notifications";
import type { AppNotification } from "@/types/operations";

export function NotificationBell({ unreadCount }: { unreadCount: number }) {
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError, refetch, isFetching } = useUnreadNotifications();
  const markRead = useMarkNotificationRead();
  const unread = data ?? [];

  async function handleMarkRead(notificationId: number) {
    try {
      await markRead.mutateAsync(notificationId);
      toast.success("Notification marked as read.");
    } catch (error) {
      toast.error("Could not update notification", {
        description: getErrorMessage(error),
      });
    }
  }

  function handleOpen(notification: AppNotification) {
    setOpen(false);
    if (!notification.isRead) {
      void markRead.mutateAsync(notification.notificationId).catch(() => {
        // Navigation should still happen even if marking read fails.
      });
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Open notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
          className="relative inline-flex size-9 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.025] text-zinc-400 outline-none transition-colors hover:border-white/15 hover:bg-white/[0.05] hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <Bell className="size-[17px]" />
          {unreadCount > 0 ? (
            <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7c5cff] px-1 text-[9px] font-bold text-white shadow-[0_0_14px_-2px_rgba(124,92,255,0.95)] ring-2 ring-[#09090b]">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(360px,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-zinc-100">Notifications</p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {unreadCount > 0 ? `${unreadCount} unread` : "Nothing unread"}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh notifications"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
          </Button>
        </div>

        <div className="max-h-[320px] overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2 p-4" role="status" aria-label="Loading notifications">
              {[0, 1, 2].map((index) => (
                <div key={index} className="skeleton-shimmer h-14 animate-shimmer rounded-lg" />
              ))}
            </div>
          ) : isError ? (
            <div className="px-4 py-6 text-center">
              <p className="text-sm font-medium text-zinc-200">Notifications unavailable</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                Notifications could not be loaded.
              </p>
              <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => void refetch()}>
                Retry
              </Button>
            </div>
          ) : unread.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <Check className="mx-auto size-5 text-emerald-300" />
              <p className="mt-2 text-sm font-medium text-zinc-200">You&apos;re all caught up</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                New alerts for your account will appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {unread.slice(0, 6).map((notification) => {
                const target = getNotificationTarget(notification);
                return (
                  <li key={notification.notificationId} className="flex items-start gap-3 px-4 py-3">
                    <Link
                      href={target.href}
                      onClick={() => handleOpen(notification)}
                      className="group flex min-w-0 flex-1 items-start gap-3 rounded-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-[#7c5cff]/25 bg-[#7c5cff]/10 text-[#c4b5fd]">
                        <Bell className="size-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs leading-relaxed text-zinc-200 transition-colors group-hover:text-white">
                          {notification.message}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-zinc-500">
                          <span>{formatDateTime(notification.createdAt)}</span>
                          <span className="inline-flex items-center gap-0.5 font-medium text-[#c4b5fd]">
                            {target.label}
                            <ArrowRight className="size-2.5 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </p>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(notification.notificationId)}
                      disabled={markRead.isPending}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-40"
                      aria-label={`Mark notification ${notification.notificationId} as read`}
                      title="Mark as read"
                    >
                      <Check className="size-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-white/[0.07] p-2">
          <Button asChild variant="ghost" size="sm" className="w-full justify-center">
            <Link href="/notifications" onClick={() => setOpen(false)}>
              Open notification center
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
