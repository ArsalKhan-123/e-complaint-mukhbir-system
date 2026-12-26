import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { Card } from "@/components/ui/card";
import type { DashboardSummaryCardDto } from "@/types/member4";
import { cn } from "@/lib/utils";

function resolveIcon(key: string): LucideIcon {
  const normalized = key.toLowerCase();
  if (normalized.includes("reject") || normalized.includes("false")) return ShieldAlert;
  if (normalized.includes("verified") || normalized.includes("fir")) return ShieldCheck;
  if (normalized.includes("schedule")) return CalendarClock;
  if (normalized.includes("pending")) return Clock;
  if (normalized.includes("response")) return TrendingUp;
  if (normalized.includes("station") || normalized.includes("complaint")) return Building2;
  if (normalized.includes("completion") || normalized.includes("case")) return CheckCircle2;
  if (normalized.includes("evidence")) return FileText;
  return Activity;
}

function resolveTone(key: string): string {
  const normalized = key.toLowerCase();
  if (normalized.includes("reject") || normalized.includes("false")) {
    return "border-red-500/20 bg-red-500/10 text-red-300";
  }
  if (normalized.includes("verified") || normalized.includes("completion") || normalized.includes("fir")) {
    return "border-emerald-500/20 bg-emerald-500/10 text-emerald-300";
  }
  if (normalized.includes("pending") || normalized.includes("schedule")) {
    return "border-amber-500/20 bg-amber-500/10 text-amber-300";
  }
  return "border-[#7c5cff]/25 bg-[#7c5cff]/10 text-[#c4b5fd]";
}

export function SummaryCards({ cards }: { cards: DashboardSummaryCardDto[] }) {
  if (cards.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card, index) => {
        const Icon = resolveIcon(card.key);
        return (
          <FadeIn key={card.key} delay={index * 0.06}>
            <Card className="group relative h-full overflow-hidden p-5 transition-colors hover:border-white/[0.13] sm:p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 size-32 rounded-full bg-[#7c5cff]/[0.07] blur-2xl transition-opacity group-hover:opacity-100 sm:opacity-0"
              />
              <div className="flex items-start justify-between gap-3">
                <span
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
                    resolveTone(card.key)
                  )}
                >
                  <Icon className="size-[18px]" />
                </span>
                <span className="font-mono text-[10px] text-zinc-600">{String(index + 1).padStart(2, "0")}</span>
              </div>

              <div className="mt-5 flex items-baseline gap-1.5">
                <span className="text-[30px] font-semibold leading-none tracking-tight text-zinc-50">
                  {card.value}
                </span>
                {card.unit ? (
                  <span className="text-sm font-medium text-zinc-400">{card.unit}</span>
                ) : null}
              </div>

              <p className="mt-2 text-sm font-medium text-zinc-200">{card.label}</p>
              {card.subtitle ? (
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{card.subtitle}</p>
              ) : null}
            </Card>
          </FadeIn>
        );
      })}
    </div>
  );
}
