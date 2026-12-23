"use client";

import type { DashboardSummaryCardDto } from "@/types/member4";

interface SummaryCardsGridProps {
  cards: DashboardSummaryCardDto[];
}

export function SummaryCardsGrid({ cards }: SummaryCardsGridProps) {
  if (cards.length === 0) {
    return null;
  }

  return (
    <section aria-label="Summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <article
          key={card.key}
          className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {card.label}
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {card.value}
            </span>
            {card.unit ? (
              <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                {card.unit}
              </span>
            ) : null}
          </div>
          {card.subtitle ? (
            <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{card.subtitle}</p>
          ) : null}
        </article>
      ))}
    </section>
  );
}
