import type { Metadata } from "next";
import { RemindersView } from "@/components/reminders/reminders-view";
import { RequireAuth } from "@/components/shared/require-auth";
import { RoleGate } from "@/components/shared/role-gate";

export const metadata: Metadata = {
  title: "Reminders",
  description: "Inspect and manage follow-up reminders for pending case schedules.",
};

export default function RemindersPage() {
  return (
    <RequireAuth>
      <RoleGate allow={["PoliceOfficer"]} eyebrow="Officer operations" title="Reminders">
        <RemindersView />
      </RoleGate>
    </RequireAuth>
  );
}
