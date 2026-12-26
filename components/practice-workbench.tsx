"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CircleAlert,
  Database,
  LoaderCircle,
  Play,
  Radio,
  RotateCcw,
  Sparkles,
  Table2,
  Undo2,
} from "lucide-react";
import { loadSchema, runSql } from "@/lib/sql/client";
import { coachSqlError } from "@/lib/sql/coach";
import type { QueryExperiment } from "@/lib/sql/experiments";
import type { RunResult, SchemaInfo } from "@/lib/sql/types";
import { FALLBACK_PRACTICE_SQL, buildTablePreviewSql } from "@/lib/practice";
import { getDraft } from "@/lib/draft-store";
import { cn } from "@/lib/cn";
import { handleTabKeyDown } from "@/lib/a11y";
import { QueryLens } from "./query-lens";
import { ResultView } from "./result-view";
import { SchemaBrowser, type ApplySqlOptions } from "./schema-browser";
import { SqlEditor } from "./sql-editor";
import { SqlErrorCard } from "./sql-error-card";
import { useQueryLab } from "./use-query-lab";
import { useSchema } from "./use-schema";
import { useSqlDraft } from "./use-sql-draft";
import { useSqlHistory } from "./use-sql-history";

type PracticeWorkbenchProps = {
  /** Candidate lesson setups, nearest SQL exercise first. */
  setups: string[];
  /** Runnable example SQL from a reading step, when one exists. */
  starterSql: string | null;
  /** Local-storage key for this practice step's draft. */
  draftKey: string;
};

type ResolvedDataset = {
  setupSql: string;
  schema: SchemaInfo;
  error?: string;
};

const HEADER_BTN =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400 disabled:cursor-not-allowed disabled:opacity-40";

