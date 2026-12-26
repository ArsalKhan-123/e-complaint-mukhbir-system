import type { Metadata } from "next";
import { SchedulesView } from "@/components/schedules/schedules-view";
import { RequireAuth } from "@/components/shared/require-auth";
import { RoleGate } from "@/components/shared/role-gate";

export const metadata: Metadata = {
  title: "Case schedules",
  description: "Create inquiry schedules and mark single schedules or full FIR cases complete.",
};

export default function SchedulesPage() {
  return (
    <RequireAuth>
      <RoleGate allow={["PoliceOfficer"]} eyebrow="Officer operations" title="Case schedules">
        <SchedulesView />
      </RoleGate>
    </RequireAuth>
  );
}
