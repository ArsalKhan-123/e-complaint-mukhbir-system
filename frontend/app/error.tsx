"use client";

import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const message =
    error instanceof Error && error.message
      ? error.message
      : "An unexpected client error occurred while rendering this screen.";

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#09090b] px-6 text-center text-zinc-100">
      <div className="flex size-14 items-center justify-center rounded-2xl border border-red-500/25 bg-red-500/10 text-red-300">
        <AlertTriangle className="size-6" />
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-zinc-50">
        Something interrupted this page
      </h1>
      <p className="mt-2 max-w-md break-words text-sm leading-relaxed text-muted-foreground">
        {message}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button type="button" onClick={() => retry()}>
          <RotateCcw className="size-4" />
          Try again
        </Button>
        <Button asChild variant="secondary">
          <Link href="/">
            <Home className="size-4" />
            Back to overview
          </Link>
        </Button>
      </div>
    </div>
  );
}
