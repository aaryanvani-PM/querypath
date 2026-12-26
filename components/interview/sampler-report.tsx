"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import {
  formatElapsed,
  readinessVerdict,
  skillBreakdown,
  totalElapsedMs,
  weakAreas,
  type CheckPrompt,
  type SamplerAttempt,
} from "@/lib/interview/sampler";
import { cn } from "@/lib/cn";
import { BTN_GHOST, BTN_PRIMARY, CARD, CHIP, EYEBROW } from "@/lib/theme";
import { WaitlistForm } from "../validation/waitlist-form";

type SamplerReportProps = {
  attempt: SamplerAttempt;
  prompts: CheckPrompt[];
  totalAttempts: number;
  onRetake: () => void;
};

/** Readiness report: score, verdict, skill breakdown, review links, next step, email capture. */
export function SamplerReport({
  attempt,
  prompts,
  totalAttempts,
  onRetake,
}: SamplerReportProps) {
  const verdict = readinessVerdict(attempt.score, attempt.total);
  const breakdown = skillBreakdown(attempt.answers, prompts);
  const missed = weakAreas(breakdown);
  const elapsed = totalElapsedMs(attempt);
  const passedCount = breakdown.filter((item) => item.passed).length;

  return (
    <div className="flex flex-col gap-5" data-testid="sampler-report">
      {/* Score card */}
      <section className={cn(CARD, "relative overflow-hidden p-6 sm:p-8")}>
        <div
          className="pointer-events-none absolute -right-16 -top-24 h-60 w-60 rounded-full bg-lime-300/45 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative">
          <p className={cn(EYEBROW, "inline-flex items-center gap-2")}>
            <Sparkles className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Your readiness report · saved in this browser
          </p>
          <div className="mt-4 grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            <div className="flex h-28 w-28 flex-col items-center justify-center rounded-3xl bg-forest-950 text-cream-50 shadow-card">
              <span
                className="font-display text-[2.3rem] font-semibold leading-none tracking-tight"
                data-testid="sampler-score"
              >
                {attempt.score} / {attempt.total}
              </span>
              <span className="mt-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-lime-300">
                Prompts passed
              </span>
            </div>
            <div className="min-w-0">
              <p
                className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-forest-700"
                data-testid="sampler-verdict"
              >
                {verdict.label}
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold leading-tight tracking-tight text-forest-950 sm:text-3xl">
                {verdict.headline}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-forest-800/90">{verdict.detail}</p>
              <p className="mt-3 text-xs font-semibold text-forest-700/85">
                Time on prompts: {formatElapsed(elapsed)} · {passedCount} of {breakdown.length}{" "}
                skills passed
                {totalAttempts > 1
                  ? ` · ${totalAttempts} attempts saved in this browser`
                  : " · 1 attempt saved in this browser"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Skill breakdown */}
      <section className={cn(CARD, "p-5 sm:p-6")} aria-labelledby="sampler-breakdown-heading">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className={EYEBROW}>Skill breakdown</p>
            <h2
              id="sampler-breakdown-heading"
              className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950"
            >
              What each prompt tested
            </h2>
          </div>
          <p className="text-xs font-semibold text-forest-700/85">
            {passedCount} of {breakdown.length} skills passed
          </p>
        </div>

        <ul className="mt-4 space-y-3" data-testid="sampler-breakdown">
          {breakdown.map((item) => (
            <li
              key={item.promptId}
              className="flex flex-col gap-3 rounded-2xl border border-forest-900/10 bg-white/75 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                    item.passed
                      ? "bg-lime-400 text-forest-950"
                      : "bg-coral-300/70 text-[#7a2a17]",
                  )}
                  aria-hidden="true"
                >
                  {item.passed ? (
                    <Check className="h-4 w-4" strokeWidth={3} />
                  ) : (
                    <X className="h-4 w-4" strokeWidth={3} />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-forest-950">{item.title}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-forest-700/90">
                    <span className="rounded-full bg-cream-100 px-2 py-0.5 text-forest-800">
                      {item.skillLabel}
                    </span>
                    <span className={item.passed ? "text-forest-800" : "text-[#8f301d]"}>
                      {item.passed ? "Passed" : "Missed"}
                    </span>
                    <span aria-hidden="true" className="text-forest-700/50">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatElapsed(item.elapsedMs)}
                    </span>
                  </p>
                </div>
              </div>
              <Link
                href={`/lessons/${item.reviewLessonSlug}`}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start rounded-full border border-forest-900/15 bg-cream-50 px-4 py-2 text-xs font-bold text-forest-900 transition hover:border-forest-900/30 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 sm:self-auto"
              >
                Review: {item.reviewLessonTitle}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>

        {missed.length > 0 ? (
          <div className="mt-4 rounded-2xl border border-gold-400/60 bg-gold-300/25 px-4 py-3.5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#7a5510]">
              Focus areas
            </p>
            <div className="mt-2 flex flex-wrap gap-2" data-testid="sampler-weak-areas">
              {missed.map((label) => (
                <span key={label} className={CHIP}>
                  {label}
                </span>
              ))}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-forest-900">
              Missed skills show up here as focus areas. Review the linked lessons, then retake the
              check — it takes about 15 minutes.
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-lime-500/45 bg-lime-200/45 px-4 py-3.5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-forest-700">
              No weak areas
            </p>
            <p className="mt-1 text-sm leading-relaxed text-forest-900">
              All {breakdown.length} skills passed. Keep the edge with timed practice in Interview
              Pro&apos;s Interview Sprints when they open.
            </p>
          </div>
        )}
      </section>

      {/* Next step + email */}
      <section
        className={cn(
          CARD,
          "grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center",
        )}
        aria-labelledby="sampler-next-heading"
      >
        <div>
          <p className={EYEBROW}>Your next step</p>
          <h2
            id="sampler-next-heading"
            className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950"
          >
            {verdict.level === "ready"
              ? "Turn readiness into a routine."
              : verdict.level === "almost"
                ? "Close the gap with free Unit 1."
                : "Start with the free foundations."}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-forest-800/85">
            {verdict.level === "ready"
              ? "You already have the fundamentals. SQL Foundations (Unit 1) is free if you want a refresher, and Interview Pro will add timed Interview Sprints with model answers and rubric feedback when it opens."
              : "SQL Foundations — the whole of Unit 1, 13 steps — is free and takes about an hour. Work through the lessons linked above, then retake this check to see your score jump."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/units/getting-started-with-sql"
              className={cn(BTN_PRIMARY, "min-h-12")}
            >
              Start SQL Foundations — free
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/start#pricing" className={cn(BTN_GHOST, "min-h-12")}>
              See what Interview Pro adds
            </Link>
          </div>
          <button
            type="button"
            onClick={onRetake}
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-1 text-xs font-bold text-forest-800 underline decoration-forest-900/25 underline-offset-4 transition hover:text-forest-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retake the check
          </button>
        </div>

        <div className="rounded-2xl border border-forest-900/10 bg-cream-100/65 p-4 sm:p-5">
          <p className={EYEBROW}>Free · founding invite</p>
          <h3 className="mt-1 font-display text-xl font-semibold text-forest-950">
            Save your report &amp; get a founding invite
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-forest-800/85">
            Leave your email and we&apos;ll send your score breakdown plus first notice when
            Interview Pro opens.
          </p>
          <WaitlistForm
            className="mt-4"
            source="readiness-check"
            idPrefix="sampler-waitlist"
            buttonLabel="Email me my report & invite"
            meta={{
              page: "interview-check",
              score: attempt.score,
              total: attempt.total,
              weakAreas: missed.join(" | ") || "none",
            }}
            note="No spam. Unsubscribe any time. In this preview build, leads stay in this browser unless an endpoint is configured."
          />
        </div>
      </section>
    </div>
  );
}
