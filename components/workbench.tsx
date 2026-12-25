"use client";

import { useCallback, useState } from "react";
import {
  ArrowRight,
  Check,
  CircleAlert,
  Eye,
  Lightbulb,
  LoaderCircle,
  Play,
  RotateCcw,
  SquareCheck,
  Table2,
} from "lucide-react";
import type { SqlStep } from "@/lib/content/types";
import { gradeSql, runSql } from "@/lib/sql/client";
import type { GradeOutcome, QueryResult, RunResult } from "@/lib/sql/types";
import { cn } from "@/lib/cn";
import { BTN_PRIMARY } from "@/lib/theme";
import { ClauseFlow } from "./clause-flow";
import { Markdown } from "./markdown";
import { useProgress } from "./progress-provider";
import { ResultView } from "./result-view";
import { SchemaBrowser } from "./schema-browser";
import { SqlEditor } from "./sql-editor";

type WorkbenchProps = {
  step: SqlStep;
  itemType: "lesson" | "project";
  itemId: string;
  completed: boolean;
  onNext?: () => void;
  nextLabel?: string;
  /** Called once a Check passes and progress has been saved. */
  onPassed?: () => void;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const HEADER_BTN =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400 disabled:cursor-not-allowed disabled:opacity-40";

export function Workbench({ step, itemType, itemId, completed, onNext, nextLabel, onPassed }: WorkbenchProps) {
  const { completeStep } = useProgress();
  const [code, setCode] = useState(step.starterSql);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [outcome, setOutcome] = useState<GradeOutcome | null>(null);
  const [running, setRunning] = useState(false);
  const [checking, setChecking] = useState(false);
  const [locallyPassed, setLocallyPassed] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [solutionShown, setSolutionShown] = useState(false);
  const [activePanel, setActivePanel] = useState<"output" | "schema">("output");
  const [saveError, setSaveError] = useState<string | null>(null);

  // A step stays solved once it has been saved, even if the learner experiments afterwards.
  const passed = completed || locallyPassed;
  const busy = running || checking;
  const totalHints = step.hints.length;
  const displayResult: QueryResult | null = outcome ? outcome.learnerResult ?? null : runResult;

  const runSqlText = useCallback(async (rawSql: string) => {
    if (running || checking) return;
    if (!rawSql.trim()) {
      setRunResult(null);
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
    try {
      const next = await runSql(step.setupSql, rawSql, 200);
      setRunResult(next);
      setOutcome(null);
      setActivePanel("output");
    } catch (error) {
      setRunResult(null);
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
  }, [checking, running, step.setupSql]);

  const handleRun = useCallback(() => {
    void runSqlText(code);
  }, [code, runSqlText]);

  const handleQueryTable = useCallback(
    (tableSql: string) => {
      if (running || checking) return;
      setCode(tableSql);
      void runSqlText(tableSql);
    },
    [checking, runSqlText, running],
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
      setActivePanel("output");
      if (next.passed) {
        setLocallyPassed(true);
        const saved = await completeStep(itemType, itemId, step.id);
        if (saved.error) setSaveError(saved.error);
        onPassed?.();
      }
    } catch (error) {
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
    setCode(step.starterSql);
    setRunResult(null);
    setOutcome(null);
    setSaveError(null);
    setActivePanel("output");
  }, [step.starterSql]);

  const showSolvedBanner = passed && (!outcome || outcome.passed) && !runResult;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Editor card */}
      <div className="overflow-hidden rounded-3xl border border-forest-900/20 bg-forest-950 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2 pl-1">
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
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleReset}
              className={cn(HEADER_BTN, "text-cream-100/75 hover:bg-white/10 hover:text-white")}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Reset</span>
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
              onClick={() => void handleRun()}
              disabled={busy}
              className={cn(
                HEADER_BTN,
                "border border-white/15 bg-white/5 text-cream-50 hover:bg-white/12",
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
        <SqlEditor value={code} onChange={setCode} onRunShortcut={handleRun} />
        <ClauseFlow sql={code} />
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
                <span>{hint}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {solutionShown ? (
        <div className="animate-pop overflow-hidden rounded-2xl border border-forest-900/15 bg-cream-50 shadow-card">
          <div className="flex items-center justify-between gap-2 border-b border-forest-900/10 bg-cream-100/70 px-4 py-2">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-forest-800">
              Reference solution
            </p>
            <p className="text-[11px] font-semibold text-forest-700/75">
              One correct approach — your query only needs to match the result.
            </p>
          </div>
          <pre className="scroll-slim overflow-x-auto bg-forest-950 px-4 py-3.5 font-mono text-[12.5px] leading-relaxed text-[#e8f2ec]">
            <code>{step.solutionSql}</code>
          </pre>
        </div>
      ) : null}

      {/* Output / Schema panel */}
      <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-cream-50/90 shadow-card">
        <div className="flex items-center justify-between gap-2 border-b border-forest-900/10 px-3 sm:px-4">
          <div className="flex items-center gap-1" role="tablist" aria-label="Workbench panel">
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
              aria-selected={activePanel === "schema"}
              onClick={() => setActivePanel("schema")}
              className={cn(
                "inline-flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-extrabold uppercase tracking-[0.12em] transition",
                activePanel === "schema"
                  ? "border-forest-700 text-forest-950"
                  : "border-transparent text-forest-700/65 hover:text-forest-900",
              )}
            >
              Schema
            </button>
          </div>
          {activePanel === "output" && runResult && !outcome ? (
            <p className="pr-1 text-[11px] font-bold text-forest-800/75 tabular-nums">
              {runResult.rowCount} {runResult.rowCount === 1 ? "row" : "rows"} · {runResult.executionMs} ms
            </p>
          ) : null}
        </div>

        <div className="p-3 sm:p-4" aria-live="polite">
          {activePanel === "schema" ? (
            <SchemaBrowser setupSql={step.setupSql} onQueryTable={handleQueryTable} />
          ) : (
            <div className="flex flex-col gap-3">
              {outcome && !outcome.passed ? (
                <div className="animate-pop rounded-2xl border border-coral-400/50 bg-coral-300/20 p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-coral-500/20 text-coral-500">
                      <CircleAlert className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-forest-950">
                        {outcome.error ? "Your SQL ran into an error" : "Not quite yet"}
                      </p>
                      {outcome.error ? (
                        <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-forest-950 px-3 py-2.5 font-mono text-xs leading-relaxed text-coral-300">
                          {outcome.error}
                        </pre>
                      ) : null}
                      <p className="mt-1.5 text-sm leading-relaxed text-forest-900">
                        {outcome.feedback}
                      </p>
                    </div>
                  </div>
                </div>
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

              {runResult && !outcome ? (
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-forest-800">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-100 px-2.5 py-1 text-forest-800">
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Ran in {runResult.executionMs} ms
                  </span>
                  <span>
                    {runResult.rowCount} {runResult.rowCount === 1 ? "row" : "rows"}
                  </span>
                  {runResult.truncated ? (
                    <span className="text-coral-500">
                      Showing the first {runResult.rows.length} rows
                    </span>
                  ) : null}
                </div>
              ) : null}

              {!outcome && !runResult && !passed ? (
                <div className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-5 text-sm leading-relaxed text-forest-800/80">
                  <strong className="font-bold text-forest-900">Run</strong> to preview your
                  result, or <strong className="font-bold text-forest-900">Check</strong> to grade
                  it against the expected output. Press{" "}
                  <kbd className="rounded-md border border-forest-900/15 bg-cream-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-forest-900">
                    ⌘↵
                  </kbd>{" "}
                  to run.
                </div>
              ) : null}

              {displayResult && displayResult.columns.length > 0 ? (
                <ResultView result={displayResult} />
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
