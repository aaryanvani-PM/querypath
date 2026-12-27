"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Code2,
  Compass,
  Download,
  ListChecks,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import type { CourseOutline, OutlineUnit } from "@/lib/content/types";
import { getNextStep } from "@/lib/next-step";
import { cn } from "@/lib/cn";
import {
  accentFor,
  BTN_GHOST,
  BTN_LIME,
  BTN_PRIMARY,
  CARD,
  CHIP,
  CHIP_DONE,
  EYEBROW,
} from "@/lib/theme";
import { ProgressBar } from "./progress-bar";
import { useProgress } from "./progress-provider";
import { ExportProgressButton } from "./export-progress-button";
import { ImportProgressButton } from "./import-progress-button";
import { UnitIconView } from "./unit-icon";
import { WeakAreaReview } from "./weak-area-review";
import { IS_STATIC_MODE } from "@/lib/site";

type StudyTrack = "all" | "foundations" | "data-analyst" | "product-analyst" | "pm-strategy";

const STUDY_TRACKS: { id: StudyTrack; label: string; unitNumbers: number[]; hint: string }[] = [
  { id: "all", label: "All 9 units", unitNumbers: [1, 2, 3, 4, 5, 6, 7, 8, 9], hint: "Full mastery path from SELECT to capstone." },
  { id: "foundations", label: "SQL Foundations", unitNumbers: [1, 2, 3, 4], hint: "Schema basics, filtering, GROUP BY, and JOINs." },
  { id: "data-analyst", label: "Data Analyst", unitNumbers: [2, 3, 4, 6, 7, 8], hint: "Real reporting, local SQLite audits, CTEs, and windows." },
  { id: "product-analyst", label: "Product Analyst", unitNumbers: [3, 4, 5, 7, 8, 9], hint: "Funnels, cohorts, retention, A/B tests, and AI query review." },
  { id: "pm-strategy", label: "PM / Strategy", unitNumbers: [2, 3, 5, 7, 9], hint: "Read metrics fast, catch bad AI SQL, and ship experiment calls." },
];

const FIRST_LESSON_FALLBACK = { href: "/units/getting-started-with-sql", label: "Start the path", title: "Unit 1 · Getting Started with SQL" };

