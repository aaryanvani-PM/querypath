"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  Clock,
  Code2,
  Compass,
  Headphones,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  Trophy,
  X,
} from "lucide-react";
import { readinessCheck } from "@/content/interview/readiness-check";
import { getStoryForProject } from "@/content/stories";
import type { CourseOutline } from "@/lib/content/types";
import { cn } from "@/lib/cn";
import {
  BTN_GHOST,
  BTN_LIME,
  BTN_PRIMARY,
  CARD,
  CHIP,
  EYEBROW,
} from "@/lib/theme";
import { useTrackOnce } from "@/lib/validation/use-track-once";
import { trackFunnelEvent } from "@/lib/validation/store";
import {
  PRICING,
  formatUsd,
  perMonthLabel,
  type BillingPeriod,
} from "@/lib/validation/pricing";
import { BillingToggle } from "./billing-toggle";
import { StoryTeaser } from "./story-teaser";
import { WaitlistForm } from "./waitlist-form";

const FAQS: Array<{ question: string; answer: string }> = [
  {
    question: "What exactly is free?",
    answer:
      "All of Unit 1 (SQL Foundations): three lessons, the Readwell Bookstore guided project, and the Unit 1 quiz — every step. No account and no card. The free three-question SQL interview check is public too.",
  },
  {
    question: "Does SQLite teach what I need for PostgreSQL, BigQuery, or Snowflake interviews?",
    answer:
      "Yes. Core analyst SQL — CTEs, GROUP BY/HAVING, joins, CASE, window functions, funnels, and cohorts — transfers directly. Every story task includes a Postgres dialect tip and the workbench has a built-in SQLite ↔ Postgres ↔ BigQuery/Snowflake cheat sheet.",
  },
  {
    question: "Why not just ask ChatGPT or Claude to write SQL?",
    answer:
      "AI writes fast SQL that often runs without errors while silently breaking the business logic — fan-out joins, wrong grain, missing WHERE clauses, or Simpson's Paradox. Unit 5 (AI Query Review) trains you to audit and catch those exact mistakes.",
  },
  {
    question: "What will Interview Pro and the Season 1 Story Pass include?",
    answer:
      "Planned: Units 2–9 (24 lessons), seven guided projects plus the Harbor Goods capstone, five more unit quizzes and the final exam, the completion certificate, and voiced interactive story worlds across all 9 projects. Interview Pro also adds Interview Sprints with timed mock sets.",
  },
  {
    question: "How much will it cost?",
    answer:
      "That's what this page is testing. Our working hypothesis is $14.99/month or $99/year (founding $79/year for the first 50 members), alongside a one-time Season 1 Story Pass hypothesis ($49–$59). Prices are not final and nothing is charged in this preview.",
  },
  {
    question: "Do I need an account or anything to install?",
    answer:
      "No. QueryPath runs entirely in your browser using a WebAssembly build of SQLite. Progress, drafts, and readiness-check results are saved locally on this device, with JSON export and import built in.",
  },
];

const OLD_WAY = [
  "60-hour dry video lectures memorizing syntax on fake foo/bar tables",
  "Blank LeetCode editors that give 'Wrong Answer' with zero context",
  "Copy-pasting AI SQL without noticing fan-out joins or grain bugs",
  "Finishing a course still unable to explain assumptions in an interview",
];

const QUERYPATH_WAY = [
  "9 voiced, interactive manga story worlds — every dataset has a cast & stakes",
  "Live SQLite data boards, Ask First clarifying questions, and Postgres tips",
  "Instant deterministic grading with row-diff hints and Query Lens explanations",
  "Real PA/DA/PM interview SQL: rolling averages, medians, date spines, streaks, A/B lifts",
];

const ROLE_CARDS = [
  {
    title: "Data Analyst",
    units: "Units 2–4, 6–8",
    outcome: "Audit messy schemas, reconcile multi-table revenue, and nail window functions without join fan-out.",
    highlight: "SQLite audit + MoM momentum + Top-N",
  },
  {
    title: "Product Analyst",
    units: "Units 3–5, 7–9",
    outcome: "Build funnels, subscriber vs. revenue cohorts, streak analyses, and spot Simpson's Paradox before launch.",
    highlight: "Funnels + cohorts + device-split A/B",
  },
  {
    title: "PM & Strategy",
    units: "Units 2–3, 5, 7, 9",
    outcome: "Self-serve trustworthy metrics, question confident AI SQL drafts, and defend channel ROI with profit pools.",
    highlight: "Ask First judgment + AI Query Review",
  },
];

