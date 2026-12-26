# QueryPath Phase 0 validation kit

Phase 0 exists to answer one question **before** we build billing, entitlement
infrastructure, or a content gate:

> Will enough SQL interview candidates pay for Interview Pro to justify Phase 1?

Everything here is a validation instrument, not a finished paywall. Nothing is charged
and no payment provider is connected.

## What is live in Phase 0

| Route | Purpose | Tracking |
| --- | --- | --- |
| `/start` | Landing page: free Unit 1 offer vs planned Interview Pro, pricing hypothesis toggle, FAQ, waitlist | `landing_view`, `plan_toggle`, `founding_cta_click`, `start_cta_click`, `waitlist_submit` |
| `/interview/check` | Free 3-question SQL readiness check on real datasets; instant score, skill breakdown, review lessons, next-step CTA, waitlist | `sampler_start`, `sampler_question_graded`, `sampler_complete`, `waitlist_submit` |
| `/preview/paywall` | Prototype of the end-of-Unit-1 screen: plan toggle, locked Units 2–9 cards, mock license activation (`QP-DEMO-2026`), waitlist | `paywall_view`, `plan_toggle`, `checkout_click`, `founding_cta_click`, `locked_card_click`, `mock_license_activate`, `mock_license_reset`, `waitlist_submit` |
| `/preview/funnel` | Organizer-only snapshot of locally recorded events and leads vs the go/no-go gates; JSON export | none (viewing it does not record events) |

Linked from the home dashboard hero (check + free-vs-Pro) and site footer. The paywall and
funnel previews are intentionally **not** in the course navigation.

### Locked offer hypothesis

- **Free:** all of **Unit 1 — Getting Started with SQL** (`/units/getting-started-with-sql`):
  3 lessons, the Readwell Bookstore Database guided project, the Unit 1 quiz — 13 steps —
  plus the three-question readiness check and the SQL playground. No account, no card.
- **Paid (planned): Interview Pro** — Units 2–9 (24 lessons), seven guided projects plus
  the Harbor Goods Growth Strategy capstone, five more unit quizzes and the final exam,
  the printable certificate, **Interview Sprints** (timed realistic prompts with model
  answers and rubric feedback), and new mock sets every month.
- **Pricing hypothesis:** $14.99/month or $99/year (about $8.25/month, ~45% savings),
  founding annual price **$79/year for the first 50 members**. All prices are hypotheses
  being tested; no payment is collected anywhere in Phase 0.

### Honest limitations of Phase 0

- The paywall is a **prototype**. The course content is not gated yet; a determined visitor
  can still open Units 2–9 directly, and the static export still contains the public
  course bundle. Phase 1 moves premium content behind an entitlement check.
- No accounts, no server, no payment provider. Entitlement is mocked by a preview key
  (`QP-DEMO-2026`) stored in `localStorage`.
- Waitlist and analytics **stay in the browser** unless endpoints are configured at build
  time (see `.env.example`). Local leads still count toward the gates for a single-device
  demo, but real interview recruiting needs `NEXT_PUBLIC_WAITLIST_ENDPOINT` set.
- Phase 0 takes **no money**. "Founding preorder" in the gates means an explicit,
  documented commitment to pay $79/year when Interview Pro opens, recorded in
  `research/findings.md` (not a charge).

## Go / no-go gates

Collected over at least two weeks of recruiting (see `recruitment-posts.md`), evaluated in
`/preview/funnel` plus the interview tracker:

| Gate | Target | Source |
| --- | --- | --- |
| 1. Demand | **≥ 50 sampler starts** | `sampler_start` events (funnel snapshot) |
| 2. Completion | **≥ 35% completion rate** (`sampler_complete ÷ sampler_start`) | funnel snapshot |
| 3. Lead quality | **≥ 25 qualified waitlist emails** | saved leads (`source` + interview screener) |
| 4. Willingness to pay | **≥ 5 founding commitments at $79/year** *or* **≥ 40% of interviewees comfortable at ≥ $12/month** | `findings.md` |

**Go:** all four gates pass, and the recurring price interviews cluster at $12+/month →
build Phase 1 (payment provider, license keys, Worker + KV entitlement, move premium
content).

**Iterate:** gates 1–2 pass but pricing gate fails → change positioning or price before
building billing (re-run landing/waitlist test with revised copy). Gates 1–3 fail but
interviews rave about Interview Sprints → the landing page is the problem, not the demand;
rewrite around the interview outcome.

**No-go:** after recruiting ~15–20 qualified interviewees and ~2 weeks of distribution,
sampler starts stay under 25 or fewer than 10 qualified emails arrive → do not build
billing; keep QueryPath as a free portfolio project.

## Payment provider decision (for Phase 1)

**Lemon Squeezy is ruled out.** It announced its wind-down in November 2026 (new sign-ups
closed immediately; payment processing and renewals stop March 31, 2027) and points
merchants toward Stripe Managed Payments. Wiring it would be building on a platform that
is shutting down. (Re-verify exact dates and terms before Phase 1.)

No payment code is written in Phase 0, so nothing needs changing. Phase 1 should evaluate:

| Candidate | Notes to verify |
| --- | --- |
| **Stripe Managed Payments** | Merchant of record successor recommended in Lemon Squeezy's wind-down notice; check fees, payout countries, license/tax handling |
| **Polar** | Developer-first merchant of record with license keys and usage benefits built in |
| **Paddle** | Established merchant of record; stronger enterprise features, higher checkout overhead |
| **Creem** | Merchant of record with simpler onboarding; check country coverage |
| **Dodo Payments** | Merchant of record with global payouts and license-key support; check maturity/terms |

Selection criteria: merchant-of-record tax handling, license-key generation and
validation API, subscription + annual founding coupon/pricing, payouts where the seller
lives, fees, and portability of customer/license data. The planned architecture is
unchanged: checkout on the provider's hosted page → license key emailed → key validated
by a Cloudflare Worker + KV entitlement in front of gated content (static build stays
static; premium lesson payloads are not shipped to locked browsers).

## Store keys (browser-local, no accounts)

| Key | Contents | Cap |
| --- | --- | --- |
| `querypath:funnel:v1` | First-touch attribution + funnel events | 2,000 events |
| `querypath:waitlist:v1` | Deduplicated waitlist leads (email, source, meta, delivery) | 500 leads |
| `querypath:sampler:v1` | Saved readiness-check attempts | 10 attempts |
| `querypath:paywall-preview:v1` | Mock preview license key | one record |

Course progress (`querypath:data:v1` / SQLite in server mode) is untouched by the
validation kit. No real emails are sent and no endpoint is called unless configured.

## Documents

- [funnel-plan.md](funnel-plan.md) — every event, its properties, attribution, weekly
  snapshot routine, and endpoint setup.
- [screener.md](screener.md) — 2-minute qualification survey for recruiting.
- [interview-script.md](interview-script.md) — 25-minute interview guide and pricing
  questions.
- [price-ladder.md](price-ladder.md) — plan hypotheses, price test points, and
  interpretation.
- [recruitment-posts.md](recruitment-posts.md) — honest outreach copy for communities.
- [findings-template.md](findings-template.md) — tracker, weekly log, and decision record.
