"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Check,
  Info,
  KeyRound,
  Layers,
  Lock,
  Sparkles,
  Timer,
  Trophy,
  Unlock,
} from "lucide-react";
import type { CourseOutline, OutlineUnit } from "@/lib/content/types";
import { cn } from "@/lib/cn";
import {
  accentFor,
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
  PREVIEW_LICENSE_EXAMPLE,
  activatePreviewLicense,
  getPreviewLicenseServerSnapshot,
  getPreviewLicenseSnapshot,
  resetPreviewLicense,
  subscribePreviewLicense,
} from "@/lib/validation/preview-license";
import {
  PRICING,
  formatUsd,
  perMonthLabel,
  priceLabel,
  type BillingPeriod,
} from "@/lib/validation/pricing";
import { BillingToggle } from "./billing-toggle";
import { WaitlistForm } from "./waitlist-form";
import { UnitIconView } from "../unit-icon";

const PRO_FEATURES = [
  "Units 2–9 — 24 more lessons, from filtering and joins to windows and analytics",
  "7 guided projects plus the Harbor Goods Growth Strategy capstone",
  "5 unit quizzes and the final exam",
  "Printable certificate of completion",
  "Interview Sprints — timed prompts with model answers and rubric feedback",
  "New mock interview sets every month",
];

/**
 * Phase 0 paywall prototype: the screen learners see after finishing Unit 1
 * (or when opening a locked unit). Pricing is a hypothesis, checkout is not
 * connected, and license activation accepts a clearly labelled preview key.
 */
