"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Clock,
  Headphones,
  Lightbulb,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Timer,
  X,
} from "lucide-react";
import type { InterviewSprint } from "@/content/interview/sprints";
import { scoreInterviewSprint, type SprintRubric } from "@/lib/interview/sprint-score";
import { gradeSql, runSql } from "@/lib/sql/client";
import type { GradeOutcome, RunResult } from "@/lib/sql/types";
import { playVoiceClip, stopSpeaking } from "@/lib/story/audio";
import { withBasePath } from "@/lib/site";
import { cn } from "@/lib/cn";
import { BTN_GHOST, BTN_LIME, BTN_PRIMARY, CARD, EYEBROW } from "@/lib/theme";
import { DialectCheatSheetButton } from "../dialect-cheat-sheet";
import { ResultTable } from "../result-table";
import { SqlEditor } from "../sql-editor";

export type RunnableSprint = InterviewSprint & { setupSql: string };

type Phase = "pick" | "brief" | "clarify" | "query" | "takeaway" | "scorecard";

function formatTimer(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function SprintSimulator({ sprints }: { sprints: RunnableSprint[] }) {
  const [phase, setPhase] = useState<Phase>("pick");
  const [sprint, setSprint] = useState<RunnableSprint | null>(null);
  const [clarifyId, setClarifyId] = useState<string | null>(null);
  const [sql, setSql] = useState("");
  const [usedHint, setUsedHint] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [running, setRunning] = useState(false);
  const [checking, setChecking] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<GradeOutcome | null>(null);
  const [takeawayId, setTakeawayId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);

  useEffect(() => {
    if (phase !== "query" || timerPaused || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timerPaused, secondsLeft]);

  useEffect(() => () => stopSpeaking(), []);

  const startSprint = (next: RunnableSprint) => {
    stopSpeaking();
    setPlayingAudio(false);
    setSprint(next);
    setClarifyId(null);
    setSql(next.starterSql);
    setUsedHint(false);
    setShowHint(false);
    setRunResult(null);
    setRunError(null);
    setOutcome(null);
    setTakeawayId(null);
    setSecondsLeft(next.minutes * 60);
    setTimerPaused(false);
    setPhase("brief");
  };

  const handlePlayBrief = () => {
    if (!sprint?.briefAudio) return;
    if (playingAudio) {
      stopSpeaking();
      setPlayingAudio(false);
      return;
    }
    setPlayingAudio(true);
    playVoiceClip(
      withBasePath(sprint.briefAudio),
      () => setPlayingAudio(false),
      1,
    );
  };

  const handleRun = async () => {
    if (!sprint || running || checking) return;
    setRunning(true);
    setRunError(null);
    try {
      const res = await runSql(sprint.setupSql, sql, 100);
      setRunResult(res);
    } catch (cause) {
      setRunResult(null);
      setRunError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setRunning(false);
    }
  };

  const handleCheck = async () => {
    if (!sprint || running || checking) return;
    setChecking(true);
    setRunError(null);
    try {
      const res = await gradeSql({
        setupSql: sprint.setupSql,
        learnerSql: sql,
        solutionSql: sprint.solutionSql,
        orderMatters: sprint.orderMatters,
        compareColumns: sprint.compareColumns,
        numericTolerance: sprint.numericTolerance,
      });
      setOutcome(res);
      if (res.passed) setTimerPaused(true);
    } catch (cause) {
      setRunError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setChecking(false);
    }
  };

  const clarifyChoice = sprint?.clarifyOptions.find((o) => o.id === clarifyId) ?? null;
  const takeawayChoice = sprint?.takeawayOptions.find((o) => o.id === takeawayId) ?? null;

  const rubric: SprintRubric | null =
    sprint && phase === "scorecard"
      ? scoreInterviewSprint({
          clarifyCorrect: Boolean(clarifyChoice?.correct),
          sqlPassed: Boolean(outcome?.passed),
          usedHint,
          takeawayCorrect: Boolean(takeawayChoice?.correct),
        })
      : null;

  if (phase === "pick" || !sprint) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <Link
          href="/interview/check"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-forest-800 hover:text-forest-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to readiness check
        </Link>

        <div className="mt-5">
          <p className={EYEBROW}>Interview Pro preview · interactive simulator</p>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight text-forest-950 sm:text-5xl">
            Stakeholder Interview Sprints
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-forest-800/85">
            Run a realistic 5-step SQL loop: hear an ambiguous brief, ask the right clarifying
            question, query live SQLite under a calm timer, deliver a business takeaway, and get a
            hiring-rubric scorecard.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {sprints.map((item) => (
            <div key={item.id} className={cn(CARD, "flex flex-col p-6")}>
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                <span className="rounded-full bg-forest-900/8 px-2.5 py-0.5 text-forest-800">
                  {item.roleTag}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-forest-700">
                  <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.minutes}m
                </span>
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold leading-snug text-forest-950">
                {item.title}
              </h2>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-forest-800/85">
                {item.interviewer} · {item.interviewerRole} ({item.company})
              </p>
              <button
                type="button"
                onClick={() => startSprint(item)}
                className={cn(BTN_PRIMARY, "mt-5 min-h-11 w-full justify-center text-xs")}
              >
                Start sprint
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            setPhase("pick");
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-forest-800 hover:text-forest-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All sprints
        </button>

        <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em]">
          {(["brief", "clarify", "query", "takeaway", "scorecard"] as const).map((step) => (
            <span
              key={step}
              className={cn(
                "rounded-full px-2.5 py-1",
                phase === step
                  ? "bg-forest-900 text-lime-300"
                  : "bg-forest-900/8 text-forest-700",
              )}
            >
              {step}
            </span>
          ))}
        </div>
      </div>

      {phase === "brief" ? (
        <section className={cn(CARD, "mt-6 p-6 sm:p-8")}>
          <p className={EYEBROW}>
            {sprint.company} · {sprint.roleTag}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-forest-950">
            {sprint.title}
          </h1>
          <div className="mt-5 rounded-2xl border-2 border-forest-950 bg-[#fff9e8] p-5 shadow-[4px_4px_0_#163827]">
            <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-forest-700">
              {sprint.interviewer} · {sprint.interviewerRole}
            </p>
            <p className="mt-2 font-display text-xl leading-relaxed text-forest-950">
              {sprint.brief}
            </p>
            {sprint.briefAudio ? (
              <button
                type="button"
                onClick={handlePlayBrief}
                className={cn(BTN_GHOST, "mt-4 min-h-9 px-3.5 py-1.5 text-xs")}
              >
                <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                {playingAudio ? "Stop voice brief" : "Listen to stakeholder brief"}
              </button>
            ) : null}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setPhase("clarify")}
              className={cn(BTN_LIME, "min-h-12")}
            >
              Ask a clarifying question first
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="text-xs font-semibold text-forest-700">
              Timer ({sprint.minutes} min) starts when you enter the SQL step.
            </span>
          </div>
        </section>
      ) : null}

      {phase === "clarify" ? (
        <section className={cn(CARD, "mt-6 p-6 sm:p-8")}>
          <p className={EYEBROW}>Step 2 · Clarifying questions</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-forest-950">
            {sprint.clarifyPrompt}
          </h2>
          <div className="mt-5 space-y-2.5">
            {sprint.clarifyOptions.map((opt) => {
              const selected = clarifyId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setClarifyId(opt.id)}
                  className={cn(
                    "w-full rounded-2xl border-2 p-4 text-left text-sm font-semibold transition",
                    selected
                      ? opt.correct
                        ? "border-forest-900 bg-lime-200/45 text-forest-950"
                        : "border-coral-500 bg-coral-300/20 text-forest-950"
                      : "border-forest-900/12 bg-white text-forest-900 hover:border-forest-900/35",
                  )}
                >
                  <p className="flex items-start gap-2.5">
                    {selected ? (
                      opt.correct ? (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1a6e56]" strokeWidth={3} />
                      ) : (
                        <X className="mt-0.5 h-4 w-4 shrink-0 text-[#9f2d20]" strokeWidth={3} />
                      )
                    ) : (
                      <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                    )}
                    <span>{opt.label}</span>
                  </p>
                  {selected ? (
                    <p className="mt-2 pl-6 text-xs font-medium text-forest-800">{opt.feedback}</p>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className="mt-6">
            <button
              type="button"
              disabled={!clarifyId}
              onClick={() => setPhase("query")}
              className={cn(BTN_PRIMARY, "min-h-12 disabled:opacity-40")}
            >
              Start SQL workbench ({sprint.minutes}:00)
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : null}

      {phase === "query" ? (
        <section className="mt-6 space-y-4">
          <div className={cn(CARD, "p-5")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className={EYEBROW}>Step 3 · Write &amp; verify SQL ({sprint.datasetLabel})</p>
                <p className="mt-1 text-sm font-semibold text-forest-950">{sprint.sqlTask}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-forest-900/15 bg-cream-100 px-3 py-1 font-mono text-xs font-extrabold text-forest-950 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
                  {formatTimer(secondsLeft)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerPaused((v) => !v)}
                  aria-label={timerPaused ? "Resume timer" : "Pause timer"}
                  className={cn(BTN_GHOST, "min-h-8 px-2.5 py-1 text-[11px]")}
                >
                  {timerPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  {timerPaused ? "Resume" : "Pause"}
                </button>
                <DialectCheatSheetButton className="border-forest-900/15 bg-white text-forest-900 hover:bg-cream-100" />
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-forest-900/15 bg-[#0e291d] shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
              <span className="font-mono text-xs font-bold text-cream-100/80">sprint.sql</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUsedHint(true);
                    setShowHint(true);
                  }}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-cream-50/20 bg-white/10 px-3 text-xs font-bold text-cream-50 hover:bg-white/20"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  Hint
                </button>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => void handleRun()}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-cream-50/20 bg-forest-800 px-3.5 text-xs font-bold text-cream-50 hover:bg-forest-700"
                >
                  {running ? "Running…" : "Run"}
                </button>
                <button
                  type="button"
                  disabled={checking}
                  onClick={() => void handleCheck()}
                  className={cn(BTN_LIME, "min-h-8 px-4 py-1 text-xs")}
                >
                  {checking ? "Checking…" : "Check answer"}
                </button>
              </div>
            </div>
            <SqlEditor
              value={sql}
              onChange={setSql}
              onRunShortcut={() => void handleRun()}
              minHeight="190px"
              ariaLabel="Interview sprint SQL editor"
            />
          </div>

          {showHint ? (
            <div className="rounded-2xl border border-gold-400/50 bg-gold-300/20 px-4 py-3 text-xs font-semibold text-[#4b3509]">
              Hint: {sprint.hint}
            </div>
          ) : null}

          {runError ? (
            <div className="rounded-2xl border border-coral-500/45 bg-coral-300/20 px-4 py-3 text-xs font-bold text-[#7d2c19]">
              SQL error: {runError}
            </div>
          ) : null}

          {outcome ? (
            <div
              className={cn(
                "rounded-2xl border px-4 py-3 text-sm font-semibold",
                outcome.passed
                  ? "border-lime-500/60 bg-lime-200/40 text-forest-950"
                  : "border-coral-500/45 bg-coral-300/20 text-forest-950",
              )}
            >
              <p className="font-bold">{outcome.passed ? "Query passed!" : "Not quite yet"}</p>
              <p className="mt-1 text-xs text-forest-800">{outcome.feedback}</p>
              {outcome.firstMismatch ? (
                <p className="mt-1.5 font-mono text-[11px] text-[#7d2c19]">
                  Row {outcome.firstMismatch.rowIndex} · {outcome.firstMismatch.columnName}: yours{" "}
                  <strong>{String(outcome.firstMismatch.actual)}</strong> vs expected{" "}
                  <strong>{String(outcome.firstMismatch.expected)}</strong>
                </p>
              ) : null}
            </div>
          ) : null}

          {runResult && runResult.columns.length > 0 ? (
            <ResultTable result={runResult} />
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSql(sprint.starterSql)}
              className={cn(BTN_GHOST, "text-xs")}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset starter
            </button>
            <button
              type="button"
              onClick={() => setPhase("takeaway")}
              className={cn(outcome?.passed ? BTN_LIME : BTN_PRIMARY, "min-h-11")}
            >
              Continue to business takeaway
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : null}

      {phase === "takeaway" ? (
        <section className={cn(CARD, "mt-6 p-6 sm:p-8")}>
          <p className={EYEBROW}>Step 4 · Executive communication</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-forest-950">
            {sprint.takeawayPrompt}
          </h2>
          <div className="mt-5 space-y-2.5">
            {sprint.takeawayOptions.map((opt) => {
              const selected = takeawayId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTakeawayId(opt.id)}
                  className={cn(
                    "w-full rounded-2xl border-2 p-4 text-left text-sm font-semibold transition",
                    selected
                      ? opt.correct
                        ? "border-forest-900 bg-lime-200/45 text-forest-950"
                        : "border-coral-500 bg-coral-300/20 text-forest-950"
                      : "border-forest-900/12 bg-white text-forest-900 hover:border-forest-900/35",
                  )}
                >
                  <p>{opt.label}</p>
                  {selected ? (
                    <p className="mt-2 text-xs font-medium text-forest-800">{opt.feedback}</p>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className="mt-6">
            <button
              type="button"
              disabled={!takeawayId}
              onClick={() => setPhase("scorecard")}
              className={cn(BTN_LIME, "min-h-12 disabled:opacity-40")}
            >
              View hiring rubric scorecard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : null}

      {phase === "scorecard" && rubric ? (
        <section className={cn(CARD, "mt-6 bg-forest-950 p-6 text-cream-50 sm:p-8")}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-lime-300">
                <Award className="h-4 w-4" aria-hidden="true" />
                Rubric Scorecard
              </p>
              <h2 className="mt-1 font-display text-4xl font-semibold">
                {rubric.grade} · {rubric.totalScore}/100
              </h2>
              <p className="mt-1 text-sm text-cream-100/80">{sprint.title}</p>
            </div>
            <button
              type="button"
              onClick={() => setPhase("pick")}
              className={cn(BTN_LIME, "min-h-11")}
            >
              Try another sprint
            </button>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-4">
            {[
              { label: "Clarifying Qs", score: rubric.clarifyScore, max: 25 },
              { label: "SQL Correctness", score: rubric.sqlScore, max: 40 },
              { label: "Edge Cases", score: rubric.edgeCaseScore, max: 15 },
              { label: "Communication", score: rubric.communicationScore, max: 20 },
            ].map((row) => (
              <div key={row.label} className="rounded-2xl border border-white/15 bg-white/8 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-cream-100/75">
                  {row.label}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-lime-300">
                  {row.score}/{row.max}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/12 bg-white/5 p-4 text-xs leading-relaxed text-cream-100/85">
              <p className="font-extrabold uppercase tracking-wider text-lime-300">
                Likely follow-up probe
              </p>
              <p className="mt-1">{sprint.followUp}</p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/5 p-4 text-xs leading-relaxed text-cream-100/85">
              <p className="font-extrabold uppercase tracking-wider text-gold-300">
                Edge-case reminder
              </p>
              <p className="mt-1">{sprint.edgeCaseTip}</p>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
