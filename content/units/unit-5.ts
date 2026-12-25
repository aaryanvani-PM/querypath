import { choiceStep, readStep, sqlStep } from "@/lib/content/helpers";
import type { Lesson, Project, Unit } from "@/lib/content/types";
import { CAFE_SETUP, GROWTH_SETUP, SHOP_SETUP } from "../datasets";

export const unit5: Unit = {
  id: "unit-5",
  number: 5,
  slug: "using-ai-for-sql",
  title: "Using AI for SQL",
  tagline: "Use AI as a fast pair programmer—then verify its work like a careful analyst.",
  description:
    "AI assistants can draft SQL in seconds, but they can also invent columns, miss filters, and multiply your revenue. Learn to write precise prompts, review generated queries systematically, and keep ownership of the final answer.",
  icon: "sparkles",
  accent: "violet",
  lessonIds: ["u5-l1", "u5-l2"],
  projectId: "p5",
};

const lesson51: Lesson = {
  id: "u5-l1",
  unitId: "unit-5",
  slug: "prompting-for-reliable-sql",
  number: "5.1",
  title: "Prompting for Reliable SQL",
  summary: "Write prompts that read like a small analytics specification.",
  minutes: 20,
  objectives: [
    "Include the schema, grain, filters, and output shape in a prompt",
    "Ask for SQLite-compatible SQL and explicit assumptions",
    "Translate a precise prompt into a query and verify it",
  ],
  steps: [
    readStep(
      "r1",
      "A good prompt is a mini-spec",
      `
An AI assistant does not know your database unless you tell it. A vague prompt like "show me revenue by channel" forces it to guess the tables, what counts as revenue, and how to handle cancelled orders. Those guesses are where most bad AI SQL comes from.

A reliable prompt includes six ingredients:

1. **Dialect:** say "SQLite" (or PostgreSQL, BigQuery, and so on). Function names and date math differ.
2. **Schema:** list the relevant tables and columns with types or short descriptions.
3. **Goal:** state the business question in one sentence.
4. **Grain:** say what one output row should represent—"one row per channel per month."
5. **Rules and filters:** define metrics precisely, such as "revenue = SUM(quantity * unit_price) on completed orders only."
6. **Output contract:** column names, order of rows, rounding, and limits.

Here is the difference:

- **Vague:** "Get top cafés for working."
- **Precise:** "Using SQLite and the table cafes(name, neighborhood, rating, seats, has_wifi), return name, neighborhood, rating, seats for cafés with has_wifi = 1 and seats >= 30. Sort by rating descending, then name ascending."

The second prompt takes 20 extra seconds to write and removes almost every guess.
`,
      {
        callout: {
          tone: "tip",
          title: "Paste only what the model needs",
          body: "Share the schema and a few sample rows, not real customer emails, passwords, or confidential data. For this course, every dataset is synthetic.",
        },
        example: {
          title: "A complete prompt",
          sql: "SQLite. Table cafes(cafe_id, name, neighborhood, rating, price_tier, seats, has_wifi, opened_year, signature_drink).\nReturn name, neighborhood, rating for cafes with has_wifi = 1 and seats >= 30. Sort by rating DESC, then name ASC.",
          practice: false,
          caption:
            "Dialect + schema + columns + filters + output shape + ordering. It is short, but nothing is left to guesswork.",
        },
      },
    ),
    readStep(
      "r2",
      "Iterate, constrain, and ask for assumptions",
      `
Even a strong prompt may produce a first draft with hidden choices. Treat the first response as a draft, then refine:

- **Ask for assumptions:** "List any assumptions you made about the schema or filters." This surfaces guesses before you trust them.
- **Ask for a plan:** "Describe the query step by step before writing it." For complex analysis, high-level logic is easier to review than 40 lines of SQL.
- **Ask for alternatives:** "Use a CTE and avoid window functions" or "Show both a JOIN and a subquery version."
- **Ask for checks:** "Add a query that validates the row count" or "Explain how NULLs are handled."
- **Give feedback:** point at the exact line or result that is wrong instead of saying "try again."

For multi-step problems, break the prompt into stages: first define the grain, then compute intermediate metrics in CTEs, then filter and format. This mirrors how you write careful SQL yourself—and makes each CTE easy to test independently.

Finally, remember that AI cannot see your database unless you show it. A confident answer about a column that does not exist is still wrong. Verification is your job, and the next lesson gives you a repeatable checklist.
`,
      {
        example: {
          title: "An iteration prompt",
          sql: "Your query counts line items as orders. Rewrite it so each row is one channel, use COUNT(DISTINCT o.order_id) for completed_orders, filter to status = 'completed', and round revenue to 2 decimals. Keep SQLite syntax.",
          practice: false,
        },
      },
    ),
    sqlStep(
      "s1",
      "From prompt to SQL: remote-work cafés",
      `
**Prompt:**

> Using SQLite and the table <code>cafes(name, neighborhood, rating, seats, has_wifi)</code>, return <code>name</code>, <code>neighborhood</code>, and <code>rating</code> for cafés that have Wi-Fi and at least 30 seats. Order by rating descending, then name ascending.

Write the query the prompt describes. The starter answers a looser version of the question: it ignores Wi-Fi and omits the rating column.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood\nFROM cafes\nWHERE seats >= 30\nORDER BY rating DESC, name ASC;",
        solution:
          "SELECT name, neighborhood, rating\nFROM cafes\nWHERE has_wifi = 1\n  AND seats >= 30\nORDER BY rating DESC, name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Select rating as the third column.",
          "Add has_wifi = 1 to the WHERE clause and keep AND seats >= 30.",
        ],
        explanation:
          "Seven cafés match. Because the prompt specified dialect, columns, filters, and sort order, the query can be written directly and checked against those same requirements.",
      },
    ),
    sqlStep(
      "s2",
      "From prompt to SQL: funnel volume",
      `
**Prompt:**

> Using SQLite, <code>funnel_steps(step, step_order)</code> and <code>funnel_events(event_id, visitor_id, step, occurred_at, source)</code>, return every step from <code>funnel_steps</code> with its <code>step_order</code> and the number of matching events as <code>event_count</code>. Return all five steps even if a step has no events. Order by <code>step_order</code> ascending.

Write the query. The starter counts events only, sorts by count instead of step order, and omits <code>step_order</code>.
`,
      {
        setup: GROWTH_SETUP,
        starter:
          "SELECT step, COUNT(*) AS event_count\nFROM funnel_events\nGROUP BY step\nORDER BY event_count DESC;",
        solution:
          "SELECT fs.step,\n  fs.step_order,\n  COUNT(fe.event_id) AS event_count\nFROM funnel_steps fs\nLEFT JOIN funnel_events fe ON fe.step = fs.step\nGROUP BY fs.step, fs.step_order\nORDER BY fs.step_order ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Start from funnel_steps and LEFT JOIN funnel_events so every defined step is preserved.",
          "Select fs.step, fs.step_order, COUNT(fe.event_id) AS event_count, group by fs.step and fs.step_order, and order by fs.step_order.",
        ],
        explanation:
          "The counts are visited 30, signed_up 18, added_to_cart 12, started_checkout 8, and purchased 5. The prompt's phrase 'return every step even if it has no events' is what tells you to use a LEFT JOIN from funnel_steps.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "Which prompt addition most directly prevents AI from counting order line items when you asked for the number of orders?",
      [
        "Asking the AI to write shorter SQL",
        "Specifying the grain: one output row per order, counting distinct order IDs",
        "Asking for the query in uppercase keywords",
        "Telling the AI to use a JOIN instead of a subquery",
      ],
      1,
      "Correct. Many AI mistakes are grain mistakes. Stating what one output row represents and how the metric is defined gives the model—and your review—a precise target.",
      "Which ingredient from the six-part prompt tells the model what one row should represent?",
    ),
  ],
};

const lesson52: Lesson = {
  id: "u5-l2",
  unitId: "unit-5",
  slug: "reviewing-ai-generated-sql",
  number: "5.2",
  title: "Reviewing AI-Generated SQL",
  summary: "Catch the recurring failure modes before AI-written numbers reach a decision.",
  minutes: 22,
  objectives: [
    "Identify common AI SQL mistakes",
    "Apply a systematic review checklist",
    "Fix missing filters and LEFT JOIN filter bugs",
  ],
  steps: [
    readStep(
      "r1",
      "Where AI-generated SQL usually goes wrong",
      `
AI assistants are strongest at translating a clear specification into syntax. They are weakest at knowing your data's quirks and at noticing subtle grain issues. Watch for these recurring failure modes:

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Missing filter** | Sums include cancelled, refunded, or test orders | Re-read the business definition of every metric |
| **Wrong grain / fan-out** | Joining two one-to-many tables multiplies rows | Ask "what is one row here?"; compare row counts before and after each join |
| **Wrong join type** | INNER JOIN drops customers with zero orders | Check unmatched counts; use LEFT JOIN for "every customer" |
| **Filter in WHERE instead of ON** | LEFT JOIN silently becomes an INNER JOIN | Move right-table filters into ON |
| **COUNT(*) vs COUNT(key)** | Unmatched rows counted as 1; line items counted as orders | Choose COUNT(*) or COUNT(column) deliberately |
| **Integer division** | Rates become 0 | Look for 100 * a / b instead of 100.0 * a / b |
| **NULL mistakes** | = NULL, NOT IN with NULLs, AVG ignoring missing values | Test NULL behavior explicitly |
| **Hallucinated schema** | Column or table does not exist | Run the query; compare against the real schema |
| **Dialect mismatch** | PostgreSQL functions in SQLite | Always state the SQL dialect |

Notice that most of these are **logical** bugs, not syntax errors. AI can produce a query that runs perfectly and still answers the wrong question.
`,
      {
        callout: {
          tone: "warning",
          title: "“It ran without errors” is not a quality check",
          body: "A query that returns a tidy table can still double-count revenue or drop customers. Syntax success only means the database understood the SQL—not that the SQL matches the business question.",
        },
      },
    ),
    readStep(
      "r2",
      "A practical review workflow",
      `
Use the same six checks every time you receive AI-generated SQL:

1. **Read the prompt, then read the SQL.** Does each clause map to something you asked for?
2. **Check schema and joins.** Do all tables and columns exist? For each join, is the key right, and does it change the row count unexpectedly?
3. **Verify filters and grain.** Are status filters present? Is the grouping at the level the question asks for?
4. **Hunt for edge cases.** What happens with zero matching rows, NULLs, duplicates, or groups of size 1?
5. **Sanity-check the numbers.** Compare a totals row to a simpler independent query. Do the parts add up to the whole?
6. **Simplify and document.** Remove unnecessary complexity, give columns clear names, and note assumptions.

If a query fails review, do not start over from scratch. Isolate the bug: run the inner subquery alone, remove one join, or count rows before and after the join. Then fix one thing and rerun.

When you do ask AI to fix it, tell it exactly what is wrong: "The LEFT JOIN is filtered in WHERE, so customers with zero orders disappear. Move the status filter into ON and use COUNT(o.order_id)." Precise feedback produces better revisions than "the numbers look wrong."
`,
    ),
    sqlStep(
      "s1",
      "Fix the missing filter",
      `
An AI assistant was asked: *"Return completed revenue by channel: one row per channel, with completed distinct orders and revenue rounded to 2 decimals, highest revenue first."*

Its draft below forgot a critical business rule and counts line items as orders. Fix it. The expected columns are <code>channel</code>, <code>completed_orders</code>, and <code>revenue</code>.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT o.channel,\n  COUNT(*) AS completed_orders,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nGROUP BY o.channel\nORDER BY revenue DESC;",
        solution:
          "SELECT o.channel,\n  COUNT(DISTINCT o.order_id) AS completed_orders,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'completed'\nGROUP BY o.channel\nORDER BY revenue DESC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Check the metric definition: only completed orders count, and an order with three line items is still one order.",
          "Add WHERE o.status = 'completed' and replace COUNT(*) with COUNT(DISTINCT o.order_id).",
        ],
        explanation:
          "After the fix, email leads with $554.00 across 4 orders, then organic ($542.00, 5), paid_search ($340.00, 3), and social ($292.00, 3). Two bugs were hiding behind one another: no status filter and the wrong grain for the order count.",
      },
    ),
    sqlStep(
      "s2",
      "Fix the LEFT JOIN filter bug",
      `
An AI assistant was asked: *"List every customer with their number of completed orders, including customers with zero, sorted by customer name."*

Its draft below puts the completed-status filter in the wrong place, so customers with no completed orders vanish. Fix the query and return <code>customer</code> and <code>completed_orders</code>.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT c.first_name || ' ' || c.last_name AS customer,\n  COUNT(o.order_id) AS completed_orders\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.status = 'completed'\nGROUP BY c.customer_id, c.first_name, c.last_name\nORDER BY customer;",
        solution:
          "SELECT c.first_name || ' ' || c.last_name AS customer,\n  COUNT(o.order_id) AS completed_orders\nFROM customers c\nLEFT JOIN orders o\n  ON o.customer_id = c.customer_id\n AND o.status = 'completed'\nGROUP BY c.customer_id, c.first_name, c.last_name\nORDER BY customer;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "A WHERE condition on the right table removes NULL-extended rows. Move o.status = 'completed' from WHERE into the ON clause.",
          "The ON clause can hold two conditions: o.customer_id = c.customer_id AND o.status = 'completed'. Remove the WHERE line.",
        ],
        explanation:
          "All 11 customers now appear: Kenji Sato, Lucas Martin, and Olivia Grant show 0 completed orders. Moving the filter into ON preserves unmatched customers, and COUNT(o.order_id) correctly counts their matched orders as zero.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "An AI query reports channel revenue by joining <code>orders</code>, <code>order_items</code>, and <code>marketing_spend</code> directly. It runs without error, but the revenue is about three times too high. What is the most likely cause?",
      [
        "SQLite cannot join three tables",
        "The join multiplies each order item by every marketing_spend row for that channel, causing fan-out",
        "SUM() always triples values when three tables are joined",
        "The query is missing a UNION",
      ],
      1,
      "Correct. This is fan-out: two one-to-many relationships joined in the same query multiply rows. Aggregate each table to the needed grain in separate CTEs before joining.",
      "How many marketing_spend rows exist for each channel? What happens when each order item is paired with all of them?",
    ),
  ],
};

export const unit5Lessons: Lesson[] = [lesson51, lesson52];

export const unit5Project: Project = {
  id: "p5",
  unitId: "unit-5",
  slug: "ai-query-review",
  title: "AI Query Review",
  summary: "Audit four plausible-looking AI-generated queries and fix what they get wrong.",
  overview: `
Your team started using an AI coding assistant to speed up analytics requests. The queries look clean and many of them run without errors—but a few numbers in the last dashboard looked suspicious.

You have been asked to review four AI-generated drafts before they go to stakeholders. For each task, read the request, inspect the draft, and rewrite it correctly. The tasks use the Harbor Goods (<code>customers</code>, <code>orders</code>, <code>order_items</code>, <code>products</code>, <code>marketing_spend</code>) and Neighborhood Cafés datasets.

### Review checklist

- Does the query use the right tables and columns?
- Does each output row represent the requested grain?
- Are business filters (like <code>status = 'completed'</code>) applied at the right stage?
- Do joins preserve or duplicate rows as intended?
- Are totals, counts, and rates defined exactly as requested?
`,
  minutes: 45,
  difficulty: "Guided",
  skills: ["prompt review", "fan-out fixes", "CTEs", "grain", "verification"],
  tasks: [
    sqlStep(
      "t1",
      "Stop the fan-out",
      `
**Request:** *"Return one row per channel with completed orders, completed revenue, total marketing spend, and ROAS, sorted by channel. ROAS = completed revenue ÷ spend, rounded to 2 decimals, or NULL when spend is 0."*

The AI draft joins <code>orders</code>, <code>order_items</code>, and <code>marketing_spend</code> all at once. It runs, but both revenue and spend are multiplied.

Rewrite it so each one-to-many relationship is aggregated to channel level first, then joined. Return:

- <code>channel</code>
- <code>completed_orders</code> — distinct completed orders
- <code>revenue</code> — rounded to 2 decimals
- <code>spend</code> — rounded to 2 decimals
- <code>roas</code> — rounded to 2 decimals, NULL when spend is 0

Sort by <code>channel</code> A–Z.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT o.channel,\n  COUNT(DISTINCT o.order_id) AS completed_orders,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue,\n  ROUND(SUM(ms.spend), 2) AS spend,\n  ROUND(SUM(oi.quantity * oi.unit_price) / NULLIF(SUM(ms.spend), 0), 2) AS roas\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN marketing_spend ms ON ms.channel = o.channel\nWHERE o.status = 'completed'\nGROUP BY o.channel\nORDER BY o.channel;",
        solution:
          "WITH revenue AS (\n  SELECT o.channel,\n    COUNT(DISTINCT o.order_id) AS completed_orders,\n    SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.channel\n),\nspend AS (\n  SELECT channel, SUM(spend) AS spend\n  FROM marketing_spend\n  GROUP BY channel\n)\nSELECT r.channel,\n  r.completed_orders,\n  ROUND(r.revenue, 2) AS revenue,\n  ROUND(s.spend, 2) AS spend,\n  CASE WHEN s.spend > 0 THEN ROUND(r.revenue / s.spend, 2) ELSE NULL END AS roas\nFROM revenue r\nJOIN spend s ON s.channel = r.channel\nORDER BY r.channel;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Build two CTEs: one for revenue at the (channel) grain, one for spend at the (channel) grain. Never join the raw orders to raw marketing_spend.",
          "The revenue CTE joins orders to order_items, filters status = 'completed', counts DISTINCT orders, and sums quantity * unit_price. The spend CTE groups marketing_spend by channel.",
          "Join the two CTEs on channel. Use CASE WHEN s.spend > 0 THEN ROUND(r.revenue / s.spend, 2) ELSE NULL END for ROAS.",
        ],
        explanation:
          "Email: 4 orders, $554.00 revenue, $1,050.00 spend, 0.53 ROAS. Organic: 5 orders, $542.00 revenue, $0 spend, NULL ROAS. Paid search: 3 orders, $340.00 revenue, $4,400.00 spend, 0.08 ROAS. Social: 3 orders, $292.00 revenue, $2,800.00 spend, 0.10 ROAS. Aggregating each table before joining eliminates the fan-out.",
      },
    ),
    sqlStep(
      "t2",
      "Average order value, not average line item",
      `
**Request:** *"Return completed order count, completed revenue, and average order value (AOV), all from completed orders. Round money values to 2 decimals."*

The AI draft computed <code>AVG(quantity * unit_price)</code> across order line items. That is the average **line item** value, not the average order value.

Rewrite it so each output row is a single overall summary row with columns:

- <code>completed_orders</code>
- <code>completed_revenue</code>
- <code>avg_order_value</code> — completed revenue ÷ completed orders
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT ROUND(AVG(oi.quantity * oi.unit_price), 2) AS avg_order_value\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'completed';",
        solution:
          "WITH order_totals AS (\n  SELECT o.order_id, SUM(oi.quantity * oi.unit_price) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id\n)\nSELECT COUNT(*) AS completed_orders,\n  ROUND(SUM(order_total), 2) AS completed_revenue,\n  ROUND(SUM(order_total) / COUNT(*), 2) AS avg_order_value\nFROM order_totals;",
        compareColumns: true,
        hints: [
          "First compute one total per order in a CTE: group completed order items by order_id and SUM(quantity * unit_price).",
          "Then, from that CTE, COUNT(*) gives the number of orders, SUM(order_total) gives revenue, and SUM(order_total) / COUNT(*) gives AOV.",
        ],
        explanation:
          "There are 15 completed orders with $1,728.00 in revenue, so AOV is $115.20. The AI's line-item average was much lower because orders contain multiple items. Always compute averages from the correct grain.",
      },
    ),
    sqlStep(
      "t3",
      "Repeat customers by loyalty tier",
      `
**Request:** *"For each loyalty tier, return the number of customers, how many have at least one completed order, how many are repeat customers (2 or more completed orders), and the repeat rate = repeat customers ÷ customers with at least one completed order × 100, rounded to 1 decimal. Sort by tier."*

The AI draft joined customers to orders and used <code>COUNT(*)</code> for every metric, so every tier looks like it has a 100% repeat rate.

Rewrite it. Expected columns: <code>loyalty_tier</code>, <code>customers</code>, <code>customers_with_completed_order</code>, <code>repeat_customers</code>, <code>repeat_rate_pct</code>. Customers with no completed orders still count in <code>customers</code>, but not in the denominator of the repeat rate.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT c.loyalty_tier,\n  COUNT(*) AS customers,\n  COUNT(*) AS customers_with_completed_order,\n  COUNT(*) AS repeat_customers,\n  ROUND(100.0 * COUNT(*) / COUNT(*), 1) AS repeat_rate_pct\nFROM customers c\nLEFT JOIN orders o\n  ON o.customer_id = c.customer_id\n AND o.status = 'completed'\nGROUP BY c.loyalty_tier\nORDER BY c.loyalty_tier;",
        solution:
          "WITH per_customer AS (\n  SELECT c.customer_id,\n    c.loyalty_tier,\n    COUNT(DISTINCT CASE WHEN o.status = 'completed' THEN o.order_id END) AS completed_orders\n  FROM customers c\n  LEFT JOIN orders o ON o.customer_id = c.customer_id\n  GROUP BY c.customer_id, c.loyalty_tier\n)\nSELECT loyalty_tier,\n  COUNT(*) AS customers,\n  SUM(CASE WHEN completed_orders > 0 THEN 1 ELSE 0 END) AS customers_with_completed_order,\n  SUM(CASE WHEN completed_orders >= 2 THEN 1 ELSE 0 END) AS repeat_customers,\n  ROUND(100.0 * SUM(CASE WHEN completed_orders >= 2 THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN completed_orders > 0 THEN 1 ELSE 0 END), 0), 1) AS repeat_rate_pct\nFROM per_customer\nGROUP BY loyalty_tier\nORDER BY loyalty_tier;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Start with a per-customer CTE: one row per customer with their loyalty_tier and count of distinct completed order IDs. Join customers to orders with LEFT JOIN so customers with no orders survive.",
          "In the outer query, group by loyalty_tier. customers = COUNT(*); customers_with_completed_order = SUM(CASE WHEN completed_orders > 0 THEN 1 ELSE 0 END); repeat_customers = SUM(CASE WHEN completed_orders >= 2 THEN 1 ELSE 0 END).",
          "Compute the rate from the two conditional sums, multiply by 100.0, and guard against division by zero with NULLIF.",
        ],
        explanation:
          "Bronze: 5 customers, 2 with a completed order, 1 repeat customer, 50.0% repeat rate. Gold: 3 customers, 3 with a completed order, 3 repeat, 100.0%. Silver: 3 customers, 3 with a completed order, 2 repeat, 66.7%. The per-customer CTE ensures each customer contributes exactly one row to their tier's counts.",
      },
    ),
    sqlStep(
      "t4",
      "Verify a confident AI claim",
      `
**The AI's claim:** *"Bluebird Espresso is the best café for remote work. It has the highest rating in the table, so it is clearly the top choice."*

Review the claim using the actual data. The team defines "best for remote work" as: must have **Wi-Fi** (<code>has_wifi = 1</code>), ranked by rating descending, then seats descending, then name A–Z.

Return the **top 3** Wi-Fi cafés with columns <code>name</code>, <code>neighborhood</code>, <code>rating</code>, and <code>seats</code>. The AI's draft ranked all cafés without checking Wi-Fi.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood, rating, seats\nFROM cafes\nORDER BY rating DESC, seats DESC, name ASC\nLIMIT 3;",
        solution:
          "SELECT name, neighborhood, rating, seats\nFROM cafes\nWHERE has_wifi = 1\nORDER BY rating DESC, seats DESC, name ASC\nLIMIT 3;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The claim quietly ignores the Wi-Fi requirement. Which cafés in the top 3 don't have Wi-Fi?",
          "Add WHERE has_wifi = 1 before ORDER BY and keep the existing sort and LIMIT 3.",
        ],
        explanation:
          "The correct top three are Daybreak Roasters (4.9, 36 seats), Driftwood Coffee (4.7, 32 seats), and Paper Kite Cafe (4.6, 30 seats). Bluebird Espresso is highly rated (4.8) but has no Wi-Fi—and Daybreak actually has the highest rating overall (4.9). The AI's recommendation was wrong on two counts, which is why claims must be checked against the definition, not just the data.",
      },
    ),
  ],
};
