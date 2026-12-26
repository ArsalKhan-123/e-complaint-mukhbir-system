import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { RequireAuth } from "@/components/shared/require-auth";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Role-aware summary cards, KPIs, charts and complaint activity.",
};

export default function DashboardPage() {
  return (
    <RequireAuth>
      <DashboardClient />
    </RequireAuth>
  );
}
