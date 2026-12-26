"use client";

import { useMemo, type ReactNode } from "react";
import { CircleAlert, Lightbulb, Wrench } from "lucide-react";
import { coachSqlError } from "@/lib/sql/coach";
import type { SchemaInfo } from "@/lib/sql/types";
import { cn } from "@/lib/cn";

type SqlErrorCardProps = {
  /** Raw SQLite error message. Always shown verbatim in a <pre>. */
  message: string;
  /** SQL that produced the error (used for coaching and fixes). */
  sql: string;
  schema?: SchemaInfo | null;
  /** Heading shown above the friendly title (tests depend on some strings). */
  heading?: string;
  /** Extra feedback rendered under the explanation. */
  children?: ReactNode;
  /** Called when the learner picks a one-click fix. */
  onApplyFix?: (sql: string, label: string) => void;
  className?: string;
};

/**
 * Learner-friendly SQL error panel: translates the raw SQLite message with
 * `coachSqlError`, keeps the raw message visible, and offers one-click fixes.
 */
export function SqlErrorCard({
  message,
  sql,
  schema = null,
  heading,
  children,
  onApplyFix,
  className,
}: SqlErrorCardProps) {
  const coach = useMemo(() => coachSqlError(message, sql, schema), [message, schema, sql]);

  return (
    <div
      className={cn(
        "animate-pop rounded-2xl border border-coral-400/50 bg-coral-300/20 p-4",
        className,
      )}
      data-testid="sql-error"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-coral-500/20 text-coral-500">
          <CircleAlert className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          {heading ? (
            <p className="text-sm font-extrabold text-forest-950">{heading}</p>
          ) : null}
          <p className="text-sm font-extrabold text-forest-950" data-testid="error-coach-title">
            {coach.title}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-forest-900">{coach.detail}</p>

          {coach.tips.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {coach.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-1.5 text-[13px] leading-snug text-forest-900">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#a77717]" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {coach.fixes.length > 0 && onApplyFix ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-forest-700/80">
                <Wrench className="h-3 w-3" aria-hidden="true" />
                Try a fix
              </span>
              {coach.fixes.map((fix) => (
                <button
                  key={fix.sql}
                  type="button"
                  onClick={() => onApplyFix(fix.sql, fix.label)}
                  title={fix.explanation}
                  className="inline-flex min-h-7 items-center rounded-full border border-forest-900/20 bg-white/85 px-2.5 py-1 text-[11px] font-extrabold text-forest-950 transition hover:border-forest-900/40 hover:bg-white"
                >
                  {fix.label}
                </button>
              ))}
            </div>
          ) : null}

          {children ? <div className="mt-1.5 text-sm leading-relaxed text-forest-900">{children}</div> : null}

          <details className="mt-2">
            <summary className="inline-flex min-h-7 cursor-pointer items-center text-[11px] font-bold text-forest-700/80 hover:text-forest-950">
              Raw SQLite message
            </summary>
            <pre className="mt-1.5 whitespace-pre-wrap break-words rounded-xl bg-forest-950 px-3 py-2.5 font-mono text-xs leading-relaxed text-coral-300">
              {message}
            </pre>
          </details>
        </div>
      </div>
    </div>
  );
}

/**
 * Variant that keeps the raw message expanded (used by the Playground where
 * learners expect the SQLite output immediately).
 */
export function SqlErrorCardRaw({
  message,
  sql,
  schema = null,
  heading,
  children,
  onApplyFix,
  className,
}: SqlErrorCardProps) {
  const coach = useMemo(() => coachSqlError(message, sql, schema), [message, schema, sql]);

  return (
    <div
      className={cn(
        "rounded-2xl border border-coral-400/50 bg-coral-300/20 p-4",
        className,
      )}
      data-testid="sql-error"
    >
      <p className="flex items-center gap-2 text-sm font-extrabold text-forest-950">
        <CircleAlert className="h-4 w-4 text-coral-500" aria-hidden="true" />
        {heading ?? "SQLite reported an error"}
      </p>
      <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-forest-950 px-3 py-2.5 font-mono text-xs leading-relaxed text-coral-300">
        {message}
      </pre>
      <p className="mt-2 text-sm font-extrabold text-forest-950" data-testid="error-coach-title">
        {coach.title}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-forest-900">{coach.detail}</p>
      {coach.tips.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {coach.tips.map((tip) => (
            <li key={tip} className="flex items-start gap-1.5 text-[13px] leading-snug text-forest-900">
              <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#a77717]" aria-hidden="true" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {coach.fixes.length > 0 && onApplyFix ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-forest-700/80">
            <Wrench className="h-3 w-3" aria-hidden="true" />
            Try a fix
          </span>
          {coach.fixes.map((fix) => (
            <button
              key={fix.sql}
              type="button"
              onClick={() => onApplyFix(fix.sql, fix.label)}
              title={fix.explanation}
              className="inline-flex min-h-7 items-center rounded-full border border-forest-900/20 bg-white/85 px-2.5 py-1 text-[11px] font-extrabold text-forest-950 transition hover:border-forest-900/40 hover:bg-white"
            >
              {fix.label}
            </button>
          ))}
        </div>
      ) : null}
      {children ? <div className="mt-1.5 text-sm leading-relaxed text-forest-900">{children}</div> : null}
    </div>
  );
}
