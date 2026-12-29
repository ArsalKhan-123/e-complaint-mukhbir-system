"use client";

import type { ReactNode } from "react";
import { AuthGateSkeleton } from "@/components/shared/require-auth";
import { ErrorState } from "@/components/shared/data-state";
import { useMe } from "@/hooks/use-account";
import { useClerkToken } from "@/hooks/use-clerk-token";
import { getApiErrorHint, getErrorMessage, getErrorStatus } from "@/lib/api/client";

/**
 * Waits for the DB-backed profile sync before mounting workspace pages so their
 * protected queries never run before the dbo.Users row exists.
 */
export function AuthSyncGate({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useClerkToken();
  const me = useMe();

  if (!isLoaded) {
    return <AuthGateSkeleton />;
  }

  if (!isSignedIn) {
    return <>{children}</>;
  }

  if (!userId || me.isPending) {
    return <AuthGateSkeleton />;
  }

  if (me.isError || !me.data) {
    const status = getErrorStatus(me.error);
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <ErrorState
          title="Could not start your session"
          message={getErrorMessage(me.error, "The profile sync endpoint did not respond.")}
          hint={getApiErrorHint(status)}
          onRetry={() => void me.refetch()}
        />
      </div>
    );
  }

  return <>{children}</>;
}
