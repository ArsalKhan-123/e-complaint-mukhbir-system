import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard | E-Complaint & Mukhbir System",
  description: "Role-based analytics, record history, and station KPIs.",
};

export default function DashboardPage() {
  return <DashboardClient />;
}
