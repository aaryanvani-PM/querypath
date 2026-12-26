"use client";

import { useState } from "react";
import { Award, ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";
import type { DataBoardProps } from "./index";

const PATTERNS = [
  { id: "t1", title: "Anti-join / EXCEPT", sql: "SELECT title FROM books EXCEPT SELECT ..." },
  { id: "t2", title: "Group vs. average", sql: "HAVING COUNT(*) > (SELECT AVG(...) ...)" },
  { id: "t3", title: "MoM growth (LAG)", sql: "LAG(revenue) OVER (ORDER BY month)" },
  { id: "t4", title: "Top-N #2 per user", sql: "ROW_NUMBER() OVER (PARTITION BY member_id ...)" },
  { id: "t5", title: "Share + leader", sql: "SUM(revenue) OVER (PARTITION BY month)" },
];

export function InterviewRoomDataBoard({ beatId }: DataBoardProps) {
  const [showOrder, setShowOrder] = useState(false);

  return (
    <div className="space-y-3" data-testid="story-data-board" data-board="interview-patterns">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-extrabold text-forest-950">
          <Award className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
          <span>Whiteboard pattern map</span>
        </p>
        <button
          type="button"
          aria-pressed={showOrder}
          onClick={() => setShowOrder((v) => !v)}
          className="inline-flex min-h-7 items-center gap-1 rounded-full border border-forest-900/15 bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-forest-800 hover:border-forest-900/35"
        >
          {showOrder ? "Hide" : "Show"} SQL execution order
        </button>
      </div>
      {showOrder ? (
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-lime-500/50 bg-lime-200/30 px-2.5 py-2 font-mono text-[10px] font-bold text-forest-950">
          {["FROM/JOIN", "WHERE", "GROUP BY", "HAVING", "WINDOW", "SELECT", "ORDER BY", "LIMIT"].map(
            (step, idx, arr) => (
              <span key={step} className="inline-flex items-center gap-1">
                <span>{step}</span>
                {idx < arr.length - 1 ? <ArrowRight className="h-2.5 w-2.5 opacity-60" aria-hidden="true" /> : null}
              </span>
            ),
          )}
        </div>
      ) : null}
      <div className="grid gap-1.5 sm:grid-cols-2">
        {PATTERNS.map((pat) => {
          const active = beatId === pat.id;
          return (
            <div
              key={pat.id}
              className={cn(
                "rounded-xl border px-2.5 py-2 text-[11px]",
                active
                  ? "border-forest-900 bg-forest-900 text-cream-50"
                  : "border-forest-900/10 bg-white/90 text-forest-900",
              )}
            >
              <p className="font-bold">
                {pat.id.toUpperCase()} · {pat.title}
              </p>
              <p
                className={cn(
                  "mt-0.5 truncate font-mono text-[9.5px]",
                  active ? "text-lime-300" : "text-forest-700",
                )}
              >
                {pat.sql}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
