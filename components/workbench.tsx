"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CircleAlert,
  Eye,
  Lightbulb,
  LoaderCircle,
  Play,
  Radio,
  RotateCcw,
  SquareCheck,
  Table2,
  Undo2,
} from "lucide-react";
import type { SqlStep } from "@/lib/content/types";
import { gradeSql, runSql } from "@/lib/sql/client";
import { coachSqlError } from "@/lib/sql/coach";
import type { QueryExperiment } from "@/lib/sql/experiments";
import type { GradeOutcome, QueryResult, RunResult } from "@/lib/sql/types";
import { cn } from "@/lib/cn";
import { handleTabKeyDown } from "@/lib/a11y";
import { BTN_PRIMARY } from "@/lib/theme";
import { DialectCheatSheetButton } from "./dialect-cheat-sheet";
import { Markdown, InlineMarkdown } from "./markdown";
import { useProgress } from "./progress-provider";
import { QueryLens } from "./query-lens";
import { ResultView } from "./result-view";
import { SchemaBrowser, type ApplySqlOptions } from "./schema-browser";
import { SqlEditor } from "./sql-editor";
import { SqlErrorCard } from "./sql-error-card";
import { useQueryLab } from "./use-query-lab";
import { recordWeakArea } from "@/lib/weak-areas";
import { useSchema } from "./use-schema";
import { useSqlDraft } from "./use-sql-draft";
import { useSqlHistory } from "./use-sql-history";

export type SchemaFocusRequest = {
  table: string;
  column?: string;
  nonce: number;
};

type WorkbenchProps = {
  step: SqlStep;
  itemType: "lesson" | "project";
  itemId: string;
  completed: boolean;
  /** Local-storage key for the SQL draft of this step. */
  draftKey: string;
  onNext?: () => void;
  nextLabel?: string;
  /** Called once a Check passes and progress has been saved. */
  onPassed?: () => void;
  /** Optional request (e.g. from a story data cue) to open the Schema tab on a table/column. */
  schemaFocus?: SchemaFocusRequest | null;
};

const HEADER_BTN =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400 disabled:cursor-not-allowed disabled:opacity-40";

