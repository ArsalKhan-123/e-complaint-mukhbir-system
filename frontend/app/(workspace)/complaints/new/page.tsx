import type { Metadata } from "next";
import { FileComplaintView } from "@/components/complaints/file-complaint-view";
import { RequireAuth } from "@/components/shared/require-auth";

export const metadata: Metadata = {
  title: "File a complaint",
  description:
    "Submit a new incident report for Mukhbir verification with area, category and incident details.",
};

export default function NewComplaintPage() {
  return (
    <RequireAuth>
      <FileComplaintView />
    </RequireAuth>
  );
}
