import type { DatasetId } from "@/content/datasets";

export type SprintOption = {
  id: string;
  label: string;
  correct: boolean;
  feedback: string;
};

export type InterviewSprint = {
  id: string;
  title: string;
  roleTag: string;
  company: string;
  interviewer: string;
  interviewerRole: string;
  /** Optional pre-generated neural voice brief clip under public/. */
  briefAudio?: string;
  minutes: number;
  datasetId: DatasetId;
  datasetLabel: string;
  brief: string;
  clarifyPrompt: string;
  clarifyOptions: SprintOption[];
  sqlTask: string;
  starterSql: string;
  solutionSql: string;
  orderMatters?: boolean;
  compareColumns?: boolean;
  numericTolerance?: number;
  hint: string;
  takeawayPrompt: string;
  takeawayOptions: SprintOption[];
  followUp: string;
  edgeCaseTip: string;
};

/**
 * Realistic multi-step stakeholder SQL interview sprints (flagship Interview Pro
 * preview experience). Every starter fails and every reference solution passes
 * against the deterministic in-browser SQLite engine.
 */
export const interviewSprints: InterviewSprint[] = [
  {
    id: "paid-roas-audit",
    title: "Why does paid search look so expensive?",
    roleTag: "Data Analyst · Growth",
    company: "Harbor Goods",
    interviewer: "Raj Mehta",
    interviewerRole: "Growth & Marketing Lead",
    briefAudio: "/stories/harbor-goods-pulse/audio/intro-1.mp3",
    minutes: 10,
    datasetId: "shop",
    datasetLabel: "Harbor Goods",
    brief:
      "“Someone pasted a query saying paid_search spent 6× more than our budget and returned crazy revenue. Give me one trustworthy row per channel showing completed orders, revenue, spend, and ROAS before the budget meeting.”",
    clarifyPrompt: "What's the highest-leverage clarifying question to confirm BEFORE writing SQL?",
    clarifyOptions: [
      {
        id: "grain",
        label: "“Should ROAS include only completed orders, and how should organic ($0 spend) appear?”",
        correct: true,
        feedback: "Strong analyst instinct — locking in status filter and zero-spend handling prevents inflated totals and divide-by-zero crashes.",
      },
      {
        id: "colors",
        label: "“What chart colors does the board deck prefer?”",
        correct: false,
        feedback: "Skip presentation cosmetics until metric definitions, grain, and edge cases are confirmed.",
      },
      {
        id: "skip",
        label: "No question needed — just join orders, order_items, and marketing_spend directly.",
        correct: false,
        feedback: "Joining raw line items directly to marketing_spend creates a massive many-to-many fan-out!",
      },
    ],
    sqlTask:
      "Return one row per `channel` with `completed_orders`, `revenue` (completed, rounded to 2 decimals), `spend` (total spend), and `roas` (`revenue / NULLIF(spend, 0)`, rounded to 2 decimals). Sort by `channel` A–Z.",
    starterSql: [
      "SELECT",
      "  o.channel,",
      "  COUNT(*) AS completed_orders,",
      "  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue,",
      "  ROUND(SUM(ms.spend), 2) AS spend,",
      "  ROUND(SUM(oi.quantity * oi.unit_price) / NULLIF(SUM(ms.spend), 0), 2) AS roas",
      "FROM orders AS o",
      "JOIN order_items AS oi ON oi.order_id = o.order_id",
      "LEFT JOIN marketing_spend AS ms ON ms.channel = o.channel",
      "WHERE o.status = 'completed'",
      "GROUP BY o.channel",
      "ORDER BY o.channel ASC;",
    ].join("\n"),
    solutionSql: [
      "WITH rev AS (",
      "  SELECT",
      "    o.channel,",
      "    COUNT(DISTINCT o.order_id) AS completed_orders,",
      "    SUM(oi.quantity * oi.unit_price) AS revenue",
      "  FROM orders AS o",
      "  JOIN order_items AS oi ON oi.order_id = o.order_id",
      "  WHERE o.status = 'completed'",
      "  GROUP BY o.channel",
      "),",
      "sp AS (",
      "  SELECT channel, SUM(spend) AS spend",
      "  FROM marketing_spend",
      "  GROUP BY channel",
      ")",
      "SELECT",
      "  rev.channel,",
      "  rev.completed_orders,",
      "  ROUND(rev.revenue, 2) AS revenue,",
      "  ROUND(COALESCE(sp.spend, 0), 2) AS spend,",
      "  ROUND(rev.revenue / NULLIF(COALESCE(sp.spend, 0), 0), 2) AS roas",
      "FROM rev",
      "LEFT JOIN sp ON sp.channel = rev.channel",
      "ORDER BY rev.channel ASC;",
    ].join("\n"),
    orderMatters: true,
    compareColumns: true,
    numericTolerance: 0.01,
    hint: "Pre-aggregate orders/order_items in one CTE and marketing_spend in another CTE at channel grain before joining.",
    takeawayPrompt: "Pick the executive summary you'd share in the meeting:",
    takeawayOptions: [
      {
        id: "exec-good",
        label: "“Email leads paid efficiency at 0.53 ROAS ($554 rev on $1,050 spend), while paid_search (0.08) and social (0.10) burn budget; organic brings $542 at $0 spend (NULL ROAS).”",
        correct: true,
        feedback: "Clear, exact numbers, honest about organic's NULL denominator, and immediately actionable for reallocation.",
      },
      {
        id: "exec-bad",
        label: "“All channels look roughly profitable because total revenue is $1,728.”",
        correct: false,
        feedback: "Total spend is $8,250 vs $1,728 revenue — hiding channel-level ROAS loses the entire decision.",
      },
    ],
    followUp: "In a follow-up round, interviewers often ask: how does this change using gross PROFIT instead of top-line revenue?",
    edgeCaseTip: "Always verify JOIN cardinality and guard denominators with NULLIF(denom, 0).",
  },
  {
    id: "checkout-simpsons-paradox",
    title: "Should we ship the new checkout to everyone?",
    roleTag: "Product Analyst · Experimentation",
    company: "Harbor Goods",
    interviewer: "Tess Lindholm",
    interviewerRole: "Staff Product Manager",
    briefAudio: "/stories/harbor-goods-capstone/audio/t6-0.mp3",
    minutes: 8,
    datasetId: "capstone",
    datasetLabel: "Harbor Goods Capstone",
    brief:
      "“Our blended A/B readout says the new checkout boosted CVR from 35% to 50%! Should I greenlight a 100% rollout right now, or is something hiding inside the device split?”",
    clarifyPrompt: "Before deciding to ship, what should you check in `experiment_users`?",
    clarifyOptions: [
      {
        id: "segment",
        label: "“Check randomization balance AND slice CVR + ARPU by device (mobile vs desktop).”",
        correct: true,
        feedback: "Yes! Blended averages can hide severe regressions in a key segment — and sample sizes matter.",
      },
      {
        id: "ship",
        label: "“Blended lift is +43%, so ship to 100% immediately.”",
        correct: false,
        feedback: "Never ship solely on blended lift without checking major segments and sample size.",
      },
    ],
    sqlTask:
      "From `experiment_users`, return one row per `device` and `variant` with `users`, `conversions`, `cvr_pct` (rounded to 1 decimal), and `arpu` (rounded to 2 decimals). Sort by `device ASC, variant ASC`.",
    starterSql: [
      "SELECT variant,",
      "  COUNT(*) AS users,",
      "  SUM(converted) AS conversions,",
      "  ROUND(100.0 * SUM(converted) / COUNT(*), 1) AS cvr_pct,",
      "  ROUND(AVG(revenue), 2) AS arpu",
      "FROM experiment_users",
      "GROUP BY variant",
      "ORDER BY variant ASC;",
    ].join("\n"),
    solutionSql: [
      "SELECT device, variant,",
      "  COUNT(*) AS users,",
      "  SUM(converted) AS conversions,",
      "  ROUND(100.0 * SUM(converted) / COUNT(*), 1) AS cvr_pct,",
      "  ROUND(AVG(revenue), 2) AS arpu",
      "FROM experiment_users",
      "GROUP BY device, variant",
      "ORDER BY device ASC, variant ASC;",
    ].join("\n"),
    orderMatters: true,
    compareColumns: true,
    numericTolerance: 0.01,
    hint: "Add `device` to both SELECT, GROUP BY, and ORDER BY so control and treatment compare inside each device.",
    takeawayPrompt: "What's the most defensible launch recommendation?",
    takeawayOptions: [
      {
        id: "split-call",
        label: "“Hold desktop back (30% → 10% CVR, ARPU $12.70 → $3.90) and run a larger powered mobile follow-up — mobile jumped 40% → 90% CVR, but n=10 per cell is too small to declare final victory.”",
        correct: true,
        feedback: "Textbook senior PA call: catches the desktop regression AND flags underpowered sample size (n=10).",
      },
      {
        id: "all-in",
        label: "“Ship to 100% of users today and monitor support tickets.”",
        correct: false,
        feedback: "Desktop treatment collapsed by two-thirds — a blind rollout would break desktop checkout.",
      },
    ],
    followUp: "Expect the interviewer to ask about guardrail metrics (refund rate, latency) and minimum sample size for a powered mobile rerun.",
    edgeCaseTip: "Always check randomized unit grain and avoid calling winners on n = 10 cells.",
  },
  {
    id: "top-cafe-tiebreak",
    title: "Pick the #1 café in every neighborhood",
    roleTag: "SQL Screen · Window Functions",
    company: "Harbor Ledger",
    interviewer: "Sara Kwon",
    interviewerRole: "Hiring Manager, Data Analytics",
    briefAudio: "/stories/sql-interview-room/audio/t4-0.mp3",
    minutes: 6,
    datasetId: "cafes",
    datasetLabel: "Neighborhood Cafés",
    brief:
      "“Quick technical screen: return exactly one top-rated café per neighborhood, breaking ties alphabetically by name. Watch out for accidentally dropping tied groups or collapsing rows wrong.”",
    clarifyPrompt: "What makes tie-breaking deterministic in SQL window functions?",
    clarifyOptions: [
      {
        id: "tiebreak",
        label: "“Add a secondary sort key (`name ASC`) inside `OVER (PARTITION BY neighborhood ORDER BY rating DESC, name ASC)`.”",
        correct: true,
        feedback: "Clean! Without a tie-breaker, ROW_NUMBER() picks arbitrarily across databases.",
      },
      {
        id: "random",
        label: "“SQL automatically sorts tied rows alphabetically.”",
        correct: false,
        feedback: "Never assume implicit ordering in SQL — always declare the tie-breaker explicitly.",
      },
    ],
    sqlTask:
      "Return one row per neighborhood with `neighborhood`, `name`, and `rating` for the highest-rated café (alphabetical `name ASC` tie-breaker). Sort by `neighborhood ASC`.",
    starterSql: [
      "SELECT neighborhood, name, rating",
      "FROM cafes",
      "ORDER BY neighborhood ASC, rating DESC, name ASC;",
    ].join("\n"),
    solutionSql: [
      "WITH ranked AS (",
      "  SELECT neighborhood, name, rating,",
      "    ROW_NUMBER() OVER (PARTITION BY neighborhood ORDER BY rating DESC, name ASC) AS rn",
      "  FROM cafes",
      ")",
      "SELECT neighborhood, name, rating",
      "FROM ranked",
      "WHERE rn = 1",
      "ORDER BY neighborhood ASC;",
    ].join("\n"),
    orderMatters: true,
    compareColumns: true,
    numericTolerance: 0.01,
    hint: "Wrap ROW_NUMBER() OVER (PARTITION BY neighborhood ORDER BY rating DESC, name ASC) in a CTE and filter WHERE rn = 1.",
    takeawayPrompt: "How would you explain `ROW_NUMBER()` vs `DENSE_RANK()` to the hiring manager?",
    takeawayOptions: [
      {
        id: "explain-good",
        label: "“ROW_NUMBER guarantees strictly one row per neighborhood using the tie-breaker; DENSE_RANK keeps all tied winners when business wants co-leaders.”",
        correct: true,
        feedback: "Crisp, precise, and shows you choose the window function to match the product requirement.",
      },
      {
        id: "explain-bad",
        label: "“They always return the exact same rows.”",
        correct: false,
        feedback: "Whenever two rows tie on the sort key, DENSE_RANK returns both while ROW_NUMBER picks one.",
      },
    ],
    followUp: "In BigQuery or Snowflake, you can also mention `QUALIFY ROW_NUMBER() ... = 1` as a concise alternative.",
    edgeCaseTip: "Never put a window function directly inside WHERE — filter it in an outer query or CTE.",
  },
];
