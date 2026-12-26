# Funnel measurement plan

## Principles

- **Local-first, no backend required.** Every event is appended to
  `localStorage["querypath:funnel:v1"]`; the organizer view at `/preview/funnel` reads it
  and exports a JSON snapshot. The static GitHub Pages build works identically.
- **Honest fallbacks.** If `NEXT_PUBLIC_WAITLIST_ENDPOINT` is unset, the waitlist form
  says the email was saved in this browser rather than pretending to send it. If
  `NEXT_PUBLIC_ANALYTICS_ENDPOINT` is unset, events go only to local storage and
  `window.dataLayer`.
- **No PII in analytics.** Events carry counts, plans, scores, and weak-area labels —
  never emails. Emails live only in `querypath:waitlist:v1` and, when configured, the
  waitlist endpoint payload.
- **Validation pages never write course progress** (`querypath:data:v1` or
  `/api/progress` writes in server mode).

## Events (13)

| Event | Fired when | Key properties |
| --- | --- | --- |
| `landing_view` | `/start` mounts | — |
| `start_cta_click` | A landing CTA links to the readiness check or Unit 1 | `location` (`hero`, `hero-card`, `hero-unit-1`, `how-section`), `target` (optional) |
| `sampler_start` | **Start the check** or **Retake the check** clicked | `promptCount`, `attempt` (1-based) |
| `sampler_question_graded` | **Check** finishes without a SQL error | `promptId`, `skill`, `passed` |
| `sampler_complete` | Third prompt resolved (passed or skipped) | `score`, `total`, `weakAreas` (`none` or ` | `-joined), `durationMs`, `attempt` |
| `waitlist_submit` | Valid email submitted on landing, report, or paywall | `source` (`landing`, `readiness-check`, `paywall`), `delivery` (`endpoint` or `local`), plus form meta (`pricing`, `plan`, `score`, `weakAreas`, …) |
| `founding_cta_click` | Landing or paywall founding/reserve CTA clicked | `location`, `billing` (landing/paywall) |
| `paywall_view` | `/preview/paywall` mounts | — |
| `plan_toggle` | Billing radio actually changes | `page` (`landing` or `paywall`), `billing` (`monthly`/`annual`) |
| `checkout_click` | **Get Interview Pro** button on paywall | `billing`, `price`, `status: "prototype"` |
| `locked_card_click` | A locked Units 2–9 card is selected | `unit` (number), `slug` |
| `mock_license_activate` | Preview license key accepted | `preview: true`, `billing` |
| `mock_license_reset` | Preview license reset | — |

Every event is stored as `{ id, name, props, path, at, attribution }`, with props
sanitized (strings clipped to 200 chars, max 24 keys) and never allowed to break the page.

## Attribution

First-touch, captured once per browser on the first event and attached to every later
event:

1. `utm_source` (plus `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`), else
2. external referrer hostname without `www.` (same-host referrers are ignored), else
3. `direct`.

`landingPath` records the path of that first page. Campaign links should use consistent
UTMs, for example:

```
https://aaryanvani-pm.github.io/querypath/start?utm_source=linkedin&utm_medium=social&utm_campaign=phase0
```

## Endpoints (optional, set at build time)

`.env.example` documents both. `NEXT_PUBLIC_*` variables are inlined by Next.js at build
time, so set them in the hosting/CI environment before `npm run build` or
`npm run build:static`.

- **`NEXT_PUBLIC_WAITLIST_ENDPOINT`** — receives `POST` JSON:
  `{ email, source, role, goal, meta, page, submittedAt, attribution }`. Any 2xx counts as
  delivered; non-2xx or network failure shows an error and stores nothing locally. On
  success the lead is also saved locally with `delivery: "endpoint"`. Suggested options:
  a Formspree/Tally/Sheet webhook, a Cloudflare Worker writing to KV/D1, or Buttondown's
  API via a tiny proxy. Do not put secret API keys in `NEXT_PUBLIC_*` variables — use an
  endpoint you control.
- **`NEXT_PUBLIC_ANALYTICS_ENDPOINT`** — every funnel event is also sent via
  `navigator.sendBeacon` (falling back to `fetch` with `keepalive`) as JSON. Events are
  also pushed to `window.dataLayer` as `{ event: name, ...props }` for GTM-style setups.
  Browser ad blockers may drop beacons; local storage is the source of truth for the
  snapshot.

## Weekly snapshot routine

1. Open `/preview/funnel` in the browser(s) used for the week (or the shared demo
   device). Local-first means each browser has its own events; for remote users rely on
   the configured endpoints.
2. Confirm the gate cards: starts ≥ 50, completion ≥ 35%, emails ≥ 25, research manual.
3. Click **Export JSON**. The file is named `querypath-validation-YYYY-MM-DD.json` and
   contains `kind: "phase0-validation"`, the summary (counts, rates, sources, UTC weekly
   buckets), all raw events, and all waitlist leads.
4. Save it under `research/snapshots/` (or your private drive — do not commit real email
   addresses to a public repo) and copy the headline numbers into
   `research/findings.md`.
5. Note the date of the Sunday/Monday boundary: weekly buckets are **UTC Monday**.

Use **Clear local data** only on a shared/demo browser after exporting; it clears funnel
events and waitlist leads but leaves readiness-check attempts and course progress alone.

## Gate formulas shown on `/preview/funnel`

| Gate | Calculation | Pass |
| --- | --- | --- |
| Starts | count of `sampler_start` | ≥ 50 |
| Completion | `sampler_complete ÷ sampler_start` | ≥ 35% (requires at least one start) |
| Qualified emails | unique valid leads in `querypath:waitlist:v1` | ≥ 25 |
| Pricing / founding | manual, from `findings.md` | ≥ 5 founding commitments **or** ≥ 40% of interviewees comfortable at ≥ $12/month |

Rates with a zero denominator display `—` and never pass.
