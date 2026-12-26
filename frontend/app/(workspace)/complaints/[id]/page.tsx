import type { Metadata } from "next";
import { ComplaintDetailView } from "@/components/complaints/complaint-detail-view";
import { RequireAuth } from "@/components/shared/require-auth";

export const metadata: Metadata = {
  title: "Complaint timeline",
  description: "Chronological complaint lifecycle with evidence metadata and FIR details.",
};

export default async function ComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const complaintId = Number(id);

  return (
    <RequireAuth>
      <ComplaintDetailView complaintId={complaintId} />
    </RequireAuth>
  );
}