export function PaywallPrototype({ outline }: { outline: CourseOutline }) {
  useTrackOnce("paywall_view");
  const freeUnit = outline.units[0];
  const proUnits = outline.units.slice(1);

  const [billing, setBilling] = useState<BillingPeriod>("monthly");
  const [licenseInput, setLicenseInput] = useState("");
  const [licenseError, setLicenseError] = useState<string | null>(null);
  const [selectedLocked, setSelectedLocked] = useState<OutlineUnit | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const license = useSyncExternalStore(
    subscribePreviewLicense,
    getPreviewLicenseSnapshot,
    getPreviewLicenseServerSnapshot,
  );
  const unlocked = license !== null;

  const freeLessons = freeUnit?.lessons ?? [];
  const freeSteps = freeLessons.reduce((sum, lesson) => sum + lesson.stepCount, 0);
  const proLessons = proUnits.reduce((sum, unit) => sum + unit.lessons.length, 0);
  const proGuided = proUnits.filter((unit) => !unit.project.isCapstone).length;
  const proCapstones = proUnits.length - proGuided;
  const proQuizzes = proUnits.filter((unit) => unit.quiz).length;
  const price = billing === "monthly" ? PRICING.monthly : PRICING.annual;

  const focusWaitlist = (message: string) => {
    setNotice(message);
    const input = document.getElementById("paywall-waitlist-email");
    if (input instanceof HTMLInputElement) {
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
    }
  };

  const handleCheckout = () => {
    trackFunnelEvent("checkout_click", {
      billing,
      price,
      status: "prototype",
    });
    focusWaitlist(
      `Checkout isn't connected in this preview. ${
        billing === "monthly" ? "Monthly" : "Annual"
      } plan noted — add your email below to join the founding list.`,
    );
  };

  const handleFounding = () => {
    trackFunnelEvent("founding_cta_click", {
      location: "paywall-pricing",
      billing,
    });
    focusWaitlist(
      `Founding annual access is planned at ${formatUsd(PRICING.foundingAnnual)}/year for the first ${PRICING.foundingSeats} members. Add your email and we'll reach out when seats open.`,
    );
  };

  const handleLockedCard = (unit: OutlineUnit) => {
    setSelectedLocked(unit);
    trackFunnelEvent("locked_card_click", {
      unit: unit.number,
      slug: unit.slug,
    });
    focusWaitlist(
      `Unit ${unit.number} — ${unit.title} is part of Interview Pro. Join the founding waitlist and we'll let you know when it opens.`,
    );
  };

  const handleActivate = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const result = activatePreviewLicense(licenseInput);
    if (!result.ok) {
      setLicenseError(result.error);
      return;
    }
    setLicenseError(null);
    setLicenseInput("");
    trackFunnelEvent("mock_license_activate", { preview: true, billing });
  };

  const handleResetLicense = () => {
    resetPreviewLicense();
    setLicenseError(null);
    trackFunnelEvent("mock_license_reset", {});
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      {/* Prototype banner */}
      <div
        role="note"
        className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-gold-400/60 bg-gold-300/25 px-4 py-3.5"
      >
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7a5510]" aria-hidden="true" />
          <p className="text-xs font-semibold leading-relaxed text-forest-950 sm:text-[13px]">
            <strong className="font-extrabold">Prototype preview.</strong> This is the screen
            learners see after finishing Unit 1 or opening a locked unit. No payment is taken,
            pricing is a hypothesis being validated, and the unlocked state is a mock (use the
            preview license key below).
          </p>
        </div>
        <Link
          href="/preview/funnel"
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-bold text-forest-900 underline decoration-forest-900/30 underline-offset-4 hover:text-forest-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
        >
          Open funnel snapshot
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Hero */}
      <section className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center">
        <div>
          <p
            className={cn(
              EYEBROW,
              "inline-flex items-center gap-2 rounded-full border border-forest-900/10 bg-cream-50/90 px-3.5 py-1.5 text-forest-800 shadow-card",
            )}
          >
            <Sparkles className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Unit 1 complete · {freeSteps} of {freeSteps} steps
          </p>
          <h1 className="mt-5 font-display text-[2.4rem] font-semibold leading-[1.03] tracking-[-0.02em] text-forest-950 sm:text-5xl">
            You finished SQL Foundations.{" "}
            <span className="underline decoration-lime-400 decoration-[0.16em] underline-offset-[0.12em]">
              Ready for the full path?
            </span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-forest-800/90 sm:text-[17px]">
            You built tables, inserted and updated rows, and cleaned up data safely with
            WHERE. Interview Pro picks up from here with the rest of the analyst path and
            interview prep under a clock.
          </p>
          <ul className="mt-6 grid gap-2.5 text-sm text-forest-800 sm:grid-cols-2">
            <li className="flex items-start gap-2">
              <Layers className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              Units 2–9: {proLessons} more lessons
            </li>
            <li className="flex items-start gap-2">
              <Timer className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              Interview Sprints with rubric feedback
            </li>
            <li className="flex items-start gap-2">
              <Award className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              {proQuizzes} quizzes + final exam + certificate
            </li>
            <li className="flex items-start gap-2">
              <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
              Founding annual: {formatUsd(PRICING.foundingAnnual)}/year for the first{" "}
              {PRICING.foundingSeats}
            </li>
          </ul>
        </div>

        {/* Mock completion card */}
        <aside className={cn(CARD, "p-5 sm:p-6")} aria-label="Mock Unit 1 completion summary">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-lime-400 text-forest-950">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className={EYEBROW}>Unit 1 · {freeUnit?.title ?? "Getting Started with SQL"}</p>
              <h2 className="font-display text-xl font-semibold leading-snug text-forest-950">
                SQL Foundations complete
              </h2>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-forest-900">
            {freeLessons.map((lesson) => (
              <li key={lesson.id} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime-400 text-forest-950">
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-bold">
                    Lesson {lesson.number}: {lesson.title}
                  </span>
                  <span className="block text-xs font-semibold text-forest-700/85">
                    {lesson.stepCount} steps
                  </span>
                </span>
              </li>
            ))}
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime-400 text-forest-950">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-bold">Guided project: {freeUnit?.project.title}</span>
                <span className="block text-xs font-semibold text-forest-700/85">
                  {freeUnit?.project.taskCount ?? 0} tasks
                </span>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime-400 text-forest-950">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-bold">{freeUnit?.quiz?.title ?? "Unit 1 quiz"} — passed</span>
                <span className="block text-xs font-semibold text-forest-700/85">
                  {freeUnit?.quiz?.questionCount ?? 0} questions · {freeUnit?.quiz?.passPercent ?? 70}%
                  pass mark
                </span>
              </span>
            </li>
          </ul>
          <p className="mt-4 rounded-2xl bg-cream-100/75 px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-forest-800/85">
            Mock progress summary — in the live product this card reflects your saved Unit 1
            progress in this browser.
          </p>
        </aside>
      </section>

      {/* Pricing + license preview */}
      <section
        className="mt-12 grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]"
        aria-labelledby="paywall-pricing-heading"
      >
        <div className={cn(CARD, "p-6 sm:p-7")}>
          <p className={EYEBROW}>Choose your plan · pricing hypothesis</p>
          <h2
            id="paywall-pricing-heading"
            className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950 sm:text-3xl"
          >
            Interview Pro
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-forest-800/85">
            Unlock Units 2–9, all projects and quizzes, the certificate, and Interview Sprints —
            with new mock sets every month.
          </p>

          <div className="mt-5">
            <BillingToggle
              value={billing}
              onChange={setBilling}
              onTrack={(next) =>
                trackFunnelEvent("plan_toggle", { page: "paywall", billing: next })
              }
            />
          </div>

          <p className="mt-4 flex flex-wrap items-baseline gap-x-2" data-testid="paywall-price">
            <span className="font-display text-5xl font-semibold tracking-tight text-forest-950">
              {formatUsd(price)}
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
                Founding annual: {formatUsd(PRICING.foundingAnnual)}/year for the first{" "}
                {PRICING.foundingSeats} members — planned, locked while you stay subscribed.
                Standard annual is {formatUsd(PRICING.annual)}/year.
              </span>
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCheckout}
              data-testid="checkout-cta"
              className={cn(BTN_PRIMARY, "min-h-12")}
            >
              Get Interview Pro — {priceLabel(billing)}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleFounding}
              className={cn(BTN_GHOST, "min-h-12")}
            >
              Reserve founding access
            </button>
          </div>
          <p className="mt-2 text-[11px] font-semibold leading-relaxed text-forest-700/85">
            No payment is collected in this prototype. Both buttons bring you to the founding
            waitlist below.
          </p>
          {notice ? (
            <p
              role="status"
              data-testid="paywall-notice"
              className="mt-3 rounded-2xl border border-sky-400/50 bg-sky-100 px-3.5 py-2.5 text-xs font-bold leading-relaxed text-forest-950"
            >
              {notice}
            </p>
          ) : null}
        </div>

        {/* License preview */}
        <div className={cn(CARD, "p-6 sm:p-7")} aria-labelledby="paywall-license-heading">
          <p className={EYEBROW}>License preview</p>
          <h2
            id="paywall-license-heading"
            className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950"
          >
            Try the unlocked state
          </h2>

          {unlocked && license ? (
            <div className="mt-4" data-testid="license-status">
              <div className="rounded-2xl border border-lime-500/50 bg-lime-200/55 p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-900 text-lime-400">
                    <Unlock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p role="status" className="text-sm font-extrabold text-forest-950">
                      Interview Pro preview unlocked
                    </p>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-forest-800">
                      Preview license{" "}
                      <code className="rounded bg-white/75 px-1.5 py-0.5 font-mono text-[11px] font-bold text-forest-950">
                        {license.key}
                      </code>{" "}
                      is active in this browser. The unit cards below are now in their unlocked
                      state.
                    </p>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetLicense}
                className={cn(BTN_GHOST, "mt-3 min-h-11 px-4 py-2 text-xs")}
              >
                Reset preview license
              </button>
            </div>
          ) : (
            <form onSubmit={handleActivate} noValidate className="mt-4">
              <label
                htmlFor="paywall-license-key"
                className="block text-xs font-extrabold uppercase tracking-[0.14em] text-forest-800"
              >
                License key
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <KeyRound
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-700/65"
                    aria-hidden="true"
                  />
                  <input
                    id="paywall-license-key"
                    name="license"
                    type="text"
                    value={licenseInput}
                    onChange={(event) => {
                      setLicenseInput(event.target.value);
                      if (licenseError) setLicenseError(null);
                    }}
                    placeholder={PREVIEW_LICENSE_EXAMPLE}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    aria-invalid={licenseError ? true : undefined}
                    aria-describedby={licenseError ? "paywall-license-error" : "paywall-license-help"}
                    className={cn(
                      "min-h-12 w-full rounded-full border bg-white py-2.5 pl-11 pr-4 font-mono text-base uppercase tracking-wide text-forest-950 shadow-sm transition placeholder:normal-case placeholder:tracking-normal placeholder:text-forest-700/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 sm:text-sm",
                      licenseError ? "border-[#b23a2a]" : "border-forest-900/15",
                    )}
                  />
                </div>
                <button type="submit" className={cn(BTN_PRIMARY, "min-h-12 shrink-0 px-5")}>
                  Activate license
                </button>
              </div>
              {licenseError ? (
                <p id="paywall-license-error" role="alert" className="mt-2 text-xs font-bold text-[#9f2d20]">
                  {licenseError}
                </p>
              ) : (
                <p
                  id="paywall-license-help"
                  className="mt-2 text-xs font-semibold leading-relaxed text-forest-700/85"
                >
                  Use the preview key{" "}
                  <code className="rounded bg-cream-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-forest-900">
                    {PREVIEW_LICENSE_EXAMPLE}
                  </code>
                  . In the live product, a real license key arrives by email after checkout.
                </p>
              )}
            </form>
          )}

          <div className="mt-5 rounded-2xl border border-forest-900/10 bg-cream-100/65 p-4">
            <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-forest-800">
              What unlocks (planned)
            </p>
            <ul className="mt-2.5 space-y-2 text-sm text-forest-900">
              {PRO_FEATURES.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-forest-700"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Curriculum preview */}
      <section className="mt-12" aria-labelledby="paywall-units-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={EYEBROW}>Inside Interview Pro</p>
            <h2
              id="paywall-units-heading"
              className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl"
            >
              Units 2–9: the rest of the path
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-800/85">
              {proUnits.length} units · {proLessons} lessons · {proGuided} guided projects
              {proCapstones > 0 ? ` + ${proCapstones} capstone` : ""} · {proQuizzes} unit quizzes +
              final exam.{" "}
              {unlocked
                ? "Preview unlocked — cards now link straight into the units."
                : "Cards are locked in this preview. Select one to see its notice."}
            </p>
          </div>
          <span
            className={cn(
              CHIP,
              unlocked ? "border-lime-500/50 bg-lime-200/70 text-forest-900" : "border-forest-900/15",
            )}
            data-testid="license-state-chip"
          >
            {unlocked ? (
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {unlocked ? "Preview unlocked" : "Preview locked"}
          </span>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="unit-cards">
          {proUnits.map((unit) => (
            <UnitPreviewCard
              key={unit.id}
              unit={unit}
              unlocked={unlocked}
              selected={selectedLocked?.id === unit.id}
              onLockedClick={() => handleLockedCard(unit)}
            />
          ))}
        </div>
      </section>

      {/* Founding waitlist */}
      <section
        id="founding-waitlist"
        className="mt-12 scroll-mt-24"
        aria-labelledby="paywall-waitlist-heading"
      >
        <div
          className={cn(
            CARD,
            "grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center",
          )}
        >
          <div>
            <p className={EYEBROW}>Founding waitlist</p>
            <h2
              id="paywall-waitlist-heading"
              className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950"
            >
              Be first when Interview Pro opens.
            </h2>
            {selectedLocked ? (
              <div
                role="status"
                data-testid="locked-unit-notice"
                className="mt-3 rounded-2xl border border-sky-400/50 bg-sky-100 px-4 py-3 text-sm font-bold leading-relaxed text-forest-950"
              >
                Unit {selectedLocked.number} — {selectedLocked.title} is part of Interview Pro.
                Join the founding waitlist and we&apos;ll let you know when it opens.
              </div>
            ) : null}
            <p className="mt-3 text-sm leading-relaxed text-forest-800/85">
              Leave your email to get the founding invite when seats open. Founding annual access
              is planned at {formatUsd(PRICING.foundingAnnual)}/year for the first{" "}
              {PRICING.foundingSeats} members, then {formatUsd(PRICING.annual)}/year.
            </p>
            <p className="mt-3 text-xs font-semibold leading-relaxed text-forest-700/85">
              This prototype takes no payment. If no waitlist endpoint is configured, your email
              is saved only in this browser.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-bold text-forest-800">
              <Link
                href="/units/getting-started-with-sql"
                className="inline-flex min-h-11 items-center gap-1 underline decoration-forest-900/25 underline-offset-4 hover:text-forest-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
              >
                Back to Unit 1
              </Link>
              <Link
                href="/start"
                className="inline-flex min-h-11 items-center gap-1 underline decoration-forest-900/25 underline-offset-4 hover:text-forest-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
              >
                Landing page
              </Link>
              <Link
                href="/preview/funnel"
                className="inline-flex min-h-11 items-center gap-1 underline decoration-forest-900/25 underline-offset-4 hover:text-forest-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
              >
                Funnel snapshot
              </Link>
            </div>
          </div>

          <WaitlistForm
            source="paywall"
            idPrefix="paywall-waitlist"
            buttonLabel="Join the waitlist"
            note="No spam. Unsubscribe any time. No payment is taken in this preview."
            meta={{
              page: "paywall",
              plan: billing,
              price,
              lockedUnit: selectedLocked ? selectedLocked.number : "none",
              licenseState: unlocked ? "preview-unlocked" : "locked",
            }}
          />
        </div>
      </section>

      {/* Links back */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link href="/start" className={cn(BTN_GHOST, "min-h-11 px-4 py-2 text-xs")}>
          Explore the offer on the landing page
        </Link>
        <Link href="/units/getting-started-with-sql" className={cn(BTN_LIME, "min-h-11 px-4 py-2 text-xs")}>
          Back to Unit 1
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

function UnitPreviewCard({
  unit,
  unlocked,
  selected,
  onLockedClick,
}: {
  unit: OutlineUnit;
  unlocked: boolean;
  selected: boolean;
  onLockedClick: () => void;
}) {
  const theme = accentFor(unit.accent);

  const body = (
    <>
      <span className="flex items-start justify-between gap-3">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border"
          style={{ backgroundColor: theme.soft, color: theme.strong, borderColor: theme.border }}
        >
          <UnitIconView icon={unit.icon} className="h-5 w-5" />
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em]",
            unlocked ? "bg-lime-400 text-forest-950" : "bg-forest-900/8 text-forest-800",
          )}
        >
          {unlocked ? (
            <Unlock className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Lock className="h-3 w-3" aria-hidden="true" />
          )}
          {unlocked ? "Unlocked" : "Pro · Locked"}
        </span>
      </span>
      <span className="mt-3 block text-[10px] font-extrabold uppercase tracking-[0.18em] text-forest-700/85">
        Unit {unit.number}
      </span>
      <span className="mt-0.5 block font-display text-xl font-semibold leading-snug text-forest-950">
        {unit.title}
      </span>
      <span className="mt-1 block text-xs font-semibold text-forest-700/85">
        {unit.lessons.length} lessons · {unit.project.isCapstone ? "Capstone" : "Guided project"} ·{" "}
        {unit.quiz ? "Quiz" : "No quiz"}
      </span>
      <span className="mt-2 block flex-1 text-sm leading-relaxed text-forest-800/85">
        {unit.tagline}
      </span>
      <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.1em] text-forest-800">
        {unlocked ? "Open unit" : selected ? "Selected — join waitlist below" : "Preview with Interview Pro"}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </>
  );

  const base =
    "flex h-full w-full flex-col rounded-3xl border bg-cream-50/90 p-5 text-left shadow-card transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700";

  if (unlocked) {
    return (
      <Link
        href={`/units/${unit.slug}`}
        data-testid={`unit-card-${unit.number}`}
        className={cn(base, "border-lime-500/45 hover:-translate-y-0.5 hover:shadow-lift")}
      >
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onLockedClick}
      data-testid={`unit-card-${unit.number}`}
      className={cn(
        base,
        "border-dashed border-forest-900/20 hover:border-forest-900/35 hover:bg-white/85",
        selected && "border-sky-500/60 ring-2 ring-sky-400/50",
      )}
    >
      {body}
    </button>
  );
}
