"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Clock,
  Compass,
  ListChecks,
  Play,
  SquareCheck,
  Trophy,
} from "lucide-react";
import type { OutlineUnit } from "@/lib/content/types";
import type { UnitProgress } from "@/lib/progress";
import { getNextInUnit } from "@/lib/next-step";
import { cn } from "@/lib/cn";
import {
  accentFor,
  BTN_GHOST,
  BTN_PRIMARY,
  CARD,
  CHIP,
  CHIP_DONE,
  EYEBROW,
} from "@/lib/theme";
import { ProgressBar } from "./progress-bar";
import { useProgress } from "./progress-provider";
import { UnitIconView } from "./unit-icon";

type NextUnit = { slug: string; number: number; title: string };

type UnitViewProps = {
  unit: OutlineUnit;
  totalUnits: number;
  nextUnit: NextUnit | null;
};

export function UnitView({ unit, totalUnits, nextUnit }: UnitViewProps) {
  const { snapshot } = useProgress();
  const theme = accentFor(unit.accent);

  const lessonIds = new Set(unit.lessons.map((lesson) => lesson.id));
  const total = snapshot?.units[unit.id]?.total ?? unit.lessons.length + 1 + (unit.quiz ? 1 : 0);
  const progress: UnitProgress = snapshot?.units[unit.id] ?? {
    completed: 0,
    total,
    percent: 0,
    lessonsDone: [],
    projectDone: false,
    quizPassed: false,
  };

  const lessonsDoneCount = unit.lessons.filter((lesson) =>
    progress.lessonsDone.includes(lesson.id),
  ).length;
  const projectDoneCount = snapshot?.projects[unit.project.id]?.length ?? 0;
  const projectCompleted = Math.min(projectDoneCount, unit.project.taskCount);
  const projectDone = progress.projectDone;
  const quizBest = unit.quiz ? snapshot?.quizzes[unit.quiz.id] : undefined;
  const unitComplete = progress.total > 0 && progress.completed >= progress.total;

  const nextInUnit = getNextInUnit(unit, snapshot);
  const cta = unitComplete
    ? nextUnit
      ? { href: `/units/${nextUnit.slug}`, label: `Continue to Unit ${nextUnit.number}` }
      : { href: "/certificate", label: "View your certificate" }
    : nextInUnit;

  const finalLessonNumber = unit.lessons[unit.lessons.length - 1]?.number;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-xs font-extrabold uppercase tracking-[0.14em] text-forest-700/80">
        <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-full transition hover:text-forest-950">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Your path
        </Link>
        <span className="mx-2 text-forest-700/40">/</span>
        <span className="text-forest-950">Unit {unit.number}</span>
      </nav>

      {/* Hero */}
      <header className={cn(CARD, "relative mt-4 overflow-hidden p-6 sm:p-8")}>
        <div
          className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full opacity-70 blur-3xl"
          style={{ backgroundColor: theme.soft }}
          aria-hidden="true"
        />
        <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1fr)_270px] lg:items-end">
          <div>
            <div className="flex items-center gap-3">
              <span
                className="flex h-14 w-14 items-center justify-center rounded-2xl border shadow-card"
                style={{ backgroundColor: theme.soft, color: theme.strong, borderColor: theme.border }}
              >
                <UnitIconView icon={unit.icon} className="h-6 w-6" />
              </span>
              <div>
                <p className={EYEBROW} style={{ color: theme.strong }}>
                  Unit {unit.number} of {totalUnits}
                </p>
                <p className="mt-0.5 text-xs font-bold text-forest-800/75">
                  {unit.lessons.length} lessons · 1 {unit.project.isCapstone ? "capstone" : "project"}
                  {unit.quiz ? " · 1 quiz" : ""}
                </p>
              </div>
            </div>
            <h1 className="mt-5 max-w-2xl font-display text-3xl font-semibold leading-[1.06] tracking-tight text-forest-950 sm:text-[2.75rem]">
              {unit.title}
            </h1>
            <p className="mt-3 max-w-2xl text-[15px] font-semibold leading-relaxed" style={{ color: theme.strong }}>
              {unit.tagline}
            </p>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-forest-800/85">
              {unit.description}
            </p>
          </div>

          <div className="rounded-2xl border border-forest-900/10 bg-white/75 p-4 shadow-card">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/80">
                Unit progress
              </p>
              <p className="font-display text-2xl font-semibold leading-none text-forest-950">
                {progress.percent}%
              </p>
            </div>
            <ProgressBar
              value={progress.percent}
              barColor={theme.base}
              className="mt-2.5 h-2.5"
              label={`Unit ${unit.number} progress`}
            />
            <p className="mt-2 text-xs font-semibold text-forest-700/80">
              {progress.completed} of {progress.total} milestones complete
            </p>
            <Link href={cta.href} className={cn(BTN_PRIMARY, "mt-4 w-full px-4 py-2.5 text-xs")}>
              {cta.label}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Lessons */}
      <section className="mt-10" aria-labelledby="lessons-heading">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="lessons-heading" className="font-display text-2xl font-semibold tracking-tight text-forest-950">
            Lessons
          </h2>
          <p className="text-xs font-bold text-forest-700/75">
            {lessonsDoneCount} of {unit.lessons.length} complete
          </p>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          {unit.lessons.map((lesson) => {
            const done = progress.lessonsDone.includes(lesson.id);
            return (
              <Link
                key={lesson.id}
                href={`/lessons/${lesson.slug}`}
                className={cn(
                  CARD,
                  "group flex items-center gap-4 p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift sm:p-5",
                )}
              >
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border font-display text-base font-semibold"
                  style={{
                    backgroundColor: done ? "#d5f58a" : theme.soft,
                    color: done ? "#10291d" : theme.ink,
                    borderColor: done ? "#a6d442" : theme.border,
                  }}
                >
                  {done ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> : lesson.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-display text-lg font-semibold leading-snug text-forest-950 decoration-2 underline-offset-4 group-hover:underline">
                      {lesson.title}
                    </span>
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-forest-700/65">
                      {lesson.minutes} min · {lesson.stepCount} steps
                    </span>
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug text-forest-800/80">
                    {lesson.summary}
                  </span>
                </span>
                {done ? (
                  <span className={cn(CHIP_DONE, "hidden sm:inline-flex")}>
                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                    Done
                  </span>
                ) : (
                  <span className="hidden items-center gap-1 text-xs font-extrabold text-forest-800 sm:inline-flex">
                    Open
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                )}
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-forest-800 sm:hidden"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
        {lessonIds.size === 0 ? (
          <p className="mt-4 text-sm text-forest-800/75">This unit has no lessons.</p>
        ) : null}
      </section>

      {/* Project + quiz */}
      <section className="mt-10" aria-labelledby="apply-heading">
        <h2 id="apply-heading" className="font-display text-2xl font-semibold tracking-tight text-forest-950">
          Apply what you learned
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {/* Project card */}
          <Link
            href={`/projects/${unit.project.slug}`}
            className={cn(
              CARD,
              "group flex flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift sm:p-6",
              unit.project.isCapstone && "border-gold-400/70 bg-gradient-to-br from-cream-50 to-gold-300/25",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide",
                  unit.project.isCapstone
                    ? "border-gold-400/70 bg-gold-300/40 text-[#5c3c08]"
                    : "border-forest-900/10 bg-forest-100 text-forest-800",
                )}
              >
                {unit.project.isCapstone ? (
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {unit.project.isCapstone ? "Capstone project" : "Guided project"}
              </span>
              {projectDone ? (
                <span className={CHIP_DONE}>
                  <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  Complete
                </span>
              ) : null}
            </div>
            <h3 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-forest-950 decoration-2 underline-offset-4 group-hover:underline">
              {unit.project.title}
            </h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-forest-800/80">
              {unit.project.summary}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-forest-800/80">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {unit.project.minutes} min
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                {projectCompleted}/{unit.project.taskCount} tasks
              </span>
            </div>
            <ProgressBar
              value={
                unit.project.taskCount > 0
                  ? Math.round((projectCompleted / unit.project.taskCount) * 100)
                  : 0
              }
              barColor={unit.project.isCapstone ? "#e9bd5e" : theme.base}
              className="mt-2.5"
            />
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-forest-900">
              {projectDone ? "Review project" : projectCompleted > 0 ? "Continue project" : "Open project"}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>

          {/* Quiz card or next-unit card */}
          {unit.quiz ? (
            <div className={cn(CARD, "flex flex-col p-5 sm:p-6")}>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-forest-900/10 bg-violet-300/25 text-[11px] font-extrabold uppercase tracking-wide text-[#4b358f] px-3 py-1">
                  <SquareCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {unit.quiz.title.toLowerCase().includes("final") ? "Final exam" : "Unit quiz"}
                </span>
                {progress.quizPassed ? (
                  <span className={CHIP_DONE}>
                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                    Passed
                  </span>
                ) : null}
              </div>
              <h3 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-forest-950">
                {unit.quiz.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-forest-800/80">
                {unit.quiz.questionCount} questions · {unit.quiz.minutes} minutes. Score{" "}
                {unit.quiz.passPercent}% or higher to pass
                {unit.quiz.title.toLowerCase().includes("final")
                  ? " and unlock your certificate."
                  : " — retake it as often as you like."}
              </p>
              <div className="mt-4 rounded-2xl border border-forest-900/10 bg-white/70 px-4 py-3">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/75">
                  Your best attempt
                </p>
                {quizBest ? (
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-forest-950">
                    <span className="font-display text-xl font-semibold leading-none">
                      {quizBest.bestScore}/{quizBest.total}
                    </span>
                    <span className="text-forest-700">({quizBest.percent}%)</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide",
                        quizBest.passed
                          ? "bg-lime-300 text-forest-950"
                          : "bg-coral-300/50 text-[#7a2c17]",
                      )}
                    >
                      {quizBest.passed ? "Passed" : "Keep trying"}
                    </span>
                    <span className="text-xs font-semibold text-forest-700/75">
                      {quizBest.attempts} {quizBest.attempts === 1 ? "attempt" : "attempts"}
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 text-sm font-semibold text-forest-800/75">Not attempted yet.</p>
                )}
              </div>
              <Link
                href={`/quizzes/${unit.quiz.slug}`}
                className={cn(BTN_GHOST, "mt-4 self-start px-4 py-2.5 text-xs")}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {quizBest ? (quizBest.passed ? "Review quiz" : "Retake quiz") : "Start quiz"}
              </Link>
            </div>
          ) : (
            <div className={cn(CARD, "flex flex-col justify-between p-5 sm:p-6")}>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-forest-900/10 bg-forest-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-forest-800">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  Keep going
                </span>
                <h3 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-forest-950">
                  No quiz in this unit
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-forest-800/80">
                  {finalLessonNumber
                    ? `Lesson ${finalLessonNumber} and the project are the milestones here. `
                    : "The project is the milestone here. "}
                  When you finish, continue to the next unit — or bring your own questions to the
                  playground.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {nextUnit ? (
                  <Link href={`/units/${nextUnit.slug}`} className={cn(BTN_PRIMARY, "px-4 py-2.5 text-xs")}>
                    Unit {nextUnit.number}: {nextUnit.title}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
                <Link href="/playground" className={cn(BTN_GHOST, "px-4 py-2.5 text-xs")}>
                  Open playground
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className={CHIP}>Unit {unit.number} · {unit.title}</span>
        {nextUnit ? (
          <Link href={`/units/${nextUnit.slug}`} className="inline-flex min-h-11 items-center gap-1.5 font-extrabold text-forest-900 hover:underline sm:min-h-0">
            Next unit: {nextUnit.title}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <Link href="/certificate" className="inline-flex min-h-11 items-center gap-1.5 font-extrabold text-forest-900 hover:underline sm:min-h-0">
            Finish at your certificate
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
