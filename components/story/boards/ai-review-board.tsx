"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { DataBoardProps } from "./index";

const TOGGLE_BASE =
  "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700";

export function AiReviewDataBoard({ beatId }: DataBoardProps) {
  const [fanOutFixed, setFanOutFixed] = useState(false);

  if (beatId === "t2") {
    return (
      <div className="space-y-3" data-testid="story-data-board" data-board="ai-review-aov">
        <p className="text-xs font-extrabold text-forest-950">Grain mismatch: line item vs. order</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-coral-500/50 bg-coral-300/20 p-3 text-[11.5px]">
            <p className="flex items-center gap-1.5 font-extrabold text-[#7d2c19]">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              AI draft (item grain)
            </p>
            <p className="mt-1 font-mono text-base font-extrabold text-forest-950">~$52.36</p>
            <p className="mt-0.5 text-forest-800">Divides by 33 order lines instead of 15 orders.</p>
          </div>
          <div className="rounded-xl border border-lime-500/60 bg-lime-200/35 p-3 text-[11.5px]">
            <p className="flex items-center gap-1.5 font-extrabold text-[#0d3a2d]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Correct (order grain)
            </p>
            <p className="mt-1 font-mono text-base font-extrabold text-forest-950">$115.20</p>
            <p className="mt-0.5 text-forest-800">$1,728 completed revenue ÷ 15 orders.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="story-data-board" data-board="ai-review-fanout">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" role="group" aria-label="Compare fan-out vs pre-aggregated">
          <button
            type="button"
            aria-pressed={!fanOutFixed}
            onClick={() => setFanOutFixed(false)}
            className={cn(
              TOGGLE_BASE,
              !fanOutFixed
                ? "border-coral-500 bg-coral-300/30 text-[#7d2c19]"
                : "border-forest-900/15 bg-white text-forest-800",
            )}
          >
            Naive JOIN (multiplies spend!)
          </button>
          <button
            type="button"
            aria-pressed={fanOutFixed}
            onClick={() => setFanOutFixed(true)}
            className={cn(
              TOGGLE_BASE,
              fanOutFixed
                ? "border-forest-900 bg-forest-900 text-lime-300"
                : "border-forest-900/15 bg-white text-forest-800",
            )}
          >
            Pre-aggregated CTEs
          </button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-forest-900/10 bg-white/95">
        <table className="w-full text-left text-[11px]">
          <thead className="border-b border-forest-900/10 bg-cream-100/70 text-[10px] uppercase tracking-wider text-forest-700">
            <tr>
              <th className="px-3 py-1.5">channel</th>
              <th className="px-3 py-1.5 text-right">revenue</th>
              <th className="px-3 py-1.5 text-right">spend</th>
              <th className="px-3 py-1.5 text-right">ROAS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest-900/8 font-mono tabular-nums">
            {[
              { ch: "email", rev: 554, spend: 1050, badRev: 1662, badSpend: 9450, roas: "0.53", badRoas: "0.18" },
              { ch: "organic", rev: 542, spend: 0, badRev: 542, badSpend: 0, roas: "NULL", badRoas: "NULL" },
              { ch: "paid_search", rev: 340, spend: 4400, badRev: 1020, badSpend: 26400, roas: "0.08", badRoas: "0.04" },
              { ch: "social", rev: 292, spend: 2800, badRev: 876, badSpend: 16800, roas: "0.10", badRoas: "0.05" },
            ].map((row) => (
              <tr key={row.ch} className={cn(!fanOutFixed && row.spend > 0 && "bg-coral-300/15")}>
                <td className="px-3 py-1.5 font-bold">{row.ch}</td>
                <td className="px-3 py-1.5 text-right">${fanOutFixed ? row.rev : row.badRev}</td>
                <td className="px-3 py-1.5 text-right">${fanOutFixed ? row.spend : row.badSpend}</td>
                <td className="px-3 py-1.5 text-right font-bold">{fanOutFixed ? row.roas : row.badRoas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-forest-700">
        {fanOutFixed
          ? "Each CTE rolls up to one row per channel before joining — zero row multiplication."
          : "Illustrative fan-out effect: joining orders × order_items × marketing_spend multiplies totals before SUM() runs."}
      </p>
    </div>
  );
}
