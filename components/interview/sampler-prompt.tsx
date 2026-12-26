"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  CircleAlert,
  Database,
  Lightbulb,
  LoaderCircle,
  Play,
  RotateCcw,
  SkipForward,
  SquareCheck,
  Table2,
  Timer,
} from "lucide-react";
import { gradeSql, runSql } from "@/lib/sql/client";
import type { GradeOutcome, RunResult } from "@/lib/sql/types";
import type { CheckPrompt, SamplerAnswer } from "@/lib/interview/sampler";
import { cn } from "@/lib/cn";
import { handleTabKeyDown } from "@/lib/a11y";
import { BTN_PRIMARY, CARD, CHIP, EYEBROW } from "@/lib/theme";
import { trackFunnelEvent } from "@/lib/validation/store";
import { InlineMarkdown, Markdown } from "../markdown";
import { ResultView } from "../result-view";
import { SchemaBrowser } from "../schema-browser";
import { SqlEditor } from "../sql-editor";
import { SqlErrorCard } from "../sql-error-card";
import { useSchema } from "../use-schema";

type SamplerPromptProps = {
  prompt: CheckPrompt;
  index: number;
  total: number;
  onResolve: (answer: SamplerAnswer) => void;
};

const TOOLBAR_BTN =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400 disabled:cursor-not-allowed disabled:opacity-40";

const TAB_BTN =
  "inline-flex min-h-11 items-center gap-1.5 border-b-2 px-3 text-xs font-extrabold uppercase tracking-[0.12em] transition";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

/**
 * One readiness-check prompt: scenario, SQL editor, Run/Check grading, hints,
 * reveal-and-skip, and a Data tab for inspecting the loaded tables.
 */
