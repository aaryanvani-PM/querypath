"use client";

import { useState } from "react";
import { ArrowLeftRight, X } from "lucide-react";
import { cn } from "@/lib/cn";

const ROWS: Array<{
  concept: string;
  sqlite: string;
  postgres: string;
  bigquery: string;
}> = [
  {
    concept: "Booleans",
    sqlite: "has_wifi = 1",
    postgres: "has_wifi = TRUE",
    bigquery: "has_wifi = TRUE",
  },
  {
    concept: "Case-insensitive LIKE",
    sqlite: "LIKE '%latte' (ASCII)",
    postgres: "ILIKE '%latte'",
    bigquery: "LOWER(col) LIKE '%latte'",
  },
  {
    concept: "Month truncation",
    sqlite: "substr(dt, 1, 7)",
    postgres: "DATE_TRUNC('month', dt)",
    bigquery: "DATE_TRUNC(dt, MONTH)",
  },
  {
    concept: "Date difference (days)",
    sqlite: "julianday(b) - julianday(a)",
    postgres: "(b::date - a::date)",
    bigquery: "DATE_DIFF(b, a, DAY)",
  },
  {
    concept: "Conditional count",
    sqlite: "SUM(CASE WHEN c THEN 1 ELSE 0 END)",
    postgres: "COUNT(*) FILTER (WHERE c)",
    bigquery: "COUNTIF(c)",
  },
  {
    concept: "Filter window rank",
    sqlite: "CTE + WHERE rn = 1",
    postgres: "CTE + WHERE rn = 1",
    bigquery: "QUALIFY ROW_NUMBER() ... = 1",
  },
  {
    concept: "Median / P50",
    sqlite: "ROW_NUMBER() + COUNT(*) OVER ()",
    postgres: "PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY x)",
    bigquery: "PERCENTILE_CONT(x, 0.5) OVER ()",
  },
  {
    concept: "Safe division",
    sqlite: "1.0 * a / NULLIF(b, 0)",
    postgres: "a::numeric / NULLIF(b, 0)",
    bigquery: "SAFE_DIVIDE(a, b)",
  },
  {
    concept: "Limit rows",
    sqlite: "LIMIT 5",
    postgres: "LIMIT 5 (ANSI: FETCH FIRST 5 ROWS ONLY)",
    bigquery: "LIMIT 5",
  },
];

/**
 * Compact SQLite ↔ PostgreSQL ↔ BigQuery dialect cheat sheet for interview prep.
 * Opens cleanly inline without leaving the workbench or losing drafts.
 */
export function DialectCheatSheetButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        title="Compare SQLite, PostgreSQL, and BigQuery syntax"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-cream-50/20 bg-forest-800 px-3 py-1.5 text-xs font-bold text-cream-50 transition hover:bg-forest-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400",
          className,
        )}
      >
        <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
        Dialects
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="SQL dialect cheat sheet"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-4xl overflow-hidden rounded-3xl border-2 border-forest-950 bg-cream-50 shadow-[0_24px_60px_rgba(8,26,18,0.35)] sm:inset-x-6"
        >
          <div className="flex items-center justify-between gap-3 border-b border-forest-900/12 bg-forest-900 px-5 py-3 text-cream-50">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-lime-300">
                Interview reference
              </p>
              <h2 className="font-display text-lg font-semibold leading-tight">
                SQLite ↔ PostgreSQL ↔ BigQuery
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close dialect cheat sheet"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-cream-50 transition hover:bg-white/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="max-h-[55vh] overflow-auto p-4">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-forest-900/15 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-forest-700">
                  <th className="py-2 pr-3">Pattern</th>
                  <th className="py-2 pr-3">SQLite (here)</th>
                  <th className="py-2 pr-3">PostgreSQL</th>
                  <th className="py-2">BigQuery / Snowflake</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.concept} className="border-b border-forest-900/8 last:border-b-0">
                    <td className="py-2 pr-3 font-bold text-forest-950">{row.concept}</td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-forest-800">{row.sqlite}</td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-[#0d3247]">{row.postgres}</td>
                    <td className="py-2 font-mono text-[11px] text-[#4b1d0e]">{row.bigquery}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </>
  );
}
