"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "@clerk/nextjs";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return <AuthGateSkeleton />;
  }

  if (!isSignedIn) {
    return <SignedOutGate />;
  }

  return <>{children}</>;
}

export function AuthGateSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Checking your session">
      <div className="space-y-2.5">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-32 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

function SignedOutGate() {
  return (
    <Card className="glass-panel mx-auto max-w-xl p-8 text-center sm:p-10">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-[#7c5cff]/30 bg-[#7c5cff]/10 text-[#c4b5fd] shadow-[0_0_50px_-12px_rgba(124,92,255,0.7)]">
        <LockKeyhole className="size-6" />
      </div>
      <h1 className="mt-5 text-xl font-semibold tracking-tight text-zinc-50">
        Sign in to view your workspace
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Your dashboard, complaint history and timeline are protected and tailored to your role.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <Button asChild>
          <Link href="/sign-in">
            Sign in
            <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/sign-up">New complainant? Create an account</Link>
        </Button>
      </div>
      <p className="mt-5 text-xs leading-relaxed text-zinc-500">
        Mukhbir and police officers sign in with the account issued for their area by the
        administrator.
      </p>
    </Card>
  );
}
