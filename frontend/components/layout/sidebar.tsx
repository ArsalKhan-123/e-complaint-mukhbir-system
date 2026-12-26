"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, ShieldCheck } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useMe } from "@/hooks/use-account";
import { getApiBaseUrl } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { isNavItemActive, NAV_GROUPS, NAV_ITEMS, type NavRole } from "./navigation";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8b6eff] via-[#6d4df2] to-[#3b82f6] text-white shadow-[0_10px_30px_-10px_rgba(124,92,255,0.9),inset_0_1px_0_rgba(255,255,255,0.35)]",
        className
      )}
    >
      <ShieldCheck className="size-[18px]" />
    </span>
  );
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  onNavigate,
  unreadCount,
}: {
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  unreadCount: number;
}) {
  const pathname = usePathname();
  const apiBase = getApiBaseUrl();
  const { data: me } = useMe();
  const role = me?.role as NavRole | undefined;
  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || (role !== undefined && item.roles.includes(role))
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn("flex h-16 shrink-0 items-center border-b border-white/[0.06]", collapsed ? "justify-center px-3" : "px-4")}>
        <Link
          href="/"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <BrandMark />
          {!collapsed ? (
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold tracking-tight text-zinc-50">
                E-Complaint
              </span>
              <span className="block truncate text-[11px] font-medium tracking-wide text-zinc-500">
                &amp; Mukhbir System
              </span>
            </span>
          ) : null}
        </Link>
      </div>

      <nav
        aria-label="Primary navigation"
        className={cn("min-h-0 flex-1 overflow-y-auto py-4", collapsed ? "px-2.5" : "px-3")}
      >
        {NAV_GROUPS.map((group) => {
          const items = visibleItems.filter((item) => item.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group} className="mb-5 last:mb-0">
              {!collapsed ? (
                <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-600">
                  {group}
                </p>
              ) : (
                <div className="mx-auto mb-2.5 h-px w-6 bg-white/[0.07]" aria-hidden="true" />
              )}
              <ul className="space-y-1">
                {items.map((item) => {
                  const active = isNavItemActive(pathname, item.href);
                  const showBadge = item.href === "/notifications" && unreadCount > 0;
                  const link = (
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      aria-label={collapsed ? item.label : undefined}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-xl text-[13px] font-medium outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring/60",
                        collapsed ? "justify-center px-2 py-2.5" : "px-3 py-2.5",
                        active
                          ? "bg-gradient-to-r from-[#7c5cff]/20 via-[#7c5cff]/10 to-transparent text-zinc-50 shadow-[inset_0_0_0_1px_rgba(124,92,255,0.28)]"
                          : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                      )}
                    >
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-5 w-[2.5px] -translate-y-1/2 rounded-full bg-[#9b87ff] shadow-[0_0_12px_rgba(155,135,255,0.9)]"
                        />
                      ) : null}
                      <item.icon
                        className={cn(
                          "size-[17px] shrink-0 transition-colors",
                          active ? "text-[#c4b5fd]" : "text-zinc-500 group-hover:text-zinc-300"
                        )}
                      />
                      {!collapsed ? (
                        <>
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                          {showBadge ? (
                            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#7c5cff] px-1.5 text-[10px] font-semibold text-white shadow-[0_0_16px_-4px_rgba(124,92,255,0.9)]">
                              {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                          ) : null}
                        </>
                      ) : showBadge ? (
                        <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#9b87ff] ring-2 ring-[#0c0c0f]" />
                      ) : null}
                    </Link>
                  );

                  return (
                    <li key={item.href}>
                      {collapsed ? (
                        <Tooltip>
                          <TooltipTrigger asChild>{link}</TooltipTrigger>
                          <TooltipContent side="right" sideOffset={10}>
                            <span className="font-medium text-zinc-100">{item.label}</span>
                            <span className="mt-0.5 block text-zinc-400">{item.description}</span>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        link
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className={cn("shrink-0 border-t border-white/[0.06] p-3", collapsed && "px-2.5")}>
        {!collapsed ? (
          <div className="mb-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                API endpoint
              </span>
              <span className="size-1.5 rounded-full bg-[#34d399] shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            </div>
            <p className="mt-1 truncate font-mono text-[11px] text-zinc-300" title={apiBase}>
              {apiBase}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-zinc-600">
              Live contract only — no mock data.
            </p>
          </div>
        ) : null}

        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-500 outline-none transition-colors hover:bg-white/[0.04] hover:text-zinc-200 focus-visible:ring-2 focus-visible:ring-ring/60",
              collapsed && "justify-center"
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" />
            ) : (
              <>
                <PanelLeftClose className="size-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
