import type { Metadata } from "next";
import { ComplaintTimelineView } from "@/components/dashboard/ComplaintTimelineView";

export const metadata: Metadata = {
  title: "Complaint Timeline | E-Complaint & Mukhbir System",
  description: "Chronological complaint lifecycle timeline and evidence trail.",
};

interface ComplaintTimelinePageProps {
  params: Promise<{ id: string }>;
}

export default async function ComplaintTimelinePage({
  params,
}: ComplaintTimelinePageProps) {
  const { id } = await params;
  const complaintId = Number.parseInt(id, 10);

  return <ComplaintTimelineView complaintId={Number.isNaN(complaintId) ? 0 : complaintId} />;
}
