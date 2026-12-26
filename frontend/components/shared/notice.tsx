import type { ReactNode } from "react";
import { AlertCircle, Info, ShieldAlert, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type NoticeTone = "info" | "warning" | "danger" | "neutral";

const toneStyles: Record<NoticeTone, { wrap: string; icon: string; Icon: typeof Info }> = {
  info: {
    wrap: "border-sky-500/20 bg-sky-500/[0.055] text-sky-100",
    icon: "border-sky-400/25 bg-sky-400/10 text-sky-300",
    Icon: Info,
  },
  warning: {
    wrap: "border-amber-500/20 bg-amber-500/[0.055] text-amber-50",
    icon: "border-amber-400/25 bg-amber-400/10 text-amber-300",
    Icon: TriangleAlert,
  },
  danger: {
    wrap: "border-red-500/20 bg-red-500/[0.055] text-red-50",
    icon: "border-red-400/25 bg-red-400/10 text-red-300",
    Icon: ShieldAlert,
  },
  neutral: {
    wrap: "border-white/[0.07] bg-white/[0.025] text-zinc-200",
    icon: "border-white/10 bg-white/[0.04] text-zinc-300",
    Icon: AlertCircle,
  },
};

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: NoticeTone;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const { wrap, icon, Icon } = toneStyles[tone];
  return (
    <div className={cn("flex items-start gap-3 rounded-xl border px-4 py-3.5", wrap, className)}>
      <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border", icon)}>
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1 text-xs leading-relaxed sm:text-[13px]">
        {title ? <p className="mb-0.5 text-sm font-semibold text-zinc-50">{title}</p> : null}
        <div className="text-zinc-300 [&_a]:font-medium [&_a]:text-[#c4b5fd] [&_a]:underline [&_a]:underline-offset-2">
          {children}
        </div>
      </div>
    </div>
  );
}
