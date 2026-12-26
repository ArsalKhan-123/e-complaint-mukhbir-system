"use client";

import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { getApiBaseUrl } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useUnreadNotifications } from "@/hooks/use-notifications";
import { Breadcrumbs } from "./breadcrumbs";
import { MobileSidebar } from "./mobile-sidebar";
import { NotificationBell } from "./notification-bell";
import { Sidebar } from "./sidebar";
import { UserControl } from "./user-control";

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: unread } = useUnreadNotifications();
  const unreadCount = unread?.length ?? 0;
  const apiBase = getApiBaseUrl();

  return (
    <div className="relative min-h-dvh">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 surface-grid opacity-70" />

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden border-r border-white/[0.06] bg-[#0c0c0f]/90 backdrop-blur-xl transition-[width] duration-300 ease-out lg:block",
          collapsed ? "w-[76px]" : "w-64"
        )}
      >
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((current) => !current)}
          unreadCount={unreadCount}
        />
      </aside>

      <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} unreadCount={unreadCount} />

      <div
        className={cn(
          "flex min-h-dvh flex-col transition-[padding-left] duration-300 ease-out",
          collapsed ? "lg:pl-[76px]" : "lg:pl-64"
        )}
      >
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#09090b]/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.025] text-zinc-300 outline-none transition-colors hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-ring/60 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-[18px]" />
            </button>
            <Breadcrumbs />
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <NotificationBell unreadCount={unreadCount} />
            <span aria-hidden="true" className="hidden h-6 w-px bg-white/[0.07] sm:block" />
            <UserControl />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>

        <footer className="mt-auto border-t border-white/[0.05] px-4 py-4 text-[11px] leading-relaxed text-zinc-600 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span>E-Complaint &amp; Mukhbir System — operational workspace</span>
            <span className="font-mono text-[10px] text-zinc-700">API · {apiBase}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