export function SamplerPrompt({ prompt, index, total, onResolve }: SamplerPromptProps) {
  const [code, setCode] = useState(prompt.starterSql);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [runNonce, setRunNonce] = useState(0);
  const [outcome, setOutcome] = useState<GradeOutcome | null>(null);
  const [running, setRunning] = useState(false);
  const [checking, setChecking] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [tab, setTab] = useState<"output" | "data">("output");
  const [seconds, setSeconds] = useState(0);

  const startedAtRef = useRef<number | null>(null);
  const { schema } = useSchema(prompt.setupSql);

  const busy = running || checking;
  const passed = Boolean(outcome?.passed);
  const finished = skipped || passed;
  const nextLabel = index + 1 >= total ? "See my report" : "Next prompt";

  // Elapsed time for the prompt. Refs keep the start timestamp out of render.
  useEffect(() => {
    startedAtRef.current = Date.now();
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleRun = useCallback(async () => {
    if (running || checking || skipped || passed) return;
    if (!code.trim()) {
      setRunResult(null);
      setOutcome({
        passed: false,
        feedback: "Write a SQL query before running it.",
        errorStage: "learner",
      });
      setTab("output");
      return;
    }
    setRunning(true);
    try {
      const next = await runSql(prompt.setupSql, code, 200);
      setRunResult(next);
      setRunNonce((value) => value + 1);
      setOutcome(null);
      setTab("output");
    } catch (error) {
      setRunResult(null);
      setOutcome({
        passed: false,
        error: errorMessage(error),
        errorStage: "learner",
        feedback: "Your SQL couldn't run. Read the error message, fix the query, and try again.",
      });
      setTab("output");
    } finally {
      setRunning(false);
    }
  }, [checking, code, passed, prompt.setupSql, running, skipped]);

  const handleCheck = useCallback(async () => {
    if (running || checking || skipped || passed) return;
    if (!code.trim()) {
      setOutcome({
        passed: false,
        feedback: "Write a SQL query before checking your answer.",
      });
      setRunResult(null);
      setTab("output");
      return;
    }
    setChecking(true);
    try {
      const next = await gradeSql({
        setupSql: prompt.setupSql,
        learnerSql: code,
        solutionSql: prompt.solutionSql,
        orderMatters: prompt.orderMatters,
        compareColumns: prompt.compareColumns,
        numericTolerance: prompt.numericTolerance,
      });
      setOutcome(next);
      setRunResult(null);
      setTab("output");
      if (!next.error) {
        trackFunnelEvent("sampler_question_graded", {
          promptId: prompt.id,
          skill: prompt.skill,
          passed: next.passed,
        });
      }
    } catch (error) {
      setOutcome({
        passed: false,
        error: errorMessage(error),
        errorStage: "learner",
        feedback: "Grading failed unexpectedly. Try running your query to inspect the error.",
      });
      setTab("output");
    } finally {
      setChecking(false);
    }
  }, [checking, code, passed, prompt, running, skipped]);

  const handleReset = useCallback(() => {
    if (running || checking) return;
    setCode(prompt.starterSql);
    setRunResult(null);
    setOutcome(null);
    setTab("output");
    if (!skipped) setHintsShown(0);
  }, [checking, prompt.starterSql, running, skipped]);

  const handleSkip = useCallback(() => {
    if (running || checking || skipped || passed) return;
    setSkipped(true);
    setRunResult(null);
    setOutcome(null);
    setTab("output");
  }, [checking, passed, running, skipped]);

  const handleApplySql = useCallback(
    (nextSql: string) => {
      if (running || checking || skipped || passed) return;
      setCode(nextSql);
      setRunResult(null);
      setOutcome(null);
      setTab("output");
    },
    [checking, passed, running, skipped],
  );

  const resolve = (passedAnswer: boolean) => {
    const startedAt = startedAtRef.current;
    const elapsedMs = startedAt === null ? 0 : Math.max(0, Date.now() - startedAt);
    onResolve({
      promptId: prompt.id,
      passed: passedAnswer,
      sql: code,
      elapsedMs,
    });
  };

  const totalHints = prompt.hints.length;
  const outputTabId = `sampler-tab-output-${prompt.id}`;
  const dataTabId = `sampler-tab-data-${prompt.id}`;
  const panelId = `sampler-panel-${prompt.id}`;

  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="sampler-prompt">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className={EYEBROW}>
            Prompt {index + 1} of {total}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold leading-tight tracking-tight text-forest-950 sm:text-3xl">
            {prompt.title}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={CHIP}>{prompt.difficulty}</span>
          <span className={CHIP}>{prompt.skillLabel}</span>
          <span className={CHIP}>{prompt.datasetLabel}</span>
          <span
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-forest-900 px-3 py-1 text-xs font-bold text-cream-50 tabular-nums"
            aria-label={`Time on this prompt: ${formatClock(seconds)}`}
          >
            <Timer className="h-3.5 w-3.5 text-lime-400" aria-hidden="true" />
            {formatClock(seconds)}
          </span>
        </div>
      </div>

      <div className={cn(CARD, "p-4 sm:p-5")}>
        <Markdown compact className="text-sm leading-relaxed text-forest-900">
          {prompt.scenario}
        </Markdown>
        <div className="mt-3 rounded-2xl border border-forest-900/10 bg-white/80 px-4 py-3.5">
          <p className={EYEBROW}>Your task</p>
          <Markdown compact className="mt-1 text-[15px] font-semibold leading-relaxed text-forest-950">
            {prompt.prompt}
          </Markdown>
        </div>
        <p className="mt-2.5 text-xs font-semibold leading-relaxed text-forest-700/85">
          Open the <strong className="font-bold text-forest-900">Data</strong> tab under the editor
          to inspect tables and sample rows. Order matters when the prompt names a sort.
        </p>
      </div>

      {hintsShown > 0 ? (
        <div className="animate-pop rounded-2xl border border-gold-400/60 bg-gold-300/25 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#7a5510]">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" /> Hints
          </p>
          <ol className="mt-2 space-y-2">
            {prompt.hints.slice(0, hintsShown).map((hint, hintIndex) => (
              <li key={hintIndex} className="flex gap-2.5 text-sm leading-relaxed text-forest-950">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-400/60 text-[11px] font-extrabold text-[#463108]">
                  {hintIndex + 1}
                </span>
                <span className="flex-1 leading-relaxed">
                  <InlineMarkdown>{hint}</InlineMarkdown>
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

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
              <span className="inline-flex items-center gap-1 rounded-full bg-lime-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-lime-300">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /> Passed
              </span>
            ) : skipped ? (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-cream-100/75">
                Answer shown
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHintsShown((count) => Math.min(totalHints, count + 1))}
              disabled={hintsShown >= totalHints || finished}
              title="Reveal a hint"
              className={cn(TOOLBAR_BTN, "text-cream-100/80 hover:bg-white/10 hover:text-white")}
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              {hintsShown === 0
                ? "Hint"
                : hintsShown < totalHints
                  ? `Hint ${hintsShown}/${totalHints}`
                  : "Hints shown"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={busy || skipped}
              title="Reset to the starter query"
              className={cn(TOOLBAR_BTN, "text-cream-100/80 hover:bg-white/10 hover:text-white")}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => void handleRun()}
              disabled={busy || finished}
              title="Run query (⌘↵)"
              className={cn(
                TOOLBAR_BTN,
                "border border-white/15 bg-white/5 text-cream-50 hover:bg-white/12",
              )}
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
              disabled={busy || finished}
              className={cn(TOOLBAR_BTN, "bg-lime-400 px-4 text-forest-950 hover:bg-lime-300")}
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
          onChange={setCode}
          onRunShortcut={() => void handleRun()}
          schema={schema}
          readOnly={finished}
          minHeight="220px"
          ariaLabel="SQL editor for this interview prompt"
        />
      </div>

      {/* Output / Data panel */}
      <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-cream-50/90 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest-900/10 px-3 sm:px-4">
          <div
            className="flex items-center gap-1"
            role="tablist"
            aria-label="Prompt panel"
            onKeyDown={handleTabKeyDown}
          >
            <button
              type="button"
              role="tab"
              id={outputTabId}
              aria-controls={panelId}
              aria-selected={tab === "output"}
              tabIndex={tab === "output" ? 0 : -1}
              onClick={() => setTab("output")}
              className={cn(
                TAB_BTN,
                tab === "output"
                  ? "border-forest-700 text-forest-950"
                  : "border-transparent text-forest-700/70 hover:text-forest-900",
              )}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" /> Output
            </button>
            <button
              type="button"
              role="tab"
              id={dataTabId}
              aria-controls={panelId}
              aria-selected={tab === "data"}
              tabIndex={tab === "data" ? 0 : -1}
              onClick={() => setTab("data")}
              title="Inspect the prompt dataset tables and sample rows"
              className={cn(
                TAB_BTN,
                tab === "data"
                  ? "border-forest-700 text-forest-950"
                  : "border-transparent text-forest-700/70 hover:text-forest-900",
              )}
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" /> Data
            </button>
          </div>
          {tab === "output" && runResult ? (
            <p className="pr-1 text-[11px] font-bold text-forest-800/80 tabular-nums">
              {runResult.rowCount} {runResult.rowCount === 1 ? "row" : "rows"} ·{" "}
              {runResult.executionMs} ms
            </p>
          ) : null}
        </div>

        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={tab === "output" ? outputTabId : dataTabId}
          className="p-3 sm:p-4"
          aria-live="polite"
        >
          {tab === "data" ? (
            <SchemaBrowser setupSql={prompt.setupSql} schema={schema} onApplySql={handleApplySql} />
          ) : (
            <div className="flex flex-col gap-3">
              {skipped ? (
                <div className="animate-pop rounded-2xl border border-gold-400/60 bg-gold-300/25 p-4">
                  <p className="text-sm font-extrabold text-[#5c420d]">
                    Answer revealed — this prompt counts as not passed.
                  </p>
                  <Markdown compact className="mt-1 text-sm leading-relaxed text-forest-950">
                    {prompt.explanation}
                  </Markdown>
                  <pre
                    tabIndex={0}
                    aria-label="Model SQL answer"
                    className="scroll-slim mt-3 overflow-x-auto rounded-xl bg-forest-950 px-4 py-3 font-mono text-[12.5px] leading-relaxed text-[#e8f2ec]"
                  >
                    <code>{prompt.solutionSql}</code>
                  </pre>
                  <button
                    type="button"
                    onClick={() => resolve(false)}
                    className={cn(BTN_PRIMARY, "mt-3 min-h-11 px-4 py-2 text-xs")}
                  >
                    {nextLabel}
                  </button>
                </div>
              ) : passed ? (
                <div className="animate-pop rounded-2xl border border-lime-500/50 bg-lime-200/45 p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest-900 text-lime-400">
                      <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-lg font-semibold leading-tight text-forest-950">
                        Correct — well done!
                      </p>
                      <Markdown compact className="mt-1 text-sm leading-relaxed text-forest-900">
                        {prompt.explanation}
                      </Markdown>
                      <p className="mt-2 text-xs font-semibold leading-relaxed text-forest-800/85">
                        Interview follow-up: {prompt.followUp}
                      </p>
                      <button
                        type="button"
                        onClick={() => resolve(true)}
                        className={cn(BTN_PRIMARY, "mt-3 min-h-11 px-4 py-2 text-xs")}
                      >
                        {nextLabel}
                      </button>
                    </div>
                  </div>
                </div>
              ) : outcome && !outcome.passed ? (
                outcome.error ? (
                  <SqlErrorCard
                    message={outcome.error}
                    sql={code}
                    schema={schema}
                    heading="Your SQL ran into an error"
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
                      </div>
                    </div>
                  </div>
                )
              ) : null}

              {!finished && !outcome ? (
                <div className="rounded-2xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-5 text-sm leading-relaxed text-forest-800/85">
                  <strong className="font-bold text-forest-900">Run</strong> to preview your rows,
                  or <strong className="font-bold text-forest-900">Check</strong> to grade your
                  query against the expected result. Switch to the{" "}
                  <strong className="font-bold text-forest-900">Data</strong> tab to inspect the
                  tables first.
                </div>
              ) : null}

              {runResult && !outcome && !skipped ? (
                <>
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
                  <ResultView
                    key={runNonce}
                    result={runResult}
                    tableClassName="max-h-[340px]"
                  />
                </>
              ) : null}

              {!finished ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-forest-900/10 pt-3">
                  <p className="text-xs font-semibold text-forest-700/80">
                    Working through it at your own pace is fine — the timer is just for context.
                  </p>
                  <button
                    type="button"
                    onClick={handleSkip}
                    disabled={busy}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-forest-800 underline decoration-forest-900/25 underline-offset-4 transition hover:bg-forest-900/8 hover:text-forest-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:opacity-50"
                  >
                    <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                    Show answer &amp; skip this prompt
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
