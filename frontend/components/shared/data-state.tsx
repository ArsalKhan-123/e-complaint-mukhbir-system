import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ErrorState({
  title = "Something went wrong",
  message,
  hint,
  onRetry,
  retryLabel = "Try again",
  className,
  compact = false,
}: {
  title?: string;
  message: string;
  hint?: string | null;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Card
      role="alert"
      className={cn(
        "border-red-500/20 bg-red-500/[0.04]",
        compact ? "p-4" : "p-6 sm:p-8",
        className
      )}
    >
      <div className="flex flex-col items-start gap-4 sm:flex-row">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/10 text-red-300">
          <AlertTriangle className="size-5" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100 sm:text-base">{title}</h3>
            <p className="mt-1 break-words text-sm leading-relaxed text-zinc-300">{message}</p>
          </div>
          {hint ? (
            <p className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs leading-relaxed text-zinc-400">
              {hint}
            </p>
          ) : null}
          {onRetry ? (
            <Button type="button" variant="secondary" size="sm" onClick={onRetry} className="mt-1">
              <RefreshCw className="size-3.5" />
              {retryLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 text-center",
        compact ? "py-8" : "py-14",
        className
      )}
    >
      <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.02] text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        <Icon className="size-5" />
      </div>
      <h3 className="text-sm font-semibold text-zinc-100 sm:text-base">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
