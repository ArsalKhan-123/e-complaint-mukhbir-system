"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, House } from "lucide-react";
import { humanize } from "@/lib/utils";

interface Crumb {
  label: string;
  href?: string;
}

function buildCrumbs(pathname: string): Crumb[] {
  const segments = pathname.split("/").filter(Boolean);

  if (segments[0] === "complaints" && segments[1] === "new") {
    return [
      { label: "Complaints", href: "/complaints" },
      { label: "File a complaint" },
    ];
  }

  if (segments[0] === "complaints" && segments[1]) {
    return [
      { label: "Complaints", href: "/complaints" },
      { label: `Complaint #${segments[1]}` },
    ];
  }

  return segments.map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const labelMap: Record<string, string> = {
      dashboard: "Dashboard",
      complaints: "Complaints",
      verification: "Mukhbir Verification",
      schedules: "Case Schedules",
      reminders: "Reminders",
      notifications: "Notifications",
      profile: "My profile",
      docs: "Documentation",
    };
    return {
      label: labelMap[segment] ?? humanize(segment),
      href: index < segments.length - 1 ? href : undefined,
    };
  });
}

export function Breadcrumbs() {
  const pathname = usePathname();
  const crumbs = buildCrumbs(pathname);

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-xs">
        <li className="shrink-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-zinc-500 transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            aria-label="Go to home"
          >
            <House className="size-3.5" />
          </Link>
        </li>
        {crumbs.map((crumb, index) => (
          <li key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
            <ChevronRight className="size-3 shrink-0 text-zinc-700" aria-hidden="true" />
            {crumb.href ? (
              <Link
                href={crumb.href}
                className="truncate rounded-md px-1 py-1 text-zinc-400 transition-colors hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                {crumb.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate px-1 py-1 font-medium text-zinc-100">
                {crumb.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
