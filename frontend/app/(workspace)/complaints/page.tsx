import type { Metadata } from "next";
import { ComplaintsView } from "@/components/complaints/complaints-view";
import { RequireAuth } from "@/components/shared/require-auth";

export const metadata: Metadata = {
  title: "Complaints",
  description: "Role-scoped complaint history with search, lifecycle filtering and timeline links.",
};

export default function ComplaintsPage() {
  return (
    <RequireAuth>
      <ComplaintsView />
    </RequireAuth>
  );
}
