import type { Metadata } from "next";
import { VerificationWorkbench } from "@/components/verification/verification-workbench";
import { RequireAuth } from "@/components/shared/require-auth";
import { RoleGate } from "@/components/shared/role-gate";

export const metadata: Metadata = {
  title: "Verification",
  description: "Review Mukhbir alerts, record decisions and generate FIR receipts.",
};

export default function VerificationPage() {
  return (
    <RequireAuth>
      <RoleGate allow={["Mukhbir"]} eyebrow="Mukhbir operations" title="Verification workbench">
        <VerificationWorkbench />
      </RoleGate>
    </RequireAuth>
  );
}
