"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CircleAlert,
  Download,
  FlaskConical,
  Info,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { BTN_GHOST, BTN_PRIMARY, CARD, CHIP, EYEBROW } from "@/lib/theme";
import {
  summarizeFunnel,
  type FunnelEvent,
  type FunnelSummary,
} from "@/lib/validation/funnel";
import { buildValidationExport } from "@/lib/validation/report";
import {
  clearLocalValidationData,
  getEmptyEventsSnapshot,
  getEmptyLeadsSnapshot,
  getFunnelEventsSnapshot,
  getWaitlistLeadsSnapshot,
  refreshValidationStore,
  subscribeValidationStore,
} from "@/lib/validation/store";
import type { WaitlistLead } from "@/lib/validation/waitlist";

const GATE_STARTS = 50;
const GATE_COMPLETION_RATE = 0.35;
const GATE_EMAILS = 25;

const STAGES: Array<{
  key: keyof FunnelSummary["funnel"];
  label: string;
  hint: string;
  rate?: { key: keyof FunnelSummary["rates"]; label: string };
}> = [
  {
    key: "landingViews",
    label: "Landing views",
    hint: "landing_view on /start",
  },
  {
    key: "startClicks",
    label: "Check CTA clicks",
    hint: "start_cta_click on /start",
  },
  {
    key: "samplerStarts",
    label: "Sampler starts",
    hint: "sampler_start on /interview/check",
    rate: { key: "startRate", label: "of landing views" },
  },
  {
    key: "samplerCompletes",
    label: "Sampler completions",
    hint: "sampler_complete when all 3 prompts are resolved",
    rate: { key: "completionRate", label: "of starts" },
  },
  {
    key: "waitlistSubmits",
    label: "Waitlist emails",
    hint: "waitlist_submit across landing, report, paywall",
    rate: { key: "waitlistRate", label: "of landing views" },
  },
  {
    key: "foundingClicks",
    label: "Founding CTA clicks",
    hint: "founding_cta_click on landing and paywall",
    rate: { key: "foundingClickRate", label: "of landing views" },
  },
  {
    key: "paywallViews",
    label: "Paywall preview views",
    hint: "paywall_view on /preview/paywall",
  },
  {
    key: "checkoutClicks",
    label: "Checkout CTA clicks",
    hint: "checkout_click — prototype only, no payment taken",
  },
];

function formatPercent(rate: number | null): string {
  if (rate === null) return "—";
  return `${Math.round(rate * 100)}%`;
}

