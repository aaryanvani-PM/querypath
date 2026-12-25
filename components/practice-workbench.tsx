"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CircleAlert,
  Database,
  LoaderCircle,
  Play,
  RotateCcw,
  Sparkles,
  Table2,
} from "lucide-react";
import { loadSchema, runSql } from "@/lib/sql/client";
import type { RunResult, SchemaInfo } from "@/lib/sql/types";
import { FALLBACK_PRACTICE_SQL, buildTablePreviewSql } from "@/lib/practice";
import { cn } from "@/lib/cn";
import { ClauseFlow } from "./clause-flow";
import { ResultView } from "./result-view";
import { SchemaBrowser } from "./schema-browser";
import { SqlEditor } from "./sql-editor";

type PracticeWorkbenchProps = {
  /** Candidate lesson setups, nearest SQL exercise first. */
  setups: string[];
  /** Runnable example SQL from a reading step, when one exists. */
  starterSql: string | null;
};

type ResolvedDataset = {
  setupSql: string;
  schema: SchemaInfo;
  error?: string;
};

const HEADER_BTN =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400 disabled:cursor-not-allowed disabled:opacity-40";

async function resolveDataset(setups: string[]): Promise<ResolvedDataset> {
  let first: ResolvedDataset | null = null;
  let firstError: string | undefined;
  for (const setupSql of setups) {
    try {
      const schema = await loadSchema(setupSql);
      if (!first) first = { setupSql, schema };
      // Prefer the nearest setup that actually has tables to explore.
      if (schema.tables.length > 0) return { setupSql, schema };
    } catch (cause) {
      firstError ??= cause instanceof Error ? cause.message : String(cause);
    }
  }
  if (first) return first;
  return {
    setupSql: setups[0] ?? "SELECT 1;",
    schema: { tables: [] },
    error: firstError,
  };
}

/**
 * Ungraded scratchpad shown beside reading and quiz-check steps. It seeds the
 * editor with the step's example (or a preview of the lesson's first table),
 * runs it automatically, and lets learners explore the real dataset while they
 * read. Everything runs in the browser SQL worker.
 */
