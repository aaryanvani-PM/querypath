"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { analyzeClauses, type SqlClauseKey } from "@/lib/sql/clauses";
import { cn } from "@/lib/cn";

type ClauseFlowProps = {
  sql: string;
  className?: string;
};

const DEFAULT_HINT =
  "Logical order: SQLite evaluates these clauses in this sequence even though you write SELECT first. Tap one to see its job.";

/**
 * Live clause map under the SQL editor. Clauses in the learner's query light up
 * in evaluation order; tapping a clause explains what it does.
 */
export function ClauseFlow({ sql, className }: ClauseFlowProps) {
  const clauses = useMemo(() => analyzeClauses(sql), [sql]);
  const [focused, setFocused] = useState<SqlClauseKey | null>(null);
  const focusedClause = clauses.find((clause) => clause.key === focused) ?? null;

  return (
    <div className={cn("border-t border-white/8 bg-white/[0.03] px-3 py-2.5 sm:px-4", className)}>
      <div className="scroll-slim flex items-center gap-2 overflow-x-auto pb-0.5">
        <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-cream-100/60">
          Clause flow
        </span>
        <ol className="flex items-center gap-0.5" aria-label="SQL clause order">
          {clauses.map((clause, index) => (
            <li key={clause.key} className="flex items-center gap-0.5">
              {index > 0 ? (
                <ChevronRight className="h-3 w-3 shrink-0 text-cream-100/20" aria-hidden="true" />
              ) : null}
              <button
                type="button"
                onClick={() => setFocused((current) => (current === clause.key ? null : clause.key))}
                aria-pressed={focused === clause.key}
                title={clause.role}
                className={cn(
                  "inline-flex min-h-7 shrink-0 items-center rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold tracking-wide transition",
                  clause.present
                    ? "border-lime-400/35 bg-lime-400/15 text-lime-300 hover:bg-lime-400/25"
                    : "border-white/10 text-cream-100/30 hover:border-white/20 hover:text-cream-100/60",
                  focused === clause.key && "ring-2 ring-lime-400/60",
                )}
              >
                {clause.label}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-1.5 text-[11px] font-semibold leading-relaxed text-cream-100/65" aria-live="polite">
        {focusedClause ? (
          <>
            <span className="font-mono font-bold text-lime-300">{focusedClause.label}</span> —{" "}
            {focusedClause.role}
            {focusedClause.present ? null : " (not in this query yet)"}
          </>
        ) : (
          DEFAULT_HINT
        )}
      </p>
    </div>
  );
}
