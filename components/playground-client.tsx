"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CircleAlert,
  Code2,
  Database,
  LoaderCircle,
  Play,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Undo2,
} from "lucide-react";
import { runSql } from "@/lib/sql/client";
import { coachSqlError } from "@/lib/sql/coach";
import type { QueryExperiment } from "@/lib/sql/experiments";
import type { RunResult } from "@/lib/sql/types";
import { playgroundDraftKey } from "@/lib/draft-store";
import { cn } from "@/lib/cn";
import { CARD, CHIP, EYEBROW } from "@/lib/theme";
import { QueryLens } from "./query-lens";
import { ResultView } from "./result-view";
import { SchemaBrowser, type ApplySqlOptions } from "./schema-browser";
import { SqlEditor } from "./sql-editor";
import { SqlErrorCardRaw } from "./sql-error-card";
import { useQueryLab } from "./use-query-lab";
import { useSchema } from "./use-schema";
import { useSqlDraft } from "./use-sql-draft";
import { useSqlHistory } from "./use-sql-history";

type Dataset = { id: string; label: string; sql: string };

const DEFAULT_QUERY = "SELECT name\nFROM sqlite_master\nWHERE type = 'table'\nORDER BY name;";
const EMPTY_QUERY_MESSAGE = "Write a query before pressing Run.";

type PlaygroundClientProps = {
  datasets: Dataset[];
};

const HEADER_BTN =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400 disabled:cursor-not-allowed disabled:opacity-40";

const LIVE_DEBOUNCE_MS = 700;