export function ValidationLanding({ outline }: { outline: CourseOutline }) {
  useTrackOnce("landing_view");
  const [billing, setBilling] = useState<BillingPeriod>("monthly");

  const freeUnit = outline.units[0];
  const proUnits = outline.units.slice(1);
  const freeLessons = freeUnit?.lessons ?? [];
  const freeSteps = freeLessons.reduce((sum, lesson) => sum + lesson.stepCount, 0);
  const proLessons = proUnits.reduce((sum, unit) => sum + unit.lessons.length, 0);
  const proGuided = proUnits.filter((unit) => !unit.project.isCapstone).length;
  const proCapstones = proUnits.length - proGuided;
  const proQuizzes = proUnits.filter((unit) => unit.quiz).length;
  const capstoneTitle =
    proUnits.find((unit) => unit.project.isCapstone)?.project.title ?? "Harbor Goods capstone";

  const focusWaitlist = () => {
    const input = document.getElementById("landing-waitlist-email");
    if (input instanceof HTMLInputElement) {
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
    }
  };

  const handleCheckCta = (location: string) => {
    trackFunnelEvent("start_cta_click", { location, target: "interview-check" });
  };

  const handleFoundingCta = () => {
    trackFunnelEvent("founding_cta_click", { location: "landing-pricing", billing });
    focusWaitlist();
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      {/* 1. Speed & outcome hero */}
      <section className="grid gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center">
        <div>
          <p
            className={cn(
              EYEBROW,
              "inline-flex items-center gap-2 rounded-full border border-forest-900/10 bg-cream-50/90 px-3.5 py-1.5 text-forest-800 shadow-card",
            )}
          >
            <Headphones className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Voiced story-driven SQL · public validation
          </p>
          <h1 className="mt-5 font-display text-[2.55rem] font-semibold leading-[1.03] tracking-[-0.02em] text-forest-950 sm:text-6xl">
            Learn SQL for analysts,{" "}
            <span className="underline decoration-lime-400 decoration-[0.16em] underline-offset-[0.12em]">
              through stories you actually solve.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-forest-800/90 sm:text-[17px]">
            Skip dry syntax lectures. Step into{" "}
            <strong className="font-bold text-forest-950">9 voiced, interactive case studies</strong>{" "}
            with live SQLite data boards, stakeholder clarifying questions, and instant row-diff
            grading — all in your browser. Start free with Unit 1 ({freeSteps} steps).
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/interview/check"
              onClick={() => handleCheckCta("hero")}
              className={cn(BTN_PRIMARY, "min-h-12")}
            >
              Take the free 3-question SQL check
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/units/getting-started-with-sql"
              onClick={() => trackFunnelEvent("start_cta_click", { location: "hero-unit-1" })}
              className={cn(BTN_GHOST, "min-h-12")}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Start Unit 1 free
            </Link>
          </div>

          <ul className="mt-7 grid gap-2.5 text-sm text-forest-800 sm:grid-cols-2">
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              No account. Runs locally in WASM SQLite.
            </li>
            <li className="flex items-start gap-2">
              <Headphones className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              9 unique story worlds with neural voices
            </li>
            <li className="flex items-start gap-2">
              <Target className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              Instant row-diff grader + Postgres tips
            </li>
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              104 graded SQL exercises + 9 projects
            </li>
          </ul>
        </div>

        {/* Free sampler card */}
        <aside className={cn(CARD, "relative overflow-hidden p-6 sm:p-7")}>
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-lime-300/45 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <p className={EYEBROW}>Free · no signup</p>
              <span className={cn(CHIP, "border-lime-500/50 bg-lime-200/70 text-forest-900")}>
                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                3 prompts
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-forest-950">
              SQL interview readiness check
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-forest-800/85">
              Write real SQL against real tables. Get a score, the skill behind each prompt, and
              the exact free lesson to review next.
            </p>
            <ol className="mt-4 space-y-2.5">
              {readinessCheck.map((prompt, index) => (
                <li
                  key={prompt.id}
                  className="flex items-start gap-3 rounded-2xl border border-forest-900/10 bg-white/75 px-3.5 py-3"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest-900 font-mono text-xs font-bold text-lime-400">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold leading-snug text-forest-950">
                      {prompt.skillLabel}
                    </span>
                    <span className="mt-0.5 block text-xs font-semibold leading-relaxed text-forest-700/85">
                      {prompt.datasetLabel} · {prompt.difficulty.toLowerCase()} · {prompt.minutes}{" "}
                      min
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <Link
              href="/interview/check"
              onClick={() => handleCheckCta("hero-card")}
              className={cn(BTN_LIME, "mt-5 min-h-12 w-full")}
            >
              Start the readiness check
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <p className="mt-2.5 text-center text-[11px] font-semibold text-forest-700/80">
              Your answers, score, and report stay in this browser.
            </p>
          </div>
        </aside>
      </section>

      {/* 2. Playable voiced manga proof */}
      <StoryTeaser />

      {/* 3. Enemy contrast: Old Way vs QueryPath */}
      <section className="mt-16" aria-labelledby="contrast-heading">
        <p className={EYEBROW}>Why learners switch</p>
        <h2
          id="contrast-heading"
          className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl"
        >
          Stop grinding syntax. Practice the job.
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className={cn(CARD, "border-coral-500/25 bg-coral-300/10 p-6")}>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#7d2c19]">
              The old way
            </p>
            <ul className="mt-4 space-y-3 text-sm text-forest-900">
              {OLD_WAY.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-coral-500/20 text-[#9f2d20]">
                    <X className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className={cn(CARD, "border-lime-500/45 bg-lime-200/20 p-6")}>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#1a6e56]">
              The QueryPath way
            </p>
            <ul className="mt-4 space-y-3 text-sm text-forest-950">
              {QUERYPATH_WAY.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-900 text-lime-300">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  <span className="font-semibold">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4. Role & outcome cards */}
      <section className="mt-16" aria-labelledby="roles-heading">
        <p className={EYEBROW}>Built for real loops</p>
        <h2
          id="roles-heading"
          className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl"
        >
          Pick the role you&apos;re preparing for.
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {ROLE_CARDS.map((role) => (
            <div key={role.title} className={cn(CARD, "flex flex-col p-6")}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-900 text-lime-300">
                  <Briefcase className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-forest-900/8 px-2.5 py-0.5 text-[10.5px] font-extrabold text-forest-800">
                  {role.units}
                </span>
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-forest-950">
                {role.title}
              </h3>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-forest-800/85">
                {role.outcome}
              </p>
              <p className="mt-4 border-t border-forest-900/10 pt-3 text-[11px] font-extrabold text-forest-700">
                {role.highlight}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Interactive 9-unit curriculum accordion */}
      <section className="mt-16" aria-labelledby="curriculum-heading">
        <p className={EYEBROW}>Inside the full course</p>
        <h2
          id="curriculum-heading"
          className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl"
        >
          9 units, 27 lessons, 9 voiced story cases.
        </h2>
        <div className="mt-6 space-y-2.5">
          {outline.units.map((unit) => {
            const story = getStoryForProject(unit.project.id);
            return (
              <details
                key={unit.id}
                open={unit.number === 1 || unit.number === 2}
                className="group rounded-2xl border border-forest-900/10 bg-cream-50/90 px-4 shadow-card open:bg-white/95"
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 [&::-webkit-details-marker]:hidden">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest-900 font-mono text-xs font-bold text-lime-300">
                      {unit.number}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-forest-950">
                        {unit.title}
                        {unit.number === 1 ? (
                          <span className="ml-2 rounded-full bg-lime-400 px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-forest-950">
                            Free
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs font-semibold text-forest-700/85">
                        {unit.lessons.length} lessons · {unit.project.taskCount}-task project
                        {story ? ` · Story: ${story.title}` : ""}
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-forest-700 transition group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="border-t border-forest-900/8 pb-4 pt-3 text-sm text-forest-800">
                  <p className="text-xs leading-relaxed text-forest-800/90">{unit.tagline}</p>
                  <ul className="mt-2.5 grid gap-1.5 text-xs sm:grid-cols-2">
                    {unit.lessons.map((lesson) => (
                      <li key={lesson.id} className="flex items-center gap-2">
                        <BookOpen className="h-3.5 w-3.5 shrink-0 text-forest-700" aria-hidden="true" />
                        <span className="font-semibold text-forest-950">
                          {lesson.title} ({lesson.stepCount} steps)
                        </span>
                      </li>
                    ))}
                    <li className="flex items-center gap-2">
                      <Compass className="h-3.5 w-3.5 shrink-0 text-[#1a6e56]" aria-hidden="true" />
                      <span className="font-bold text-[#0d3a2d]">
                        {unit.project.isCapstone ? "Capstone" : "Project"}: {unit.project.title}
                      </span>
                    </li>
                  </ul>
                </div>
              </details>
            );
          })}
        </div>
      </section>

      {/* 6. Honest Phase 0 beta-outcomes slot */}
      <section className="mt-12 rounded-3xl border border-dashed border-forest-900/20 bg-white/60 p-6 sm:p-7">
        <p className={EYEBROW}>Honest status · Phase 0</p>
        <h2 className="mt-1 font-display text-2xl font-semibold text-forest-950">
          No fake reviews. No inflated counters.
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-800/85">
          QueryPath is in public validation right now. Real learner outcomes, testimonials, and
          interview stories will go in this slot only after early cohort members earn them. Until
          then, judge the product directly with the playable story scene above and all of Unit 1
          free.
        </p>
      </section>

      {/* 7. Free vs Pro offer (preserves E2E heading & badges) */}
      <section className="mt-16" aria-labelledby="offer-heading">
        <p className={EYEBROW}>The offer</p>
        <h2
          id="offer-heading"
          className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl"
        >
          All of Unit 1 is free. Interview Pro unlocks the rest.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-forest-800/85 sm:text-base">
          Try the real course before paying: every lesson, exercise, and quiz in Unit 1 is open.
          Interview Pro is planned as a subscription for the remaining units and interview prep.
        </p>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className={cn(CARD, "flex flex-col border-lime-500/45 p-6 sm:p-7")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-semibold text-forest-950">
                SQL Foundations
              </h3>
              <span className="rounded-full bg-lime-400 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-forest-950">
                Unit 1 · Free
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-forest-800/85">
              {freeUnit?.title} — {freeUnit?.tagline} Everything below is free, forever.
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-forest-900">
              {freeLessons.map((lesson) => (
                <li key={lesson.id} className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-forest-700"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                  <span>
                    <span className="font-bold">
                      Lesson {lesson.number}: {lesson.title}
                    </span>
                    <span className="text-forest-700/80"> · {lesson.stepCount} steps</span>
                  </span>
                </li>
              ))}
              <li className="flex items-start gap-2.5">
                <Check
                  className="mt-0.5 h-4 w-4 shrink-0 text-forest-700"
                  strokeWidth={3}
                  aria-hidden="true"
                />
                <span>
                  <span className="font-bold">Guided project: {freeUnit?.project.title}</span>
                  <span className="text-forest-700/80"> · {freeUnit?.project.taskCount} tasks</span>
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check
                  className="mt-0.5 h-4 w-4 shrink-0 text-forest-700"
                  strokeWidth={3}
                  aria-hidden="true"
                />
                <span>
                  <span className="font-bold">{freeUnit?.quiz?.title ?? "Unit 1 quiz"}</span>
                  <span className="text-forest-700/80">
                    {" "}
                    · pass mark {freeUnit?.quiz?.passPercent ?? 70}%
                  </span>
                </span>
              </li>
            </ul>
            <p className="mt-4 text-xs font-semibold text-forest-700/85">
              All {freeSteps} steps. No account, no card, progress saved locally on this device.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/units/getting-started-with-sql"
                className={cn(BTN_LIME, "min-h-12")}
              >
                Start Unit 1 free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/interview/check" className={cn(BTN_GHOST, "min-h-12")}>
                Try the interview check
              </Link>
            </div>
          </div>

          <div className={cn(CARD, "flex flex-col border-forest-900/25 bg-forest-950 p-6 text-cream-50 sm:p-7")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-semibold">Interview Pro</h3>
              <span className="rounded-full border border-lime-400/40 bg-lime-400/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-lime-300">
                Planned subscription
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-cream-100/80">
              The full path from basic queries to interview-ready analysis — plus timed interview
              practice.
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-cream-50">
              <li className="flex items-start gap-2.5">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" aria-hidden="true" />
                <span>
                  <strong className="font-bold">Units 2–9</strong> — {proLessons} more lessons, from
                  filtering and joins to windows and analytics
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Code2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" aria-hidden="true" />
                <span>
                  <strong className="font-bold">
                    {proGuided} guided projects{proCapstones > 0 ? ` + ${capstoneTitle}` : ""}
                  </strong>{" "}
                  — each with its own voiced story world &amp; data board
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" aria-hidden="true" />
                <span>
                  <strong className="font-bold">{proQuizzes} unit quizzes + final exam</strong> and
                  the printable certificate of completion
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Timer className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" aria-hidden="true" />
                <span>
                  <strong className="font-bold">Interview Sprints</strong> — timed realistic prompts
                  with model answers and rubric feedback by skill
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" aria-hidden="true" />
                <span>
                  <strong className="font-bold">Fresh mock sets every month</strong>, plus
                  readiness reports to track what&apos;s left to review
                </span>
              </li>
            </ul>
            <p className="mt-4 text-xs font-semibold text-cream-100/65">
              Interview Pro isn&apos;t on sale yet. Features and pricing are hypotheses being
              validated with early users.
            </p>
            <div className="mt-5">
              <a href="#pricing" className={cn(BTN_LIME, "min-h-12")}>
                See the pricing hypothesis
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Pricing hypothesis (adds Season 1 Story Pass hypothesis) */}
      <section id="pricing" className="mt-16 scroll-mt-24" aria-labelledby="pricing-heading">
        <p className={EYEBROW}>Pricing hypothesis · being tested now</p>
        <h2
          id="pricing-heading"
          className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl"
        >
          Simple pricing, validated with you before we charge.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-forest-800/85 sm:text-base">
          Nothing is on sale yet and no payment is connected. These are the prices we&apos;re
          testing in interviews and with the founding waitlist — your feedback decides the final
          number.
        </p>

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
          <div className={cn(CARD, "p-6 sm:p-8")}>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-display text-2xl font-semibold text-forest-950">Interview Pro</h3>
              <span className="rounded-full border border-forest-900/15 bg-cream-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-forest-800">
                Subscription hypothesis
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-forest-800/85">
              Everything in Units 2–9, all projects and quizzes, the certificate, and Interview
              Sprints with monthly mock sets.
            </p>
            <div className="mt-5">
              <BillingToggle
                value={billing}
                onChange={setBilling}
                onTrack={(next) =>
                  trackFunnelEvent("plan_toggle", { page: "landing", billing: next })
                }
              />
            </div>
            <p className="mt-4 flex flex-wrap items-baseline gap-x-2" data-testid="landing-price">
              <span className="font-display text-5xl font-semibold tracking-tight text-forest-950">
                {formatUsd(billing === "monthly" ? PRICING.monthly : PRICING.annual)}
              </span>
              <span className="text-base font-bold text-forest-700">
                {billing === "monthly" ? "/month" : "/year"}
              </span>
            </p>
            <p className="mt-1.5 text-xs font-semibold leading-relaxed text-forest-700/85">
              {perMonthLabel(billing)}
            </p>
            <div className="mt-4 rounded-2xl border border-gold-400/60 bg-gold-300/25 px-4 py-3">
              <p className="flex items-start gap-2 text-xs font-bold leading-relaxed text-[#5c420d]">
                <Trophy className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Founding members: {formatUsd(PRICING.foundingAnnual)}/year for the first{" "}
                  {PRICING.foundingSeats} subscribers — planned, locked while you stay subscribed.
                </span>
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleFoundingCta}
                className={cn(BTN_PRIMARY, "min-h-12")}
              >
                Join the founding waitlist
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-[11px] font-semibold text-forest-700/80">
              Joining the waitlist is free. We&apos;ll only email about Interview Pro opening.
            </p>
          </div>

          <div className={cn(CARD, "flex flex-col border-forest-900/15 bg-cream-100/80 p-6 sm:p-7")}>
            <span className="w-fit rounded-full bg-forest-900 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-lime-300">
              One-time option (testing)
            </span>
            <h3 className="mt-3 font-display text-2xl font-semibold text-forest-950">
              Season 1 Story Pass
            </h3>
            <p className="mt-2 flex items-baseline gap-1.5">
              <span className="font-display text-4xl font-semibold tracking-tight text-forest-950">
                $49–$59
              </span>
              <span className="text-xs font-bold text-forest-700">one-time</span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-forest-800/85">
              Testing whether buyers prefer owning all 9 voiced story worlds, Units 1–9, 104
              exercises, and the certificate forever with zero recurring fee.
            </p>
            <ul className="mt-4 flex-1 space-y-2 text-xs text-forest-900">
              {[
                "All 9 units & 27 lessons",
                "All 9 voiced story worlds + data boards",
                "Dialect cheat sheet & row-diff grader",
                "Printable certificate & Case Solved cards",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1a6e56]" strokeWidth={3} aria-hidden="true" />
                  <span className="font-semibold">{item}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={handleFoundingCta}
              className={cn(BTN_GHOST, "mt-5 min-h-11 w-full")}
            >
              Vote for one-time access
            </button>
          </div>
        </div>
      </section>

      {/* 9. Waitlist */}
      <section id="waitlist" className="mt-10 scroll-mt-24" aria-labelledby="waitlist-heading">
        <div className={cn(CARD, "grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center")}>
          <div>
            <p className={EYEBROW}>Founding waitlist</p>
            <h2
              id="waitlist-heading"
              className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950"
            >
              Be first when Interview Pro opens.
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-forest-800/85">
              Leave your email for the free SQL interview prep guide, a founding-member invite
              when doors open, and occasional notes on what we&apos;re building. No spam,
              unsubscribe anytime.
            </p>
            <p className="mt-3 flex items-start gap-2 text-xs font-semibold leading-relaxed text-forest-700/85">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              Email delivery isn&apos;t connected in this preview build yet — if no endpoint is
              configured, your address is saved only in this browser.
            </p>
          </div>
          <WaitlistForm
            source="landing"
            idPrefix="landing-waitlist"
            buttonLabel="Send me the guide & invite"
            meta={{ page: "landing", pricing: billing, interest: "founding" }}
          />
        </div>
      </section>

      {/* 10. Founder note */}
      <section className="mt-16 rounded-3xl border border-forest-900/12 bg-forest-950 p-6 text-cream-50 sm:p-8">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-lime-300">
          Why we built this
        </p>
        <p className="mt-3 max-w-3xl font-display text-xl leading-relaxed text-cream-50 sm:text-2xl">
          &ldquo;Every SQL course taught me how to spell <code className="font-mono text-lime-300">GROUP BY</code>.
          None of them taught me how to listen to an editor, catch a fan-out join in a PR, or tell
          a VP why an overall A/B lift was hiding a desktop crash. QueryPath puts the story first so
          the SQL sticks.&rdquo;
        </p>
        <p className="mt-3 text-xs font-semibold text-cream-100/75">— QueryPath builder note</p>
      </section>

      {/* 11. FAQ */}
      <section className="mt-16" aria-labelledby="faq-heading">
        <p className={EYEBROW}>FAQ</p>
        <h2
          id="faq-heading"
          className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl"
        >
          Questions, answered.
        </h2>
        <div className="mt-5 grid gap-3 lg:grid-cols-2">
          {FAQS.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-2xl border border-forest-900/10 bg-cream-50/90 px-4 shadow-card open:bg-white/90"
            >
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-bold text-forest-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 [&::-webkit-details-marker]:hidden">
                {faq.question}
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-forest-700 transition group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-forest-800/90">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mt-14 flex flex-col items-start justify-between gap-5 rounded-3xl border border-lime-500/45 bg-lime-200/35 p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h2 className="font-display text-2xl font-semibold text-forest-950 sm:text-3xl">
            Ready to write SQL that survives a real meeting?
          </h2>
          <p className="mt-1 text-sm font-semibold text-forest-800/85">
            Start Unit 1 free or take the 15-minute interview readiness check right now.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Link href="/interview/check" className={cn(BTN_PRIMARY, "min-h-12")}>
            Take the free check
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/units/getting-started-with-sql" className={cn(BTN_GHOST, "min-h-12")}>
            Start Unit 1
          </Link>
        </div>
      </section>

      {/* Validation previews */}
      <section className="mt-14 rounded-3xl border border-dashed border-forest-900/20 bg-white/45 px-5 py-4">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-forest-700/80">
          Validation previews (organizer tools)
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-bold text-forest-800">
          <Link
            href="/preview/paywall"
            className="inline-flex min-h-11 items-center gap-1 underline decoration-forest-900/25 underline-offset-4 hover:text-forest-950"
          >
            Preview the end-of-Unit-1 paywall
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/preview/funnel"
            className="inline-flex min-h-11 items-center gap-1 underline decoration-forest-900/25 underline-offset-4 hover:text-forest-950"
          >
            Open the funnel snapshot
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <span className="font-semibold text-forest-700/80">
            Not linked from the course navigation.
          </span>
        </div>
      </section>
    </div>
  );
}
