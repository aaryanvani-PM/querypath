"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Code2,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  Trophy,
} from "lucide-react";
import { readinessCheck } from "@/content/interview/readiness-check";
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
      "All of Unit 1 (SQL Foundations): three lessons, the Readwell Bookstore guided project, and the Unit 1 quiz — every one of the 13 steps. No account and no card. The free three-question SQL interview check is public too.",
  },
  {
    question: "What will Interview Pro include?",
    answer:
      "Planned: Units 2–9 (24 lessons), seven guided projects plus the Harbor Goods capstone, five more unit quizzes and the final exam, the completion certificate, and Interview Sprints — timed realistic prompts with model answers and rubric-based feedback on each skill.",
  },
  {
    question: "How much will it cost?",
    answer:
      "That's what this page is testing. Our working hypothesis is $14.99/month or $99/year, with a founding annual price of $79/year for the first 50 members. Prices are not final and nothing is charged in this preview.",
  },
  {
    question: "Do I need an account or anything to install?",
    answer:
      "No. QueryPath runs entirely in your browser — the SQL engine is a WebAssembly build of SQLite. Progress, drafts, and readiness-check results are saved in this browser on this device, with no account and no server for your data.",
  },
  {
    question: "What is an Interview Sprint?",
    answer:
      "Our first planned paid feature: a timed set of realistic analyst SQL prompts (for example, 'top café per neighborhood' or 'completed revenue by category'), followed by model answers and rubric feedback explaining what your query did well and what an interviewer would probe next.",
  },
  {
    question: "Is this a real product yet?",
    answer:
      "It's in public validation. The full nine-unit course works today — you can start Unit 1 free right now. Pro features, pricing, and the paywall are being validated with early users before we turn on payments.",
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
      {/* Hero */}
      <section className="grid gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center">
        <div>
          <p
            className={cn(
              EYEBROW,
              "inline-flex items-center gap-2 rounded-full border border-forest-900/10 bg-cream-50/90 px-3.5 py-1.5 text-forest-800 shadow-card",
            )}
          >
            <Sparkles className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            SQL for analysts · public validation
          </p>
          <h1 className="mt-5 font-display text-[2.55rem] font-semibold leading-[1.03] tracking-[-0.02em] text-forest-950 sm:text-6xl">
            Learn SQL for analysts,{" "}
            <span className="underline decoration-lime-400 decoration-[0.16em] underline-offset-[0.12em]">
              entirely in your browser.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-forest-800/90 sm:text-[17px]">
            Start free with <strong className="font-bold text-forest-950">SQL Foundations</strong> —{" "}
            {freeLessons.length} lessons, a guided project, and a quiz ({freeSteps} steps). Then
            unlock the rest of the path and interview prep when you&apos;re ready.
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
              No account. Runs in your browser.
            </li>
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              3 original prompts · about 15 minutes
            </li>
            <li className="flex items-start gap-2">
              <Target className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              Instant score and weak-area breakdown
            </li>
            <li className="flex items-start gap-2">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              Study plan mapped to free lessons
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

      {/* Free vs Pro */}
      {/* Interactive voiced manga teaser right below the hero */}
      <StoryTeaser />

      {/* Free vs Pro offer */}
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
                  on Harbor Goods and other real-style datasets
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

      {/* How the check works */}
      <section className="mt-16" aria-labelledby="how-heading">
        <p className={EYEBROW}>How it works</p>
        <h2
          id="how-heading"
          className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl"
        >
          Three prompts. One honest baseline.
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            {
              step: "1",
              title: "Write real SQL",
              body: "Each prompt gives you a business scenario, a dataset loaded in your browser, and an editor. Run to preview, Check to grade — just like the course.",
            },
            {
              step: "2",
              title: "See your skill breakdown",
              body: "GROUP BY & HAVING, multi-table joins, and window functions each get a pass or a miss, with the weak areas called out plainly.",
            },
            {
              step: "3",
              title: "Get your next step",
              body: "Every prompt maps to a free lesson in Unit 1. Start there, retake the check, then decide whether Interview Pro is worth it for you.",
            },
          ].map((item) => (
            <div key={item.step} className={cn(CARD, "p-5 sm:p-6")}>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest-900 font-mono text-sm font-bold text-lime-400">
                {item.step}
              </span>
              <h3 className="mt-3 font-display text-xl font-semibold text-forest-950">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-forest-800/85">{item.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link
            href="/interview/check"
            onClick={() => handleCheckCta("how-section")}
            className={cn(BTN_PRIMARY, "min-h-12")}
          >
            Take the free SQL check
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <span className="text-xs font-semibold text-forest-700/85">
            About 15 minutes · no signup · instant report
          </span>
        </div>
      </section>

      {/* Pricing hypothesis */}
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

        <div className={cn(CARD, "mt-6 grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center")}>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-display text-2xl font-semibold text-forest-950">Interview Pro</h3>
              <span className="rounded-full border border-forest-900/15 bg-cream-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-forest-800">
                Planned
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

          <div className="rounded-2xl border border-forest-900/10 bg-cream-100/60 p-5">
            <p className={EYEBROW}>What&apos;s included (planned)</p>
            <ul className="mt-3 space-y-2 text-sm text-forest-900">
              {[
                `${proUnits.length} more units · ${proLessons} lessons`,
                `${proGuided} guided projects + ${capstoneTitle}`,
                `${proQuizzes} unit quizzes + final exam`,
                "Printable certificate of completion",
                "Interview Sprints with model answers & rubric feedback",
                "New mock sets every month",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-forest-700"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-forest-900/10 pt-3">
              <p className="text-xs font-semibold leading-relaxed text-forest-800/80">
                Unit 1 ({freeSteps} steps) stays free. The readiness check stays free. No account
                — licenses are planned as keys you enter in the browser.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Waitlist */}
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

      {/* FAQ */}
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