export function PlaygroundClient({ datasets }: PlaygroundClientProps) {
  const firstDataset = datasets[0];
  const [datasetId, setDatasetId] = useState(firstDataset?.id ?? "");
  const dataset = datasets.find((item) => item.id === datasetId) ?? firstDataset;
  const draftKey = playgroundDraftKey(dataset?.id ?? "none");
  const { code, hasDraft, setCode, resetCode } = useSqlDraft(draftKey, DEFAULT_QUERY);
  const { schema } = useSchema(dataset?.sql ?? null);
  const lab = useQueryLab({ setupSql: dataset?.sql ?? null, code });
  const refreshLens = lab.refresh;
  const history = useSqlHistory();

  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failedSql, setFailedSql] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const requestRef = useRef(0);
  const resultsRef = useRef<HTMLElement | null>(null);

  const [selectionText, setSelectionText] = useState("");
  const [viewRequest, setViewRequest] = useState<{
    nonce: number;
    view: "table" | "chart";
    chartType?: "bar" | "line" | "scatter" | "kpi";
  }>({ nonce: 0, view: "table" });
  const [experimentPreview, setExperimentPreview] = useState<{
    experiment: QueryExperiment;
    result: RunResult;
  } | null>(null);

  const [livePreview, setLivePreview] = useState(false);
  const [liveChecking, setLiveChecking] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const hasSelection = selectionText.trim().length > 0;
  const readOnlySelect = lab.parsed.isReadOnlySelect;
  const displayResult = experimentPreview ? experimentPreview.result : result;
  const displayError = error === EMPTY_QUERY_MESSAGE ? null : error;

  const runQuery = useCallback(
    async (rawSql: string) => {
      if (!dataset) return;
      const id = requestRef.current + 1;
      requestRef.current = id;
      if (!rawSql.trim()) {
        setError(EMPTY_QUERY_MESSAGE);
        setFailedSql(null);
        setResult(null);
        setExperimentPreview(null);
        setHasRun(true);
        return;
      }
      setRunning(true);
      setError(null);
      setFailedSql(null);
      setLiveError(null);
      try {
        const next = await runSql(dataset.sql, rawSql, 500);
        if (requestRef.current !== id) return;
        setResult(next);
        setExperimentPreview(null);
        setHasRun(true);
        refreshLens();
      } catch (cause) {
        if (requestRef.current !== id) return;
        setResult(null);
        setExperimentPreview(null);
        setFailedSql(rawSql);
        setError(cause instanceof Error ? cause.message : "The query could not run.");
        setHasRun(true);
      } finally {
        if (requestRef.current === id) setRunning(false);
      }
    },
    [dataset, refreshLens],
  );

  const run = useCallback(() => {
    if (running) return;
    // Run executes the highlighted selection when there is one.
    void runQuery(hasSelection ? selectionText : code);
  }, [code, hasSelection, runQuery, running, selectionText]);

  const chooseDataset = (id: string) => {
    if (running || id === dataset?.id) return;
    requestRef.current += 1;
    history.clear();
    setDatasetId(id);
    setSelectionText("");
    setResult(null);
    setError(null);
    setFailedSql(null);
    setExperimentPreview(null);
    setLiveError(null);
    setHasRun(false);
    setRunning(false);
  };

  const reset = () => {
    resetCode();
    history.clear();
    setSelectionText("");
    setResult(null);
    setError(null);
    setFailedSql(null);
    setExperimentPreview(null);
    setLiveError(null);
    setHasRun(false);
  };

  const applySql = useCallback(
    (nextSql: string, options?: ApplySqlOptions) => {
      if (running) return;
      history.record(code);
      setCode(nextSql);
      setSelectionText("");
      setExperimentPreview(null);
      setError(null);
      setFailedSql(null);
      setLiveError(null);
      setResult(null);
      if (options?.view) {
        setViewRequest((current) => ({
          nonce: current.nonce + 1,
          view: options.view ?? "table",
          chartType: options.chartType ?? current.chartType,
        }));
      }
      void runQuery(nextSql);
      // On narrow layouts the results panel sits above the editor/schema, so
      // bring it into view when an action originates from the explorer below.
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(max-width: 1023px)").matches
      ) {
        window.requestAnimationFrame(() => {
          resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    },
    [code, history, runQuery, running, setCode],
  );

  const handleUndo = useCallback(() => {
    if (running) return;
    const previous = history.undo();
    if (previous === null) return;
    setCode(previous);
    setSelectionText("");
    setExperimentPreview(null);
    setError(null);
    setFailedSql(null);
    setLiveError(null);
    setResult(null);
    void runQuery(previous);
  }, [history, runQuery, running, setCode]);

  const handleRunExperiment = useCallback(
    async (experiment: QueryExperiment) => {
      if (!dataset || running) return;
      try {
        const next = await runSql(dataset.sql, experiment.sql, 500);
        setExperimentPreview({ experiment, result: next });
        setError(null);
        setFailedSql(null);
        setLiveError(null);
        setHasRun(true);
        refreshLens();
      } catch (cause) {
        setExperimentPreview(null);
        setFailedSql(experiment.sql);
        setError(cause instanceof Error ? cause.message : "The experiment could not run.");
        setHasRun(true);
      }
    },
    [dataset, refreshLens, running],
  );

  const handleUseExperiment = useCallback(
    (experiment: QueryExperiment) => {
      applySql(experiment.sql, { label: experiment.label });
    },
    [applySql],
  );

  // Live preview: debounced read-only auto-run. Invalid drafts keep the last
  // good result and show a compact note instead of clearing the panel.
  useEffect(() => {
    if (!livePreview || !dataset) return;
    if (!readOnlySelect) return;
    if (code.trim().length === 0) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setLiveChecking(true);
      runSql(dataset.sql, code, 500)
        .then((next) => {
          if (!active) return;
          setResult(next);
          setExperimentPreview(null);
          setError(null);
          setFailedSql(null);
          setLiveError(null);
          setHasRun(true);
          refreshLens();
        })
        .catch((cause: unknown) => {
          if (!active) return;
          setLiveError(cause instanceof Error ? cause.message : "The query could not run.");
        })
        .finally(() => {
          if (active) setLiveChecking(false);
        });
    }, LIVE_DEBOUNCE_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [code, dataset, livePreview, readOnlySelect, refreshLens]);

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
                <Database
                  className={cn(
                    "h-3.5 w-3.5",
                    active ? "text-lime-400" : "text-forest-700",
                  )}
                  aria-hidden="true"
                />
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Editor */}
          <div className="overflow-hidden rounded-3xl border border-forest-900/20 bg-forest-950 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-3 py-2.5 sm:px-4">
              <div className="flex min-w-0 flex-wrap items-center gap-2 pl-1">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-coral-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-gold-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-lime-400/80" />
                </span>
                <span className="ml-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cream-100/60">
                  {dataset.id}.sql
                </span>
                {hasDraft ? (
                  <span
                    data-testid="draft-indicator"
                    className="inline-flex items-center gap-1 rounded-full bg-white/8 px-2 py-0.5 text-[10px] font-bold text-cream-100/60"
                    title="Your query is saved as a draft in this browser."
                  >
                    Draft
                  </span>
                ) : null}
                {hasSelection ? (
                  <span
                    data-testid="selection-pill"
                    className="inline-flex items-center gap-1 rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-sky-300"
                    title="Run query executes only the highlighted SQL."
                  >
                    Selection
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!history.canUndo || running}
                  aria-label="Undo"
                  title={history.canUndo ? "Undo the last query replacement" : "Nothing to undo"}
                  className={cn(HEADER_BTN, "px-2.5 text-cream-100/75 hover:bg-white/10 hover:text-white")}
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Undo</span>
                </button>
                <button
                  type="button"
                  onClick={reset}
                  disabled={running}
                  className={cn(HEADER_BTN, "text-cream-100/75 hover:bg-white/10 hover:text-white")}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setLivePreview((on) => !on)}
                  aria-pressed={livePreview}
                  aria-label="Live preview"
                  title="Live preview: automatically run read-only SELECT queries as you type."
                  className={cn(
                    HEADER_BTN,
                    livePreview
                      ? "border border-lime-400/50 bg-lime-400/15 text-lime-300 hover:bg-lime-400/25"
                      : "text-cream-100/75 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {liveChecking ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">Live</span>
                </button>
                <button
                  type="button"
                  onClick={run}
                  disabled={running}
                  className={cn(HEADER_BTN, "bg-lime-400 px-3.5 text-forest-950 hover:bg-lime-300")}
                  title={hasSelection ? "Run selected SQL (⌘↵)" : "Run query (⌘↵)"}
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
              onChange={(value) => {
                setCode(value);
                setLiveError(null);
              }}
              onRunShortcut={run}
              schema={schema}
              highlightRange={lab.highlightRange}
              onSelectionChange={setSelectionText}
              minHeight="260px"
              maxHeight="480px"
              ariaLabel="Playground SQL editor"
            />
            <QueryLens
              lab={lab}
              onRunExperiment={(experiment) => void handleRunExperiment(experiment)}
              activeExperimentId={experimentPreview?.experiment.id ?? null}
              onUseExperiment={handleUseExperiment}
            />
          </div>

          {/* Results */}
          <section
            ref={resultsRef}
            aria-label="Query results"
            className={cn(CARD, "scroll-mt-24 overflow-hidden")}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest-900/10 px-4 py-3">
              <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-forest-950">
                <Code2 className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
                Results
              </h2>
              {displayResult && !error ? (
                <p className="text-[11px] font-bold text-forest-800/75 tabular-nums">
                  {displayResult.rowCount} {displayResult.rowCount === 1 ? "row" : "rows"} ·{" "}
                  {displayResult.executionMs} ms
                  {displayResult.truncated ? ` · showing first ${displayResult.rows.length}` : ""}
                </p>
              ) : null}
            </div>
            <div className="p-3 sm:p-4" aria-live="polite">
              {livePreview && liveError ? (
                <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-coral-400/50 bg-coral-300/20 px-3 py-2 text-xs font-bold text-forest-950">
                  <CircleAlert className="h-3.5 w-3.5 shrink-0 text-coral-500" aria-hidden="true" />
                  <span>
                    Live preview paused: {coachSqlError(liveError, code, schema).title}. Showing your
                    last good result.
                  </span>
                  <span className="font-mono text-[10.5px] font-semibold text-forest-800/75">
                    {liveError}
                  </span>
                </div>
              ) : null}

              {error === EMPTY_QUERY_MESSAGE ? (
                <div className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-4 text-sm text-forest-800/80">
                  {EMPTY_QUERY_MESSAGE}
                </div>
              ) : displayError ? (
                <SqlErrorCardRaw
                  message={displayError}
                  sql={failedSql ?? code}
                  schema={schema}
                  onApplyFix={(fixSql) => applySql(fixSql, { label: "Fix error" })}
                />
              ) : !hasRun ? (
                <div className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-6 text-sm leading-relaxed text-forest-800/80">
                  {dataset.label} is ready. Press{" "}
                  <strong className="font-bold text-forest-900">Run query</strong> (or{" "}
                  <kbd className="rounded-md border border-forest-900/15 bg-cream-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-forest-900">
                    ⌘↵
                  </kbd>
                  ) to see results here — up to 500 rows at a time.
                </div>
              ) : displayResult && displayResult.columns.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {experimentPreview ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold-400/60 bg-gold-300/25 px-3.5 py-2.5">
                      <p className="text-xs font-bold leading-relaxed text-[#6b4a0d]">
                        Experiment preview · {experimentPreview.experiment.label} ·{" "}
                        {experimentPreview.result.rowCount}{" "}
                        {experimentPreview.result.rowCount === 1 ? "row" : "rows"} (your editor is
                        unchanged)
                      </p>
                      <button
                        type="button"
                        onClick={() => setExperimentPreview(null)}
                        className="inline-flex min-h-7 items-center rounded-full border border-[#6b4a0d]/25 bg-white/70 px-2.5 py-1 text-[10.5px] font-extrabold text-[#6b4a0d] transition hover:bg-white"
                      >
                        Back to my query
                      </button>
                    </div>
                  ) : null}
                  <ResultView
                    key={viewRequest.nonce}
                    result={displayResult}
                    initialView={viewRequest.view}
                    initialChartType={viewRequest.chartType}
                    tableClassName="max-h-[460px]"
                  />
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-5 text-sm text-forest-800/80">
                  Statement ran successfully and returned no result set.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Schema sidebar */}
        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24">
          <section className={cn(CARD, "p-4")} aria-label="Dataset schema">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-forest-950">
                <Database className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
                Schema
              </h2>
              <span className={CHIP}>{dataset.label}</span>
            </div>
            <p className="mt-1.5 text-xs font-semibold text-forest-700/75">
              Explore a table&apos;s columns, stats, and sample rows — or send a query to the
              editor.
            </p>
            <SchemaBrowser
              key={dataset.id}
              setupSql={dataset.sql}
              schema={schema}
              onApplySql={applySql}
              className="mt-3"
            />
          </section>
          <div className="rounded-2xl border border-forest-900/10 bg-lime-200/35 px-4 py-3 text-xs leading-relaxed text-forest-900">
            <p className="flex items-center gap-1.5 font-extrabold">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Local &amp; disposable
            </p>
            <p className="mt-1">
              Each run starts from a fresh copy of the dataset in your browser using SQLite compiled
              to WebAssembly. Drafts stay in this browser; nothing here changes your progress.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
