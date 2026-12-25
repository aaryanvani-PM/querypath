"use client";

import { useCallback, useState } from "react";
import {
  CircleAlert,
  Code2,
  Database,
  LoaderCircle,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { runSql } from "@/lib/sql/client";
import type { RunResult } from "@/lib/sql/types";
import { cn } from "@/lib/cn";
import { CARD, CHIP, EYEBROW } from "@/lib/theme";
import { ResultTable } from "./result-table";
import { SchemaBrowser } from "./schema-browser";
import { SqlEditor } from "./sql-editor";

type Dataset = { id: string; label: string; sql: string };

const DEFAULT_QUERY = "SELECT name\nFROM sqlite_master\nWHERE type = 'table'\nORDER BY name;";

type PlaygroundClientProps = {
  datasets: Dataset[];
};

export function PlaygroundClient({ datasets }: PlaygroundClientProps) {
  const firstDataset = datasets[0];
  const [datasetId, setDatasetId] = useState(firstDataset?.id ?? "");
  const [code, setCode] = useState(DEFAULT_QUERY);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);

  const dataset = datasets.find((item) => item.id === datasetId) ?? firstDataset;

  const run = useCallback(async () => {
    if (!dataset || running) return;
    if (!code.trim()) {
      setError("Write a query before pressing Run.");
      setResult(null);
      setHasRun(true);
      return;
    }
    setRunning(true);
    setError(null);
    try {
      const next = await runSql(dataset.sql, code, 500);
      setResult(next);
      setError(null);
      setHasRun(true);
    } catch (cause) {
      setResult(null);
      setError(cause instanceof Error ? cause.message : "The query could not run.");
      setHasRun(true);
    } finally {
      setRunning(false);
    }
  }, [code, dataset, running]);

  const chooseDataset = (id: string) => {
    if (running) return;
    setDatasetId(id);
    setCode(DEFAULT_QUERY);
    setResult(null);
    setError(null);
    setHasRun(false);
  };

  const reset = () => {
    setCode(DEFAULT_QUERY);
    setResult(null);
    setError(null);
    setHasRun(false);
  };

  if (!dataset) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6">
        <p className={cn(CARD, "p-6 text-sm text-forest-800")}>No datasets are available.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <header className="max-w-3xl">
        <p className={cn(EYEBROW, "inline-flex items-center gap-2")}>
          <Sparkles className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
          Scratchpad
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold leading-[1.06] tracking-tight text-forest-950 sm:text-[2.6rem]">
          SQL Playground
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-forest-800/85">
          Run free-form queries against any QueryPath dataset. Explore tables, test an idea, or
          paste a query from a lesson — nothing here is graded or changes your progress.
        </p>
      </header>

      <section className="mt-6" aria-label="Choose a dataset">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/75">
          Dataset
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {datasets.map((item) => {
            const active = item.id === dataset.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => chooseDataset(item.id)}
                disabled={running}
                aria-pressed={active}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60",
                  active
                    ? "border-forest-900 bg-forest-900 text-cream-50 shadow-card"
                    : "border-forest-900/12 bg-cream-50/85 text-forest-800 hover:border-forest-900/30 hover:bg-white",
                )}
              >
                <Database className={cn("h-3.5 w-3.5", active ? "text-lime-400" : "text-forest-700")} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Editor */}
          <div className="overflow-hidden rounded-3xl border border-forest-900/20 bg-forest-950 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-3 py-2.5 sm:px-4">
              <div className="flex items-center gap-2 pl-1">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-coral-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-gold-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-lime-400/80" />
                </span>
                <span className="ml-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cream-100/60">
                  {dataset.id}.sql
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={reset}
                  disabled={running}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-cream-100/75 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => void run()}
                  disabled={running}
                  className="inline-flex items-center gap-1.5 rounded-full bg-lime-400 px-3.5 py-1.5 text-xs font-bold text-forest-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-50"
                  title="Run query (⌘↵)"
                >
                  {running ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Run query
                </button>
              </div>
            </div>
            <SqlEditor
              value={code}
              onChange={setCode}
              onRunShortcut={() => void run()}
              minHeight="260px"
              maxHeight="480px"
              ariaLabel="Playground SQL editor"
            />
          </div>

          {/* Results */}
          <section className={cn(CARD, "overflow-hidden")} aria-label="Query results">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest-900/10 px-4 py-3">
              <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-forest-950">
                <Code2 className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
                Results
              </h2>
              {result && !error ? (
                <p className="text-[11px] font-bold text-forest-800/75 tabular-nums">
                  {result.rowCount} {result.rowCount === 1 ? "row" : "rows"} · {result.executionMs} ms
                  {result.truncated ? ` · showing first ${result.rows.length}` : ""}
                </p>
              ) : null}
            </div>
            <div className="p-3 sm:p-4" aria-live="polite">
              {error ? (
                <div className="rounded-2xl border border-coral-400/50 bg-coral-300/20 p-4">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-forest-950">
                    <CircleAlert className="h-4 w-4 text-coral-500" aria-hidden="true" />
                    SQLite reported an error
                  </p>
                  <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-forest-950 px-3 py-2.5 font-mono text-xs leading-relaxed text-coral-300">
                    {error}
                  </pre>
                </div>
              ) : !hasRun ? (
                <div className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-6 text-sm leading-relaxed text-forest-800/80">
                  Pick a dataset, write a query, and press{" "}
                  <strong className="font-bold text-forest-900">Run query</strong> (or{" "}
                  <kbd className="rounded-md border border-forest-900/15 bg-cream-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-forest-900">
                    ⌘↵
                  </kbd>
                  ). Results appear here — up to 500 rows at a time.
                </div>
              ) : result && result.columns.length > 0 ? (
                <ResultTable result={result} className="max-h-[460px]" />
              ) : (
                <p className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-5 text-sm text-forest-800/80">
                  Statement ran successfully and returned no result set.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Schema sidebar */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          <section className={cn(CARD, "p-4")} aria-label="Dataset schema">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-forest-950">
                <Database className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
                Schema
              </h2>
              <span className={CHIP}>{dataset.label}</span>
            </div>
            <p className="mt-1.5 text-xs font-semibold text-forest-700/75">
              Click a table to see its columns and row count.
            </p>
            <SchemaBrowser key={dataset.id} setupSql={dataset.sql} className="mt-3" />
          </section>
          <div className="rounded-2xl border border-forest-900/10 bg-lime-200/35 px-4 py-3 text-xs leading-relaxed text-forest-900">
            <p className="flex items-center gap-1.5 font-extrabold">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Local &amp; disposable
            </p>
            <p className="mt-1">
              Each run starts from a fresh copy of the dataset in your browser using SQLite compiled
              to WebAssembly. Nothing you do here is saved.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