const LIVE_DEBOUNCE_MS = 700;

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
export function PracticeWorkbench({ setups, starterSql, draftKey }: PracticeWorkbenchProps) {
  const [setupSql, setSetupSql] = useState<string | null>(null);
  const [starter, setStarter] = useState("");
  const { code, hasDraft, setCode, resetCode } = useSqlDraft(draftKey, starter);
  const { schema } = useSchema(setupSql);
  const lab = useQueryLab({ setupSql, code, enabled: setupSql !== null });
  const refreshLens = lab.refresh;
  const history = useSqlHistory();

  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failedSql, setFailedSql] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [activePanel, setActivePanel] = useState<"output" | "data">("output");
  const [setupError, setSetupError] = useState<string | null>(null);
  const requestRef = useRef(0);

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

  const runWith = useCallback(
    async (activeSetup: string, rawSql: string) => {
      const id = requestRef.current + 1;
      requestRef.current = id;
      if (!rawSql.trim()) {
        setResult(null);
        setError("Write a SQL query before running it.");
        setFailedSql(null);
        setExperimentPreview(null);
        setRunning(false);
        setActivePanel("output");
        return;
      }
      setRunning(true);
      setError(null);
      setFailedSql(null);
      setLiveError(null);
      try {
        const next = await runSql(activeSetup, rawSql, 200);
        if (requestRef.current !== id) return;
        setResult(next);
        setExperimentPreview(null);
        setActivePanel("output");
        refreshLens();
      } catch (cause) {
        if (requestRef.current !== id) return;
        setResult(null);
        setExperimentPreview(null);
        setFailedSql(rawSql);
        setError(cause instanceof Error ? cause.message : String(cause));
        setActivePanel("output");
      } finally {
        if (requestRef.current === id) setRunning(false);
      }
    },
    [refreshLens],
  );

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
      if (resolved.error) {
        setSetupError(resolved.error);
        return;
      }
      // Resume a saved draft if there is one; otherwise run the starter example.
      const initialSql = getDraft(draftKey) ?? startSql;
      await runWith(resolved.setupSql, initialSql);
    })();
    return () => {
      active = false;
      // Invalidate any in-flight query result from this mount.
      requestRef.current += 1;
    };
  }, [draftKey, runWith, setups, starterSql]);

  const handleRun = useCallback(() => {
    if (!setupSql || running) return;
    // Run executes the highlighted selection when there is one.
    void runWith(setupSql, hasSelection ? selectionText : code);
  }, [code, hasSelection, runWith, running, selectionText, setupSql]);

  const applySql = useCallback(
    (nextSql: string, options?: ApplySqlOptions) => {
      if (!setupSql || running) return;
      history.record(code);
      setCode(nextSql);
      setSelectionText("");
      setActivePanel("output");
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
      void runWith(setupSql, nextSql);
    },
    [code, history, runWith, running, setCode, setupSql],
  );

  const handleUndo = useCallback(() => {
    if (!setupSql || running) return;
    const previous = history.undo();
    if (previous === null) return;
    setCode(previous);
    setSelectionText("");
    setExperimentPreview(null);
    setError(null);
    setFailedSql(null);
    setLiveError(null);
    setResult(null);
    void runWith(setupSql, previous);
  }, [history, runWith, running, setCode, setupSql]);

  const handleReset = useCallback(() => {
    if (!setupSql) return;
    resetCode();
    history.clear();
    setSelectionText("");
    setExperimentPreview(null);
    setError(null);
    setFailedSql(null);
    setLiveError(null);
    setResult(null);
    setActivePanel("output");
    void runWith(setupSql, starter);
  }, [history, resetCode, runWith, setupSql, starter]);

  const handleRunExperiment = useCallback(
    async (experiment: QueryExperiment) => {
      if (!setupSql || running) return;
      try {
        const next = await runSql(setupSql, experiment.sql, 200);
        setExperimentPreview({ experiment, result: next });
        setError(null);
        setFailedSql(null);
        setLiveError(null);
        setActivePanel("output");
        refreshLens();
      } catch (cause) {
        setExperimentPreview(null);
        setFailedSql(experiment.sql);
        setError(cause instanceof Error ? cause.message : String(cause));
        setActivePanel("output");
      }
    },
    [refreshLens, running, setupSql],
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
    if (!livePreview || !setupSql) return;
    if (!readOnlySelect) return;
    if (code.trim().length === 0) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setLiveChecking(true);
      runSql(setupSql, code, 200)
        .then((next) => {
          if (!active) return;
          setResult(next);
          setExperimentPreview(null);
          setError(null);
          setFailedSql(null);
          setLiveError(null);
          refreshLens();
        })
        .catch((cause: unknown) => {
          if (!active) return;
          setLiveError(cause instanceof Error ? cause.message : String(cause));
        })
        .finally(() => {
          if (active) setLiveChecking(false);
        });
    }, LIVE_DEBOUNCE_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [code, livePreview, readOnlySelect, refreshLens, setupSql]);

  return (
    <section aria-label="Practice playground" className="flex min-w-0 flex-col gap-4">
      {/* Practice editor */}
      <div className="overflow-hidden rounded-3xl border border-forest-900/20 bg-forest-950 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2 pl-1">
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
                title="Run executes only the highlighted SQL."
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
              onClick={handleRun}
              disabled={running || !setupSql}
              className={cn(
                HEADER_BTN,
                "border border-lime-300/40 bg-lime-400 px-3.5 text-forest-950 hover:bg-lime-300",
              )}
              title={hasSelection ? "Run selected SQL (⌘↵)" : "Run query (⌘↵)"}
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
          onChange={(value) => {
            setCode(value);
            setLiveError(null);
          }}
          onRunShortcut={handleRun}
          schema={schema}
          highlightRange={lab.highlightRange}
          onSelectionChange={setSelectionText}
          minHeight="170px"
          maxHeight="360px"
          ariaLabel="Practice SQL editor"
        />
        <QueryLens
          lab={lab}
          onRunExperiment={(experiment) => void handleRunExperiment(experiment)}
          activeExperimentId={experimentPreview?.experiment.id ?? null}
          onUseExperiment={handleUseExperiment}
        />
      </div>

      {/* Practice output / data panel */}
      <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-cream-50/90 shadow-card">
        <div className="flex items-center justify-between gap-2 border-b border-forest-900/10 px-3 sm:px-4">
          <div
            className="flex items-center gap-1"
            role="tablist"
            aria-label="Practice panel"
            onKeyDown={handleTabKeyDown}
          >
            <button
              type="button"
              role="tab"
              id="practice-tab-output"
              aria-controls="practice-panel"
              aria-selected={activePanel === "output"}
              tabIndex={activePanel === "output" ? 0 : -1}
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
              id="practice-tab-data"
              aria-controls="practice-panel"
              aria-selected={activePanel === "data"}
              tabIndex={activePanel === "data" ? 0 : -1}
              onClick={() => setActivePanel("data")}
              title="Explore the lesson dataset's tables and sample rows"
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
          {activePanel === "output" && displayResult && !error ? (
            <p className="pr-1 text-[11px] font-bold text-forest-800/75 tabular-nums">
              {displayResult.rowCount} {displayResult.rowCount === 1 ? "row" : "rows"} ·{" "}
              {displayResult.executionMs} ms
            </p>
          ) : null}
        </div>

        <div
          id="practice-panel"
          role="tabpanel"
          aria-labelledby={activePanel === "output" ? "practice-tab-output" : "practice-tab-data"}
          className="p-3 sm:p-4"
          aria-live="polite"
        >
          {activePanel === "data" ? (
            setupSql ? (
              <SchemaBrowser
                key={setupSql}
                setupSql={setupSql}
                schema={schema}
                onApplySql={applySql}
              />
            ) : (
              <p className="flex items-center gap-2 px-1 py-5 text-sm text-forest-800/70">
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                Preparing this lesson&apos;s dataset…
              </p>
            )
          ) : (
            <div className="flex flex-col gap-3">
              {setupError ? (
                <SqlErrorCard
                  message={setupError}
                  sql={setups[0] ?? ""}
                  heading="This lesson's dataset could not load"
                />
              ) : null}

              {error ? (
                <SqlErrorCard
                  message={error}
                  sql={failedSql ?? code}
                  schema={schema}
                  heading="Your SQL ran into an error"
                  onApplyFix={(fixSql) => applySql(fixSql, { label: "Fix error" })}
                >
                  Edit the query and press Run again. Practice runs are never graded.
                </SqlErrorCard>
              ) : null}

              {!error && running && !displayResult ? (
                <p className="flex items-center gap-2 px-1 py-4 text-sm font-semibold text-forest-800/75">
                  <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Running sample query…
                </p>
              ) : null}

              {livePreview && liveError ? (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-coral-400/50 bg-coral-300/20 px-3 py-2 text-xs font-bold text-forest-950">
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

              {displayResult && !error ? (
                <>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-forest-800">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-100 px-2.5 py-1 text-forest-800">
                      <Play className="h-3 w-3" aria-hidden="true" />
                      Ran in {displayResult.executionMs} ms
                    </span>
                    <span>
                      {displayResult.rowCount} {displayResult.rowCount === 1 ? "row" : "rows"}
                    </span>
                    {displayResult.truncated ? (
                      <span className="text-coral-500">
                        Showing the first {displayResult.rows.length} rows
                      </span>
                    ) : null}
                    <span className="text-forest-700/65">
                      {experimentPreview ? "Experiment · not graded" : "Practice · not graded"}
                    </span>
                  </div>
                  {displayResult.columns.length > 0 ? (
                    <ResultView
                      key={viewRequest.nonce}
                      result={displayResult}
                      initialView={viewRequest.view}
                      initialChartType={viewRequest.chartType}
                      tableClassName="max-h-[320px]"
                    />
                  ) : (
                    <p className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-4 text-sm text-forest-800/80">
                      Statement ran successfully and returned no result set. Try a{" "}
                      <code className="font-mono text-forest-950">SELECT</code> or open the{" "}
                      <strong className="font-bold">Data</strong> tab to see the tables.
                    </p>
                  )}
                </>
              ) : null}

              {!error && !running && !displayResult && !setupError ? (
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