function formatUtc(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toISOString().slice(0, 10)} ${date.toISOString().slice(11, 19)} UTC`;
}

function formatProps(props: Record<string, string | number | boolean | null>): string {
  const entries = Object.entries(props);
  if (entries.length === 0) return "—";
  return entries.map(([key, value]) => `${key}=${String(value)}`).join(" · ");
}

function percentOf(value: number, target: number): number {
  if (target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / target) * 100)));
}

/**
 * Organizer view of the Phase 0 funnel: reads the locally recorded events and
 * waitlist leads, shows the go/no-go gates, and exports the raw snapshot as
 * JSON. No backend is required; endpoints can be wired later via env vars.
 */
export function FunnelSnapshot() {
  const events = useSyncExternalStore(
    subscribeValidationStore,
    getFunnelEventsSnapshot,
    getEmptyEventsSnapshot,
  );
  const leads = useSyncExternalStore(
    subscribeValidationStore,
    getWaitlistLeadsSnapshot,
    getEmptyLeadsSnapshot,
  );

  const [confirmingClear, setConfirmingClear] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [exportedAt, setExportedAt] = useState<string | null>(null);

  const summary = summarizeFunnel(events);
  const { funnel, rates } = summary;

  const completionRate =
    funnel.samplerStarts > 0 ? funnel.samplerCompletes / funnel.samplerStarts : null;

  const gates = [
    {
      id: "starts",
      passed: funnel.samplerStarts >= GATE_STARTS,
      label: `At least ${GATE_STARTS} readiness-check starts`,
      value: `${funnel.samplerStarts} / ${GATE_STARTS}`,
      percent: percentOf(funnel.samplerStarts, GATE_STARTS),
      detail: "Tracked locally from sampler_start events.",
    },
    {
      id: "completion",
      passed: completionRate !== null && completionRate >= GATE_COMPLETION_RATE,
      label: `At least ${Math.round(GATE_COMPLETION_RATE * 100)}% completion rate`,
      value:
        completionRate === null
          ? "No sampler starts yet"
          : `${formatPercent(completionRate)} (${funnel.samplerCompletes} / ${funnel.samplerStarts})`,
      percent:
        completionRate === null ? 0 : percentOf(completionRate, GATE_COMPLETION_RATE),
      detail: "sampler_complete ÷ sampler_start.",
    },
    {
      id: "emails",
      passed: leads.length >= GATE_EMAILS,
      label: `At least ${GATE_EMAILS} qualified emails`,
      value: `${leads.length} / ${GATE_EMAILS}`,
      percent: percentOf(leads.length, GATE_EMAILS),
      detail: "Unique valid emails saved by the waitlist forms.",
    },
  ];

  const recentEvents = [...events].reverse().slice(0, 20);
  const recentLeads = [...leads].reverse();
  const latestEvent = events.length > 0 ? events[events.length - 1] : null;

  const analyticsConfigured = Boolean(
    (process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT ?? "").trim(),
  );
  const waitlistConfigured = Boolean(
    (process.env.NEXT_PUBLIC_WAITLIST_ENDPOINT ?? "").trim(),
  );

  const handleExport = () => {
    const payload = buildValidationExport(events, leads);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `querypath-validation-${payload.exportedAt.slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportedAt(payload.exportedAt);
  };

  const handleClear = () => {
    clearLocalValidationData();
    setConfirmingClear(false);
    setCleared(true);
    setExportedAt(null);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      {/* Header */}
      <header>
        <p
          className={cn(
            EYEBROW,
            "inline-flex items-center gap-2 rounded-full border border-forest-900/10 bg-cream-50/90 px-3.5 py-1.5 text-forest-800 shadow-card",
          )}
        >
          <FlaskConical className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
          Phase 0 validation kit · organizer tool
        </p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-semibold leading-[1.05] tracking-[-0.02em] text-forest-950 sm:text-5xl">
              Funnel snapshot
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-800/85 sm:text-[15px]">
              Every landing view, check attempt, paywall visit, and waitlist email recorded in
              this browser — summarized against the Phase 0 go/no-go gates. Not linked from the
              course navigation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={refreshValidationStore}
              data-testid="funnel-refresh"
              className={cn(BTN_GHOST, "min-h-11 px-4 py-2 text-xs")}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleExport}
              data-testid="funnel-export"
              className={cn(BTN_PRIMARY, "min-h-11 px-4 py-2 text-xs")}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-forest-900/10 bg-cream-50/80 px-4 py-3 text-xs font-semibold text-forest-800 sm:text-[13px]">
          <span>
            <strong className="font-extrabold text-forest-950" data-testid="funnel-total-events">
              {summary.totalEvents}
            </strong>{" "}
            events
          </span>
          <span>
            <strong className="font-extrabold text-forest-950" data-testid="funnel-total-leads">
              {leads.length}
            </strong>{" "}
            waitlist emails
          </span>
          <span>
            Latest event:{" "}
            <strong className="font-extrabold text-forest-950">
              {latestEvent ? formatUtc(latestEvent.at) : "none yet"}
            </strong>
          </span>
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                CHIP,
                analyticsConfigured
                  ? "border-lime-500/50 bg-lime-200/60"
                  : "text-forest-800/80",
              )}
            >
              Analytics endpoint: {analyticsConfigured ? "configured" : "local only"}
            </span>
            <span
              className={cn(
                CHIP,
                waitlistConfigured
                  ? "border-lime-500/50 bg-lime-200/60"
                  : "text-forest-800/80",
              )}
            >
              Waitlist endpoint: {waitlistConfigured ? "configured" : "local only"}
            </span>
          </span>
        </div>

        {exportedAt ? (
          <p
            role="status"
            data-testid="funnel-export-status"
            className="mt-3 rounded-2xl border border-lime-500/50 bg-lime-200/50 px-4 py-3 text-xs font-bold leading-relaxed text-forest-950"
          >
            Downloaded querypath-validation-{exportedAt.slice(0, 10)}.json — includes the
            summary, {events.length} events, and {leads.length} waitlist leads.
          </p>
        ) : null}
        {cleared ? (
          <p
            role="status"
            data-testid="funnel-cleared-status"
            className="mt-3 rounded-2xl border border-sky-400/50 bg-sky-100 px-4 py-3 text-xs font-bold leading-relaxed text-forest-950"
          >
            Local funnel events and waitlist emails cleared from this browser. Sampler attempts
            stay in their own storage key.
          </p>
        ) : null}
      </header>

      {events.length === 0 && leads.length === 0 ? (
        <section
          className={cn(CARD, "mt-6 p-5 sm:p-6")}
          data-testid="funnel-empty"
          aria-labelledby="funnel-empty-heading"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-forest-900 text-lime-400">
              <Info className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="funnel-empty-heading"
                className="font-display text-xl font-semibold text-forest-950"
              >
                Nothing recorded in this browser yet
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-forest-800/85">
                Walk the funnel once to see it populate here: open the landing page, start the
                readiness check, finish the three prompts, and join the waitlist. Every step is
                saved locally and works on the static build too.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link href="/start" className={cn(BTN_PRIMARY, "min-h-11 px-4 py-2 text-xs")}>
                  Open landing
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/interview/check"
                  className={cn(BTN_GHOST, "min-h-11 px-4 py-2 text-xs")}
                >
                  Open readiness check
                </Link>
                <Link
                  href="/preview/paywall"
                  className={cn(BTN_GHOST, "min-h-11 px-4 py-2 text-xs")}
                >
                  Open paywall preview
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Go / no-go gates */}
      <section className="mt-8" aria-labelledby="gates-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={EYEBROW}>Go / no-go gates</p>
            <h2
              id="gates-heading"
              className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950 sm:text-3xl"
            >
              Is the paid bet validated?
            </h2>
          </div>
          <p className="max-w-md text-xs font-semibold leading-relaxed text-forest-700/85">
            Gates are evaluated from this browser&apos;s events. Interviews add the pricing and
            founding-preorder evidence.
          </p>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {gates.map((gate) => (
            <article
              key={gate.id}
              data-testid={`gate-${gate.id}`}
              data-passed={gate.passed ? "true" : "false"}
              className={cn(
                CARD,
                "p-5",
                gate.passed && "border-lime-500/50 bg-lime-200/25",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold leading-snug text-forest-950">
                    {gate.label}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-forest-700/85">{gate.detail}</p>
                </div>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em]",
                    gate.passed
                      ? "bg-lime-400 text-forest-950"
                      : "bg-forest-900/8 text-forest-800",
                  )}
                >
                  {gate.passed ? (
                    <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  ) : (
                    <CircleAlert className="h-3 w-3" aria-hidden="true" />
                  )}
                  {gate.passed ? "Passed" : "In progress"}
                </span>
              </div>
              <p className="mt-3 font-display text-2xl font-semibold tracking-tight text-forest-950 tabular-nums">
                {gate.value}
              </p>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-forest-900/10"
                aria-hidden="true"
              >
                <div
                  className={cn(
                    "h-full rounded-full transition-[width]",
                    gate.passed ? "bg-lime-500" : "bg-forest-700",
                  )}
                  style={{ width: `${gate.percent}%` }}
                />
              </div>
            </article>
          ))}

          <article className={cn(CARD, "p-5")} data-testid="gate-research" data-passed="manual">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold leading-snug text-forest-950">
                  Pricing &amp; founding signal from interviews
                </h3>
                <p className="mt-1 text-xs font-semibold text-forest-700/85">
                  Recorded in research/findings.md, not tracked in the browser.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center rounded-full bg-gold-300/50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#5c420d]">
                Manual
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-forest-900">
              Pass if either: <strong className="font-bold">≥5 founding preorders</strong> at
              $79/year, or <strong className="font-bold">≥40% of interviewees</strong> are
              comfortable paying ≥ $12/month.
            </p>
            <p className="mt-2 text-xs font-semibold text-forest-700/85">
              Interview script, price ladder, and tracker live in{" "}
              <code className="rounded bg-cream-100 px-1.5 py-0.5 font-mono text-[11px]">
                research/
              </code>
              .
            </p>
          </article>
        </div>
      </section>

      {/* Stage funnel */}
      <section className="mt-10" aria-labelledby="stages-heading">
        <p className={EYEBROW}>Stage counts</p>
        <h2
          id="stages-heading"
          className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950 sm:text-3xl"
        >
          Landing → check → email
        </h2>
        <div className={cn(CARD, "mt-5 overflow-hidden")}>
          <ul className="divide-y divide-forest-900/8">
            {STAGES.map((stage) => {
              const count = funnel[stage.key];
              const rate = stage.rate ? rates[stage.rate.key] : null;
              return (
                <li
                  key={stage.key}
                  data-testid={`funnel-stage-${stage.key}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-forest-950">{stage.label}</p>
                    <p className="mt-0.5 text-xs font-semibold text-forest-700/80">
                      {stage.hint}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {stage.rate ? (
                      <span
                        className="rounded-full bg-cream-100 px-2.5 py-1 text-xs font-bold text-forest-800 tabular-nums"
                        data-testid={`funnel-rate-${stage.rate.key}`}
                      >
                        {formatPercent(rate)} {stage.rate.label}
                      </span>
                    ) : null}
                    <span
                      className="min-w-10 text-right font-display text-2xl font-semibold text-forest-950 tabular-nums"
                      data-count={count}
                    >
                      {count}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Sources */}
      <section className="mt-10" aria-labelledby="sources-heading">
        <p className={EYEBROW}>Attribution</p>
        <h2
          id="sources-heading"
          className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950 sm:text-3xl"
        >
          Events by first-touch source
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-800/85">
          UTM parameters win; otherwise an external referrer hostname is used, then{" "}
          <code className="rounded bg-cream-100 px-1.5 py-0.5 font-mono text-xs">direct</code>.
        </p>
        <div className={cn(CARD, "mt-4 overflow-hidden")}>
          {summary.sources.length === 0 ? (
            <p className="px-5 py-6 text-sm font-semibold text-forest-700/80">
              No attributed events yet.
            </p>
          ) : (
            <div
              className="scroll-slim overflow-x-auto"
              role="region"
              aria-label="Funnel events by first-touch source"
              tabIndex={0}
            >
              <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <caption className="sr-only">
                  Funnel events grouped by first-touch source
                </caption>
                <thead className="bg-cream-100/70 text-[10px] font-extrabold uppercase tracking-[0.12em] text-forest-700">
                  <tr>
                    <th scope="col" className="px-4 py-2.5">Source</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Events</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Landing</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Check starts</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Completes</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Emails</th>
                    <th scope="col" className="px-4 py-2.5 text-right">Founding clicks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-forest-900/8 font-semibold text-forest-900">
                  {summary.sources.map((row) => (
                    <tr key={row.source} data-testid="funnel-source-row">
                      <th scope="row" className="px-4 py-2.5 font-bold text-forest-950">
                        {row.source}
                      </th>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.events}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.landingViews}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.samplerStarts}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.samplerCompletes}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.waitlistSubmits}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{row.foundingClicks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Weekly */}
      <section className="mt-10" aria-labelledby="weekly-heading">
        <p className={EYEBROW}>Weekly snapshot</p>
        <h2
          id="weekly-heading"
          className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950 sm:text-3xl"
        >
          Week by week (UTC)
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-800/85">
          Export this JSON at the end of each week and keep it with the research notes as the
          running validation log.
        </p>
        <div className={cn(CARD, "mt-4 overflow-hidden")}>
          {summary.weekly.length === 0 ? (
            <p className="px-5 py-6 text-sm font-semibold text-forest-700/80">
              No weekly data yet.
            </p>
          ) : (
            <div
              className="scroll-slim overflow-x-auto"
              role="region"
              aria-label="Funnel counts by UTC week"
              tabIndex={0}
            >
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <caption className="sr-only">Funnel counts by UTC week</caption>
                <thead className="bg-cream-100/70 text-[10px] font-extrabold uppercase tracking-[0.12em] text-forest-700">
                  <tr>
                    <th scope="col" className="px-4 py-2.5">Week of</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Events</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Landing</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Check starts</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Completes</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Emails</th>
                    <th scope="col" className="px-4 py-2.5 text-right">Founding clicks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-forest-900/8 font-semibold text-forest-900">
                  {summary.weekly.map((row) => (
                    <tr key={row.weekStart} data-testid="funnel-week-row">
                      <th scope="row" className="px-4 py-2.5 font-bold text-forest-950">
                        {row.weekStart}
                      </th>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.events}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.landingViews}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.samplerStarts}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.samplerCompletes}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.waitlistSubmits}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{row.foundingClicks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Recent events + leads */}
      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <section aria-labelledby="events-heading">
          <p className={EYEBROW}>Raw stream</p>
          <h2
            id="events-heading"
            className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950"
          >
            Recent events
          </h2>
          <div className={cn(CARD, "mt-4 overflow-hidden")}>
            {recentEvents.length === 0 ? (
              <p className="px-5 py-6 text-sm font-semibold text-forest-700/80">
                Events will appear here as you browse the validation pages.
              </p>
            ) : (
              <ul className="divide-y divide-forest-900/8">
                {recentEvents.map((event) => (
                  <EventRow key={event.id} event={event} />
                ))}
              </ul>
            )}
            {events.length > recentEvents.length ? (
              <p className="border-t border-forest-900/8 bg-cream-100/50 px-4 py-2.5 text-[11px] font-semibold text-forest-700/80">
                Showing the latest {recentEvents.length} of {events.length} events. Export JSON
                includes all of them.
              </p>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="leads-heading">
          <p className={EYEBROW}>Waitlist</p>
          <h2
            id="leads-heading"
            className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950"
          >
            Saved emails
          </h2>
          <div className={cn(CARD, "mt-4 overflow-hidden")}>
            {recentLeads.length === 0 ? (
              <p className="px-5 py-6 text-sm font-semibold text-forest-700/80">
                No waitlist emails yet.
              </p>
            ) : (
              <ul className="divide-y divide-forest-900/8">
                {recentLeads.map((lead) => (
                  <LeadRow key={`${lead.email}:${lead.createdAt}`} lead={lead} />
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Clear + links */}
      <section
        className="mt-10 flex flex-col gap-4 rounded-3xl border border-dashed border-forest-900/20 bg-white/45 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        aria-label="Organizer utilities"
      >
        <div className="min-w-0 text-xs font-semibold leading-relaxed text-forest-800/85">
          <p>
            <strong className="font-bold text-forest-950">Local-only snapshot.</strong>{" "}
            Events live in <code className="font-mono">querypath:funnel:v1</code> and emails in{" "}
            <code className="font-mono">querypath:waitlist:v1</code>. Nothing leaves this
            browser unless endpoints are configured.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link
              href="/start"
              className="inline-flex min-h-11 items-center gap-1 underline decoration-forest-900/25 underline-offset-4 hover:text-forest-950"
            >
              Landing
            </Link>
            <Link
              href="/interview/check"
              className="inline-flex min-h-11 items-center gap-1 underline decoration-forest-900/25 underline-offset-4 hover:text-forest-950"
            >
              Readiness check
            </Link>
            <Link
              href="/preview/paywall"
              className="inline-flex min-h-11 items-center gap-1 underline decoration-forest-900/25 underline-offset-4 hover:text-forest-950"
            >
              Paywall preview
            </Link>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {confirmingClear ? (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm clearing local validation data">
              <span className="text-xs font-bold text-forest-950">Clear events &amp; emails?</span>
              <button
                type="button"
                onClick={handleClear}
                data-testid="funnel-clear-confirm"
                className="inline-flex min-h-11 items-center rounded-full bg-[#9f2d20] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#842418] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
              >
                Yes, clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmingClear(false)}
                data-testid="funnel-clear-cancel"
                className={cn(BTN_GHOST, "min-h-11 px-4 py-2 text-xs")}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConfirmingClear(true);
                setCleared(false);
              }}
              data-testid="funnel-clear"
              className={cn(BTN_GHOST, "min-h-11 px-4 py-2 text-xs")}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear local data
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function EventRow({ event }: { event: FunnelEvent }) {
  return (
    <li className="px-4 py-3" data-testid="funnel-event-row" data-event={event.name}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <code className="rounded-full bg-forest-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-lime-300">
          {event.name}
        </code>
        <span className="text-[11px] font-semibold text-forest-700/80 tabular-nums">
          {formatUtc(event.at)}
        </span>
      </div>
      <p className="mt-1.5 break-words text-xs font-semibold leading-relaxed text-forest-800">
        {event.path}
        {event.attribution ? ` · source ${event.attribution.source}` : ""}
      </p>
      <p className="mt-0.5 break-words font-mono text-[11px] leading-relaxed text-forest-700/80">
        {formatProps(event.props)}
      </p>
    </li>
  );
}

function LeadRow({ lead }: { lead: WaitlistLead }) {
  const meta = formatProps(lead.meta);
  return (
    <li className="px-4 py-3" data-testid="funnel-lead-row">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="break-all text-sm font-bold text-forest-950">{lead.email}</span>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em]",
            lead.delivery === "endpoint"
              ? "bg-lime-400 text-forest-950"
              : "bg-cream-100 text-forest-800",
          )}
        >
          {lead.delivery === "endpoint" ? "Endpoint" : "Local"}
        </span>
      </div>
      <p className="mt-1 text-xs font-semibold text-forest-800">
        Source: {lead.source}
        {lead.role ? ` · ${lead.role}` : ""} · {formatUtc(lead.createdAt)}
      </p>
      {meta !== "—" ? (
        <p className="mt-0.5 break-words font-mono text-[11px] leading-relaxed text-forest-700/80">
          {meta}
        </p>
      ) : null}
    </li>
  );
}
