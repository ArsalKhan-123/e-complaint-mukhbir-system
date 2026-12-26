import type { LucideIcon } from "lucide-react";
import {
  BellRing,
  BookOpen,
  CalendarClock,
  FilePlus2,
  FolderOpen,
  Inbox,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
} from "lucide-react";

export type NavRole = "Complainant" | "Mukhbir" | "PoliceOfficer";

export interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  group: "Workspace" | "Operations" | "Reference";
  /** When present, the item is only shown to signed-in accounts with one of these roles. */
  roles?: NavRole[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    description: "Role-aware analytics, KPIs and recent activity",
    icon: LayoutDashboard,
    group: "Workspace",
  },
  {
    href: "/complaints",
    label: "Complaints",
    description: "Searchable complaint history and timelines",
    icon: FolderOpen,
    group: "Workspace",
  },
  {
    href: "/complaints/new",
    label: "File a complaint",
    description: "Submit a new incident report for Mukhbir verification",
    icon: FilePlus2,
    group: "Workspace",
    roles: ["Complainant"],
  },
  {
    href: "/profile",
    label: "My profile",
    description: "Account details, CNIC, phone and area",
    icon: UserRound,
    group: "Workspace",
  },
  {
    href: "/verification",
    label: "Verification",
    description: "Review Mukhbir alerts and generate FIRs",
    icon: ShieldCheck,
    group: "Operations",
    roles: ["Mukhbir"],
  },
  {
    href: "/schedules",
    label: "Schedules",
    description: "Inquiry schedules and case completion",
    icon: CalendarClock,
    group: "Operations",
    roles: ["PoliceOfficer"],
  },
  {
    href: "/reminders",
    label: "Reminders",
    description: "Officer follow-up reminders",
    icon: BellRing,
    group: "Operations",
    roles: ["PoliceOfficer"],
  },
  {
    href: "/notifications",
    label: "Notifications",
    description: "Your notification inbox",
    icon: Inbox,
    group: "Operations",
  },
  {
    href: "/docs",
    label: "Documentation",
    description: "Architecture, API mapping and backend limitations",
    icon: BookOpen,
    group: "Reference",
  },
];

export const NAV_GROUPS: NavItem["group"][] = ["Workspace", "Operations", "Reference"];

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  // /complaints is the history list; /complaints/new has its own nav entry.
  if (href === "/complaints") {
    return (
      pathname === "/complaints" ||
      (pathname.startsWith("/complaints/") && pathname !== "/complaints/new")
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
