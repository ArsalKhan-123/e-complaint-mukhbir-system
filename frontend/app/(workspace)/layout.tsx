import type { ReactNode } from "react";
import { AuthSyncGate } from "@/components/auth/auth-sync-gate";
import { AppShell } from "@/components/layout/app-shell";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <AuthSyncGate>
      <AppShell>{children}</AppShell>
    </AuthSyncGate>
  );
}