export function PracticeWorkbench({ setups, starterSql }: PracticeWorkbenchProps) {
  const [setupSql, setSetupSql] = useState<string | null>(null);
  const [starter, setStarter] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [activePanel, setActivePanel] = useState<"output" | "data">("output");
  const requestRef = useRef(0);

  const runWith = useCallback(async (activeSetup: string, rawSql: string) => {
    const id = requestRef.current + 1;
    requestRef.current = id;
    if (!rawSql.trim()) {
      setResult(null);
      setError("Write a SQL query before running it.");
      setRunning(false);
      setActivePanel("output");
      return;
    }
    setRunning(true);
    setError(null);
    try {
      const next = await runSql(activeSetup, rawSql, 200);
      if (requestRef.current !== id) return;
      setResult(next);
      setActivePanel("output");
    } catch (cause) {
      if (requestRef.current !== id) return;
      setResult(null);
      setError(cause instanceof Error ? cause.message : String(cause));
      setActivePanel("output");
    } finally {
      if (requestRef.current === id) setRunning(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const resolved = await resolveDataset(setups);
      if (!active) return;
      setSetupSql(resolved.setupSql);
      const startSql = starterSql?.trim()
        ? starterSql
        : resolved.schema.tables[0]
          ? buildTablePreviewSql(resolved.schema.tables[0].name)
          : FALLBACK_PRACTICE_SQL;
      setStarter(startSql);
      setCode(startSql);
      if (resolved.error) {
        setResult(null);
        setError(resolved.error);
        return;
      }
      await runWith(resolved.setupSql, startSql);
    })();
    return () => {
      active = false;
      // Invalidate any in-flight query result from this mount.
      requestRef.current += 1;
    };
  }, [runWith, setups, starterSql]);

  const handleRun = () => {
    if (!setupSql || running) return;
    void runWith(setupSql, code);
  };

  const handleReset = () => {
    if (!setupSql) return;
    setCode(starter);
    void runWith(setupSql, starter);
  };

  const handleQueryTable = (sql: string) => {
    setCode(sql);
    if (setupSql) void runWith(setupSql, sql);
  };

  return (
    <section aria-label="Practice playground" className="flex min-w-0 flex-col gap-4">
      {/* Practice editor */}
      <div className="overflow-hidden rounded-3xl border border-forest-900/20 bg-forest-950 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2 pl-1">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-coral-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-gold-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-lime-400/80" />
            </span>
            <span className="ml-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cream-100/60">
              practice.sql
            </span>
            <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-sky-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-sky-300">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Playground
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleReset}
              disabled={running || !setupSql}
              className={cn(HEADER_BTN, "text-cream-100/75 hover:bg-white/10 hover:text-white")}
              title="Restore the starter query"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={handleRun}
              disabled={running || !setupSql}
              className={cn(
                HEADER_BTN,
                "border border-lime-300/40 bg-lime-400 px-3.5 text-forest-950 hover:bg-lime-300",
              )}
              title="Run query (⌘↵)"
            >
              {running ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Run
            </button>
          </div>
        </div>
        <SqlEditor
          value={code}
          onChange={setCode}
          onRunShortcut={handleRun}
          minHeight="170px"
          maxHeight="360px"
          ariaLabel="Practice SQL editor"
        />
        <ClauseFlow sql={code} />
      </div>

      {/* Practice output / data panel */}
      <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-cream-50/90 shadow-card">
        <div className="flex items-center justify-between gap-2 border-b border-forest-900/10 px-3 sm:px-4">
          <div className="flex items-center gap-1" role="tablist" aria-label="Practice panel">
            <button
              type="button"
              role="tab"
              aria-selected={activePanel === "output"}
              onClick={() => setActivePanel("output")}
              className={cn(
                "inline-flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-extrabold uppercase tracking-[0.12em] transition",
                activePanel === "output"
                  ? "border-forest-700 text-forest-950"
                  : "border-transparent text-forest-700/65 hover:text-forest-900",
              )}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" /> Output
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePanel === "data"}
              onClick={() => setActivePanel("data")}
              className={cn(
                "inline-flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-extrabold uppercase tracking-[0.12em] transition",
                activePanel === "data"
                  ? "border-forest-700 text-forest-950"
                  : "border-transparent text-forest-700/65 hover:text-forest-900",
              )}
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" /> Data
            </button>
          </div>
          {activePanel === "output" && result && !error ? (
            <p className="pr-1 text-[11px] font-bold text-forest-800/75 tabular-nums">
              {result.rowCount} {result.rowCount === 1 ? "row" : "rows"} · {result.executionMs} ms
            </p>
          ) : null}
        </div>

        <div className="p-3 sm:p-4" aria-live="polite">
          {activePanel === "data" ? (
            setupSql ? (
              <SchemaBrowser
                key={setupSql}
                setupSql={setupSql}
                onQueryTable={handleQueryTable}
              />
            ) : (
              <p className="flex items-center gap-2 px-1 py-5 text-sm text-forest-800/70">
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                Preparing this lesson&apos;s dataset…
              </p>
            )
          ) : (
            <div className="flex flex-col gap-3">
              {error ? (
                <div className="animate-pop rounded-2xl border border-coral-400/50 bg-coral-300/20 p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-coral-500/20 text-coral-500">
                      <CircleAlert className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-forest-950">
                        Your SQL ran into an error
                      </p>
                      <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-forest-950 px-3 py-2.5 font-mono text-xs leading-relaxed text-coral-300">
                        {error}
                      </pre>
                      <p className="mt-1.5 text-sm leading-relaxed text-forest-900">
                        Edit the query and press Run again. Practice runs are never graded.
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {!error && running && !result ? (
                <p className="flex items-center gap-2 px-1 py-4 text-sm font-semibold text-forest-800/75">
                  <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Running sample query…
                </p>
              ) : null}

              {result && !error ? (
                <>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-forest-800">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-100 px-2.5 py-1 text-forest-800">
                      <Play className="h-3 w-3" aria-hidden="true" />
                      Ran in {result.executionMs} ms
                    </span>
                    <span>
                      {result.rowCount} {result.rowCount === 1 ? "row" : "rows"}
                    </span>
                    {result.truncated ? (
                      <span className="text-coral-500">
                        Showing the first {result.rows.length} rows
                      </span>
                    ) : null}
                    <span className="text-forest-700/65">Practice · not graded</span>
                  </div>
                  {result.columns.length > 0 ? (
                    <ResultView result={result} />
                  ) : (
                    <p className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-4 text-sm text-forest-800/80">
                      Statement ran successfully and returned no result set. Try a{" "}
                      <code className="font-mono text-forest-950">SELECT</code> or open the{" "}
                      <strong className="font-bold">Data</strong> tab to see the tables.
                    </p>
                  )}
                </>
              ) : null}

              {!error && !running && !result ? (
                <div className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-5 text-sm leading-relaxed text-forest-800/80">
                  This is a scratchpad tied to the lesson&apos;s dataset. Write a query and press{" "}
                  <strong className="font-bold text-forest-900">Run</strong>, or open the{" "}
                  <strong className="font-bold text-forest-900">Data</strong> tab to preview
                  tables and rows. Practice runs are not graded.
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