export function HomeDashboard({ outline }: { outline: CourseOutline }) {
  const { snapshot, loading, refresh, resetProgress } = useProgress();
  const { totals } = outline;
  const [activeTrack, setActiveTrack] = useState<StudyTrack>("all");
  const currentTrack = STUDY_TRACKS.find((t) => t.id === activeTrack) ?? STUDY_TRACKS[0];
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const resetTriggerRef = useRef<HTMLButtonElement | null>(null);
  const confirmResetRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (confirmingReset) confirmResetRef.current?.focus();
  }, [confirmingReset]);

  const cancelReset = () => {
    if (resetting) return;
    setConfirmingReset(false);
    setResetError(null);
    window.requestAnimationFrame(() => resetTriggerRef.current?.focus());
  };

  const handleReset = async () => {
    setResetting(true);
    setResetError(null);
    const result = await resetProgress();
    setResetting(false);
    if (result.error) {
      setResetError(result.error);
      return;
    }
    setConfirmingReset(false);
  };

  const lessonsDone = snapshot?.completedLessonIds.length ?? 0;
  const projectsDone = snapshot?.completedProjectIds.length ?? 0;
  const quizzesPassed = snapshot?.passedQuizIds.length ?? 0;
  const overallPercent = snapshot?.overall.percent ?? 0;
  const started = lessonsDone + projectsDone + quizzesPassed > 0;

  const next = getNextStep(outline, snapshot);
  const nextHref = !snapshot && !loading ? FIRST_LESSON_FALLBACK.href : next.href;
  const nextLabel = next.kind === "certificate" ? "View your certificate" : started ? "Continue learning" : "Start the path";
  const nextDetail =
    next.kind === "certificate"
      ? "Every lesson, project, and quiz is complete."
      : `${next.label}: ${next.title}`;

  const milestonesTotal = snapshot?.overall.total ?? 0;
  const milestonesDone = snapshot?.overall.completed ?? 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="grid gap-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:items-center">
        <div>
          <p
            className={cn(
              EYEBROW,
              "inline-flex items-center gap-2 rounded-full border border-forest-900/10 bg-cream-50/85 px-3.5 py-1.5 text-forest-800 shadow-card",
            )}
          >
            <Sparkles className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Your personal SQL learning path
          </p>
          <h1 className="mt-5 font-display text-[2.7rem] font-semibold leading-[1.02] tracking-[-0.02em] text-forest-950 sm:text-6xl">
            Learn SQL by querying{" "}
            <span className="underline decoration-lime-400 decoration-[0.16em] underline-offset-[0.12em]">
              real data
            </span>
            .
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-forest-800/85 sm:text-[17px]">
            {totals.units} units, {totals.lessons} lessons, {totals.guidedProjects} guided projects, and a
            capstone — modeled on the classic{" "}
            <em className="font-semibold not-italic text-forest-900">analyst SQL journey</em> and
            written from scratch. Write real queries, get instant feedback, and build a
            portfolio-grade analysis on Harbor Goods data.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href={nextHref} className={BTN_PRIMARY}>
              {nextLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/playground" className={BTN_GHOST}>
              <Code2 className="h-4 w-4" aria-hidden="true" />
              Open playground
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-forest-800">
            <Link
              href="/interview/check"
              className="inline-flex min-h-11 items-center gap-1.5 underline decoration-forest-900/25 underline-offset-4 hover:text-forest-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
            >
              <Sparkles className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
              Take the free 3-question SQL check
            </Link>
            <Link
              href="/start"
              className="inline-flex min-h-11 items-center gap-1.5 underline decoration-forest-900/25 underline-offset-4 hover:text-forest-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
            >
              What&apos;s free vs Interview Pro
            </Link>
          </div>
          <p className="mt-1 text-xs font-semibold text-forest-700/80">
            {loading ? "Loading your progress…" : `Next up — ${nextDetail}`}
          </p>

          <dl className="mt-8 grid max-w-lg grid-cols-3 gap-3">
            <div className="rounded-2xl border border-forest-900/10 bg-cream-50/75 px-4 py-3">
              <dt className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/75">
                Lessons
              </dt>
              <dd className="mt-0.5 font-display text-2xl font-semibold text-forest-950">
                {totals.lessons}
              </dd>
            </div>
            <div className="rounded-2xl border border-forest-900/10 bg-cream-50/75 px-4 py-3">
              <dt className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/75">
                Projects
              </dt>
              <dd className="mt-0.5 font-display text-2xl font-semibold text-forest-950">
                {totals.projects}
              </dd>
            </div>
            <div className="rounded-2xl border border-forest-900/10 bg-cream-50/75 px-4 py-3">
              <dt className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/75">
                Quizzes
              </dt>
              <dd className="mt-0.5 font-display text-2xl font-semibold text-forest-950">
                {totals.quizzes}
              </dd>
            </div>
          </dl>
        </div>

        {/* Progress card */}
        <div className={cn(CARD, "relative overflow-hidden p-6 sm:p-7")}>
          <div
            className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-lime-300/45 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={EYEBROW}>Your progress</p>
                <p className="mt-1 font-display text-[2.75rem] font-semibold leading-none tracking-tight text-forest-950">
                  {overallPercent}
                  <span className="ml-0.5 text-xl text-forest-700">%</span>
                </p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest-900 text-lime-400 shadow-card">
                <Target className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <ProgressBar
              value={overallPercent}
              barColor="#a6d442"
              className="mt-4 h-2.5"
              label="Overall course progress"
            />
            <p className="mt-2 text-xs font-semibold text-forest-700/80">
              {milestonesTotal > 0
                ? `${milestonesDone} of ${milestonesTotal} milestones complete`
                : "Track lessons, projects, and quizzes as you go."}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <ProgressStat
                icon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
                label="Lessons"
                value={`${lessonsDone}/${totals.lessons}`}
              />
              <ProgressStat
                icon={<ListChecks className="h-4 w-4" aria-hidden="true" />}
                label="Projects"
                value={`${projectsDone}/${totals.projects}`}
              />
              <ProgressStat
                icon={<Award className="h-4 w-4" aria-hidden="true" />}
                label="Quizzes"
                value={`${quizzesPassed}/${totals.quizzes}`}
              />
            </div>

            <div className="mt-5 rounded-2xl border border-forest-900/10 bg-white/70 p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/75">
                {next.kind === "certificate" ? "All done" : "Next up"}
              </p>
              <p className="mt-1 font-display text-lg font-semibold leading-snug text-forest-950">
                {next.kind === "certificate" ? "Claim your certificate of completion." : next.title}
              </p>
              {next.kind !== "certificate" ? (
                <p className="mt-0.5 text-xs font-bold text-forest-700/80">
                  {next.label} · Unit {next.unitNumber} — {next.unitTitle}
                </p>
              ) : null}
              <Link
                href={nextHref}
                className={cn(BTN_LIME, "mt-3 w-full px-4 py-2.5 text-xs")}
              >
                {nextLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Weak-area review queue (renders only when items are queued) */}
      <WeakAreaReview />

      {/* Path */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={EYEBROW}>The full path</p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">
              {totals.units} units, one capstone
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-forest-800/75">
            Short readings pair with graded SQL exercises, then every unit applies the concepts to
            real data. Quizzes check what stuck along the way.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filter units by role track">
          {STUDY_TRACKS.map((track) => {
            const selected = activeTrack === track.id;
            return (
              <button
                key={track.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveTrack(track.id)}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700",
                  selected
                    ? "border-forest-900 bg-forest-900 text-lime-300 shadow-card"
                    : "border-forest-900/15 bg-white/80 text-forest-800 hover:border-forest-900/35",
                )}
              >
                {track.label}
              </button>
            );
          })}
          <span className="ml-1 text-xs font-semibold text-forest-700/85">
            {currentTrack.hint}
          </span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {outline.units.map((unit) => {
            const inTrack = currentTrack.unitNumbers.includes(unit.number);
            return (
              <div
                key={unit.id}
                className={cn(
                  "transition-opacity duration-200",
                  !inTrack && "opacity-40 hover:opacity-90",
                )}
                data-in-track={inTrack ? "true" : "false"}
              >
                <UnitCard unit={unit} progress={snapshot?.units[unit.id]} />
              </div>
            );
          })}
        </div>
      </section>

      {/* Certificate callout */}
      <section className={cn(CARD, "mt-10 flex flex-col items-start justify-between gap-5 bg-forest-950 p-6 text-cream-50 sm:flex-row sm:items-center sm:p-8")}>
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold-400/20 text-gold-300">
            <Award className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-lime-300/90">
              Printable certificate
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">
              Finish the path, earn the proof.
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-cream-100/75">
              Complete all {totals.lessons} lessons, {totals.projects} projects, and {totals.quizzes}{" "}
              quizzes — then print or save your certificate as a PDF.
            </p>
          </div>
        </div>
        <Link
          href="/certificate"
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-lime-400 px-5 py-3 text-sm font-bold text-forest-950 shadow-card transition hover:bg-lime-300"
        >
          View certificate
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>

      {/* Local data */}
      <section
        className="mt-6 flex flex-col gap-3 rounded-3xl border border-forest-900/10 bg-white/55 px-5 py-4 text-xs sm:flex-row sm:items-center sm:justify-between"
        aria-label="Local progress data"
      >
        <p className="max-w-xl font-semibold leading-relaxed text-forest-800/80">
          {IS_STATIC_MODE
            ? "Your progress and notes are saved in this browser on this device. Nothing leaves your machine."
            : "Your progress and notes are saved to a SQLite file on this computer. Nothing leaves your machine."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <ExportProgressButton className={cn(BTN_GHOST, "px-3.5 py-2 text-[11px]")}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON
          </ExportProgressButton>
          <ImportProgressButton onImported={async () => { await refresh(); }} />
          {confirmingReset ? (
            <div
              role="alertdialog"
              aria-labelledby="reset-confirm-text"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  cancelReset();
                }
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <span id="reset-confirm-text" className="font-bold text-forest-950">
                Clear all progress?
              </span>
              <button
                ref={confirmResetRef}
                type="button"
                onClick={handleReset}
                disabled={resetting}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#9f2d20] px-3.5 py-2 text-[11px] font-bold text-white transition hover:bg-[#842418] disabled:opacity-60"
              >
                {resetting ? "Resetting…" : "Yes, reset"}
              </button>
              <button
                type="button"
                onClick={cancelReset}
                disabled={resetting}
                className={cn(BTN_GHOST, "min-h-9 px-3.5 py-2 text-[11px]")}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              ref={resetTriggerRef}
              type="button"
              onClick={() => {
                setConfirmingReset(true);
                setResetError(null);
              }}
              className={cn(BTN_GHOST, "px-3.5 py-2 text-[11px]")}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset progress
            </button>
          )}
        </div>
        {resetError ? (
          <p role="alert" className="w-full font-bold text-[#9f2d20] sm:order-last">
            {resetError}
          </p>
        ) : null}
      </section>
    </div>
  );
}

function ProgressStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-forest-900/10 bg-cream-50/80 px-3 py-2.5">
      <span className="flex items-center gap-1.5 text-forest-700/80">
        {icon}
        <span className="text-[10px] font-extrabold uppercase tracking-[0.12em]">{label}</span>
      </span>
      <p className="mt-1 font-display text-lg font-semibold leading-none text-forest-950 tabular-nums">
        {value}
      </p>
    </div>
  );
}

function UnitCard({
  unit,
  progress,
}: {
  unit: OutlineUnit;
  progress?: { completed: number; total: number; percent: number };
}) {
  const theme = accentFor(unit.accent);
  const completed = progress?.completed ?? 0;
  const total = progress?.total ?? unit.lessons.length + 1 + (unit.quiz ? 1 : 0);
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const isDone = total > 0 && completed >= total;
  const isStarted = completed > 0 && !isDone;

  const parts = [
    `${unit.lessons.length} lessons`,
    unit.project.isCapstone ? "Capstone" : "Project",
    unit.quiz ? "Quiz" : null,
  ].filter(Boolean);

  return (
    <Link
      href={`/units/${unit.slug}`}
      className={cn(
        CARD,
        "group flex h-full flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl border"
            style={{ backgroundColor: theme.soft, color: theme.strong, borderColor: theme.border }}
          >
            <UnitIconView icon={unit.icon} className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-forest-700/75">
              Unit {unit.number}
            </p>
            <p className="mt-0.5 text-xs font-bold text-forest-800/80">{parts.join(" · ")}</p>
          </div>
        </div>
        {isDone ? (
          <span className={CHIP_DONE}>Done</span>
        ) : isStarted ? (
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-extrabold"
            style={{ backgroundColor: theme.soft, color: theme.ink }}
          >
            {completed}/{total}
          </span>
        ) : (
          <span className={cn(CHIP, "text-forest-800/80")}>Not started</span>
        )}
      </div>

      <h3 className="mt-4 font-display text-[1.35rem] font-semibold leading-tight tracking-tight text-forest-950 decoration-2 underline-offset-4 group-hover:underline">
        {unit.title}
      </h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-forest-800/80">{unit.tagline}</p>

      <div className="mt-4">
        <div className="flex items-center justify-between text-[11px] font-bold text-forest-700/80">
          <span>
            {isDone
              ? "Unit complete"
              : unit.project.isCapstone
                ? "Capstone + final exam"
                : "Progress"}
          </span>
          <span className="tabular-nums">{percent}%</span>
        </div>
        <ProgressBar value={percent} barColor={theme.base} className="mt-1.5" />
      </div>

      <div className="mt-4 flex items-center justify-between text-xs font-extrabold text-forest-800">
        <span className="inline-flex items-center gap-1.5">
          {unit.project.isCapstone ? (
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {unit.project.isCapstone ? "Capstone unit" : `Project: ${unit.project.title}`}
        </span>
        <ArrowRight
          className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}
