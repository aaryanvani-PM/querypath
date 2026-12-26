"use client";

import { useSyncExternalStore, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Code2,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import {
  buildSamplerAttempt,
  createSamplerAttemptId,
  skillBreakdown,
  weakAreas,
  type CheckPrompt,
  type SamplerAnswer,
  type SamplerAttempt,
} from "@/lib/interview/sampler";
import {
  getSamplerAttemptsServerSnapshot,
  getSamplerAttemptsSnapshot,
  persistSamplerAttempt,
  subscribeSamplerAttempts,
} from "@/lib/interview/sampler-store";
import { cn } from "@/lib/cn";
import { BTN_GHOST, BTN_PRIMARY, CARD, EYEBROW } from "@/lib/theme";
import { trackFunnelEvent } from "@/lib/validation/store";
import { SamplerPrompt } from "./sampler-prompt";
import { SamplerReport } from "./sampler-report";

type ActiveRun = {
  id: string;
  startedAt: string;
  promptIndex: number;
  answers: SamplerAnswer[];
};

type Phase = "intro" | "active" | "report";

const INTRO_STEPS = [
  {
    icon: Code2,
    title: "Write SQL against real tables",
    body: "Each prompt loads an original dataset in your browser. Run to preview rows, Check to grade against the expected result.",
  },
  {
    icon: Target,
    title: "Get a skill-by-skill breakdown",
    body: "GROUP BY & HAVING, multi-table joins, and window functions are scored separately so you know what to review.",
  },
  {
    icon: BookOpen,
    title: "Follow the review plan",
    body: "Every missed prompt links to a free lesson in SQL Foundations (Unit 1), so the next step is concrete.",
  },
  {
    icon: ShieldCheck,
    title: "Nothing leaves this browser",
    body: "No account, no signup. Your answers, score, and report are saved locally on this device.",
  },
];

/**
 * Free three-question SQL interview readiness check: intro, three graded
 * prompts on real datasets, and a report with weak areas, review lessons,
 * next-step CTA, and email capture.
 */
export function SamplerCheck({ prompts }: { prompts: CheckPrompt[] }) {
  const storedAttempts = useSyncExternalStore(
    subscribeSamplerAttempts,
    getSamplerAttemptsSnapshot,
    getSamplerAttemptsServerSnapshot,
  );
  const [phase, setPhase] = useState<Phase>("intro");
  const [activeRun, setActiveRun] = useState<ActiveRun | null>(null);
  const [reportAttempt, setReportAttempt] = useState<SamplerAttempt | null>(null);

  const storedCount = storedAttempts?.length ?? 0;
  const latestStored =
    storedAttempts && storedAttempts.length > 0
      ? storedAttempts[storedAttempts.length - 1]
      : null;
  // Until the learner starts a fresh attempt, returning visitors see their
  // latest saved report (hydration happens through useSyncExternalStore).
  const report = phase === "report" ? reportAttempt : phase === "intro" ? latestStored : null;
  const run = phase === "active" ? activeRun : null;
  const currentPrompt = run
    ? prompts[Math.min(run.promptIndex, prompts.length - 1)]
    : null;

  const startAttempt = () => {
    const now = new Date();
    trackFunnelEvent("sampler_start", {
      promptCount: prompts.length,
      attempt: storedCount + 1,
    });
    setActiveRun({
      id: createSamplerAttemptId(now),
      startedAt: now.toISOString(),
      promptIndex: 0,
      answers: [],
    });
    setReportAttempt(null);
    setPhase("active");
  };

  const handleResolve = (answer: SamplerAnswer) => {
    if (!activeRun) return;
    const answers = [...activeRun.answers, answer];
    const nextIndex = activeRun.promptIndex + 1;

    if (nextIndex >= prompts.length) {
      const completedAt = new Date().toISOString();
      const attempt = buildSamplerAttempt({
        id: activeRun.id,
        startedAt: activeRun.startedAt,
        completedAt,
        answers,
        prompts,
      });
      persistSamplerAttempt(attempt);
      const missed = weakAreas(skillBreakdown(attempt.answers, prompts));
      trackFunnelEvent("sampler_complete", {
        score: attempt.score,
        total: attempt.total,
        weakAreas: missed.length > 0 ? missed.join(" | ") : "none",
        durationMs: Math.max(
          0,
          new Date(completedAt).getTime() - new Date(activeRun.startedAt).getTime(),
        ),
        attempt: storedCount + 1,
      });
      setActiveRun(null);
      setReportAttempt(attempt);
      setPhase("report");
      return;
    }

    setActiveRun({ ...activeRun, promptIndex: nextIndex, answers });
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      <header className="mb-6">
        <p
          className={cn(
            EYEBROW,
            "inline-flex items-center gap-2 rounded-full border border-forest-900/10 bg-cream-50/90 px-3.5 py-1.5 text-forest-800 shadow-card",
          )}
        >
          <Sparkles className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
          Free readiness check · {prompts.length} prompts · about 15 minutes
        </p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-semibold leading-[1.05] tracking-[-0.02em] text-forest-950 sm:text-4xl">
              SQL interview readiness check
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-800/85 sm:text-[15px]">
              Three realistic analyst SQL prompts. Real tables, real grading, instant skill
              breakdown. No account, no signup — everything runs in your browser.
            </p>
          </div>
          {run ? (
            <ol
              className="flex items-center gap-1.5"
              aria-label={`Check progress: prompt ${run.promptIndex + 1} of ${prompts.length}`}
            >
              {prompts.map((prompt, index) => {
                const done = index < run.promptIndex;
                const current = index === run.promptIndex;
                return (
                  <li
                    key={prompt.id}
                    aria-current={current ? "step" : undefined}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full border text-xs font-extrabold tabular-nums",
                      done
                        ? "border-lime-500 bg-lime-400 text-forest-950"
                        : current
                          ? "border-forest-900 bg-forest-900 text-lime-400"
                          : "border-forest-900/15 bg-cream-50 text-forest-700/70",
                    )}
                  >
                    {done ? (
                      <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    ) : (
                      index + 1
                    )}
                  </li>
                );
              })}
            </ol>
          ) : null}
        </div>
      </header>

      {run && currentPrompt ? (
        <SamplerPrompt
          key={`${run.id}:${currentPrompt.id}`}
          prompt={currentPrompt}
          index={run.promptIndex}
          total={prompts.length}
          onResolve={handleResolve}
        />
      ) : report ? (
        <SamplerReport
          attempt={report}
          prompts={prompts}
          totalAttempts={Math.max(storedCount, 1)}
          onRetake={startAttempt}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
          <section className={cn(CARD, "p-5 sm:p-6")} aria-labelledby="sampler-prompts-heading">
            <p className={EYEBROW}>What you&apos;ll solve</p>
            <h2
              id="sampler-prompts-heading"
              className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950"
            >
              Three original interview-style prompts
            </h2>
            <ol className="mt-4 space-y-3">
              {prompts.map((prompt, index) => (
                <li
                  key={prompt.id}
                  className="flex items-start gap-3 rounded-2xl border border-forest-900/10 bg-white/75 px-4 py-3.5"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-900 font-mono text-xs font-bold text-lime-400">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold leading-snug text-forest-950">
                      {prompt.title}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-forest-700/90">
                      <span className="rounded-full bg-cream-100 px-2 py-0.5 text-forest-800">
                        {prompt.skillLabel}
                      </span>
                      <span>{prompt.datasetLabel}</span>
                      <span aria-hidden="true" className="text-forest-700/50">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {prompt.minutes} min · {prompt.difficulty}
                      </span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-5 rounded-2xl border border-forest-900/10 bg-cream-100/60 px-4 py-3.5">
              <p className="text-sm font-bold text-forest-950">How grading works</p>
              <p className="mt-1 text-sm leading-relaxed text-forest-800/85">
                Your SQL runs on a fresh copy of the dataset and is compared with the expected
                result — column names, row order, and values all count when the prompt specifies
                them. Hints are free. Revealing an answer counts as a miss so your score stays
                honest.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={startAttempt}
                className={cn(BTN_PRIMARY, "min-h-12 px-6")}
              >
                Start the check
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link href="/start" className={cn(BTN_GHOST, "min-h-12")}>
                What&apos;s free vs Pro
              </Link>
            </div>
          </section>

          <section className={cn(CARD, "p-5 sm:p-6")} aria-labelledby="sampler-how-heading">
            <p className={EYEBROW}>What you get</p>
            <h2
              id="sampler-how-heading"
              className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950"
            >
              A baseline you can act on
            </h2>
            <ul className="mt-4 space-y-4">
              {INTRO_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-forest-900 text-lime-400">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-forest-950">{item.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-forest-800/85">
                        {item.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-5 border-t border-forest-900/10 pt-3 text-xs font-semibold leading-relaxed text-forest-700/85">
              {storedCount > 0
                ? `You have ${storedCount} saved ${storedCount === 1 ? "attempt" : "attempts"} in this browser.`
                : "Your score, breakdown, and saved attempts stay in this browser — no account needed."}
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
