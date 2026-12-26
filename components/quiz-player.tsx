"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  CircleHelp,
  Clock,
  ListChecks,
  LoaderCircle,
  RotateCcw,
  SquareCheck,
  Trophy,
  X,
} from "lucide-react";
import type { PublicQuiz, UnitAccent } from "@/lib/content/types";
import { submitQuizAttempt } from "@/lib/client-data";
import { cn } from "@/lib/cn";
import { handleRadioKeyDown } from "@/lib/a11y";
import { accentFor, BTN_GHOST, BTN_PRIMARY, CARD, CHIP, EYEBROW } from "@/lib/theme";
import { Markdown, InlineMarkdown } from "./markdown";
import { ProgressBar } from "./progress-bar";
import { useProgress } from "./progress-provider";

type ReviewItem = {
  questionId: string;
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
};

type AttemptResponse = {
  quizId: string;
  score: number;
  total: number;
  percent: number;
  passPercent: number;
  passed: boolean;
  review: ReviewItem[];
};

type QuizPlayerProps = {
  quiz: PublicQuiz;
  unit: { slug: string; number: number; title: string; accent: UnitAccent } | null;
  afterPass: { href: string; label: string };
};

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

export function QuizPlayer({ quiz, unit, afterPass }: QuizPlayerProps) {
  const { snapshot, refresh } = useProgress();
  const theme = accentFor(unit?.accent ?? "lime");
  const best = snapshot?.quizzes[quiz.id];
  const isFinal = quiz.title.toLowerCase().includes("final");

  const [phase, setPhase] = useState<"intro" | "active" | "result">("intro");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<AttemptResponse | null>(null);

  const total = quiz.questions.length;
  const answeredCount = quiz.questions.filter((question) => answers[question.id] !== undefined).length;
  const allAnswered = answeredCount === total;
  const firstUnanswered = quiz.questions.findIndex((question) => answers[question.id] === undefined);
  const question = quiz.questions[Math.min(current, total - 1)];

  const start = useCallback(() => {
    setAnswers({});
    setCurrent(0);
    setResult(null);
    setSubmitError(null);
    setPhase("active");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const selectOption = (questionId: string, optionIndex: number) => {
    setAnswers((previous) => ({ ...previous, [questionId]: optionIndex }));
    setSubmitError(null);
  };

  const goToQuestion = useCallback(
    (index: number) => {
      setCurrent(Math.max(0, Math.min(total - 1, index)));
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [total],
  );

  const submit = useCallback(async () => {
    if (submitting || !allAnswered) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const data = await submitQuizAttempt(quiz.slug, answers);
      setResult(data);
      setPhase("result");
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
      await refresh();
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "Your quiz could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }, [allAnswered, answers, quiz.slug, refresh, submitting]);

  // Support number keys 1–4 to pick an option while answering.
  useEffect(() => {
    if (phase !== "active" || !question) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      const index = Number(event.key) - 1;
      if (Number.isInteger(index) && index >= 0 && index < question.options.length) {
        selectOption(question.id, index);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, question]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb">
        <Link
          href={unit ? `/units/${unit.slug}` : "/"}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full text-xs font-extrabold uppercase tracking-[0.14em] text-forest-700/85 transition hover:text-forest-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {unit ? `Unit ${unit.number} · ${unit.title}` : "Your path"}
        </Link>
      </nav>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide",
              isFinal
                ? "border-gold-400/70 bg-gold-300/35 text-[#5c3c08]"
                : "border-forest-900/10 bg-forest-100 text-forest-800",
            )}
          >
            {isFinal ? (
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <SquareCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isFinal ? "Final exam" : "Unit quiz"}
          </span>
          <span className={CHIP}>
            <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />
            {total} questions
          </span>
          <span className={CHIP}>
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {quiz.minutes} min
          </span>
          <span className={CHIP}>Pass mark {quiz.passPercent}%</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-semibold leading-[1.08] tracking-tight text-forest-950 sm:text-[2.5rem]">
          {quiz.title}
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-forest-800/85">
          {quiz.description}
        </p>
      </header>

      <div className="mt-7">
        {phase === "intro" ? (
          <section className={cn(CARD, "relative overflow-hidden p-6 sm:p-8")}>
            <div
              className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full opacity-60 blur-3xl"
              style={{ backgroundColor: theme.soft }}
              aria-hidden="true"
            />
            <div className="relative grid gap-6 md:grid-cols-[minmax(0,1fr)_230px] md:items-center">
              <div>
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border"
                    style={{ backgroundColor: theme.soft, color: theme.strong, borderColor: theme.border }}
                  >
                    {isFinal ? (
                      <Trophy className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <SquareCheck className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <p className={EYEBROW} style={{ color: theme.strong }}>
                      {best ? "Best attempt on record" : "Before you begin"}
                    </p>
                    <p className="mt-0.5 font-display text-2xl font-semibold leading-tight text-forest-950">
                      {best
                        ? `${best.bestScore}/${total} · ${best.percent}%`
                        : "Ready when you are."}
                    </p>
                  </div>
                </div>

                {best ? (
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold text-forest-800">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide",
                        best.passed
                          ? "bg-lime-300 text-forest-950"
                          : "bg-coral-300/50 text-[#7a2c17]",
                      )}
                    >
                      {best.passed ? "Passed" : "Not passed yet"}
                    </span>
                    <span>
                      {best.attempts} {best.attempts === 1 ? "attempt" : "attempts"} so far. Your
                      best score is always the one kept.
                    </span>
                  </div>
                ) : null}

                <ul className="mt-5 space-y-2 text-sm leading-relaxed text-forest-900">
                  <li className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                    One question at a time. Move between questions before you submit — answers
                    aren&apos;t graded until the end.
                  </li>
                  <li className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                    After submitting you&apos;ll see the score, the correct answers, and an
                    explanation for every question.
                  </li>
                  <li className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                    Score {quiz.passPercent}% or higher to pass. Retake it as many times as you
                    like.
                  </li>
                </ul>

                <button type="button" onClick={start} className={cn(BTN_PRIMARY, "mt-6")}>
                  {best ? (
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  )}
                  {best ? "Retake quiz" : "Start quiz"}
                </button>
              </div>

              <div className="rounded-2xl border border-forest-900/10 bg-white/70 p-4 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/75">
                  Format
                </p>
                <p className="mt-2 font-display text-4xl font-semibold leading-none text-forest-950">
                  {total}
                </p>
                <p className="mt-1 text-xs font-bold text-forest-800/75">multiple-choice questions</p>
                <div className="mt-4 flex justify-center">
                  <span className="rounded-full bg-lime-300/70 px-3 py-1 text-[11px] font-extrabold text-forest-950">
                    {quiz.passPercent}% to pass
                  </span>
                </div>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-forest-700/75">
                  <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                  No time limit enforced
                </p>
              </div>
            </div>
          </section>
        ) : null}

        {phase === "active" && question ? (
          <section className="space-y-4">
            {/* Status bar */}
            <div className={cn(CARD, "p-4 sm:p-5")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-forest-700/80">
                  Question {current + 1} of {total}
                </p>
                <p className="text-xs font-bold text-forest-800/75">
                  {answeredCount}/{total} answered
                </p>
              </div>
              <ProgressBar
                value={total > 0 ? (answeredCount / total) * 100 : 0}
                barColor={theme.base}
                className="mt-2"
                label="Quiz questions answered"
              />
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {quiz.questions.map((item, index) => {
                  const answered = answers[item.id] !== undefined;
                  const active = index === current;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => goToQuestion(index)}
                      aria-label={`Go to question ${index + 1}${answered ? " (answered)" : ""}`}
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold transition",
                        active
                          ? "bg-forest-900 text-cream-50 shadow-card ring-2 ring-forest-900/25 ring-offset-2 ring-offset-cream-50"
                          : answered
                            ? "bg-forest-700 text-lime-300 hover:bg-forest-600"
                            : "border border-forest-900/15 bg-cream-50 text-forest-800 hover:border-forest-900/35 hover:bg-white",
                      )}
                    >
                      {index + 1}
                    </button>
                  );
                })}
                {allAnswered ? (
                  <button
                    type="button"
                    onClick={() => void submit()}
                    disabled={submitting}
                    className={cn(BTN_PRIMARY, "ml-auto px-4 py-2 text-xs")}
                  >
                    {submitting ? (
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <SquareCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {submitting ? "Submitting…" : "Submit quiz"}
                  </button>
                ) : null}
              </div>
            </div>

            {/* Question card */}
            <article className={cn(CARD, "p-6 sm:p-8")}>
              <Markdown className="text-[17px] font-medium text-forest-950">
                {question.prompt}
              </Markdown>
              {question.code ? (
                <pre className="scroll-slim mt-4 overflow-x-auto rounded-2xl bg-forest-950 px-4 py-3.5 font-mono text-[12.5px] leading-relaxed text-[#e8f2ec]">
                  <code>{question.code}</code>
                </pre>
              ) : null}

              <div
                className="mt-5 space-y-2.5"
                role="radiogroup"
                aria-label={`Question ${current + 1} options`}
                onKeyDown={handleRadioKeyDown}
              >
                {question.options.map((option, optionIndex) => {
                  const selected = answers[question.id] === optionIndex;
                  const noneSelected = answers[question.id] === undefined;
                  return (
                    <button
                      key={optionIndex}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      tabIndex={selected || (noneSelected && optionIndex === 0) ? 0 : -1}
                      onClick={() => selectOption(question.id, optionIndex)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-semibold leading-relaxed transition",
                        selected
                          ? "border-forest-700 bg-lime-200/35 text-forest-950 shadow-card"
                          : "border-forest-900/12 bg-cream-50/80 text-forest-900 hover:border-forest-900/30 hover:bg-white",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold",
                          selected
                            ? "bg-forest-900 text-lime-300"
                            : "bg-forest-900/8 text-forest-800",
                        )}
                      >
                        {OPTION_LETTERS[optionIndex] ?? optionIndex + 1}
                      </span>
                      <span className="flex-1">
                        <InlineMarkdown>{option}</InlineMarkdown>
                      </span>
                    </button>
                  );
                })}
              </div>

              {!allAnswered && current === total - 1 ? (
                <p className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-gold-400/60 bg-gold-300/25 px-4 py-3 text-sm font-semibold text-[#5c3c08]">
                  <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Answer all {total} questions to submit.
                  {firstUnanswered >= 0 ? (
                    <button
                      type="button"
                      onClick={() => goToQuestion(firstUnanswered)}
                      className="font-extrabold underline underline-offset-2 hover:text-forest-950"
                    >
                      Go to question {firstUnanswered + 1}
                    </button>
                  ) : null}
                </p>
              ) : null}

              {submitError ? (
                <p className="mt-4 flex items-start gap-2 rounded-2xl border border-coral-400/50 bg-coral-300/20 px-4 py-3 text-sm font-semibold text-forest-950">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-coral-500" aria-hidden="true" />
                  {submitError}
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-forest-900/10 pt-5">
                <button
                  type="button"
                  onClick={() => goToQuestion(current - 1)}
                  disabled={current === 0}
                  className={cn(BTN_GHOST, "px-4 py-2.5 text-xs")}
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </button>

                {current < total - 1 ? (
                  <button
                    type="button"
                    onClick={() => goToQuestion(current + 1)}
                    className={cn(BTN_PRIMARY, "px-4 py-2.5 text-xs")}
                  >
                    Next question
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void submit()}
                    disabled={!allAnswered || submitting}
                    className={cn(BTN_PRIMARY, "px-4 py-2.5 text-xs")}
                  >
                    {submitting ? (
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <SquareCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {submitting ? "Submitting…" : "Submit quiz"}
                  </button>
                )}
              </div>
            </article>
          </section>
        ) : null}

        {phase === "result" && result ? (
          <section className="space-y-5">
            <div
              className={cn(
                CARD,
                "relative overflow-hidden p-6 sm:p-8",
                result.passed
                  ? isFinal
                    ? "border-gold-400/70 bg-gradient-to-br from-cream-50 to-gold-300/30"
                    : "border-lime-500/50 bg-gradient-to-br from-cream-50 to-lime-200/45"
                  : "border-coral-400/50",
              )}
            >
              <div className="grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
                <ScoreRing percent={result.percent} passed={result.passed} />
                <div>
                  <p
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide",
                      result.passed
                        ? "bg-forest-900 text-lime-300"
                        : "bg-coral-500/20 text-[#7a2c17]",
                    )}
                  >
                    {result.passed ? (
                      isFinal ? (
                        <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                      )
                    ) : (
                      <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {result.passed ? "Passed" : "Not passed yet"}
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-forest-950">
                    {result.passed
                      ? isFinal
                        ? "You passed the final exam!"
                        : "Quiz passed — nicely done."
                      : "Close — review and retake."}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-forest-800/85">
                    You scored <strong className="font-bold text-forest-950">{result.score} of {result.total}</strong>{" "}
                    ({result.percent}%). The pass mark is {result.passPercent}%.{" "}
                    {result.passed
                      ? isFinal
                        ? "That completes the final milestone of the QueryPath curriculum."
                        : "Your progress has been updated with this result."
                      : "Read each explanation below, then retake the quiz when you're ready — your best score is kept."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={start} className={cn(BTN_GHOST, "px-4 py-2.5 text-xs")}>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Retake quiz
                    </button>
                    {result.passed ? (
                      <Link href={afterPass.href} className={cn(BTN_PRIMARY, "px-4 py-2.5 text-xs")}>
                        {afterPass.label}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                  {best ? (
                    <p className="mt-3 text-xs font-semibold text-forest-700/80">
                      Best on record: {best.bestScore}/{total} ({best.percent}%) · {best.attempts}{" "}
                      {best.attempts === 1 ? "attempt" : "attempts"}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <div>
              <p className={EYEBROW}>Answer review</p>
              <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950">
                What each answer tests
              </h2>
              <div className="mt-4 flex flex-col gap-4">
                {quiz.questions.map((item, index) => {
                  const review = result.review.find((entry) => entry.questionId === item.id);
                  if (!review) return null;
                  const notAnswered = review.selectedIndex === null;
                  return (
                    <article
                      key={item.id}
                      className={cn(
                        CARD,
                        "p-5 sm:p-6",
                        review.isCorrect ? "border-lime-500/40" : "border-coral-400/40",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-forest-700/75">
                          Question {index + 1}
                        </p>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide",
                            review.isCorrect
                              ? "bg-lime-300 text-forest-950"
                              : "bg-coral-300/45 text-[#7a2c17]",
                          )}
                        >
                          {review.isCorrect ? (
                            <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                          ) : (
                            <X className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                          )}
                          {review.isCorrect ? "Correct" : notAnswered ? "Not answered" : "Incorrect"}
                        </span>
                      </div>
                      <Markdown compact className="mt-2 font-medium text-forest-950">
                        {item.prompt}
                      </Markdown>
                      {item.code ? (
                        <pre className="scroll-slim mt-3 overflow-x-auto rounded-xl bg-forest-950 px-3.5 py-3 font-mono text-xs leading-relaxed text-[#e8f2ec]">
                          <code>{item.code}</code>
                        </pre>
                      ) : null}

                      <ul className="mt-4 space-y-2">
                        {item.options.map((option, optionIndex) => {
                          const isCorrect = optionIndex === review.correctIndex;
                          const isSelected = optionIndex === review.selectedIndex;
                          return (
                            <li
                              key={optionIndex}
                              className={cn(
                                "flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm leading-relaxed",
                                isCorrect
                                  ? "border-forest-700/60 bg-lime-200/50 font-semibold text-forest-950"
                                  : isSelected
                                    ? "border-coral-500/60 bg-coral-300/20 font-semibold text-forest-950"
                                    : "border-forest-900/8 bg-cream-50/60 text-forest-800/80",
                              )}
                            >
                              <span
                                className={cn(
                                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold",
                                  isCorrect
                                    ? "bg-forest-800 text-lime-300"
                                    : isSelected
                                      ? "bg-coral-500 text-white"
                                      : "bg-forest-900/8 text-forest-700",
                                )}
                              >
                                {isCorrect ? (
                                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                                ) : isSelected ? (
                                  <X className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                                ) : (
                                  OPTION_LETTERS[optionIndex] ?? optionIndex + 1
                                )}
                              </span>
                              <span className="flex-1">
                                {option}
                                {isSelected ? (
                                  <span className="ml-1.5 text-[10px] font-extrabold uppercase tracking-wide text-forest-700/70">
                                    Your answer
                                  </span>
                                ) : null}
                              </span>
                            </li>
                          );
                        })}
                      </ul>

                      <div className="mt-3 rounded-xl border border-forest-900/10 bg-cream-100/60 px-3.5 py-2.5">
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-forest-700/75">
                          Why
                        </p>
                        <Markdown compact className="mt-1 text-forest-900">
                          {review.explanation}
                        </Markdown>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function ScoreRing({ percent, passed }: { percent: number; passed: boolean }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference * (1 - clamped / 100);
  return (
    <div className="relative mx-auto h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-36 w-36 -rotate-90" role="img" aria-label={`Score ${percent}%`}>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(16, 41, 29, 0.1)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={passed ? "#275c40" : "#e47853"}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-semibold leading-none tracking-tight text-forest-950">
          {percent}%
        </span>
        <span className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-forest-700/75">
          score
        </span>
      </div>
    </div>
  );
}

export type { AttemptResponse, ReviewItem };
