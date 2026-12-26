# Interview script (25 minutes)

**Purpose:** learn whether the Interview Pro offer (full analyst SQL path + timed
Interview Sprints) matches a real, urgent job-search problem and whether the price
hypothesis holds. **Nothing is sold or charged.** Do not pitch during the first half.

**Before the call:** send the participant two links and ask them to use a desktop Chrome
window if possible (the check also works on mobile):

- Landing page: `/start` (local: `http://localhost:3000/start`, deployed:
  `https://aaryanvani-pm.github.io/querypath/start`)
- Readiness check: `/interview/check`
- Paywall prototype (only share during the call): `/preview/paywall`

**Recording:** ask permission before recording. Otherwise take notes in the template in
`findings-template.md`. Capture exact quotes for objections and "aha" moments.

---

## 1. Warm-up and context (3 min)

- "Tell me a bit about your background and what kind of role you're aiming for."
- "Where are you in the job search right now? What's the timeline?"
- "When a SQL interview comes up, what part makes you most nervous?"
  - *Listen for:* joins, aggregation/`HAVING`, window functions, debugging under time,
    explaining the query out loud.

## 2. Current behavior (5 min) — past tense, not hypotheticals

- "Walk me through the last time you prepared for a SQL interview or practiced SQL for a
  job. What did you actually do, step by step?"
- "What tools or sites did you use? What did you like and what frustrated you?"
- "What did that cost you — money, time, or both?"
- "Have you ever paid for a course, prep platform, or book to get better at SQL or
  analytics? What was it and what made it worth it (or not)?"
- "What would make you stop looking for another SQL prep resource and just commit to one?"
  - *Listen for:* "I like writing real queries, not multiple choice", "I want to explain
    my reasoning", "I don't know what to practice next" → map to Interview Sprints.

## 3. Think-aloud on the free readiness check (7 min)

Ask them to share their screen and open `/interview/check`.

- "Without me guiding you, try the check. Talk out loud about what you notice and expect."
- Observe (don't teach): do they read the task? Open the **Data** tab? Use **Hint**? What
  happens when they press **Check** on a wrong answer? Do they understand the skill labels
  and **Review** links?
- After the report appears, ask:
  - "What do you think this score says about you? Does the verdict feel fair?"
  - "What would you do next, based on this report?"
  - "What's missing that would make this feel like a real interview prep tool?" (listen
    for: timing pressure, explaining aloud, more datasets, realistic business context)
  - "Who else do you know working on this? Would you send them this check?"

## 4. Landing page and offer reaction (5 min)

Share `/start`.

- "Read this page the way you would if you found it. What's your first reaction?"
- "What do you think you get for free, and what would you be paying for?"
- "Is the free/paid split fair or does it feel stingy? Why?"
- "Which part of Interview Pro matters most to you: the rest of the lessons, the projects,
  the certificate, or the Interview Sprints?" (rank them)
- Show `/preview/paywall` and toggle monthly/annual:
  - "This is a prototype — nothing here charges you. What's your reaction to the paywall
    timing right after Unit 1?"
  - "What would you expect to happen when you click **Get Interview Pro**?"

## 5. Pricing (5 min)

Use the price ladder from `price-ladder.md`. Do not defend the numbers; stay neutral.

1. **Van Westendorp anchors** (open, no price shown):
   - "At what monthly price would you consider this **too cheap** to trust?"
   - "A **bargain**?"
   - "A bit **expensive** but you'd still consider it?"
   - "**Too expensive** to buy?"
2. **Our hypothesis:** show $14.99/month, $99/year, founding $79/year first 50.
   - "At $14.99/month, what would you need to see in the product for that to feel worth
     it?"
   - "Would you pick monthly or annual? Why?"
   - "If $12/month was the price, would that change your answer?" (record comfort at
     ≥ $12/month — this feeds gate 4: comfortable at ≥ $12/mo vs not)
3. **Founding offer:**
   - "We're planning a founding annual price of $79/year for the first 50 members. If
     Interview Pro opens with what we described, would you want one of those seats?"
   - If yes: "Can I put you down as a founding commitment? I'll email you before anything
     is charged, and you can say no at that point." Record **Founding commitment: Yes/No**
     with the quote. (Phase 0 takes no payment.)
   - If no: "What would need to change for you to say yes?"
4. **One last question:** "What's the single biggest reason you wouldn't pay for this?"

## 6. Wrap-up (2 min)

- "Anything I didn't ask that I should have?"
- Ask for up to two referrals who are preparing for SQL interviews.
- Thank them; remind them nothing was charged and their check results stay in their
  browser. If we have an endpoint configured, confirm they're on the waitlist (or ask
  them to submit on the landing page so the lead is recorded with consent).

---

## After the call (same day)

1. Fill in one row + notes in `research/findings.md` using `findings-template.md`.
2. Record verbatim quotes (especially pricing objections and "aha" moments).
3. Mark the screener as qualified/unqualified and update the gate tally.
4. If they opted in, confirm the email appears in the `/preview/funnel` leads list (or
   endpoint). Never edit or fabricate a lead.
