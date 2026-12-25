"use client";

import { formatChartMeasure, labelToText, type ChartSummaryColumn } from "@/lib/result-chart";

type KpiCardsProps = {
  cards: ChartSummaryColumn[];
};

/** Single-row KPI view: every numeric column becomes a big metric card. */
export function KpiCards({ cards }: KpiCardsProps) {
  if (cards.length === 0) return null;
  const metrics = cards.filter((card) => card.numeric);
  const labels = cards.filter((card) => !card.numeric);

  return (
    <div className="flex flex-col gap-3">
      {labels.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {labels.map((card) => (
            <span
              key={card.name}
              className="inline-flex items-center gap-1.5 rounded-full border border-forest-900/10 bg-cream-100/80 px-2.5 py-1 text-[11px] font-bold text-forest-800"
            >
              <span className="font-mono text-[10px] uppercase tracking-wide text-forest-700/70">
                {card.name}
              </span>
              {card.value === null ? "NULL" : labelToText(card.value)}
            </span>
          ))}
        </div>
      ) : null}
      {metrics.length > 0 ? (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((card) => {
            const number = typeof card.value === "number" ? card.value : 0;
            return (
              <div
                key={card.name}
                data-testid="kpi-card"
                className="rounded-2xl border border-forest-900/10 bg-cream-50/90 px-4 py-3.5 shadow-card"
              >
                <p className="truncate font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-forest-700/75">
                  {card.name}
                </p>
                <p className="mt-1 font-display text-3xl font-semibold leading-none tracking-tight text-forest-950 tabular-nums">
                  {formatChartMeasure(number)}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-4 text-sm text-forest-800/80">
          This row has no numeric column to show as a KPI.
        </p>
      )}
    </div>
  );
}
