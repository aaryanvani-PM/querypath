# Price ladder and offer tests

## Current hypothesis (built into the landing/paywall prototypes)

| Plan | Price | Notes |
| --- | --- | --- |
| **Unit 1 — Getting Started with SQL** | Free | 3 lessons, Readwell Bookstore project, Unit 1 quiz — all 13 steps. Stays free forever. |
| Readiness check | Free | 3-question SQL check, score, weak areas, review lessons. Public, no signup. |
| **Interview Pro — Monthly** | **$14.99/month** | Units 2–9, projects, quizzes, certificate, Interview Sprints, monthly mock sets. |
| **Interview Pro — Annual** | **$99/year** | ≈ $8.25/month, save 45% vs monthly. |
| **Founding annual** | **$79/year** | First 50 members; planned price lock while continuously subscribed. |
| **Season 1 Story Pass (alt test)** | **$49–$59 one-time** | Test for beginners/PMs who resist recurring subscriptions for a finite SQL curriculum: all 9 units, voiced manga worlds, capstone, certificate. |

- Currency: USD. No payment is connected in Phase 0; nothing is charged.
- The paywall appears after finishing Unit 1 or attempting to open a locked unit.
- The certificate is planned as a paid-plan feature (it already exists in the free
  course build today; Phase 1 gates it).

## Price test points for interviews

Use these as neutral anchors, not a menu to sell from. Always ask the open Van Westendorp
questions first (`interview-script.md` §5), then show the hypothesis.

| Test point | What it tells us |
| --- | --- |
| Too cheap / bargain / expensive / too expensive (open) | Acceptable price band and perceived value floor/ceiling |
| **$9–$10/month** | Low anchor — is the audience expecting a cheap monthly tool? |
| **$12/month** | Gate threshold: comfortable at ≥ $12/month counts toward gate 4 |
| **$14.99/month** | Current hypothesis; most interviewees anchor here |
| **$19–$24/month** | Stretch price for a serious interview-prep buyer (compare to bootcamps/tutors) |
| **$79/year founding** | Commitment test for the first 50 seats |
| **$99/year standard** | Does annual pull conversion from monthly? |

Record each participant's answers verbatim in `findings.md`:
`willing_monthly`, `comfortable_at_12` (yes/no), `plan_preference` (monthly/annual),
`founding_commitment` (yes/no), `top_objection`.

## Interpreting results (with 15–20 interviews)

- **Strong:** median monthly comfort ≥ $12, at least 40% explicitly comfortable at $12+ or
  higher, and ≥ 5 founding commitments at $79/year. → Build Phase 1 at the hypothesized
  prices; keep founding seats capped at 50 and grandfather the price while subscribed.
- **Price too high:** interest is strong (sampler completion ≥ 35%, interviews want
  Sprints) but comfort clusters under $10/month. Test a lower monthly ($9–$11) or drop the
  monthly and lead with a $69–$79 annual only; re-run landing copy + interviews.
- **Annual resistance:** people want monthly only → keep monthly as default, test a
  quarterly bridge, or improve the annual value framing (price lock, mock sets).
- **Free-rider risk:** interviewees like the course but would only use the free Unit 1 →
  Interview Pro value is unclear; reframe around the interview outcome (Sprints + mock
  sets + certificate), not "more lessons".

## Pricing mechanics sanity check (for Phase 1)

- Annual at $99 vs monthly $14.99 → 45% savings; annual monthly-equivalent is $8.25.
- Founding $79/year vs $99 standard → 20% off annual for the first 50 members.
- No fake discounts or countdown timers. Founding seats = the actual first 50
  subscriptions; do not claim scarcity that isn't enforced.
- Refund policy for Phase 1: propose 14–30 days, clearly stated at checkout. Decide before
  launch and record the decision in `findings.md`.

## Offer copy to avoid

- No fake testimonials, logos, or user counts. "Planned", "hypothesis", and "nothing
  charged" labels stay until real payments are live.
- Never claim Interview Sprints are finished before they exist; show the three-prompt
  readiness check as the free proof of grading quality.
