import { choiceStep, readStep, sqlStep } from "@/lib/content/helpers";
import type { Lesson, Project, Quiz, Unit } from "@/lib/content/types";
import { CAPSTONE_SETUP, GROWTH_SETUP, SHOP_SETUP } from "../datasets";

export const unit7: Unit = {
  id: "unit-7",
  number: 7,
  slug: "analyze-real-data-with-sql",
  title: "Analyze Real Data with SQL",
  tagline: "Use CTEs, window functions, funnels, cohorts, and experiments to answer product questions.",
  description:
    "Move from querying tables to running an analysis. Organize multi-step logic with CTEs, rank and compare rows with window functions, measure funnels and cohort retention, and evaluate an A/B test without fooling yourself.",
  icon: "chart",
  accent: "coral",
  lessonIds: ["u7-l1", "u7-l2", "u7-l3", "u7-l4"],
  projectId: "p7",
  quizId: "q7",
};

const lesson71: Lesson = {
  id: "u7-l1",
  unitId: "unit-7",
  slug: "ctes-for-multi-step-analysis",
  number: "7.1",
  title: "CTEs for Multi-Step Analysis",
  summary: "Break a hard question into named, testable steps—and compare rows to a summary from the same query.",
  minutes: 20,
  objectives: [
    "Chain multiple CTEs in one statement",
    "Reference the same CTE more than once",
    "Compare detailed rows to an aggregate of those same rows",
  ],
  steps: [
    readStep(
      "r1",
      "Break a problem into named steps",
      `
Real analytical questions rarely fit into one flat <code>SELECT</code>. You often need to compute a metric at one grain, then aggregate, compare, or join that result. A **common table expression (CTE)** lets you name an intermediate result with <code>WITH</code> and then use it as if it were a table—for the rest of that one statement.

<code>WITH completed AS ( ... ), monthly AS ( ... ) SELECT ... FROM monthly;</code>

Rules that matter in practice:

- Define a CTE with <code>WITH name AS (query)</code>. For several CTEs, separate them with **commas**, not a second <code>WITH</code>.
- A CTE can reference CTEs defined **before** it, and the main query can reference any of them.
- A CTE exists only for the statement that defines it. It is not saved in the database and changes no tables.
- The same CTE can be referenced **more than once** in the main query—something a nested subquery cannot do cleanly.

The pay-off is readability and testability. You can run a CTE's inner query on its own to check the intermediate result, then trust it as a building block. If a final number looks wrong, you can inspect the step where the mistake entered.
`,
      {
        example: {
          title: "Two CTEs: line items, then monthly channel revenue",
          sql: "WITH completed AS (\n  SELECT o.order_id, o.channel, substr(o.order_date, 1, 7) AS month,\n    oi.quantity * oi.unit_price AS line_revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n),\nmonthly AS (\n  SELECT month, channel, SUM(line_revenue) AS revenue\n  FROM completed\n  GROUP BY month, channel\n)\nSELECT month, channel, ROUND(revenue, 2) AS revenue\nFROM monthly\nORDER BY month, channel;",
          caption:
            "completed produces one row per completed line item; monthly rolls it up to one row per month and channel; the final SELECT presents the result.",
        },
      },
    ),
    readStep(
      "r2",
      "Compare rows with a summary from the same CTE",
      `
A very common analysis pattern is: compute a metric per group (one value per order, per customer, per product), then find the rows above or below the overall average.

The average is itself a query over the same CTE:

<code>WHERE order_total &gt; (SELECT AVG(order_total) FROM order_totals)</code>

That inner query is a **scalar subquery**: it returns a single value that the outer <code>WHERE</code> compares against each row. Because the CTE is named, you can reference <code>order_totals</code> twice—once in <code>FROM</code> and once inside the subquery.

The same idea works for any comparison: above the company average, below the category average, top 10%, and so on. Just make sure the average is computed at the **same grain** as the rows you are filtering. Averaging line-item revenue and comparing the result to order totals would compare two different things.
`,
      {
        callout: {
          tone: "tip",
          title: "Test CTEs from the inside out",
          body: "When a query with CTEs returns surprising numbers, run each CTE's inner query on its own with LIMIT 10. Verify its row count and grain (one row per what?) before trusting the final SELECT.",
        },
        example: {
          title: "Completed orders above the average order total",
          sql: "WITH order_totals AS (\n  SELECT o.order_id, SUM(oi.quantity * oi.unit_price) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id\n)\nSELECT order_id, ROUND(order_total, 2) AS order_total\nFROM order_totals\nWHERE order_total > (SELECT AVG(order_total) FROM order_totals)\nORDER BY order_total DESC, order_id;",
          caption:
            "The average completed order total is $115.20, so the query returns the eight orders above it.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Completed orders above average",
      `
Using a CTE named <code>order_totals</code> that computes each **completed** order's total (<code>SUM(quantity × unit_price)</code>), return the completed orders whose total is **strictly greater than the average completed order total**.

Columns:

- <code>order_id</code>
- <code>order_total</code> — rounded to 2 decimals

Sort by <code>order_total</code> descending, then <code>order_id</code> ascending. The starter uses a fixed threshold of 125 instead of comparing to the average.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "WITH order_totals AS (\n  SELECT o.order_id, SUM(oi.quantity * oi.unit_price) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id\n)\nSELECT order_id, ROUND(order_total, 2) AS order_total\nFROM order_totals\nWHERE order_total > 125\nORDER BY order_total DESC, order_id ASC;",
        solution:
          "WITH order_totals AS (\n  SELECT o.order_id, SUM(oi.quantity * oi.unit_price) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id\n)\nSELECT order_id, ROUND(order_total, 2) AS order_total\nFROM order_totals\nWHERE order_total > (SELECT AVG(order_total) FROM order_totals)\nORDER BY order_total DESC, order_id ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter's fixed 125 threshold drops orders 1002 ($122) and 1018 ($120). The task asks for orders above the average order total, which is $115.20.",
          "Replace 125 with a scalar subquery against the same CTE: (SELECT AVG(order_total) FROM order_totals).",
        ],
        explanation:
          "Eight of the 15 completed orders beat the $115.20 average: 1011 ($146.00), 1017 ($142.00), 1016 ($138.00), 1006 ($136.00), 1004 ($134.00), 1001 ($128.00), 1002 ($122.00), and 1018 ($120.00). The CTE computes each order total once, then the main query compares rows against the average of the same CTE.",
      },
    ),
    sqlStep(
      "s2",
      "Monthly subscription MRR and ARPU",
      `
The growth team tracks a subscription business in <code>subscription_activity</code>. Each subscriber has one row per month since signup, with:

- <code>activity_month</code> — the calendar month (for example, <code>2025-03</code>)
- <code>active</code> — 1 if the subscriber was active that month, 0 if they had churned
- <code>mrr</code> — the subscriber's monthly recurring revenue

Churned rows still store the subscriber's old <code>mrr</code> value. Only rows where <code>active = 1</code> count toward monthly revenue.

Using a CTE that computes monthly totals, return one row per month with:

- <code>month</code> — <code>activity_month</code>
- <code>active_subscribers</code> — number of active subscribers
- <code>mrr</code> — total MRR from active subscribers, rounded to 2 decimals
- <code>arpu</code> — average revenue per active subscriber (<code>mrr ÷ active_subscribers</code>), rounded to 2 decimals

Sort by <code>month</code> ascending. The starter counts every row and sums every stored MRR value, including churned subscribers.
`,
      {
        setup: GROWTH_SETUP,
        starter:
          "WITH monthly AS (\n  SELECT activity_month AS month,\n    COUNT(*) AS active_subscribers,\n    SUM(mrr) AS mrr\n  FROM subscription_activity\n  GROUP BY activity_month\n)\nSELECT month,\n  active_subscribers,\n  ROUND(mrr, 2) AS mrr,\n  ROUND(mrr / active_subscribers, 2) AS arpu\nFROM monthly\nORDER BY month;",
        solution:
          "WITH monthly AS (\n  SELECT activity_month AS month,\n    SUM(active) AS active_subscribers,\n    SUM(CASE WHEN active = 1 THEN mrr ELSE 0 END) AS mrr\n  FROM subscription_activity\n  GROUP BY activity_month\n)\nSELECT month,\n  active_subscribers,\n  ROUND(mrr, 2) AS mrr,\n  ROUND(mrr / active_subscribers, 2) AS arpu\nFROM monthly\nORDER BY month;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "In the monthly CTE, active_subscribers should be SUM(active), and MRR should add only active rows: SUM(CASE WHEN active = 1 THEN mrr ELSE 0 END).",
          "With those fixes, mrr / active_subscribers gives monthly ARPU: January 10 / $1,890.00 / $189.00, March 26 / $5,174.00 / $199.00, June 3 / $597.00 / $199.00.",
        ],
        explanation:
          "2025-01: 10 active, $1,890.00 MRR, $189.00 ARPU. 2025-02: 19, $3,781.00, $199.00. 2025-03: 26, $5,174.00, $199.00. 2025-04: 19, $3,781.00, $199.00. 2025-05: 10, $2,090.00, $209.00. 2025-06: 3, $597.00, $199.00. The table keeps a row for every subscriber every month, with active = 0 after churn, so SUM(active) counts survivors and the conditional SUM adds revenue from active subscribers only.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "In <code>WITH first AS ( ... ), second AS ( ... ) SELECT ... FROM second;</code>, which statement is true?",
      [
        "The first CTE can reference the second CTE",
        "The second CTE and the main query can reference the first CTE",
        "Each CTE must start with its own WITH keyword",
        "CTEs are saved in the database and can be reused in later sessions",
      ],
      1,
      "Correct. CTEs are defined in order: a later CTE (and the main query) can reference earlier ones, but not the reverse. Multiple CTEs are separated by commas, and they exist only for that single statement.",
      "Think about definition order: you cannot reference a name that has not been defined yet—and think about how long a CTE lives.",
    ),
  ],
};

const lesson72: Lesson = {
  id: "u7-l2",
  unitId: "unit-7",
  slug: "window-functions",
  number: "7.2",
  title: "Window Functions",
  summary: "Keep every row while attaching group totals, running totals, and rankings.",
  minutes: 22,
  objectives: [
    "Use OVER, PARTITION BY, and ORDER BY inside window functions",
    "Build running totals with aggregate window functions",
    "Rank rows with ROW_NUMBER, RANK, and DENSE_RANK",
    "Filter on a window function by wrapping it in a CTE",
  ],
  steps: [
    readStep(
      "r1",
      "Calculate across rows without collapsing them",
      `
<code>GROUP BY</code> collapses many rows into one. Sometimes you want the opposite: keep every row, but attach a summary calculated across a related set of rows. That is a **window function**—an aggregate (or ranking) computed over a "window" of rows while each row stays at its own grain.

<code>SELECT product_name, category, unit_price, AVG(unit_price) OVER (PARTITION BY category) AS category_avg FROM products;</code>

- <code>OVER (...)</code> marks the expression as a window function.
- <code>PARTITION BY category</code> splits rows into independent windows by category. Without <code>PARTITION BY</code>, the window is the whole result.
- With an aggregate such as <code>AVG</code>, <code>SUM</code>, <code>COUNT</code>, <code>MIN</code>, or <code>MAX</code>, every row keeps its identity and gets the window's value attached.

### Running totals

Adding <code>ORDER BY</code> inside <code>OVER</code> changes the window to a **cumulative frame** from the first row through the current row:

<code>SUM(revenue) OVER (ORDER BY month)</code>

produces a running total. Leave out <code>ORDER BY</code>, and <code>SUM(revenue) OVER ()</code> gives the same grand total on every row. Both are useful—but they answer different questions.
`,
      {
        example: {
          title: "Each product with its category average price",
          sql: "SELECT product_name, category, unit_price,\n  ROUND(AVG(unit_price) OVER (PARTITION BY category), 2) AS category_avg_price,\n  ROUND(unit_price - AVG(unit_price) OVER (PARTITION BY category), 2) AS diff_from_avg\nFROM products\nORDER BY category, unit_price DESC;",
          caption:
            "Every product keeps its own row and gains its category's average price—no GROUP BY needed.",
        },
      },
    ),
    readStep(
      "r2",
      "Ranking rows and comparing neighbors",
      `
Four dedicated window functions rank rows instead of aggregating values:

| Function | Values 90, 85, 85, 70 (descending) | Behavior |
|---|---|---|
| <code>ROW_NUMBER()</code> | 1, 2, 3, 4 | Always unique; ties broken arbitrarily unless you add a tie-breaker to ORDER BY |
| <code>RANK()</code> | 1, 2, 2, 4 | Ties share a position; the next rank leaves a gap |
| <code>DENSE_RANK()</code> | 1, 2, 2, 3 | Ties share a position; no gaps |
| <code>NTILE(n)</code> | — | Splits the window into n roughly equal buckets |

Ranking functions need an <code>ORDER BY</code> inside <code>OVER</code>. Add <code>PARTITION BY</code> to restart the ranking for each group—top products within each category, most recent order per customer, and so on. For deterministic results when values tie, add a unique tie-breaker such as <code>ORDER BY unit_price DESC, product_name ASC</code>.

### Looking backward and forward

<code>LAG(column, 1)</code> returns the value from the previous row in the window; <code>LEAD</code> returns the next one. <code>FIRST_VALUE</code> returns the first row's value. These functions make period-over-period change and funnel step conversion easy—the next lesson uses them directly.

### You cannot filter a window function in WHERE

Window functions are evaluated **after** WHERE, GROUP BY, and HAVING. This fails:

<code>WHERE ROW_NUMBER() OVER (ORDER BY unit_price DESC) &lt;= 3</code>

To keep only the top rows per group, compute the rank in a CTE or subquery, then filter in the outer query:

<code>WITH ranked AS (SELECT ..., ROW_NUMBER() OVER (...) AS rn FROM products) SELECT * FROM ranked WHERE rn &lt;= 2;</code>
`,
      {
        example: {
          title: "Top two most expensive products per category",
          sql: "WITH ranked AS (\n  SELECT product_name, category, unit_price,\n    ROW_NUMBER() OVER (PARTITION BY category ORDER BY unit_price DESC, product_name) AS rn\n  FROM products\n)\nSELECT category, product_name, unit_price, rn AS price_rank\nFROM ranked\nWHERE rn <= 2\nORDER BY category, rn;",
          caption:
            "The window is computed inside the CTE; the outer query filters its result. Stationery has only one product, so it contributes one row.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Rank products within each category",
      `
Return every product with its price rank **within its category**:

- <code>product_name</code>
- <code>category</code>
- <code>unit_price</code>
- <code>price_rank</code> — <code>RANK()</code> ordered by <code>unit_price</code> descending

Sort by <code>category</code> A–Z, then <code>price_rank</code>, then <code>product_name</code> A–Z. The starter ranks products globally across the whole catalog, so its ranks run from 1 to 11.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT product_name, category, unit_price,\n  RANK() OVER (ORDER BY unit_price DESC) AS price_rank\nFROM products\nORDER BY category ASC, price_rank ASC, product_name ASC;",
        solution:
          "SELECT product_name, category, unit_price,\n  RANK() OVER (PARTITION BY category ORDER BY unit_price DESC) AS price_rank\nFROM products\nORDER BY category ASC, price_rank ASC, product_name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add PARTITION BY category inside OVER (...) so each category gets its own ranking window and restarts at 1.",
          "Use RANK() OVER (PARTITION BY category ORDER BY unit_price DESC) AS price_rank.",
        ],
        explanation:
          "Accessories: Weekend Tote (1), Wool Socks (2). Home: Brass Desk Lamp $86 (1), Waffle Throw Blanket $68 (2), Canvas Storage Bin $28 (3), Amber Candle $24 (4). Kitchen: Pour-Over Kettle $48 (1), Cedar Cutting Board $42 (2), Linen Apron $38 (3), Ceramic Mug Set $32 (4). Stationery: Travel Journal (1). No two products in a category share a price here, so RANK and DENSE_RANK coincide; PARTITION BY is what restarts each category at 1.",
      },
    ),
    sqlStep(
      "s2",
      "Running revenue by month",
      `
Using completed orders only, calculate revenue for each calendar month from <code>orders</code> and <code>order_items</code>, then add a running total.

Return:

- <code>month</code> — the first 7 characters of <code>order_date</code>
- <code>revenue</code> — total <code>quantity × unit_price</code> for completed orders in that month, rounded to 2 decimals
- <code>running_revenue</code> — cumulative completed revenue from the first month through the current month, rounded to 2 decimals

Sort by <code>month</code> ascending. The starter uses <code>SUM(revenue) OVER ()</code>, which repeats the grand total on every row instead of accumulating month by month.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "WITH monthly AS (\n  SELECT substr(o.order_date, 1, 7) AS month,\n    SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY substr(o.order_date, 1, 7)\n)\nSELECT month,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(SUM(revenue) OVER (), 2) AS running_revenue\nFROM monthly\nORDER BY month;",
        solution:
          "WITH monthly AS (\n  SELECT substr(o.order_date, 1, 7) AS month,\n    SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY substr(o.order_date, 1, 7)\n)\nSELECT month,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(SUM(revenue) OVER (ORDER BY month), 2) AS running_revenue\nFROM monthly\nORDER BY month;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add ORDER BY month inside OVER (...) so the window frame ends at the current row: SUM(revenue) OVER (ORDER BY month).",
          "Compute the window over the aggregated rows in the CTE—not over raw order items.",
        ],
        explanation:
          "March: $466.00 revenue, $466.00 running. April: $588.00 revenue, $1,054.00 running. May: $674.00 revenue, $1,728.00 running—which matches total completed revenue. Without ORDER BY inside OVER, the window is the entire result and every row shows the $1,728.00 grand total.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "Four values <code>90, 85, 85, 70</code> are ranked in descending order with <code>DENSE_RANK() OVER (ORDER BY value DESC)</code>. What ranks are returned?",
      ["1, 2, 3, 4", "1, 2, 2, 3", "1, 2, 2, 4", "1, 1, 2, 2"],
      1,
      "Correct. Both 85s tie at rank 2, and DENSE_RANK continues at 3 for 70 with no gap. RANK would return 1, 2, 2, 4, and ROW_NUMBER would return 1, 2, 3, 4.",
      "DENSE_RANK gives ties the same rank and does not skip the next number afterward.",
    ),
  ],
};

const lesson73: Lesson = {
  id: "u7-l3",
  unitId: "unit-7",
  slug: "funnels-and-cohort-retention",
  number: "7.3",
  title: "Funnels & Cohort Retention",
  summary: "Measure where users drop off and whether each cohort keeps coming back.",
  minutes: 24,
  objectives: [
    "Calculate step-by-step and overall funnel conversion with LAG and FIRST_VALUE",
    "Build a cohort retention table with GROUP BY",
    "Separate subscriber retention from revenue retention",
  ],
  steps: [
    readStep(
      "r1",
      "Funnel analysis: conversion step by step",
      `
A **funnel** tracks a sequence of actions from first visit to purchase. Each row in <code>funnel_events</code> records one visitor completing one step; <code>funnel_steps</code> lists the steps in order and ensures every defined step appears.

The building blocks:

1. **Count visitors at each step.** Join <code>funnel_steps</code> to event counts with a LEFT JOIN (so steps with zero events would still appear) and order by <code>step_order</code>.
2. **Step conversion** compares a step with the one right before it: <code>100.0 * visitors / LAG(visitors) OVER (ORDER BY step_order)</code>. The first step has no previous row, so LAG returns NULL and its step conversion is NULL.
3. **Overall conversion** compares every step with the first step: <code>100.0 * visitors / FIRST_VALUE(visitors) OVER (ORDER BY step_order)</code>.

Always check the denominator of each rate. A 60% first step can be normal; what matters is where the largest relative drop happens, because that is where product work has the most leverage. In this dataset the steps from signed_up onward each retain roughly 62–67% of the previous step.

> In this dataset each visitor produces at most one event per step, so counting rows equals counting visitors. With real event streams where a user can trigger a step multiple times, use <code>COUNT(DISTINCT visitor_id)</code>.
`,
      {
        example: {
          title: "Full funnel table",
          sql: "WITH step_counts AS (\n  SELECT fs.step, fs.step_order, COUNT(fe.event_id) AS visitors\n  FROM funnel_steps fs\n  LEFT JOIN funnel_events fe ON fe.step = fs.step\n  GROUP BY fs.step, fs.step_order\n)\nSELECT step, visitors,\n  LAG(visitors) OVER (ORDER BY step_order) AS previous_step_visitors,\n  ROUND(100.0 * visitors / LAG(visitors) OVER (ORDER BY step_order), 1) AS step_conversion_pct,\n  ROUND(100.0 * visitors / FIRST_VALUE(visitors) OVER (ORDER BY step_order), 1) AS overall_conversion_pct\nFROM step_counts\nORDER BY step_order;",
          caption:
            "LAG gives the previous step's count; FIRST_VALUE gives the top of the funnel. NULL for the first step's conversion is expected.",
        },
      },
    ),
    readStep(
      "r2",
      "Cohorts and retention",
      `
A **cohort** is a group of users defined by when they started. Here, each subscriber is grouped by <code>signup_month</code>. <code>subscription_activity</code> has one row per subscriber per month since signup, described by <code>month_number</code> (0 = signup month, 1 = one month later, and so on).

**Retention** asks: of the subscribers who started in that cohort, how many were active in month N?

<code>retention_pct = 100.0 * active subscribers in month N / subscribers in the cohort</code>

Two cautions with this table:

- **Only active rows count as revenue.** Churned subscribers still have a row with <code>active = 0</code> and their old <code>mrr</code> stored. Total active MRR is <code>SUM(CASE WHEN active = 1 THEN mrr ELSE 0 END)</code>; plain <code>SUM(mrr)</code> would count everyone forever.
- **Logo retention is not revenue retention.** Logo (subscriber) retention divides active subscribers by the cohort size. Net revenue retention divides active MRR in month N by the cohort's MRR at month 0. If higher-value subscribers stay while lower-value ones churn, revenue retention can be higher than logo retention.

Retention often stabilizes after the first month or two. A cohort table—one row per cohort per month—shows whether later cohorts retain better or worse than earlier ones, which a single overall average would hide.
`,
      {
        example: {
          title: "Cohort retention by month",
          sql: "SELECT signup_month, month_number,\n  COUNT(*) AS cohort_size,\n  SUM(active) AS active_subscribers,\n  ROUND(100.0 * SUM(active) / COUNT(*), 1) AS retention_pct,\n  SUM(CASE WHEN active = 1 THEN mrr ELSE 0 END) AS active_mrr\nFROM subscription_activity\nGROUP BY signup_month, month_number\nORDER BY signup_month, month_number;",
          caption:
            "Each of the three cohorts starts with 10 subscribers and retains 10, 9, 7, and 3 at months 0–3: 100%, 90%, 70%, and 30%. Active MRR differs by cohort even when retention is identical.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Funnel conversion table",
      `
Build a step-by-step funnel table from <code>funnel_steps</code> and <code>funnel_events</code>. Each visitor has at most one event per step, so counting events counts visitors.

Return:

- <code>step</code>
- <code>step_order</code>
- <code>visitors</code> — number of events for that step
- <code>step_conversion_pct</code> — visitors ÷ previous step's visitors × 100, rounded to 1 decimal (NULL for the first step)
- <code>overall_conversion_pct</code> — visitors ÷ first step's visitors × 100, rounded to 1 decimal

Order by <code>step_order</code> ascending. Start from <code>funnel_steps</code> with a LEFT JOIN so every defined step appears. The starter uses <code>LEAD</code> instead of <code>LAG</code> and divides by the total of all events for overall conversion.
`,
      {
        setup: GROWTH_SETUP,
        starter:
          "WITH step_counts AS (\n  SELECT fs.step, fs.step_order, COUNT(fe.event_id) AS visitors\n  FROM funnel_steps fs\n  LEFT JOIN funnel_events fe ON fe.step = fs.step\n  GROUP BY fs.step, fs.step_order\n)\nSELECT step, step_order, visitors,\n  ROUND(100.0 * visitors / LEAD(visitors) OVER (ORDER BY step_order), 1) AS step_conversion_pct,\n  ROUND(100.0 * visitors / SUM(visitors) OVER (), 1) AS overall_conversion_pct\nFROM step_counts\nORDER BY step_order;",
        solution:
          "WITH step_counts AS (\n  SELECT fs.step, fs.step_order, COUNT(fe.event_id) AS visitors\n  FROM funnel_steps fs\n  LEFT JOIN funnel_events fe ON fe.step = fs.step\n  GROUP BY fs.step, fs.step_order\n)\nSELECT step, step_order, visitors,\n  ROUND(100.0 * visitors / LAG(visitors) OVER (ORDER BY step_order), 1) AS step_conversion_pct,\n  ROUND(100.0 * visitors / FIRST_VALUE(visitors) OVER (ORDER BY step_order), 1) AS overall_conversion_pct\nFROM step_counts\nORDER BY step_order;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "LEAD looks at the next step, so it puts the wrong denominator on every row—and returns NULL for the last step instead of the first. Switch to LAG.",
          "For overall conversion the denominator is the first step's visitors (30), not the sum of all step events: FIRST_VALUE(visitors) OVER (ORDER BY step_order).",
        ],
        explanation:
          "visited: 30 visitors, NULL step conversion, 100.0% overall. signed_up: 18, 60.0%, 60.0%. added_to_cart: 12, 66.7%, 40.0%. started_checkout: 8, 66.7%, 26.7%. purchased: 5, 62.5%, 16.7%. The largest relative drop is the very first step, visited → signed_up at 60.0%.",
      },
    ),
    sqlStep(
      "s2",
      "Cohort retention table",
      `
Build the retention table for all three signup cohorts in <code>subscription_activity</code>. For each <code>signup_month</code> and <code>month_number</code>, return:

- <code>signup_month</code>
- <code>month_number</code>
- <code>cohort_size</code> — number of subscribers in the cohort that month
- <code>active_subscribers</code> — how many were active
- <code>retention_pct</code> — active_subscribers ÷ cohort_size × 100, rounded to 1 decimal
- <code>mrr</code> — total MRR from **active** subscribers only

Sort by <code>signup_month</code> ascending, then <code>month_number</code> ascending. The starter calculates retention correctly but sums <code>mrr</code> over every row, so churned subscribers keep contributing revenue.
`,
      {
        setup: GROWTH_SETUP,
        starter:
          "SELECT signup_month, month_number,\n  COUNT(*) AS cohort_size,\n  SUM(active) AS active_subscribers,\n  ROUND(100.0 * SUM(active) / COUNT(*), 1) AS retention_pct,\n  SUM(mrr) AS mrr\nFROM subscription_activity\nGROUP BY signup_month, month_number\nORDER BY signup_month, month_number;",
        solution:
          "SELECT signup_month, month_number,\n  COUNT(*) AS cohort_size,\n  SUM(active) AS active_subscribers,\n  ROUND(100.0 * SUM(active) / COUNT(*), 1) AS retention_pct,\n  SUM(CASE WHEN active = 1 THEN mrr ELSE 0 END) AS mrr\nFROM subscription_activity\nGROUP BY signup_month, month_number\nORDER BY signup_month, month_number;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Replace SUM(mrr) with SUM(CASE WHEN active = 1 THEN mrr ELSE 0 END) so churned subscribers contribute 0.",
          "Keep the rest of the query: active_subscribers already uses SUM(active), and retention_pct already divides by the cohort size.",
        ],
        explanation:
          "Every cohort starts with 10 subscribers and retains 10, 9, 7, and 3 at months 0–3: 100.0%, 90.0%, 70.0%, 30.0%. Active MRR tells a different story by cohort: January falls to $597 (31.6% of its $1,890 starting MRR), February to $597 (30.0% of $1,990), and March to $597 (28.6% of $2,090). The starter's SUM(mrr) counted churned subscribers' stored MRR, so every month looked like $1,890, $1,990, or $2,090 forever.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "The 2025-03 cohort starts with 10 subscribers and $2,090 in monthly recurring revenue. At month 2, 7 subscribers are active with combined active MRR of $1,493. What are its subscriber retention and net revenue retention?",
      [
        "70.0% subscriber retention and 71.4% revenue retention",
        "70.0% subscriber retention and 100.0% revenue retention",
        "30.0% subscriber retention and 71.4% revenue retention",
        "100.0% subscriber retention and 70.0% revenue retention",
      ],
      0,
      "Correct. 7 of 10 subscribers remain, so subscriber retention is 70.0%. Active MRR of $1,493 divided by the starting $2,090 is 71.4%: higher-value subscribers stayed, so revenue held up slightly better than headcount.",
      "Count active subscribers for the first rate, then divide active MRR by the cohort's month-0 MRR for the second.",
    ),
  ],
};

const lesson74: Lesson = {
  id: "u7-l4",
  unitId: "unit-7",
  slug: "ab-test-analysis",
  number: "7.4",
  title: "A/B Test Analysis",
  summary: "Compare control and treatment, compute relative lift, and read segments with healthy skepticism.",
  minutes: 24,
  objectives: [
    "Summarize an experiment at the user level with CVR, revenue, and ARPU",
    "Calculate relative lift correctly",
    "Interpret segment results without overclaiming",
  ],
  steps: [
    readStep(
      "r1",
      "Experiments: one row per user",
      `
An **A/B test** randomly splits users into a control group and a treatment group, then compares an outcome. <code>experiment_users</code> has one row per user:

- <code>variant</code> — <code>'control'</code> or <code>'treatment'</code>
- <code>device</code> — <code>'desktop'</code> or <code>'mobile'</code>
- <code>converted</code> — 1 if the user converted, 0 otherwise
- <code>revenue</code> — revenue from that user (0 if they did not convert)

Start with one row per variant:

- **Conversion rate (CVR):** <code>SUM(converted) / COUNT(*)</code> × 100. Keep all users—rows with converted = 0 are part of the denominator.
- **Revenue:** <code>SUM(revenue)</code>.
- **ARPU (average revenue per user):** <code>AVG(revenue)</code> = revenue ÷ users. Every user is included, whether they converted or not.

A common mistake is <code>COUNT(converted)</code>: because <code>converted</code> is 0 or 1—never NULL—that counts every user, not just converters. Use <code>SUM(converted)</code> (or <code>COUNT(CASE WHEN converted = 1 THEN 1 END)</code>).

Check the grain before choosing a metric. If the table stored one row per session, dividing conversions by rows would give a session rate, not a user rate; conclusions about the experiment should be drawn at the unit that was randomized.
`,
      {
        example: {
          title: "Experiment scorecard by variant",
          sql: "SELECT variant,\n  COUNT(*) AS users,\n  SUM(converted) AS conversions,\n  ROUND(100.0 * SUM(converted) / COUNT(*), 1) AS cvr_pct,\n  ROUND(SUM(revenue), 2) AS revenue,\n  ROUND(AVG(revenue), 2) AS arpu\nFROM experiment_users\nGROUP BY variant\nORDER BY variant;",
          caption:
            "Control: 7 of 20 users converted (35.0%), $323 revenue, $16.15 ARPU. Treatment: 10 of 20 (50.0%), $580 revenue, $29.00 ARPU.",
        },
      },
    ),
    readStep(
      "r2",
      "Lifts, segments, and healthy skepticism",
      `
Comparing raw numbers is not enough. We express the treatment's movement as **lift**—the relative change from control:

<code>lift_pct = 100 * (treatment_value − control_value) / control_value</code>

With the scorecard above:

- CVR lift: (50.0 − 35.0) / 35.0 × 100 = **42.9%**
- ARPU lift: (29.00 − 16.15) / 16.15 × 100 = **79.6%**

Be careful with units. The CVR difference is 15 *percentage points*, which is a 42.9% *relative* lift. Saying "CVR rose 15%" is wrong; saying "42.9 percentage points" would also be wrong.

A tidy way to calculate lifts is to compute each variant's rates in a CTE and join that CTE to itself—one copy filtered to control, one to treatment. After computing the overall lift, slice by meaningful dimensions such as <code>device</code>. But remember:

- **Small segments are noisy.** Ten users per device/variant cell cannot support a firm conclusion on its own.
- **Segment findings are hypotheses.** "It worked only on mobile" is a reason to run a targeted follow-up test, not proof about all mobile users.
- **Random assignment matters.** If the groups differ systematically before the test, the lift is not causal. Balanced groups (both have 20 users and the same 10/10 device split) are easier to compare.
- **Check guardrail metrics.** Higher conversions with much lower revenue per user would not be a win.

Segments can even reverse the overall story—treatment wins overall yet does worse on desktop and far better on mobile. Reporting the segment split is more honest than hiding it.
`,
      {
        example: {
          title: "Relative lift from a self-joined CTE",
          sql: "WITH summary AS (\n  SELECT variant, COUNT(*) AS users, SUM(converted) AS conversions, SUM(revenue) AS revenue\n  FROM experiment_users\n  GROUP BY variant\n),\nrates AS (\n  SELECT variant, 1.0 * conversions / users AS cvr, revenue / users AS arpu\n  FROM summary\n)\nSELECT\n  ROUND(100.0 * (t.cvr / c.cvr - 1), 1) AS cvr_lift_pct,\n  ROUND(100.0 * (t.arpu / c.arpu - 1), 1) AS arpu_lift_pct\nFROM rates c\nJOIN rates t ON c.variant = 'control' AND t.variant = 'treatment';",
          caption: "cvr_lift_pct = 42.9 and arpu_lift_pct = 79.6.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Variant scorecard",
      `
Summarize the A/B test by variant. For each <code>variant</code>, return:

- <code>variant</code>
- <code>users</code> — number of users
- <code>conversions</code> — number of users who converted
- <code>cvr_pct</code> — conversions ÷ users × 100, rounded to 1 decimal
- <code>revenue</code> — total revenue, rounded to 2 decimals
- <code>arpu</code> — revenue ÷ users, rounded to 2 decimals

Sort by <code>variant</code> A–Z. The starter uses <code>COUNT(converted)</code>, which counts every user because the column is never NULL.
`,
      {
        setup: GROWTH_SETUP,
        starter:
          "SELECT variant,\n  COUNT(*) AS users,\n  COUNT(converted) AS conversions,\n  ROUND(100.0 * COUNT(converted) / COUNT(*), 1) AS cvr_pct,\n  ROUND(SUM(revenue), 2) AS revenue,\n  ROUND(AVG(revenue), 2) AS arpu\nFROM experiment_users\nGROUP BY variant\nORDER BY variant;",
        solution:
          "SELECT variant,\n  COUNT(*) AS users,\n  SUM(converted) AS conversions,\n  ROUND(100.0 * SUM(converted) / COUNT(*), 1) AS cvr_pct,\n  ROUND(SUM(revenue), 2) AS revenue,\n  ROUND(AVG(revenue), 2) AS arpu\nFROM experiment_users\nGROUP BY variant\nORDER BY variant;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Replace COUNT(converted) with SUM(converted) in both conversions and cvr_pct.",
          "Keep COUNT(*) for users—every row is a user, including those with converted = 0.",
        ],
        explanation:
          "control: 20 users, 7 conversions, 35.0% CVR, $323.00 revenue, $16.15 ARPU. treatment: 20 users, 10 conversions, 50.0% CVR, $580.00 revenue, $29.00 ARPU. SUM(converted) adds up the 1s; COUNT(converted) only checks that the value is not NULL and returns 20 for both variants.",
      },
    ),
    sqlStep(
      "s2",
      "Overall lift",
      `
Compute how much the treatment improved over control. Return **one row** with:

- <code>cvr_lift_pct</code> — relative lift in conversion rate: (treatment CVR − control CVR) ÷ control CVR × 100, rounded to 1 decimal
- <code>arpu_lift_pct</code> — relative lift in ARPU: (treatment ARPU − control ARPU) ÷ control ARPU × 100, rounded to 1 decimal

Build per-variant rates in a CTE, then compare control and treatment. The starter computes the absolute difference in percentage points (and in dollars) instead of the relative lift.
`,
      {
        setup: GROWTH_SETUP,
        starter:
          "WITH summary AS (\n  SELECT variant, COUNT(*) AS users, SUM(converted) AS conversions, SUM(revenue) AS revenue\n  FROM experiment_users\n  GROUP BY variant\n)\nSELECT\n  ROUND(MAX(CASE WHEN variant = 'treatment' THEN 100.0 * conversions / users END)\n    - MAX(CASE WHEN variant = 'control' THEN 100.0 * conversions / users END), 1) AS cvr_lift_pct,\n  ROUND(MAX(CASE WHEN variant = 'treatment' THEN revenue / users END)\n    - MAX(CASE WHEN variant = 'control' THEN revenue / users END), 1) AS arpu_lift_pct\nFROM summary;",
        solution:
          "WITH summary AS (\n  SELECT variant, COUNT(*) AS users, SUM(converted) AS conversions, SUM(revenue) AS revenue\n  FROM experiment_users\n  GROUP BY variant\n),\nrates AS (\n  SELECT variant,\n    1.0 * conversions / users AS cvr,\n    revenue / users AS arpu\n  FROM summary\n)\nSELECT\n  ROUND(100.0 * (t.cvr / c.cvr - 1), 1) AS cvr_lift_pct,\n  ROUND(100.0 * (t.arpu / c.arpu - 1), 1) AS arpu_lift_pct\nFROM rates c\nJOIN rates t ON c.variant = 'control' AND t.variant = 'treatment';",
        compareColumns: true,
        hints: [
          "Compute rates in a CTE: cvr = 1.0 * conversions / users and arpu = revenue / users. Then join that CTE to itself—one copy for control, one for treatment.",
          "Relative lift divides the difference by the control value: t.cvr / c.cvr − 1, then multiply by 100. Do the same for ARPU.",
        ],
        explanation:
          "Treatment CVR is 50.0% vs 35.0%, so (0.50 / 0.35 − 1) × 100 = 42.9%. Treatment ARPU is $29.00 vs $16.15, a 79.6% lift. The starter's 15.0 and 12.85 are absolute gaps; relative lift answers 'how much better, as a percentage of the control baseline?'",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "The overall treatment lift looks strong: 50.0% vs 35.0% CVR and $29.00 vs $16.15 ARPU. Now look at the device split: on desktop, control converted 3 of 10 with $12.70 ARPU while treatment converted 1 of 10 with $3.90 ARPU; on mobile, control converted 4 of 10 with $19.60 ARPU while treatment converted 9 of 10 with $54.10 ARPU. Which conclusion is most defensible?",
      [
        "Treatment is worse on every device, so the overall result must be an error.",
        "Treatment's overall gain came from mobile, where it did far better; on desktop it did worse, and with only 10 users per cell the mobile result deserves a follow-up test.",
        "Treatment proves that 90% of mobile users will convert in the future.",
        "The desktop result can be ignored because it disagrees with the overall average.",
      ],
      1,
      "Correct. The overall gain in this sample is not spread evenly: on desktop, treatment converted less and earned less per user, while on mobile it converted 9 of 10. With only 10 users per device/variant cell, the segment results are noisy—promising on mobile, mixed on desktop, and worth testing further.",
      "Compare control and treatment inside each device row before accepting the overall average.",
    ),
    readStep(
      "r3",
      "A/B rigor: guardrails, novelty, power & LTV",
      `
Calculating relative lift is the *start* of an experiment readout, not the finish line. Before telling a VP to ship, Senior Product Analysts and PMs check four things:

### 1. Sample size & statistical significance
A 9-of-10 mobile win looks exciting, yet with **n = 10 per cell** a single flip moves CVR by 10 percentage points. Always report sample size (\`users\`) and never ship on noisy, underpowered cells — run a power calculation *before* launching (baseline CVR, minimum detectable effect, α = 0.05, power = 80%).

### 2. Guardrail metrics
A treatment that boosts conversion by removing a confirmation step can silently **increase refunds, support tickets, or churn**. Pair your primary metric (CVR / ARPU) with at least one guardrail metric (refund rate, page latency, margin per order).

### 3. Novelty effect & peaking
Users often click a shiny new checkout layout out of curiosity during week 1, then revert by week 3. Run experiments across full **weekly cycles** (weekday + weekend traffic) and resist stopping early the first time a p-value dips below 0.05.

### 4. LTV, payback & DAU/WAU/MAU context
One-off revenue lifts can mislead subscription businesses. Track cumulative cohort **LTV** relative to **CAC** (payback period in months), and check **\`DAU / MAU\` stickiness** to separate genuine engagement gains from short-term mix shifts (Simpson's Paradox).
`,
    ),
  ],
};

export const unit7Lessons: Lesson[] = [lesson71, lesson72, lesson73, lesson74];

export const unit7Project: Project = {
  id: "p7",
  unitId: "unit-7",
  slug: "harbor-goods-growth-review",
  title: "Harbor Goods Growth Review",
  summary: "Combine revenue, marketing, funnel, subscription, and experiment data in one analyst-grade review.",
  overview: `
You have joined Harbor Goods as its first data analyst. Leadership wants a growth review that answers five questions with trustworthy numbers: How big is the business? Which channels are efficient? Where does profit come from? Where do users drop off? And do cohorts and the latest experiment support investing further?

This project uses the **complete Harbor Goods dataset**: the e-commerce tables from earlier units plus growth tables for the acquisition funnel, subscriptions, and an A/B test. Each task runs on a fresh copy of the data.

### Tables available

| Group | Tables |
|---|---|
| Commerce | <code>customers</code>, <code>products</code>, <code>orders</code>, <code>order_items</code>, <code>marketing_spend</code> |
| Funnel | <code>funnel_steps</code> (5 ordered steps), <code>funnel_events</code> (one row per visitor per completed step) |
| Subscriptions | <code>subscription_activity</code> (one row per subscriber per month since signup, with <code>active</code>, <code>mrr</code>, <code>signup_month</code>, <code>month_number</code>) |
| Experiment | <code>experiment_users</code> (one row per user: <code>variant</code>, <code>device</code>, <code>converted</code>, <code>revenue</code>) |

### Conventions

- Revenue counts <b>completed</b> orders only, using <code>quantity × unit_price</code>.
- Round percentages and ratios to 1 decimal unless a task says otherwise; round money to 2 decimals.
- Churned subscription rows keep their old <code>mrr</code> value—count MRR only where <code>active = 1</code>.
`,
  minutes: 55,
  difficulty: "Guided",
  skills: ["CTEs", "window functions", "funnels", "cohort retention", "A/B testing", "ROAS"],
  tasks: [
    sqlStep(
      "t1",
      "Executive revenue summary",
      `
Leadership's first question is simply "how big is the business?" Return **one summary row** for completed orders with:

- <code>completed_orders</code> — number of completed orders
- <code>completed_revenue</code> — total revenue, rounded to 2 decimals
- <code>avg_order_value</code> — revenue ÷ completed orders, rounded to 2 decimals
- <code>buying_customers</code> — number of distinct customers with at least one completed order

Compute one total per completed order in a CTE named <code>order_totals</code>, then aggregate it. The starter forgets the status filter, so cancelled, refunded, and pending orders leak into every number.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "WITH order_totals AS (\n  SELECT o.order_id, o.customer_id, SUM(oi.quantity * oi.unit_price) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  GROUP BY o.order_id, o.customer_id\n)\nSELECT COUNT(*) AS completed_orders,\n  ROUND(SUM(order_total), 2) AS completed_revenue,\n  ROUND(SUM(order_total) / COUNT(*), 2) AS avg_order_value,\n  COUNT(DISTINCT customer_id) AS buying_customers\nFROM order_totals;",
        solution:
          "WITH order_totals AS (\n  SELECT o.order_id, o.customer_id, SUM(oi.quantity * oi.unit_price) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id, o.customer_id\n)\nSELECT COUNT(*) AS completed_orders,\n  ROUND(SUM(order_total), 2) AS completed_revenue,\n  ROUND(SUM(order_total) / COUNT(*), 2) AS avg_order_value,\n  COUNT(DISTINCT customer_id) AS buying_customers\nFROM order_totals;",
        compareColumns: true,
        hints: [
          "Add WHERE o.status = 'completed' inside the order_totals CTE, before GROUP BY.",
          "The rest of the query is already at the correct grain: one row in order_totals per completed order, then COUNT, SUM, and COUNT(DISTINCT customer_id) across those rows.",
        ],
        explanation:
          "15 completed orders, $1,728.00 revenue, $115.20 average order value, and 8 buying customers. The starter included 1 cancelled, 1 refunded, and 1 pending order, inflating the results to 18 orders, $1,916.00 revenue, $106.44 AOV, and 10 buyers.",
      },
    ),
    sqlStep(
      "t2",
      "Channel efficiency scorecard",
      `
For each marketing <code>channel</code>, return completed-order performance and spend:

- <code>channel</code>
- <code>completed_orders</code> — distinct completed orders attributed to the channel
- <code>revenue</code> — completed revenue, rounded to 2 decimals
- <code>spend</code> — total marketing spend across all months, rounded to 2 decimals
- <code>cpa</code> — spend ÷ completed orders, rounded to 2 decimals
- <code>roas</code> — revenue ÷ spend, rounded to 2 decimals, or NULL when spend is 0

Sort by <code>revenue</code> descending, then <code>channel</code> A–Z. The starter joins <code>orders</code>, <code>order_items</code>, and <code>marketing_spend</code> in one query, so every order line is paired with every monthly spend row for its channel and both revenue and spend are multiplied.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "SELECT o.channel,\n  COUNT(DISTINCT o.order_id) AS completed_orders,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue,\n  ROUND(SUM(ms.spend), 2) AS spend,\n  ROUND(SUM(ms.spend) / COUNT(DISTINCT o.order_id), 2) AS cpa,\n  ROUND(SUM(oi.quantity * oi.unit_price) / NULLIF(SUM(ms.spend), 0), 2) AS roas\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN marketing_spend ms ON ms.channel = o.channel\nWHERE o.status = 'completed'\nGROUP BY o.channel\nORDER BY revenue DESC, o.channel ASC;",
        solution:
          "WITH revenue AS (\n  SELECT o.channel,\n    COUNT(DISTINCT o.order_id) AS completed_orders,\n    SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.channel\n),\nspend AS (\n  SELECT channel, SUM(spend) AS spend\n  FROM marketing_spend\n  GROUP BY channel\n)\nSELECT r.channel,\n  r.completed_orders,\n  ROUND(r.revenue, 2) AS revenue,\n  ROUND(s.spend, 2) AS spend,\n  ROUND(s.spend / r.completed_orders, 2) AS cpa,\n  CASE WHEN s.spend > 0 THEN ROUND(r.revenue / s.spend, 2) ELSE NULL END AS roas\nFROM revenue r\nJOIN spend s ON s.channel = r.channel\nORDER BY revenue DESC, r.channel ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Never join orders to order_items and marketing_spend in the same query. Aggregate completed revenue per channel in one CTE and total spend per channel in another, then join the two summaries on channel.",
          "CPA = spend ÷ completed_orders. For ROAS use CASE WHEN s.spend > 0 THEN ROUND(r.revenue / s.spend, 2) ELSE NULL END so organic's zero spend produces NULL rather than a division error.",
        ],
        explanation:
          "email: 4 orders, $554.00 revenue, $1,050.00 spend, $262.50 CPA, 0.53 ROAS. organic: 5 orders, $542.00 revenue, $0.00 spend, $0.00 CPA, NULL ROAS. paid_search: 3 orders, $340.00 revenue, $4,400.00 spend, $1,466.67 CPA, 0.08 ROAS. social: 3 orders, $292.00 revenue, $2,800.00 spend, $933.33 CPA, 0.10 ROAS. Paid search spends the most and returns the least first-order revenue per dollar; organic has no spend, so its ROAS is undefined (NULL), not infinite.",
      },
    ),
    sqlStep(
      "t3",
      "Category profit pool",
      `
Revenue is not profit. For each product <code>category</code> on completed orders, return:

- <code>category</code>
- <code>units_sold</code> — total quantity sold
- <code>revenue</code> — rounded to 2 decimals
- <code>gross_profit</code> — <code>SUM(quantity × (unit_price − unit_cost))</code>, rounded to 2 decimals
- <code>gross_margin_pct</code> — gross_profit ÷ revenue × 100, rounded to 1 decimal

Sort by <code>gross_profit</code> descending, then <code>category</code> A–Z. The starter computes the right formulas but forgets to restrict to completed orders.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "SELECT p.category,\n  SUM(oi.quantity) AS units_sold,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue,\n  ROUND(SUM(oi.quantity * (oi.unit_price - p.unit_cost)), 2) AS gross_profit,\n  ROUND(100.0 * SUM(oi.quantity * (oi.unit_price - p.unit_cost)) / SUM(oi.quantity * oi.unit_price), 1) AS gross_margin_pct\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nGROUP BY p.category\nORDER BY gross_profit DESC, p.category ASC;",
        solution:
          "SELECT p.category,\n  SUM(oi.quantity) AS units_sold,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue,\n  ROUND(SUM(oi.quantity * (oi.unit_price - p.unit_cost)), 2) AS gross_profit,\n  ROUND(100.0 * SUM(oi.quantity * (oi.unit_price - p.unit_cost)) / SUM(oi.quantity * oi.unit_price), 1) AS gross_margin_pct\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'completed'\nGROUP BY p.category\nORDER BY gross_profit DESC, p.category ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add WHERE o.status = 'completed' before GROUP BY p.category.",
          "Gross profit per line is quantity × (unit_price − unit_cost), and margin compares total gross profit to total revenue—not an average of line-level percentages.",
        ],
        explanation:
          "Home: 18 units, $814.00 revenue, $510.00 gross profit, 62.7% margin. Kitchen: 13 units, $520.00, $313.00, 60.2%. Accessories: 11 units, $306.00, $201.00, 65.7%. Stationery: 4 units, $88.00, $60.00, 68.2%. Home is the largest profit pool in dollars; Stationery and Accessories have higher margin percentages but far fewer sales.",
      },
    ),
    sqlStep(
      "t4",
      "Funnel conversion by acquisition source",
      `
The growth team wants to compare the two acquisition sources in <code>funnel_events</code>. Each visitor has at most one event per step. For each <code>source</code>, return:

- <code>source</code>
- <code>visitors</code> — events for <code>'visited'</code>
- <code>signed_up</code> — events for <code>'signed_up'</code>
- <code>purchased</code> — events for <code>'purchased'</code>
- <code>visit_to_signup_pct</code> — signed_up ÷ visitors × 100, rounded to 1 decimal
- <code>signup_to_purchase_pct</code> — purchased ÷ signed_up × 100, rounded to 1 decimal
- <code>visit_to_purchase_pct</code> — purchased ÷ visitors × 100, rounded to 1 decimal

Sort by <code>source</code> A–Z. The starter calculates the signup→purchase rate with visitors as the denominator.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "SELECT source,\n  SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END) AS visitors,\n  SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END) AS signed_up,\n  SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) AS purchased,\n  ROUND(100.0 * SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END), 1) AS visit_to_signup_pct,\n  ROUND(100.0 * SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END), 1) AS signup_to_purchase_pct,\n  ROUND(100.0 * SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END), 1) AS visit_to_purchase_pct\nFROM funnel_events\nGROUP BY source\nORDER BY source ASC;",
        solution:
          "SELECT source,\n  SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END) AS visitors,\n  SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END) AS signed_up,\n  SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) AS purchased,\n  ROUND(100.0 * SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END), 1) AS visit_to_signup_pct,\n  ROUND(100.0 * SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END), 1) AS signup_to_purchase_pct,\n  ROUND(100.0 * SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END), 1) AS visit_to_purchase_pct\nFROM funnel_events\nGROUP BY source\nORDER BY source ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The signup→purchase rate has signed_up as its denominator, not visitors. Change that one divisor: / SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END).",
          "Leave visit_to_signup_pct (over visitors) and visit_to_purchase_pct (over visitors) as they are.",
        ],
        explanation:
          "organic: 20 visitors, 12 signups, 4 purchases — 60.0% visit→signup, 33.3% signup→purchase, 20.0% visit→purchase. paid: 10 visitors, 6 signups, 1 purchase — 60.0%, 16.7%, 10.0%. Both sources get visitors to sign up at the same 60.0% rate, but organic turns signups into purchases twice as often. The starter's 20.0% and 10.0% for signup→purchase were just the visit→purchase rate duplicated under a different name.",
      },
    ),
    sqlStep(
      "t5",
      "Cohort health: subscribers vs revenue",
      `
The subscription team wants to know whether retention and revenue hold up together. For each signup cohort and each month **from month 1 through month 3**, return:

- <code>signup_month</code>
- <code>month_number</code>
- <code>active_subscribers</code>
- <code>retention_pct</code> — active subscribers ÷ cohort size at month 0 × 100, rounded to 1 decimal
- <code>active_mrr</code> — MRR from active subscribers only
- <code>revenue_retention_pct</code> — active MRR ÷ the cohort's month-0 MRR × 100, rounded to 1 decimal

Sort by <code>signup_month</code> ascending, then <code>month_number</code> ascending. Use a CTE for cohort-month totals and a window function to carry each cohort's month-0 size and MRR alongside later months. The starter sums <code>mrr</code> across all rows, including churned subscribers, so revenue retention stays at 100.0%.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "WITH cohort_months AS (\n  SELECT signup_month, month_number,\n    SUM(active) AS active_subscribers,\n    SUM(mrr) AS active_mrr\n  FROM subscription_activity\n  GROUP BY signup_month, month_number\n),\nwith_start AS (\n  SELECT signup_month, month_number, active_subscribers, active_mrr,\n    MAX(CASE WHEN month_number = 0 THEN active_mrr END) OVER (PARTITION BY signup_month) AS starting_mrr,\n    MAX(CASE WHEN month_number = 0 THEN active_subscribers END) OVER (PARTITION BY signup_month) AS cohort_size\n  FROM cohort_months\n)\nSELECT signup_month, month_number,\n  active_subscribers,\n  ROUND(100.0 * active_subscribers / cohort_size, 1) AS retention_pct,\n  active_mrr,\n  ROUND(100.0 * active_mrr / starting_mrr, 1) AS revenue_retention_pct\nFROM with_start\nWHERE month_number >= 1\nORDER BY signup_month, month_number;",
        solution:
          "WITH cohort_months AS (\n  SELECT signup_month, month_number,\n    SUM(active) AS active_subscribers,\n    SUM(CASE WHEN active = 1 THEN mrr ELSE 0 END) AS active_mrr\n  FROM subscription_activity\n  GROUP BY signup_month, month_number\n),\nwith_start AS (\n  SELECT signup_month, month_number, active_subscribers, active_mrr,\n    MAX(CASE WHEN month_number = 0 THEN active_mrr END) OVER (PARTITION BY signup_month) AS starting_mrr,\n    MAX(CASE WHEN month_number = 0 THEN active_subscribers END) OVER (PARTITION BY signup_month) AS cohort_size\n  FROM cohort_months\n)\nSELECT signup_month, month_number,\n  active_subscribers,\n  ROUND(100.0 * active_subscribers / cohort_size, 1) AS retention_pct,\n  active_mrr,\n  ROUND(100.0 * active_mrr / starting_mrr, 1) AS revenue_retention_pct\nFROM with_start\nWHERE month_number >= 1\nORDER BY signup_month, month_number;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Change active_mrr in the cohort_months CTE to SUM(CASE WHEN active = 1 THEN mrr ELSE 0 END) so churned subscribers contribute 0.",
          "Once active_mrr is correct, starting_mrr (the month-0 value carried across the cohort with MAX ... OVER) is also correct, so revenue_retention_pct fixes itself.",
        ],
        explanation:
          "January: month 1 90.0% subscriber retention and 94.8% revenue retention ($1,791 of $1,890); month 2 70.0% and 68.4%; month 3 30.0% and 31.6%. February: 90.0%/90.0%, 70.0%/70.0%, 30.0%/30.0%. March: 90.0%/85.7%, 70.0%/71.4%, 30.0%/28.6%. Subscriber retention is identical across cohorts, while revenue retention differs because each cohort's mix of price points differs. The starter's SUM(mrr) counted churned subscribers' stored MRR, pinning revenue retention at 100.0%.",
      },
    ),
  ],
};

export const unit7Quiz: Quiz = {
  id: "q7",
  unitId: "unit-7",
  slug: "unit-7-real-data-analysis",
  title: "Unit 7 Quiz: Analyzing Real Data",
  description: "Check your grasp of CTEs, window functions, funnels, cohort retention, and experiment analysis.",
  minutes: 8,
  passPercent: 70,
  questions: [
    {
      id: "q7-1",
      prompt:
        "In <code>WITH first AS ( ... ), second AS ( ... ) SELECT ... FROM second;</code>, which references are valid?",
      options: [
        "first can reference second, and the main query can reference only first",
        "second can reference first, and the main query can reference both first and second",
        "Only the main query can reference either CTE; CTEs cannot reference each other",
        "Neither CTE can be referenced more than once",
      ],
      correctIndex: 1,
      explanation:
        "CTEs are visible to later CTEs and to the main query. Each CTE can also be referenced multiple times in the same statement.",
    },
    {
      id: "q7-2",
      prompt:
        "What does <code>SELECT order_id, customer_id, SUM(amount) OVER (PARTITION BY customer_id) AS customer_total FROM orders;</code> return?",
      options: [
        "One row per customer, with each customer's total amount",
        "One row per order, with the customer's total amount repeated on every order for that customer",
        "One row per order, with only that order's amount",
        "An error, because SUM requires GROUP BY",
      ],
      correctIndex: 1,
      explanation:
        "A window aggregate keeps every input row. PARTITION BY customer_id computes each customer's total and attaches it to every one of that customer's orders.",
    },
    {
      id: "q7-3",
      prompt:
        "Values <code>90, 85, 85, 70</code> are ranked in descending order with <code>RANK() OVER (ORDER BY value DESC)</code>. What ranks are returned?",
      options: ["1, 2, 2, 3", "1, 2, 3, 4", "1, 2, 2, 4", "1, 1, 2, 2"],
      correctIndex: 2,
      explanation:
        "RANK gives tied values the same rank (both 85s are 2) and then skips the next number, so 70 gets rank 4. DENSE_RANK would return 1, 2, 2, 3.",
    },
    {
      id: "q7-4",
      prompt:
        "You want only the top two products per category by price, ranked with <code>ROW_NUMBER() OVER (PARTITION BY category ORDER BY unit_price DESC)</code>. Where must the filter on that row number go?",
      options: [
        "In a WHERE clause of the same query",
        "In a HAVING clause after GROUP BY",
        "In an outer query or CTE that wraps the query computing the window function",
        "Inside the PARTITION BY clause",
      ],
      correctIndex: 2,
      explanation:
        "Window functions are evaluated after WHERE and HAVING, so they cannot be referenced there. Compute the row number in a CTE or subquery, then filter in the outer query.",
    },
    {
      id: "q7-5",
      prompt:
        "A funnel records visited 30, signed_up 18, added_to_cart 12, started_checkout 8, purchased 5. What is the step conversion from added_to_cart to started_checkout, and what is the overall conversion from visited to purchased?",
      options: ["66.7% and 16.7%", "60.0% and 16.7%", "66.7% and 40.0%", "62.5% and 16.7%"],
      correctIndex: 0,
      explanation:
        "Step conversion from added_to_cart is 8 ÷ 12 = 66.7%. Overall conversion from visited is 5 ÷ 30 = 16.7%.",
    },
    {
      id: "q7-6",
      prompt:
        "A cohort starts with 10 subscribers and $2,000 in total MRR. At month 2, 7 subscribers are active with combined MRR of $1,400. What are subscriber retention and net revenue retention?",
      options: ["70.0% and 70.0%", "70.0% and 140.0%", "100.0% and 70.0%", "30.0% and 70.0%"],
      correctIndex: 0,
      explanation:
        "Subscriber retention is 7 ÷ 10 = 70.0%. Revenue retention is $1,400 ÷ $2,000 = 70.0%. Both use the cohort's starting values as the baseline.",
    },
    {
      id: "q7-7",
      prompt:
        "Control: 40 of 200 users converted, ARPU $12.00. Treatment: 50 of 200 users converted, ARPU $15.00. What are the relative CVR lift and relative ARPU lift?",
      options: ["25.0% and 25.0%", "5.0% and 25.0%", "25.0% and 3.0%", "5.0 percentage points and 25.0%"],
      correctIndex: 0,
      explanation:
        "Control CVR is 20% and treatment is 25%, a relative lift of (25 − 20) ÷ 20 = 25%. ARPU rose from $12 to $15, also a 25% relative lift.",
    },
  ],
};
