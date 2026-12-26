import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="skeleton"
      className={cn("skeleton-shimmer animate-shimmer rounded-lg", className)}
      {...props}
    />
  );
}

export { Skeleton };
