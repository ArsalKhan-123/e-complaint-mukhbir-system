"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { ErrorState } from "@/components/shared/data-state";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/hooks/use-account";
import { getApiErrorHint, getErrorMessage, getErrorStatus } from "@/lib/api/client";
import { humanize } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  Complainant: "Complainant",
  Mukhbir: "Mukhbir",
  PoliceOfficer: "Police Officer",
};

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? humanize(role);
}

/**
 * Client-side role gate that mirrors the backend's [Authorize] + role checks.
 * Children are not mounted until the signed-in profile's role is allowed, so
 * role-scoped endpoints are never called by accounts the API would reject.
 */
export function RoleGate({
  allow,
  eyebrow,
  title,
  children,
}: {
  allow: string[];
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  const me = useMe();

  if (me.isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Checking your role">
        <div className="space-y-2.5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-[360px] rounded-2xl" />
      </div>
    );
  }

  if (me.isError || !me.data) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow={eyebrow} title={title} />
        <ErrorState
          title="Could not verify your role"
          message={getErrorMessage(me.error, "The profile endpoint did not respond.")}
          hint={getApiErrorHint(getErrorStatus(me.error))}
          onRetry={() => void me.refetch()}
        />
      </div>
    );
  }

  const profile = me.data;

  if (!allow.includes(profile.role)) {
    const allowedLabels = allow.map((role) => roleLabel(role)).join(" or ");
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={eyebrow}
          title={title}
          description="This screen is restricted to a specific operational role by the backend."
        />
        <Card className="glass-panel mx-auto max-w-2xl p-6 sm:p-8">
          <div className="flex flex-col items-start gap-4 sm:flex-row">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-amber-500/25 bg-amber-500/10 text-amber-300">
              <LockKeyhole className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold tracking-tight text-zinc-50">
                {allowedLabels} accounts only
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                You are signed in as{" "}
                <span className="font-medium text-zinc-100">{roleLabel(profile.role)}</span>
                {profile.areaName ? ` (${profile.areaName})` : ""}. The API resolves your identity
                and role from the Clerk token and returns{" "}
                <code className="font-mono text-[11px] text-zinc-300">403 Forbidden</code> for this
                screen, so it is not loaded for your account.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <Link href="/dashboard">
                    Go to dashboard
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <Link href="/complaints">View complaints</Link>
                </Button>
              </div>
            </div>
          </div>
        </Card>
        <Notice tone="info" title="Why is this restricted?">
          Each operational module is scoped on the server: Mukhbir verification only accepts
          Mukhbir accounts, while case schedules and reminders only accept Police Officer accounts.
          Complainants can file and follow their own complaints.
        </Notice>
      </div>
    );
  }

  return <>{children}</>;
}