const LIVE_DEBOUNCE_MS = 700;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function Workbench({
  step,
  itemType,
  itemId,
  completed,
  draftKey,
  onNext,
  nextLabel,
  onPassed,
  schemaFocus,
}: WorkbenchProps) {
  const { completeStep } = useProgress();
  const { code, hasDraft, setCode, resetCode } = useSqlDraft(draftKey, step.starterSql);
  const { schema } = useSchema(step.setupSql);
  const lab = useQueryLab({ setupSql: step.setupSql, code });
  const refreshLens = lab.refresh;
  const history = useSqlHistory();

  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [outcome, setOutcome] = useState<GradeOutcome | null>(null);
  const [failedSql, setFailedSql] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [checking, setChecking] = useState(false);
  const [locallyPassed, setLocallyPassed] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [solutionShown, setSolutionShown] = useState(false);
  const [activePanel, setActivePanel] = useState<"output" | "schema">("output");
  const [handledFocusNonce, setHandledFocusNonce] = useState<number>(0);
  if (schemaFocus && schemaFocus.nonce !== handledFocusNonce) {
    setHandledFocusNonce(schemaFocus.nonce);
    setActivePanel("schema");
  }
  const [saveError, setSaveError] = useState<string | null>(null);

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

  // A step stays solved once it has been saved, even if the learner experiments afterwards.
  const passed = completed || locallyPassed;
  const busy = running || checking;
  const totalHints = step.hints.length;
  const hasSelection = selectionText.trim().length > 0;
  const readOnlySelect = lab.parsed.isReadOnlySelect;
  const ranResult: RunResult | null = outcome
    ? null
    : experimentPreview
      ? experimentPreview.result
      : runResult;
  const displayResult: QueryResult | null = ranResult ?? outcome?.learnerResult ?? null;

  const runSqlText = useCallback(
    async (rawSql: string) => {
      if (running || checking) return;
      if (!rawSql.trim()) {
        setRunResult(null);
        setExperimentPreview(null);
        setFailedSql(null);
        setLiveError(null);
        setOutcome({
          passed: false,
          feedback: "Write a SQL query before running it.",
          errorStage: "learner",
        });
        setActivePanel("output");
        return;
      }
      setRunning(true);
      setSaveError(null);
      setLiveError(null);
      try {
        const next = await runSql(step.setupSql, rawSql, 200);
        setRunResult(next);
        setOutcome(null);
        setFailedSql(null);
        setActivePanel("output");
        refreshLens();
      } catch (error) {
        setRunResult(null);
        setExperimentPreview(null);
        setFailedSql(rawSql);
        setOutcome({
          passed: false,
          error: errorMessage(error),
          errorStage: "learner",
          feedback: "Your SQL couldn't run. Read the error message, fix the query, and try again.",
        });
        setActivePanel("output");
      } finally {
        setRunning(false);
      }
    },
    [checking, refreshLens, running, step.setupSql],
  );

  const handleRun = useCallback(() => {
    // Run executes the highlighted selection when there is one; Check always grades the full editor.
    const sqlToRun = hasSelection ? selectionText : code;
    setExperimentPreview(null);
    void runSqlText(sqlToRun);
  }, [code, hasSelection, runSqlText, selectionText]);

  const applySql = useCallback(
    (nextSql: string, options?: ApplySqlOptions) => {
      if (running || checking) return;
      history.record(code);
      setCode(nextSql);
      setSelectionText("");
      setActivePanel("output");
      setExperimentPreview(null);
      setOutcome(null);
      setFailedSql(null);
      setLiveError(null);
      setRunResult(null);
      if (options?.view) {
        setViewRequest((current) => ({
          nonce: current.nonce + 1,
          view: options.view ?? "table",
          chartType: options.chartType ?? current.chartType,
        }));
      }
      void runSqlText(nextSql);
    },
    [checking, code, history, runSqlText, running, setCode],
  );

  const handleUndo = useCallback(() => {
    if (running || checking) return;
    const previous = history.undo();
    if (previous === null) return;
    setCode(previous);
    setSelectionText("");
    setExperimentPreview(null);
    setOutcome(null);
    setFailedSql(null);
    setLiveError(null);
    setRunResult(null);
    void runSqlText(previous);
  }, [checking, history, runSqlText, running, setCode]);

  const handleRunExperiment = useCallback(
    async (experiment: QueryExperiment) => {
      if (running || checking) return;
      setRunning(true);
      setSaveError(null);
      try {
        const result = await runSql(step.setupSql, experiment.sql, 200);
        setExperimentPreview({ experiment, result });
        setOutcome(null);
        setFailedSql(null);
        setLiveError(null);
        setActivePanel("output");
        refreshLens();
      } catch (error) {
        setExperimentPreview(null);
        setFailedSql(experiment.sql);
        setOutcome({
          passed: false,
          error: errorMessage(error),
          errorStage: "learner",
          feedback: `The experiment “${experiment.label}” couldn't run.`,
        });
        setActivePanel("output");
      } finally {
        setRunning(false);
      }
    },
    [checking, refreshLens, running, step.setupSql],
  );

  const handleUseExperiment = useCallback(
    (experiment: QueryExperiment) => {
      applySql(experiment.sql, { label: experiment.label });
    },
    [applySql],
  );

  const handleCheck = useCallback(async () => {
    if (running || checking) return;
    if (!code.trim()) {
      setOutcome({
        passed: false,
        feedback: "Write a SQL query before checking your answer.",
      });
      setActivePanel("output");
      return;
    }
    setChecking(true);
    setSaveError(null);
    setExperimentPreview(null);
    setLiveError(null);
    try {
      const next = await gradeSql({
        setupSql: step.setupSql,
        learnerSql: code,
        solutionSql: step.solutionSql,
        checkSql: step.checkSql,
        orderMatters: step.orderMatters,
        compareColumns: step.compareColumns,
        numericTolerance: step.numericTolerance,
      });
      setOutcome(next);
      setRunResult(null);
      setFailedSql(next.error ? code : null);
      setActivePanel("output");
      if (next.passed) {
        setLocallyPassed(true);
        const saved = await completeStep(itemType, itemId, step.id);
        if (saved.error) setSaveError(saved.error);
        onPassed?.();
      } else {
        const href =
          typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : "/";
        recordWeakArea({
          itemType,
          itemId,
          stepId: step.id,
          title: step.title,
          href,
          reason: "failed-check",
        });
      }
    } catch (error) {
      setFailedSql(code);
      setOutcome({
        passed: false,
        error: errorMessage(error),
        errorStage: "learner",
        feedback: "Grading failed unexpectedly. Try running your query to inspect the error.",
      });
      setActivePanel("output");
    } finally {
      setChecking(false);
    }
  }, [checking, code, completeStep, itemId, itemType, onPassed, running, step]);

  const handleReset = useCallback(() => {
    resetCode();
    history.clear();
    setSelectionText("");
    setRunResult(null);
    setOutcome(null);
    setFailedSql(null);
    setExperimentPreview(null);
    setLiveError(null);
    setSaveError(null);
    setActivePanel("output");
  }, [history, resetCode]);

  // Live preview: debounced read-only auto-run. Invalid drafts keep the last
  // good result and surface a compact note instead of wiping the panel.
  useEffect(() => {
    if (!livePreview) return;
    if (!readOnlySelect) return;
    if (code.trim().length === 0) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setLiveChecking(true);
      runSql(step.setupSql, code, 200)
        .then((next) => {
          if (!active) return;
          setRunResult(next);
          setOutcome(null);
          setFailedSql(null);
          setLiveError(null);
          refreshLens();
        })
        .catch((error: unknown) => {
          if (!active) return;
          setLiveError(errorMessage(error));
        })
        .finally(() => {
          if (active) setLiveChecking(false);
        });
    }, LIVE_DEBOUNCE_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [code, livePreview, readOnlySelect, refreshLens, step.setupSql]);

  const showSolvedBanner = passed && (!outcome || outcome.passed) && !ranResult;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Editor card */}
      <div className="@container overflow-hidden rounded-3xl border border-forest-900/20 bg-forest-950 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2 pl-1">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-coral-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-gold-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-lime-400/80" />
            </span>
            <span className="ml-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cream-100/60">
              query.sql
            </span>
            {passed ? (
              <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-lime-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-lime-300">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /> Solved
              </span>
            ) : null}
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
                title="Run will execute only the highlighted SQL. Check always grades the whole editor."
              >
                Selection
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!history.canUndo || busy}
              aria-label="Undo"
              title={history.canUndo ? "Undo the last query replacement" : "Nothing to undo"}
              className={cn(HEADER_BTN, "px-2.5 text-cream-100/75 hover:bg-white/10 hover:text-white")}
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden @xl:inline">Undo</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset"
              className={cn(HEADER_BTN, "text-cream-100/75 hover:bg-white/10 hover:text-white")}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden @xl:inline">Reset</span>
            </button>
            {totalHints > 0 ? (
              <button
                type="button"
                onClick={() => setHintsShown((count) => Math.min(totalHints, count + 1))}
                disabled={hintsShown >= totalHints}
                className={cn(HEADER_BTN, "text-cream-100/75 hover:bg-white/10 hover:text-white")}
                title="Reveal a hint"
              >
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                {hintsShown === 0
                  ? "Hint"
                  : hintsShown < totalHints
                    ? `Hint ${hintsShown}/${totalHints}`
                    : "Hints shown"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setSolutionShown((shown) => !shown)}
              aria-expanded={solutionShown}
              className={cn(HEADER_BTN, "text-cream-100/75 hover:bg-white/10 hover:text-white")}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">{solutionShown ? "Hide solution" : "Solution"}</span>
              <span className="lg:hidden">Solution</span>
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
              <span className="hidden @xl:inline">Live</span>
            </button>
            <button
              type="button"
              onClick={() => void handleRun()}
              disabled={busy}
              className={cn(
                HEADER_BTN,
                "border border-white/15 bg-white/5 text-cream-50 hover:bg-white/12",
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
            <button
              type="button"
              onClick={() => void handleCheck()}
              disabled={busy}
              className={cn(
                HEADER_BTN,
                "px-3.5 bg-lime-400 text-forest-950 hover:bg-lime-300",
              )}
            >
              {checking ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <SquareCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Check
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
        />
        <QueryLens
          lab={lab}
          onRunExperiment={(experiment) => void handleRunExperiment(experiment)}
          activeExperimentId={experimentPreview?.experiment.id ?? null}
          onUseExperiment={handleUseExperiment}
        />
      </div>

      {/* Hints + solution disclosures */}
      {hintsShown > 0 ? (
        <div className="animate-pop rounded-2xl border border-gold-400/60 bg-gold-300/25 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#7a5510]">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" /> Hints
          </p>
          <ol className="mt-2 space-y-2">
            {step.hints.slice(0, hintsShown).map((hint, index) => (
              <li key={index} className="flex gap-2.5 text-sm leading-relaxed text-forest-950">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-400/60 text-[11px] font-extrabold text-[#463108]">
                  {index + 1}
                </span>
                <span className="flex-1 leading-relaxed">
                  <InlineMarkdown>{hint}</InlineMarkdown>
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {solutionShown ? (
        <div className="animate-pop overflow-hidden rounded-2xl border border-forest-900/15 bg-cream-50 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest-900/10 bg-cream-100/70 px-4 py-2">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-forest-800">
              Reference solution
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-semibold text-forest-700/75">
                One correct approach — your query only needs to match the result.
              </p>
              <button
                type="button"
                onClick={() => {
                  applySql(step.solutionSql, { label: "Use reference solution" });
                  setSolutionShown(false);
                }}
                disabled={busy}
                className="rounded-full border border-forest-900/20 bg-white px-3 py-1.5 text-[11px] font-extrabold text-forest-900 transition hover:border-forest-900/40 hover:bg-cream-50 disabled:opacity-50"
              >
                Use solution
              </button>
            </div>
          </div>
          <pre className="scroll-slim overflow-x-auto bg-forest-950 px-4 py-3.5 font-mono text-[12.5px] leading-relaxed text-[#e8f2ec]">
            <code>{step.solutionSql}</code>
          </pre>
        </div>
      ) : null}

      {/* Output / Schema panel */}
      <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-cream-50/90 shadow-card">
        <div className="flex items-center justify-between gap-2 border-b border-forest-900/10 px-3 sm:px-4">
          <div
            className="flex items-center gap-1"
            role="tablist"
            aria-label="Workbench panel"
            onKeyDown={handleTabKeyDown}
          >
            <button
              type="button"
              role="tab"
              id="workbench-tab-output"
              aria-controls="workbench-panel"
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
              id="workbench-tab-schema"
              aria-controls="workbench-panel"
              aria-selected={activePanel === "schema"}
              tabIndex={activePanel === "schema" ? 0 : -1}
              onClick={() => setActivePanel("schema")}
              title="Explore the dataset tables and sample rows"
              className={cn(
                "inline-flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-extrabold uppercase tracking-[0.12em] transition",
                activePanel === "schema"
                  ? "border-forest-700 text-forest-950"
                  : "border-transparent text-forest-700/65 hover:text-forest-900",
              )}
            >
              Data
            </button>
          </div>
          <div className="flex items-center gap-2 pr-1">
            {activePanel === "output" && ranResult ? (
              <p className="text-[11px] font-bold text-forest-800/75 tabular-nums">
                {ranResult.rowCount} {ranResult.rowCount === 1 ? "row" : "rows"} ·{" "}
                {ranResult.executionMs} ms
              </p>
            ) : null}
            <DialectCheatSheetButton className="border-forest-900/15 bg-white text-forest-900 hover:bg-cream-100" />
          </div>
        </div>

        <div
          id="workbench-panel"
          role="tabpanel"
          aria-labelledby={activePanel === "output" ? "workbench-tab-output" : "workbench-tab-schema"}
          className="p-3 sm:p-4"
          aria-live="polite"
        >
          {activePanel === "schema" ? (
            <SchemaBrowser
              key={schemaFocus?.nonce ?? 0}
              setupSql={step.setupSql}
              schema={schema}
              onApplySql={applySql}
              defaultOpenTable={schemaFocus?.table}
              highlightedColumn={schemaFocus?.column}
            />
          ) : (
            <div className="flex flex-col gap-3">
              {outcome && !outcome.passed ? (
                outcome.error ? (
                  <SqlErrorCard
                    message={outcome.error}
                    sql={failedSql ?? code}
                    schema={schema}
                    heading="Your SQL ran into an error"
                    onApplyFix={(fixSql) => applySql(fixSql, { label: "Fix error" })}
                  >
                    {outcome.feedback}
                  </SqlErrorCard>
                ) : (
                  <div className="animate-pop rounded-2xl border border-coral-400/50 bg-coral-300/20 p-4">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-coral-500/20 text-coral-500">
                        <CircleAlert className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-forest-950">Not quite yet</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-forest-900">
                          {outcome.feedback}
                        </p>
                        {outcome.firstMismatch ? (
                          <div
                            className="mt-3 rounded-xl border border-coral-500/35 bg-white/80 px-3 py-2 text-xs text-forest-950"
                            data-testid="row-diff-hint"
                          >
                            <p className="font-extrabold uppercase tracking-[0.1em] text-[#7d2c19]">
                              First difference · Row {outcome.firstMismatch.rowIndex} ·{" "}
                              <code className="font-mono normal-case">{outcome.firstMismatch.columnName}</code>
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[11.5px]">
                              <span>
                                <strong className="font-sans font-bold text-forest-700">Yours:</strong>{" "}
                                {outcome.firstMismatch.actual === null
                                  ? "NULL"
                                  : outcome.firstMismatch.actual instanceof Uint8Array
                                    ? "<BLOB>"
                                    : String(outcome.firstMismatch.actual)}
                              </span>
                              <span>
                                <strong className="font-sans font-bold text-forest-700">Expected:</strong>{" "}
                                {outcome.firstMismatch.expected === null
                                  ? "NULL"
                                  : outcome.firstMismatch.expected instanceof Uint8Array
                                    ? "<BLOB>"
                                    : String(outcome.firstMismatch.expected)}
                              </span>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )
              ) : null}

              {showSolvedBanner ? (
                <div className="animate-pop rounded-2xl border border-lime-500/50 bg-lime-200/45 p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest-900 text-lime-400">
                      <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-lg font-semibold leading-tight text-forest-950">
                        {outcome?.passed ? "Correct — well done!" : "You already solved this step"}
                      </p>
                      <Markdown compact className="mt-1 text-forest-900">
                        {step.explanation}
                      </Markdown>
                      {onNext ? (
                        <button
                          type="button"
                          onClick={onNext}
                          className={cn(BTN_PRIMARY, "mt-3 px-4 py-2 text-xs")}
                        >
                          {nextLabel ?? "Next"}
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </div>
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

              {ranResult ? (
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-forest-800">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-100 px-2.5 py-1 text-forest-800">
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Ran in {ranResult.executionMs} ms
                  </span>
                  <span>
                    {ranResult.rowCount} {ranResult.rowCount === 1 ? "row" : "rows"}
                  </span>
                  {ranResult.truncated ? (
                    <span className="text-coral-500">
                      Showing the first {ranResult.rows.length} rows
                    </span>
                  ) : null}
                  {experimentPreview ? (
                    <span className="text-[#7a5510]">Experiment · not graded</span>
                  ) : null}
                </div>
              ) : null}

              {!outcome && !ranResult && !passed ? (
                <div className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-5 text-sm leading-relaxed text-forest-800/80">
                  <strong className="font-bold text-forest-900">Run</strong> to preview your
                  result, or <strong className="font-bold text-forest-900">Check</strong> to grade
                  it against the expected output. Press{" "}
                  <kbd className="rounded-md border border-forest-900/15 bg-cream-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-forest-900">
                    ⌘↵
                  </kbd>{" "}
                  to run. Turn on <strong className="font-bold text-forest-900">Live</strong> to
                  preview SELECT queries automatically as you type.
                </div>
              ) : null}

              {displayResult && displayResult.columns.length > 0 ? (
                <ResultView
                  key={viewRequest.nonce}
                  result={displayResult}
                  initialView={viewRequest.view}
                  initialChartType={viewRequest.chartType}
                  tableClassName="max-h-[340px]"
                />
              ) : null}

              {displayResult && displayResult.columns.length === 0 && outcome?.passed ? (
                <p className="text-sm text-forest-800/80">
                  Your statement ran successfully and the task&apos;s verification query confirmed
                  the result.
                </p>
              ) : null}

              {outcome?.passed && outcome.learnerResult && outcome.learnerResult.columns.length > 0 ? (
                <p className="text-xs font-semibold text-forest-700/80">
                  Your result set after checking:
                </p>
              ) : null}

              {saveError ? (
                <p className="rounded-xl border border-gold-400/60 bg-gold-300/25 px-3 py-2 text-xs font-semibold text-[#6b4a0d]">
                  {saveError}
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
