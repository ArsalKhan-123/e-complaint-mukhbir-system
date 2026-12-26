import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn, humanize } from "@/lib/utils";

type BadgeVariant = NonNullable<BadgeProps["variant"]>;

function resolveVariant(status: string | null | undefined): BadgeVariant {
  const value = (status ?? "").toLowerCase().replace(/[\s_-]+/g, "");
  if (["completed", "complete", "verified", "active", "success", "resolved"].includes(value)) {
    return "success";
  }
  if (["pending", "scheduled", "inprogress", "awaiting", "warning"].includes(value)) {
    return "warning";
  }
  if (["rejected", "flagged", "falseReport".toLowerCase(), "failed", "cancelled", "critical"].includes(value)) {
    return "danger";
  }
  if (["low", "info", "submitted"].includes(value)) {
    return "info";
  }
  return "secondary";
}

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string | null | undefined;
  label?: string;
  className?: string;
}) {
  if (!status) {
    return (
      <Badge variant="muted" className={className}>
        Unknown
      </Badge>
    );
  }
  return (
    <Badge variant={resolveVariant(status)} className={className}>
      {label ?? humanize(status)}
    </Badge>
  );
}

export function SeverityBadge({ severity, className }: { severity: string | null | undefined; className?: string }) {
  if (!severity) return <Badge variant="muted" className={className}>Unrated</Badge>;
  const normalized = severity.toLowerCase();
  const variant: BadgeVariant =
    normalized === "critical" || normalized === "high"
      ? "danger"
      : normalized === "medium"
        ? "warning"
        : "info";
  return (
    <Badge variant={variant} className={cn("capitalize", className)}>
      {severity}
    </Badge>
  );
}
