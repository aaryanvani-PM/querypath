import { choiceStep, readStep, sqlStep } from "@/lib/content/helpers";
import type { Lesson, Project, Quiz, Unit } from "@/lib/content/types";
import { CAPSTONE_SETUP } from "../datasets";

export const unit9: Unit = {
  id: "unit-9",
  number: 9,
  slug: "capstone-growth-strategy",
  title: "Capstone: Harbor Goods Growth Strategy",
  tagline: "Profile real data, verify it, and turn six units of SQL into a growth recommendation leadership can act on.",
  description:
    "Put everything together for Harbor Goods. Brief yourself on the complete dataset, run integrity checks before trusting a single number, quantify profit pools, diagnose the funnel and retention, read the experiment by device, and finish with the cumulative final exam to earn your certificate.",
  icon: "trophy",
  accent: "gold",
  lessonIds: ["u9-l1", "u9-l2"],
  projectId: "p9",
  quizId: "q9",
};

const lesson91: Lesson = {
  id: "u9-l1",
  unitId: "unit-9",
  slug: "capstone-briefing-data-integrity",
  number: "9.1",
  title: "Capstone Briefing & Data Integrity",
  summary: "Read a data dictionary, profile every table at its own grain, and prove relationships hold before analyzing.",
  minutes: 24,
  objectives: [
    "Describe the grain and purpose of each Harbor Goods table",
    "Profile table sizes without accidentally filtering or de-duplicating",
    "Write NULL-safe integrity checks with anti-joins and UNION ALL",
  ],
  steps: [
    readStep(
      "r1",
      "Read the data dictionary before writing a query",
      `
Before the analysis comes the briefing. The Harbor Goods capstone combines two schemas into one database. Knowing each table's **grain**—what one row represents—prevents most analytical mistakes before you write a single query.

| Table | Grain | Notes |
|---|---|---|
| <code>customers</code> | one row per customer | <code>customer_id</code> is the key |
| <code>products</code> | one row per product | <code>category</code>, <code>unit_price</code>, <code>unit_cost</code> |
| <code>orders</code> | one row per order | <code>status</code> is completed, cancelled, refunded, or pending; <code>channel</code> is organic, paid_search, social, or email |
| <code>order_items</code> | one row per product line on an order | one order can contain several lines |
| <code>marketing_spend</code> | one row per channel per month | zero for organic |
| <code>funnel_steps</code> | one row per defined step | <code>step_order</code> puts the 5 steps in sequence |
| <code>funnel_events</code> | one row per visitor per completed step | <code>source</code> is organic or paid |
| <code>subscription_activity</code> | one row per subscriber per month since signup | <code>active</code> is 1 or 0; churned rows keep their old <code>mrr</code> |
| <code>experiment_users</code> | one row per randomized user | <code>variant</code>, <code>device</code>, <code>converted</code>, <code>revenue</code> |

### Profile before you trust

Three questions start every engagement:

1. **How many rows does each table have?** Count rows at the table's own grain—no filters, no <code>DISTINCT</code> unless you are explicitly checking keys.
2. **Which values appear in status-like columns?** A quick <code>GROUP BY</code> reveals whether "completed" really covers most orders, and whether unexpected labels exist.
3. **Do relationships hold?** Foreign keys should point to real parent rows, and event steps should be defined in the step list.

For example, check the order status mix and its share of all orders:

<code>SELECT status, COUNT(*) AS order_count, ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM orders), 1) AS pct_of_orders FROM orders GROUP BY status ORDER BY order_count DESC, status ASC;</code>

Completed orders are 15 of 18 (83.3%); cancelled, pending, and refunded are one order each (5.6%). That one profile tells you every revenue metric needs <code>WHERE status = 'completed'</code>, and that failing to filter admits three very different non-sales.
`,
      {
        example: {
          title: "Profile the order status mix",
          sql: "SELECT status,\n  COUNT(*) AS order_count,\n  ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM orders), 1) AS pct_of_orders\nFROM orders\nGROUP BY status\nORDER BY order_count DESC, status ASC;",
          caption:
            "Completed: 15 orders (83.3%). Cancelled, pending, and refunded: 1 each (5.6%). A scalar subquery supplies the total in the denominator.",
        },
      },
    ),
    readStep(
      "r2",
      "Integrity checks: trust, but verify",
      `
A data dictionary describes what *should* be true. **Integrity checks** test whether it is true in the actual data.

### Anti-join checks

To find child rows whose parent does not exist, use a LEFT JOIN and keep only the rows where the right-hand key came back NULL:

<code>SELECT COUNT(*) FROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id WHERE c.customer_id IS NULL;</code>

Without the <code>WHERE ... IS NULL</code> filter, the query counts every order—matched or not—instead of the violations. The filter is what turns a join into an **anti-join**: keep rows that have no match.

### Combine checks into one report

Several scalar checks can be stacked with <code>UNION ALL</code>. Give every branch the same two columns—a check name and a violation count—so the whole report runs in one statement and a clean dataset returns all zeros:

- Foreign keys: order items → orders and products; orders → customers.
- Funnel steps: every <code>funnel_events.step</code> should exist in <code>funnel_steps</code>.
- Uniqueness: group by a candidate key and use <code>HAVING COUNT(*) &gt; 1</code>.

The subscription table has one deliberate quirk: rows with <code>active = 0</code> still store an <code>mrr</code> value. That is by design, not an integrity error—it is a reminder to filter on <code>active = 1</code> when measuring recurring revenue.

A check that returns zero is a result, not a wasted query. It is the evidence that lets you trust every number that follows.
`,
      {
        callout: {
          tone: "tip",
          title: "Zero is the passing grade",
          body: "Run integrity checks before analysis and keep them in your notes. If someone questions your numbers later, you can show that keys matched and steps were valid before you started.",
        },
        example: {
          title: "Confirm customer_id is unique",
          sql: "SELECT customer_id, COUNT(*) AS row_count\nFROM customers\nGROUP BY customer_id\nHAVING COUNT(*) > 1;",
          caption:
            "Returns zero rows: no customer ID appears twice, so customer_id behaves as a proper key.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Profile the five commerce tables",
      `
Leadership wants a quick census of the dataset before trusting any analysis. Return one row for each of the five commerce tables—<code>customers</code>, <code>products</code>, <code>orders</code>, <code>order_items</code>, and <code>marketing_spend</code>—with:

- <code>table_name</code> — the table's name
- <code>row_count</code> — its total number of rows, at the table's own grain

Stack the five counts with <code>UNION ALL</code> and sort by <code>row_count</code> descending, then <code>table_name</code> A–Z. Do not filter by status and do not count distinct values: you are counting rows. The starter counts only completed orders and counts distinct order IDs in <code>order_items</code>, so two of the five totals are understated.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "SELECT 'customers' AS table_name, COUNT(*) AS row_count FROM customers\nUNION ALL\nSELECT 'products', COUNT(*) FROM products\nUNION ALL\nSELECT 'orders', COUNT(*) FROM orders WHERE status = 'completed'\nUNION ALL\nSELECT 'order_items', COUNT(DISTINCT order_id) FROM order_items\nUNION ALL\nSELECT 'marketing_spend', COUNT(*) FROM marketing_spend\nORDER BY row_count DESC, table_name ASC;",
        solution:
          "SELECT 'customers' AS table_name, COUNT(*) AS row_count FROM customers\nUNION ALL\nSELECT 'products', COUNT(*) FROM products\nUNION ALL\nSELECT 'orders', COUNT(*) FROM orders\nUNION ALL\nSELECT 'order_items', COUNT(*) FROM order_items\nUNION ALL\nSELECT 'marketing_spend', COUNT(*) FROM marketing_spend\nORDER BY row_count DESC, table_name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Profiling counts every row at the table's grain: orders has 18 rows across all statuses, not just the 15 completed ones. Remove the WHERE from the orders branch.",
          "order_items has one row per product line, not one per order. Use COUNT(*) instead of COUNT(DISTINCT order_id) so all 36 lines are counted.",
        ],
        explanation:
          "order_items 36, orders 18, marketing_spend 12, customers 11, products 11. marketing_spend has one row per channel per month (4 channels × 3 months = 12), and order_items has two lines per order (18 × 2 = 36). Filtering orders to completed or counting distinct order IDs answers different questions than 'how many rows are in this table?'",
      },
    ),
    sqlStep(
      "s2",
      "Integrity checks that should return zero",
      `
Before analyzing, prove the relationships hold. Write **four anti-join checks** combined with <code>UNION ALL</code>. Each branch returns a <code>check_name</code> and a <code>violation_count</code>:

- <code>events_unknown_step</code> — <code>funnel_events</code> rows whose <code>step</code> is not in <code>funnel_steps</code>
- <code>items_missing_order</code> — <code>order_items</code> rows whose <code>order_id</code> is not in <code>orders</code>
- <code>items_missing_product</code> — <code>order_items</code> rows whose <code>product_id</code> is not in <code>products</code>
- <code>orders_missing_customer</code> — <code>orders</code> rows whose <code>customer_id</code> is not in <code>customers</code>

Sort by <code>check_name</code> A–Z. Use LEFT JOINs with the appropriate key columns and filter to unmatched rows. The starter omits every unmatched-row filter, so it counts all joined rows instead of violations.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "SELECT 'events_unknown_step' AS check_name, COUNT(*) AS violation_count\nFROM funnel_events fe LEFT JOIN funnel_steps fs ON fs.step = fe.step\nUNION ALL\nSELECT 'items_missing_order', COUNT(*)\nFROM order_items oi LEFT JOIN orders o ON o.order_id = oi.order_id\nUNION ALL\nSELECT 'items_missing_product', COUNT(*)\nFROM order_items oi LEFT JOIN products p ON p.product_id = oi.product_id\nUNION ALL\nSELECT 'orders_missing_customer', COUNT(*)\nFROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id\nORDER BY check_name ASC;",
        solution:
          "SELECT 'events_unknown_step' AS check_name, COUNT(*) AS violation_count\nFROM funnel_events fe LEFT JOIN funnel_steps fs ON fs.step = fe.step\nWHERE fs.step IS NULL\nUNION ALL\nSELECT 'items_missing_order', COUNT(*)\nFROM order_items oi LEFT JOIN orders o ON o.order_id = oi.order_id\nWHERE o.order_id IS NULL\nUNION ALL\nSELECT 'items_missing_product', COUNT(*)\nFROM order_items oi LEFT JOIN products p ON p.product_id = oi.product_id\nWHERE p.product_id IS NULL\nUNION ALL\nSELECT 'orders_missing_customer', COUNT(*)\nFROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id\nWHERE c.customer_id IS NULL\nORDER BY check_name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "In an anti-join, each LEFT JOIN branch needs a WHERE clause testing the parent's key for NULL: WHERE fs.step IS NULL, WHERE o.order_id IS NULL, WHERE p.product_id IS NULL, and WHERE c.customer_id IS NULL.",
          "Those four filters keep only rows that found no match, so a clean dataset returns 0 for every check. Without them each branch counts every left-hand row: 73, 36, 36, and 18.",
        ],
        explanation:
          "All four checks return 0: every funnel event references a defined step, every order item references a real order and product, and every order belongs to a real customer. The starter counted every row preserved by the LEFT JOIN—73 funnel events, 36 order items for each item check, and 18 orders—because it never filtered to unmatched rows. A zero-violation report is the evidence that lets you proceed to revenue analysis.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "A teammate runs <code>SELECT COUNT(*) FROM order_items oi LEFT JOIN orders o ON o.order_id = oi.order_id;</code> and reports 36 orphan order items. What went wrong?",
      [
        "The join direction is wrong; they should have joined orders to order_items instead",
        "Nothing is wrong—order_items really does contain 36 orphan rows",
        "They counted every order_items row; an anti-join needs WHERE o.order_id IS NULL to keep only unmatched rows",
        "They should have used COUNT(DISTINCT oi.order_id) so duplicates are removed",
      ],
      2,
      "Correct. The LEFT JOIN preserves all 36 order_items rows whether or not a matching order exists. Adding WHERE o.order_id IS NULL discards matched rows and leaves only true orphans (zero here). Changing the join direction or adding DISTINCT does not turn a join into an integrity check.",
      "What does LEFT JOIN keep, and which filter isolates the rows that found no match?",
    ),
  ],
};

const lesson92: Lesson = {
  id: "u9-l2",
  unitId: "unit-9",
  slug: "analyst-workflow-recommendation",
  number: "9.2",
  title: "From Query to Recommendation",
  summary: "Turn profit pools and concentration curves into a recommendation that states what the data supports—and what it doesn't.",
  minutes: 26,
  objectives: [
    "Turn a business question into precise metric definitions",
    "Compare categories by margin dollars, margin percentage, and revenue share",
    "Build running-share (Pareto) analysis with window functions",
    "State recommendations that distinguish evidence from hypotheses",
  ],
  steps: [
    readStep(
      "r1",
      "From question to metric to recommendation",
      `
Real analysis starts with a question in plain language, not a query. A reliable workflow turns that question into numbers you can defend:

1. **Define every metric.** Which rows count (completed orders only)? What is the grain (one row per what)? Over what period? A vague word like "sales" can mean order count, revenue, gross profit, or margin percentage—and they rank categories differently.
2. **Compute at the right grain.** Aggregate line items to the grain the question asks about in a CTE, then calculate ratios from those totals. Ratios of totals are not averages of row-level ratios.
3. **Check the arithmetic.** Shares of a whole should add to about 100%. A cumulative column should end at 100%. Segment totals should equal the overall total.
4. **Segment and rank.** Use window functions to rank categories or compute each segment's share without collapsing the rows.
5. **Write the recommendation.** One sentence: the action, the number that supports it, the trade-off, and the limitation.

A quick way to see the revenue mix is each channel's share of completed revenue:

<code>SELECT o.channel, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue, ROUND(100.0 * SUM(oi.quantity * oi.unit_price) / (SELECT SUM(oi2.quantity * oi2.unit_price) FROM order_items oi2 JOIN orders o2 ON o2.order_id = oi2.order_id WHERE o2.status = 'completed'), 1) AS revenue_share_pct FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'completed' GROUP BY o.channel ORDER BY revenue DESC;</code>

Email (32.1%) and organic (31.4%) contribute 63.5% of completed revenue between them, while paid_search contributes 19.7% and social 16.9%. The four shares sum to 100.1% because each was rounded to one decimal—a normal, harmless rounding artifact that is worth noticing.
`,
      {
        example: {
          title: "Channel revenue share of completed revenue",
          sql: "SELECT o.channel,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue,\n  ROUND(100.0 * SUM(oi.quantity * oi.unit_price) / (\n    SELECT SUM(oi2.quantity * oi2.unit_price)\n    FROM order_items oi2\n    JOIN orders o2 ON o2.order_id = oi2.order_id\n    WHERE o2.status = 'completed'\n  ), 1) AS revenue_share_pct\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'completed'\nGROUP BY o.channel\nORDER BY revenue DESC;",
          caption:
            "email $554.00 (32.1%), organic $542.00 (31.4%), paid_search $340.00 (19.7%), social $292.00 (16.9%). Shares of a whole should add to roughly 100%.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Category profit scorecard",
      `
Leadership asks where Harbor Goods actually makes money. For each product category on **completed orders only**, return:

- <code>category</code>
- <code>revenue</code> — completed revenue, rounded to 2 decimals
- <code>gross_profit</code> — <code>SUM(quantity × (unit_price − unit_cost))</code>, rounded to 2 decimals
- <code>gross_margin_pct</code> — gross_profit ÷ revenue × 100, rounded to 1 decimal
- <code>revenue_share_pct</code> — category revenue ÷ total completed revenue × 100, rounded to 1 decimal
- <code>profit_rank</code> — <code>RANK()</code> by gross_profit descending

Sort by <code>profit_rank</code> ascending, then <code>category</code> A–Z. Aggregate to one row per category in a CTE first. The starter computes <code>gross_margin_pct</code> as the average of each line's margin percentage, which gives every order line equal weight regardless of quantity or sales mix.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "WITH category_sales AS (\n  SELECT p.category,\n    SUM(oi.quantity * oi.unit_price) AS revenue,\n    SUM(oi.quantity * (oi.unit_price - p.unit_cost)) AS gross_profit,\n    AVG(100.0 * (oi.unit_price - p.unit_cost) / oi.unit_price) AS gross_margin_pct\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  WHERE o.status = 'completed'\n  GROUP BY p.category\n)\nSELECT category,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(gross_profit, 2) AS gross_profit,\n  ROUND(gross_margin_pct, 1) AS gross_margin_pct,\n  ROUND(100.0 * revenue / SUM(revenue) OVER (), 1) AS revenue_share_pct,\n  RANK() OVER (ORDER BY gross_profit DESC) AS profit_rank\nFROM category_sales\nORDER BY profit_rank ASC, category ASC;",
        solution:
          "WITH category_sales AS (\n  SELECT p.category,\n    SUM(oi.quantity * oi.unit_price) AS revenue,\n    SUM(oi.quantity * (oi.unit_price - p.unit_cost)) AS gross_profit\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  WHERE o.status = 'completed'\n  GROUP BY p.category\n)\nSELECT category,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(gross_profit, 2) AS gross_profit,\n  ROUND(100.0 * gross_profit / revenue, 1) AS gross_margin_pct,\n  ROUND(100.0 * revenue / SUM(revenue) OVER (), 1) AS revenue_share_pct,\n  RANK() OVER (ORDER BY gross_profit DESC) AS profit_rank\nFROM category_sales\nORDER BY profit_rank ASC, category ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Gross margin is a ratio of totals: gross_profit ÷ revenue × 100. The starter averages each line's margin percentage, so a $18 sock counts as much as a $86 lamp and quantities are ignored.",
          "Compute revenue and gross_profit in category_sales, then in the outer query use ROUND(100.0 * gross_profit / revenue, 1) for gross_margin_pct. SUM(revenue) OVER () supplies total completed revenue for revenue_share_pct, and RANK() OVER (ORDER BY gross_profit DESC) supplies profit_rank.",
        ],
        explanation:
          "Home: $814.00 revenue, $510.00 gross profit, 62.7% margin, 47.1% share, rank 1. Kitchen: $520.00, $313.00, 60.2%, 30.1%, rank 2. Accessories: $306.00, $201.00, 65.7%, 17.7%, rank 3. Stationery: $88.00, $60.00, 68.2%, 5.1%, rank 4. The starter's 63.2%, 60.7%, 65.9%, and 68.2% come from unweighted averages of line-level margins: Home's margin is slightly overstated while Kitchen's and Accessories' are understated. Stationery happens to match because it has only one product and every line has the same unit margin.",
      },
    ),
    readStep(
      "r2",
      "What the numbers do—and do not—let you say",
      `
A recommendation is not a data dump with an exclamation point. Strong recommendations connect a **specific action** to **quantified evidence** and name the **limits** of that evidence.

### Percentages and dollars can tell different stories

- **Gross margin %** says how efficiently each revenue dollar converts to profit. Accessories leads at 65.7%, and Stationery at 68.2%.
- **Gross profit dollars** says how much profit actually lands. Home leads at $510.00, more than Kitchen ($313.00) and Accessories ($201.00) combined.
- **Revenue share** says where the business currently is. Home is 47.1% of completed revenue; Stationery is 5.1%.

A high margin on a small base is not yet a profit engine. A lower margin on a large base can be the business's engine. Good analysts report both and say which one the decision depends on.

### Evidence versus hypothesis

| Stronger evidence | Weaker evidence |
|---|---|
| Completed revenue and gross profit computed on the whole dataset | A segment pattern from 10 users per cell |
| A retention curve that repeats across three cohorts | Assuming a cohort's month-2 rate continues forever |
| A channel's spend and revenue across all months | Treating organic's undefined ROAS (zero spend) as "infinitely efficient" |

An observation is something the data directly shows: *"Paid search spent $4,400.00 and returned $340.00 in completed revenue, a 0.08 ROAS."* A hypothesis is an explanation or prediction that needs a test: *"Redirecting part of paid search to email could improve return on spend."* Sweep both into your write-up, but label them honestly.

### The one-sentence recommendation

- **Action:** what should change.
- **Evidence:** the number that justifies it.
- **Trade-off:** what could go wrong or what you give up.
- **Next step:** what to measure or test next.

For example: *"Protect the Home assortment—it generates $510.00, the largest gross profit pool on 47.1% of revenue; test whether Accessories' higher 65.7% margin holds at larger volume before shifting spend toward it."*
`,
      {
        callout: {
          tone: "note",
          title: "Denominators are claims",
          body: "Every percentage embeds a denominator. 'Conversion is 50%' means nothing until you say 50% of what. State the denominator out loud before you present a rate.",
        },
      },
    ),
    sqlStep(
      "s2",
      "Product Pareto: cumulative revenue share",
      `
The merchandising team wants to see how concentrated completed revenue is across products. For every product with completed revenue, return:

- <code>product_name</code>
- <code>category</code>
- <code>revenue</code> — completed revenue, rounded to 2 decimals
- <code>revenue_share_pct</code> — product revenue ÷ total completed revenue × 100, rounded to 1 decimal
- <code>cumulative_share_pct</code> — running total of revenue from the highest-revenue product through the current product ÷ total completed revenue × 100, rounded to 1 decimal

Sort by <code>revenue</code> descending, then <code>product_name</code> A–Z. Aggregate product revenue in a CTE first. The starter's <code>cumulative_share_pct</code> uses <code>SUM(revenue) OVER ()</code>, so every product shows 100.0.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "WITH product_sales AS (\n  SELECT p.product_name, p.category,\n    SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  WHERE o.status = 'completed'\n  GROUP BY p.product_id, p.product_name, p.category\n)\nSELECT product_name, category,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(100.0 * revenue / SUM(revenue) OVER (), 1) AS revenue_share_pct,\n  ROUND(100.0 * SUM(revenue) OVER () / SUM(revenue) OVER (), 1) AS cumulative_share_pct\nFROM product_sales\nORDER BY revenue DESC, product_name ASC;",
        solution:
          "WITH product_sales AS (\n  SELECT p.product_name, p.category,\n    SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  WHERE o.status = 'completed'\n  GROUP BY p.product_id, p.product_name, p.category\n)\nSELECT product_name, category,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(100.0 * revenue / SUM(revenue) OVER (), 1) AS revenue_share_pct,\n  ROUND(100.0 * SUM(revenue) OVER (ORDER BY revenue DESC, product_name ASC) / SUM(revenue) OVER (), 1) AS cumulative_share_pct\nFROM product_sales\nORDER BY revenue DESC, product_name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "An empty OVER () means the whole result—perfect for the grand total in the denominator, useless for a running total. Add the ordering inside the cumulative window: OVER (ORDER BY revenue DESC, product_name ASC).",
          "Keep the tie-breaker in the window: Amber Candle and Wool Socks both earned $144.00, and product_name A–Z decides their order. Only the numerator of cumulative_share_pct changes; its denominator stays SUM(revenue) OVER ().",
        ],
        explanation:
          "Waffle Throw Blanket $272.00 (15.7% share, 15.7% cumulative); Brass Desk Lamp $258.00 (14.9%, 30.7%); Pour-Over Kettle $240.00 (13.9%, 44.6%); Weekend Tote $162.00 (9.4%, 53.9%); Linen Apron $152.00 (8.8%, 62.7%); Amber Candle $144.00 (8.3%, 71.1%); Wool Socks $144.00 (8.3%, 79.4%); Canvas Storage Bin $140.00 (8.1%, 87.5%); Ceramic Mug Set $128.00 (7.4%, 94.9%); Travel Journal $88.00 (5.1%, 100.0%). The top three products make up 44.6% of completed revenue, and the final cumulative row lands exactly on 100.0%—a built-in arithmetic check. Cedar Cutting Board has no completed revenue and does not appear.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "The category scorecard shows Home with $814.00 revenue and $510.00 gross profit (62.7% margin), Accessories with $306.00 revenue and $201.00 gross profit (65.7% margin), and Stationery with 68.2% margin on just $88.00 revenue. Which recommendation is best supported by these numbers?",
      [
        "Stop selling Home products because Accessories and Stationery have higher gross margins",
        "Focus only on Stationery because it has the highest margin percentage",
        "Protect and grow Home—it generates the most gross-profit dollars—while testing whether Accessories and Stationery can scale their higher-margin mix",
        "Gross margin proves Accessories is the most profitable category in dollars",
      ],
      2,
      "Correct. Home produces the most gross profit in dollars ($510.00) on the largest revenue base ($814.00, 47.1% of revenue). Accessories and Stationery have higher margin percentages but far smaller sales, so that margin advantage has not yet translated into more profit dollars. The defensible move is to protect the proven profit pool and treat the high-margin, low-volume categories as growth hypotheses to test. A higher margin percentage alone never proves a larger profit pool.",
      "Compare gross-profit dollars, not just margin percentages. Which category contributes the most dollars, and which ones have room to grow?",
    ),
  ],
};

export const unit9Lessons: Lesson[] = [lesson91, lesson92];

export const unit9Project: Project = {
  id: "p9",
  unitId: "unit-9",
  slug: "harbor-goods-growth-strategy-capstone",
  title: "Harbor Goods Growth Strategy Capstone",
  summary: "Deliver the full growth-strategy analysis: scorecard, channel profitability, profit pools, funnel, cohort retention, and experiment readout.",
  overview: `
**Memo — Harbor Goods leadership**

*We are planning next year's growth budget and need one source of truth. You have full access to our commerce, marketing, funnel, subscription, and experiment data. Answer six questions with defensible numbers: How big is the business and how healthy is its margin? Which acquisition channels pay back? Where are our profit pools? Where do visitors drop off? Do cohorts retain—and keep paying? Did the checkout experiment work, and for whom?*

This capstone uses the complete Harbor Goods dataset. Every task runs on a fresh copy of the database, and each answer is checked against a reference query.

### Tables available

| Group | Tables |
|---|---|
| Commerce | <code>customers</code> (11), <code>products</code> (11), <code>orders</code> (18), <code>order_items</code> (36), <code>marketing_spend</code> (12) |
| Funnel | <code>funnel_steps</code> (5 ordered steps), <code>funnel_events</code> (73 events; one row per visitor per completed step) |
| Subscriptions | <code>subscription_activity</code> (120 rows; one row per subscriber per month since signup, with <code>active</code>, <code>mrr</code>, <code>signup_month</code>, <code>month_number</code>) |
| Experiment | <code>experiment_users</code> (40 rows; one row per randomized user with <code>variant</code>, <code>device</code>, <code>converted</code>, <code>revenue</code>) |

### Conventions

- Revenue always means **completed orders only**, calculated as <code>quantity × unit_price</code>. Order statuses also include cancelled, refunded, and pending orders.
- Round money and averages to 2 decimals; round percentages and ratios to 1 decimal unless a task says otherwise.
- Churned subscription rows keep their old <code>mrr</code> value. Count MRR only where <code>active = 1</code>.
- Acquisition <code>source</code> values in <code>funnel_events</code> are <code>organic</code> and <code>paid</code>.

### The six deliverables

1. **Company scorecard** — orders, revenue, gross profit, margin, AOV, buyers, and repeat buyers.
2. **Channel profitability after spend** — join channel economics to channel spend without fan-out.
3. **Category profit pool and share** — rank categories by gross profit and revenue share.
4. **Funnel conversion by acquisition source** — compare how organic and paid visitors move through the funnel.
5. **Cohort retention: subscribers vs revenue** — compare logo retention with revenue retention at months 2 and 3.
6. **Experiment readout by device** — measure lift within each device segment.

Complete this capstone and pass the Final Exam in Unit 9 to earn your certificate. Take your time, verify each query against the conventions above, and write down the recommendation each result supports.
`,
  minutes: 75,
  difficulty: "Challenge",
  skills: ["data profiling", "CTEs", "profitability analysis", "cohort retention", "A/B testing", "window functions", "executive communication"],
  isCapstone: true,
  tasks: [
    sqlStep(
      "t1",
      "Company scorecard",
      `
Start with the numbers the board will ask for first. Using **completed orders only**, return one row with:

- <code>completed_orders</code> — number of completed orders
- <code>completed_revenue</code> — total revenue (<code>quantity × unit_price</code>), rounded to 2 decimals
- <code>gross_profit</code> — <code>SUM(quantity × (unit_price − unit_cost))</code>, rounded to 2 decimals
- <code>gross_margin_pct</code> — gross_profit ÷ completed_revenue × 100, rounded to 1 decimal
- <code>avg_order_value</code> — completed_revenue ÷ completed_orders, rounded to 2 decimals
- <code>buying_customers</code> — number of distinct customers with at least one completed order
- <code>repeat_buyers</code> — number of customers with at least two completed orders

Compute completed order totals in a CTE named <code>completed</code>, then count orders per customer in a second CTE named <code>buyers</code>. The starter forgets the status filter, so cancelled, refunded, and pending orders leak into every metric.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "WITH completed AS (\n  SELECT o.order_id, o.customer_id,\n    SUM(oi.quantity * oi.unit_price) AS order_revenue,\n    SUM(oi.quantity * (oi.unit_price - p.unit_cost)) AS order_profit\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  GROUP BY o.order_id, o.customer_id\n),\nbuyers AS (\n  SELECT customer_id, COUNT(*) AS orders\n  FROM completed\n  GROUP BY customer_id\n)\nSELECT COUNT(*) AS completed_orders,\n  ROUND(SUM(order_revenue), 2) AS completed_revenue,\n  ROUND(SUM(order_profit), 2) AS gross_profit,\n  ROUND(100.0 * SUM(order_profit) / SUM(order_revenue), 1) AS gross_margin_pct,\n  ROUND(SUM(order_revenue) / COUNT(*), 2) AS avg_order_value,\n  (SELECT COUNT(*) FROM buyers) AS buying_customers,\n  (SELECT COUNT(*) FROM buyers WHERE orders >= 2) AS repeat_buyers\nFROM completed;",
        solution:
          "WITH completed AS (\n  SELECT o.order_id, o.customer_id,\n    SUM(oi.quantity * oi.unit_price) AS order_revenue,\n    SUM(oi.quantity * (oi.unit_price - p.unit_cost)) AS order_profit\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id, o.customer_id\n),\nbuyers AS (\n  SELECT customer_id, COUNT(*) AS orders\n  FROM completed\n  GROUP BY customer_id\n)\nSELECT COUNT(*) AS completed_orders,\n  ROUND(SUM(order_revenue), 2) AS completed_revenue,\n  ROUND(SUM(order_profit), 2) AS gross_profit,\n  ROUND(100.0 * SUM(order_profit) / SUM(order_revenue), 1) AS gross_margin_pct,\n  ROUND(SUM(order_revenue) / COUNT(*), 2) AS avg_order_value,\n  (SELECT COUNT(*) FROM buyers) AS buying_customers,\n  (SELECT COUNT(*) FROM buyers WHERE orders >= 2) AS repeat_buyers\nFROM completed;",
        compareColumns: true,
        hints: [
          "Add WHERE o.status = 'completed' inside the completed CTE before GROUP BY. Every metric in the final SELECT is built on that CTE, so one filter fixes all seven numbers.",
          "Keep buyers grouping by customer_id: buying_customers is COUNT(*) over buyers, and repeat_buyers adds WHERE orders >= 2. Customers with one completed order are buyers but not repeat buyers.",
        ],
        explanation:
          "15 completed orders, $1,728.00 revenue, $1,084.00 gross profit, 62.7% gross margin, $115.20 average order value, 8 buying customers, and 6 repeat buyers (Ava Thompson, Liam Chen, Maya Patel, Noah Williams, Priya Nair, and Harper Davis each have at least two completed orders; Liam has three). The starter included the cancelled, refunded, and pending orders, inflating the results to 18 orders, $1,916.00 revenue, $1,203.00 gross profit, 62.8% margin, $106.44 AOV, 10 buyers, and 7 repeat buyers.",
      },
    ),
    sqlStep(
      "t2",
      "Channel profitability after spend",
      `
Marketing wants to know which channels create profitable revenue, not just revenue. For each channel, return:

- <code>channel</code>
- <code>completed_orders</code> — distinct completed orders attributed to the channel
- <code>revenue</code> — completed revenue, rounded to 2 decimals
- <code>gross_profit</code> — completed gross profit, rounded to 2 decimals
- <code>spend</code> — total marketing spend across all months, rounded to 2 decimals
- <code>gross_profit_after_spend</code> — gross_profit − spend, rounded to 2 decimals
- <code>roas</code> — revenue ÷ spend, rounded to 2 decimals, or NULL when spend is 0

Sort by <code>revenue</code> descending, then <code>channel</code> A–Z. Aggregate completed order economics per channel in one CTE and total spend per channel in another, then join the two summaries. The starter joins orders, order_items, products, and marketing_spend in one query, so each order line is paired with all three monthly spend rows for its channel and both revenue and spend are multiplied.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "SELECT o.channel,\n  COUNT(DISTINCT o.order_id) AS completed_orders,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue,\n  ROUND(SUM(oi.quantity * (oi.unit_price - p.unit_cost)), 2) AS gross_profit,\n  ROUND(SUM(ms.spend), 2) AS spend,\n  ROUND(SUM(oi.quantity * (oi.unit_price - p.unit_cost)) - SUM(ms.spend), 2) AS gross_profit_after_spend,\n  ROUND(SUM(oi.quantity * oi.unit_price) / NULLIF(SUM(ms.spend), 0), 2) AS roas\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nJOIN marketing_spend ms ON ms.channel = o.channel\nWHERE o.status = 'completed'\nGROUP BY o.channel\nORDER BY revenue DESC, o.channel ASC;",
        solution:
          "WITH channel_revenue AS (\n  SELECT o.channel,\n    COUNT(DISTINCT o.order_id) AS completed_orders,\n    SUM(oi.quantity * oi.unit_price) AS revenue,\n    SUM(oi.quantity * (oi.unit_price - p.unit_cost)) AS gross_profit\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  WHERE o.status = 'completed'\n  GROUP BY o.channel\n),\nchannel_spend AS (\n  SELECT channel, SUM(spend) AS spend\n  FROM marketing_spend\n  GROUP BY channel\n)\nSELECT r.channel,\n  r.completed_orders,\n  ROUND(r.revenue, 2) AS revenue,\n  ROUND(r.gross_profit, 2) AS gross_profit,\n  ROUND(s.spend, 2) AS spend,\n  ROUND(r.gross_profit - s.spend, 2) AS gross_profit_after_spend,\n  CASE WHEN s.spend > 0 THEN ROUND(r.revenue / s.spend, 2) ELSE NULL END AS roas\nFROM channel_revenue r\nJOIN channel_spend s ON s.channel = r.channel\nORDER BY revenue DESC, r.channel ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Never join order-level tables to marketing_spend in the same query. Build channel_revenue (one row per channel) from orders, order_items, and products; build channel_spend (one row per channel) from marketing_spend; then join the two CTEs on channel.",
          "gross_profit_after_spend is r.gross_profit − s.spend. For ROAS use CASE WHEN s.spend > 0 THEN ROUND(r.revenue / s.spend, 2) ELSE NULL END so organic's zero spend produces NULL instead of an error or a fake zero.",
        ],
        explanation:
          "email: 4 orders, $554.00 revenue, $352.50 gross profit, $1,050.00 spend, −$697.50 after spend, 0.53 ROAS. organic: 5 orders, $542.00, $330.50, $0.00 spend, $330.50 after spend, NULL ROAS. paid_search: 3 orders, $340.00, $214.00, $4,400.00 spend, −$4,186.00 after spend, 0.08 ROAS. social: 3 orders, $292.00, $187.00, $2,800.00 spend, −$2,613.00 after spend, 0.10 ROAS. Only organic is positive after acquisition spend; paid_search and social each spend several times the gross profit their completed orders return. The starter's fan-out paired each order line with all three monthly spend rows, tripling revenue and multiplying spend by the number of lines per channel (for example, email's $1,050 became $10,500 and its $554 revenue became $1,662).",
      },
    ),
    sqlStep(
      "t3",
      "Category profit pool and share",
      `
Now rank where Harbor Goods makes money by product category. On **completed orders only**, return one row per category with:

- <code>category</code>
- <code>units_sold</code> — total quantity sold
- <code>revenue</code> — rounded to 2 decimals
- <code>gross_profit</code> — rounded to 2 decimals
- <code>gross_margin_pct</code> — gross_profit ÷ revenue × 100, rounded to 1 decimal
- <code>revenue_share_pct</code> — category revenue ÷ total completed revenue × 100, rounded to 1 decimal
- <code>profit_rank</code> — <code>RANK()</code> by gross_profit descending

Sort by <code>profit_rank</code> ascending, then <code>category</code> A–Z. The starter computes every ratio correctly on its base, but forgets the completed-only filter in the category CTE, so cancelled, refunded, and pending orders inflate Home and Accessories.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "WITH category_sales AS (\n  SELECT p.category,\n    SUM(oi.quantity) AS units_sold,\n    SUM(oi.quantity * oi.unit_price) AS revenue,\n    SUM(oi.quantity * (oi.unit_price - p.unit_cost)) AS gross_profit\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  GROUP BY p.category\n)\nSELECT category, units_sold,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(gross_profit, 2) AS gross_profit,\n  ROUND(100.0 * gross_profit / revenue, 1) AS gross_margin_pct,\n  ROUND(100.0 * revenue / SUM(revenue) OVER (), 1) AS revenue_share_pct,\n  RANK() OVER (ORDER BY gross_profit DESC) AS profit_rank\nFROM category_sales\nORDER BY profit_rank ASC, category ASC;",
        solution:
          "WITH category_sales AS (\n  SELECT p.category,\n    SUM(oi.quantity) AS units_sold,\n    SUM(oi.quantity * oi.unit_price) AS revenue,\n    SUM(oi.quantity * (oi.unit_price - p.unit_cost)) AS gross_profit\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  WHERE o.status = 'completed'\n  GROUP BY p.category\n)\nSELECT category, units_sold,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(gross_profit, 2) AS gross_profit,\n  ROUND(100.0 * gross_profit / revenue, 1) AS gross_margin_pct,\n  ROUND(100.0 * revenue / SUM(revenue) OVER (), 1) AS revenue_share_pct,\n  RANK() OVER (ORDER BY gross_profit DESC) AS profit_rank\nFROM category_sales\nORDER BY profit_rank ASC, category ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add WHERE o.status = 'completed' in the category_sales CTE before GROUP BY p.category. Everything outside the CTE—the ratios, the revenue share window, and profit_rank—is already built on the CTE's totals.",
          "Three non-completed orders exist: one cancelled, one refunded, and one pending. They add lines for Home and Accessories, not for Kitchen or Stationery. Once the filter is in place, total category revenue should equal $1,728.00.",
        ],
        explanation:
          "Home: 18 units, $814.00 revenue, $510.00 gross profit, 62.7% margin, 47.1% share, rank 1. Kitchen: 13 units, $520.00, $313.00, 60.2%, 30.1%, rank 2. Accessories: 11 units, $306.00, $201.00, 65.7%, 17.7%, rank 3. Stationery: 4 units, $88.00, $60.00, 68.2%, 5.1%, rank 4. Shares add to 100.0% and revenue adds to $1,728.00. The starter's missing filter let in three lines: a cancelled Weekend Tote, a refunded Brass Desk Lamp, and a pending order with two Amber Candles. Home jumped to 21 units, $948.00 revenue, $594.00 gross profit, and 49.5% share; Accessories to 12 units, $360.00 revenue, $236.00 gross profit, and 18.8% share. Kitchen and Stationery were unaffected.",
      },
    ),
    sqlStep(
      "t4",
      "Funnel conversion by acquisition source",
      `
The growth team wants to see where organic and paid visitors drop off. Using <code>funnel_events</code> (each visitor has at most one event per step), return one row per <code>source</code> with:

- <code>source</code>
- <code>visitors</code> — count of <code>'visited'</code> events
- <code>signed_up</code> — count of <code>'signed_up'</code> events
- <code>added_to_cart</code> — count of <code>'added_to_cart'</code> events
- <code>purchased</code> — count of <code>'purchased'</code> events
- <code>visit_to_signup_pct</code> — signed_up ÷ visitors × 100, rounded to 1 decimal
- <code>cart_to_purchase_pct</code> — purchased ÷ added_to_cart × 100, rounded to 1 decimal
- <code>visit_to_purchase_pct</code> — purchased ÷ visitors × 100, rounded to 1 decimal

Sort by <code>source</code> A–Z. Use conditional aggregation: <code>SUM(CASE WHEN step = '...' THEN 1 ELSE 0 END)</code>. The starter divides <code>purchased</code> by <code>signed_up</code> for <code>visit_to_purchase_pct</code>, so its overall conversion is actually the signup-to-purchase rate.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "SELECT source,\n  SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END) AS visitors,\n  SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END) AS signed_up,\n  SUM(CASE WHEN step = 'added_to_cart' THEN 1 ELSE 0 END) AS added_to_cart,\n  SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) AS purchased,\n  ROUND(100.0 * SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END), 1) AS visit_to_signup_pct,\n  ROUND(100.0 * SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'added_to_cart' THEN 1 ELSE 0 END), 1) AS cart_to_purchase_pct,\n  ROUND(100.0 * SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END), 1) AS visit_to_purchase_pct\nFROM funnel_events\nGROUP BY source\nORDER BY source;",
        solution:
          "SELECT source,\n  SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END) AS visitors,\n  SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END) AS signed_up,\n  SUM(CASE WHEN step = 'added_to_cart' THEN 1 ELSE 0 END) AS added_to_cart,\n  SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) AS purchased,\n  ROUND(100.0 * SUM(CASE WHEN step = 'signed_up' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END), 1) AS visit_to_signup_pct,\n  ROUND(100.0 * SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'added_to_cart' THEN 1 ELSE 0 END), 1) AS cart_to_purchase_pct,\n  ROUND(100.0 * SUM(CASE WHEN step = 'purchased' THEN 1 ELSE 0 END) / SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END), 1) AS visit_to_purchase_pct\nFROM funnel_events\nGROUP BY source\nORDER BY source;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Overall conversion runs from the top of the funnel to the bottom: purchased ÷ visitors. The visit_to_purchase_pct divisor should be SUM(CASE WHEN step = 'visited' THEN 1 ELSE 0 END), not signed_up.",
          "Check the other columns' denominators: visit_to_signup_pct uses visitors, cart_to_purchase_pct uses added_to_cart, and visit_to_purchase_pct uses visitors. The counts themselves are already correct.",
        ],
        explanation:
          "organic: 20 visitors, 12 signed up, 8 added to cart, 4 purchased — 60.0% visit→signup, 50.0% cart→purchase, 20.0% visit→purchase. paid: 10 visitors, 6 signed up, 4 added to cart, 1 purchased — 60.0%, 25.0%, 10.0%. Both sources sign up 60.0% of visitors, but organic is twice as likely to turn an added-to-cart visitor into a purchase (50.0% vs 25.0%) and twice as likely overall (20.0% vs 10.0%). The starter's 33.3% and 16.7% divided purchased by signed_up, mislabeling the signup→purchase rate as the overall visit→purchase rate.",
      },
    ),
    sqlStep(
      "t5",
      "Cohort retention: subscribers vs revenue",
      `
The board wants proof that retained subscribers keep paying. For each signup cohort and months 2 and 3 (rows with <code>month_number &gt;= 2</code>), return:

- <code>signup_month</code>
- <code>month_number</code>
- <code>cohort_size</code> — number of subscribers in the cohort that month
- <code>active_subscribers</code> — subscribers still active
- <code>churned_subscribers</code> — <code>cohort_size − active_subscribers</code>
- <code>retention_pct</code> — active_subscribers ÷ cohort_size × 100, rounded to 1 decimal
- <code>active_mrr</code> — MRR from **active** subscribers only
- <code>revenue_retention_pct</code> — active_mrr ÷ the cohort's month-0 MRR × 100, rounded to 1 decimal

Sort by <code>signup_month</code> ascending, then <code>month_number</code> ascending. Remember that churned subscribers keep their old <code>mrr</code> value. Aggregate cohort-month totals in a CTE, then carry each cohort's month-0 MRR alongside every month with <code>MAX(CASE WHEN month_number = 0 THEN active_mrr END) OVER (PARTITION BY signup_month)</code>. The starter uses <code>SUM(mrr)</code> for active MRR, so churned subscribers keep contributing revenue and revenue retention stays at 100.0%.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "WITH cohort_months AS (\n  SELECT signup_month, month_number,\n    COUNT(*) AS cohort_size,\n    SUM(active) AS active_subscribers,\n    SUM(mrr) AS active_mrr\n  FROM subscription_activity\n  GROUP BY signup_month, month_number\n),\nwith_start AS (\n  SELECT signup_month, month_number, cohort_size, active_subscribers, active_mrr,\n    MAX(CASE WHEN month_number = 0 THEN active_mrr END) OVER (PARTITION BY signup_month) AS starting_mrr\n  FROM cohort_months\n)\nSELECT signup_month, month_number, cohort_size, active_subscribers,\n  cohort_size - active_subscribers AS churned_subscribers,\n  ROUND(100.0 * active_subscribers / cohort_size, 1) AS retention_pct,\n  active_mrr,\n  ROUND(100.0 * active_mrr / starting_mrr, 1) AS revenue_retention_pct\nFROM with_start\nWHERE month_number >= 2\nORDER BY signup_month, month_number;",
        solution:
          "WITH cohort_months AS (\n  SELECT signup_month, month_number,\n    COUNT(*) AS cohort_size,\n    SUM(active) AS active_subscribers,\n    SUM(CASE WHEN active = 1 THEN mrr ELSE 0 END) AS active_mrr\n  FROM subscription_activity\n  GROUP BY signup_month, month_number\n),\nwith_start AS (\n  SELECT signup_month, month_number, cohort_size, active_subscribers, active_mrr,\n    MAX(CASE WHEN month_number = 0 THEN active_mrr END) OVER (PARTITION BY signup_month) AS starting_mrr\n  FROM cohort_months\n)\nSELECT signup_month, month_number, cohort_size, active_subscribers,\n  cohort_size - active_subscribers AS churned_subscribers,\n  ROUND(100.0 * active_subscribers / cohort_size, 1) AS retention_pct,\n  active_mrr,\n  ROUND(100.0 * active_mrr / starting_mrr, 1) AS revenue_retention_pct\nFROM with_start\nWHERE month_number >= 2\nORDER BY signup_month, month_number;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "In the cohort_months CTE, replace SUM(mrr) with SUM(CASE WHEN active = 1 THEN mrr ELSE 0 END) so churned subscribers contribute 0 instead of their stored MRR.",
          "Once active_mrr counts only active subscribers, starting_mrr (the month-0 active_mrr carried across the cohort) is correct too, and revenue_retention_pct = 100.0 * active_mrr / starting_mrr follows. Keep WHERE month_number >= 2 in the outer query.",
        ],
        explanation:
          "2025-01: month 2 has 10 subscribers, 7 active, 3 churned, 70.0% retention, $1,293 active MRR, 68.4% revenue retention; month 3 has 3 active, 7 churned, 30.0%, $597, 31.6%. 2025-02: month 2 7 active, $1,393, 70.0% revenue retention; month 3 3 active, $597, 30.0%. 2025-03: month 2 7 active, $1,493, 71.4%; month 3 3 active, $597, 28.6%. Every cohort keeps 70.0% of subscribers at month 2 and 30.0% at month 3, but revenue retention differs by cohort because each starts with a different mix of $99, $199, and $299 subscribers. The starter's SUM(mrr) counted churned subscribers' stored MRR, pinning active MRR at the starting values ($1,890, $1,990, $2,090) and revenue retention at 100.0%.",
      },
    ),
    sqlStep(
      "t6",
      "Experiment readout by device",
      `
The final question is whether the new checkout treatment should ship to everyone. Using <code>experiment_users</code> (one row per randomized user), return one row per <code>device</code> and <code>variant</code> with:

- <code>device</code>
- <code>variant</code>
- <code>users</code> — number of users
- <code>conversions</code> — number of users who converted
- <code>cvr_pct</code> — conversions ÷ users × 100, rounded to 1 decimal
- <code>revenue</code> — total revenue, rounded to 2 decimals
- <code>arpu</code> — revenue ÷ users, rounded to 2 decimals
- <code>cvr_lift_pct</code> — for treatment rows, relative lift versus control on the same device: (treatment CVR ÷ control CVR − 1) × 100, rounded to 1 decimal; NULL for control rows
- <code>arpu_lift_pct</code> — for treatment rows, (treatment ARPU ÷ control ARPU − 1) × 100, rounded to 1 decimal; NULL for control rows

Sort by <code>device</code> A–Z, then <code>variant</code> A–Z. Build a summary CTE at the device × variant grain, then LEFT JOIN it to itself on <code>device</code> with the right side filtered to <code>'control'</code>. The starter computes each lift as a percentage-point (or dollar) difference instead of a relative lift.
`,
      {
        setup: CAPSTONE_SETUP,
        starter:
          "WITH summary AS (\n  SELECT device, variant,\n    COUNT(*) AS users,\n    SUM(converted) AS conversions,\n    100.0 * SUM(converted) / COUNT(*) AS cvr_pct,\n    SUM(revenue) AS revenue,\n    AVG(revenue) AS arpu\n  FROM experiment_users\n  GROUP BY device, variant\n)\nSELECT s.device, s.variant, s.users, s.conversions,\n  ROUND(s.cvr_pct, 1) AS cvr_pct,\n  ROUND(s.revenue, 2) AS revenue,\n  ROUND(s.arpu, 2) AS arpu,\n  CASE WHEN s.variant = 'treatment' THEN ROUND(s.cvr_pct - c.cvr_pct, 1) END AS cvr_lift_pct,\n  CASE WHEN s.variant = 'treatment' THEN ROUND(s.arpu - c.arpu, 1) END AS arpu_lift_pct\nFROM summary s\nLEFT JOIN summary c ON c.device = s.device AND c.variant = 'control'\nORDER BY s.device ASC, s.variant ASC;",
        solution:
          "WITH summary AS (\n  SELECT device, variant,\n    COUNT(*) AS users,\n    SUM(converted) AS conversions,\n    100.0 * SUM(converted) / COUNT(*) AS cvr_pct,\n    SUM(revenue) AS revenue,\n    AVG(revenue) AS arpu\n  FROM experiment_users\n  GROUP BY device, variant\n)\nSELECT s.device, s.variant, s.users, s.conversions,\n  ROUND(s.cvr_pct, 1) AS cvr_pct,\n  ROUND(s.revenue, 2) AS revenue,\n  ROUND(s.arpu, 2) AS arpu,\n  CASE WHEN s.variant = 'treatment' THEN ROUND(100.0 * (s.cvr_pct / c.cvr_pct - 1), 1) END AS cvr_lift_pct,\n  CASE WHEN s.variant = 'treatment' THEN ROUND(100.0 * (s.arpu / c.arpu - 1), 1) END AS arpu_lift_pct\nFROM summary s\nLEFT JOIN summary c ON c.device = s.device AND c.variant = 'control'\nORDER BY s.device ASC, s.variant ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The join and summary are already right: c is always the control row for the same device. Only the two lift expressions need to change from subtraction to division.",
          "Relative lift divides the difference by the control value: 100.0 * (s.cvr_pct / c.cvr_pct - 1) for CVR, and 100.0 * (s.arpu / c.arpu - 1) for ARPU. Keep each inside CASE WHEN s.variant = 'treatment' ... END so control rows stay NULL.",
        ],
        explanation:
          "desktop control: 10 users, 3 conversions, 30.0% CVR, $127.00 revenue, $12.70 ARPU, NULL lifts. desktop treatment: 10 users, 1 conversion, 10.0% CVR, $39.00 revenue, $3.90 ARPU, −66.7% CVR lift, −69.3% ARPU lift. mobile control: 10 users, 4 conversions, 40.0% CVR, $196.00 revenue, $19.60 ARPU, NULL lifts. mobile treatment: 10 users, 9 conversions, 90.0% CVR, $541.00 revenue, $54.10 ARPU, +125.0% CVR lift, +176.0% ARPU lift. Overall, treatment looked strong (42.9% CVR lift and 79.6% ARPU lift), but the gain came entirely from mobile while desktop got worse on both metrics. With only 10 users per device-variant cell, the defensible recommendation is to investigate and re-test the treatment on mobile specifically—not to roll it out to all users. The starter's percentage-point differences (−20.0 and 50.0) and dollar differences (−8.8 and 34.5) understate the relative moves.",
      },
    ),
  ],
};

export const unit9Quiz: Quiz = {
  id: "q9",
  unitId: "unit-9",
  slug: "quiz-final",
  title: "Final Exam: SQL for Analysts",
  description:
    "A cumulative 10-question exam covering querying, joins, aggregates, CTEs, window functions, funnels, cohort retention, experiment analysis, and data integrity. Score 70% or higher to pass.",
  minutes: 15,
  passPercent: 70,
  questions: [
    {
      id: "q9-1",
      prompt: "Which clause filters individual rows before grouping and aggregation happens?",
      options: ["WHERE", "HAVING", "ORDER BY", "LIMIT"],
      correctIndex: 0,
      explanation:
        "WHERE evaluates a condition for each row before GROUP BY. HAVING filters after aggregation, while ORDER BY and LIMIT apply to the final result.",
    },
    {
      id: "q9-2",
      prompt:
        "You need every customer, including customers who have never placed an order, with their order count (0 if none). Which query shape is correct?",
      options: [
        "FROM customers c JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.customer_id, using COUNT(*)",
        "FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.customer_id, using COUNT(o.order_id)",
        "FROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id GROUP BY c.customer_id, using COUNT(o.order_id)",
        "FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.customer_id, using COUNT(*)",
      ],
      correctIndex: 1,
      explanation:
        "The LEFT JOIN starts from customers and preserves those without orders as a NULL-extended row. COUNT(o.order_id) ignores the NULL order key and returns 0; COUNT(*) would return 1 for that preserved row, and an INNER JOIN or starting from orders would drop never-ordered customers.",
    },
    {
      id: "q9-3",
      prompt:
        "You want each product category that appears on more than 5 distinct completed orders. Which query is valid?",
      options: [
        "SELECT p.category FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id WHERE o.status = 'completed' GROUP BY p.category HAVING COUNT(DISTINCT o.order_id) > 5",
        "SELECT p.category FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id WHERE o.status = 'completed' AND COUNT(DISTINCT o.order_id) > 5 GROUP BY p.category",
        "SELECT p.category FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id GROUP BY p.category HAVING o.status = 'completed' AND COUNT(*) > 5",
        "SELECT DISTINCT p.category FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id WHERE o.status = 'completed' ORDER BY COUNT(*) > 5",
      ],
      correctIndex: 0,
      explanation:
        "Filtering rows happens in WHERE (o.status = 'completed'), and filtering groups happens in HAVING after GROUP BY (COUNT(DISTINCT o.order_id) > 5). An aggregate cannot appear in WHERE, o.status cannot be tested ungrouped in HAVING, and ORDER BY cannot turn a count into a filter.",
    },
    {
      id: "q9-4",
      prompt:
        "A column contains the values 10, 20, and NULL. What does SELECT COUNT(*), COUNT(col), AVG(col) FROM t return?",
      options: ["3, 3, 15.0", "3, 2, 15.0", "3, 2, 10.0", "2, 2, 15.0"],
      correctIndex: 1,
      explanation:
        "COUNT(*) counts rows, so it returns 3. COUNT(col) and AVG(col) ignore NULLs, so COUNT(col) returns 2 and AVG(col) averages 10 and 20 to 15.0.",
    },
    {
      id: "q9-5",
      prompt:
        "The database has 18 orders, 2 order_items per order, and 3 marketing_spend rows per channel per month. If you join orders to order_items and then join marketing_spend on the order's channel, how many rows are in the joined result before grouping?",
      options: ["18", "36", "54", "108"],
      correctIndex: 3,
      explanation:
        "Each order pairs with 2 order items, and each of those pairs matches all 3 marketing_spend rows for the channel: 18 × 2 × 3 = 108 rows. That fan-out triples revenue and multiplies spend, which is why you aggregate each table at its own grain first.",
    },
    {
      id: "q9-6",
      prompt:
        "You need exactly one row per customer: their most recent order. Which approach is the most reliable?",
      options: [
        "Group orders by customer_id and select MAX(order_id)",
        "Use ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC, order_id DESC) in a CTE, then keep rows where the row number is 1",
        "Sort orders by order_date descending and keep LIMIT 1",
        "Use RANK() OVER (PARTITION BY customer_id ORDER BY order_date DESC) in a CTE, then keep rows where the rank is 1",
      ],
      correctIndex: 1,
      explanation:
        "ROW_NUMBER assigns 1, 2, 3... within each customer partition, so filtering to row number 1 returns exactly one row per customer. The tie-breaker (order_id descending) makes the choice deterministic. RANK can return multiple rows when dates tie, LIMIT 1 returns only one row for the whole result, and MAX(order_id) does not guarantee the latest order or give you the other columns cleanly.",
    },
    {
      id: "q9-7",
      prompt:
        "A funnel recorded 30 visited, 18 signed_up, 12 added_to_cart, 8 started_checkout, and 5 purchased visitors. Which step has the lowest step-to-step conversion, and what is that conversion?",
      options: [
        "visited → signed_up, 60.0%",
        "signed_up → added_to_cart, 66.7%",
        "started_checkout → purchased, 62.5%",
        "added_to_cart → started_checkout, 40.0%",
      ],
      correctIndex: 0,
      explanation:
        "Step conversions are 18/30 = 60.0%, 12/18 = 66.7%, 8/12 = 66.7%, and 5/8 = 62.5%. The largest relative drop is the very first step, visited → signed_up at 60.0%—which is why the top of the funnel deserves attention even when later steps look healthier.",
    },
    {
      id: "q9-8",
      prompt:
        "A signup cohort starts with 10 subscribers and $2,000.00 in monthly recurring revenue. At month 2, 7 subscribers are still active with combined active MRR of $1,500.00. What are the subscriber retention and net revenue retention?",
      options: [
        "70.0% subscriber retention and 70.0% revenue retention",
        "70.0% subscriber retention and 75.0% revenue retention",
        "75.0% subscriber retention and 70.0% revenue retention",
        "70.0% subscriber retention and 100.0% revenue retention",
      ],
      correctIndex: 1,
      explanation:
        "Subscriber (logo) retention is 7 ÷ 10 = 70.0%. Revenue retention compares active MRR to the cohort's month-0 MRR: $1,500 ÷ $2,000 = 75.0%. Revenue retention can exceed subscriber retention when higher-value subscribers are the ones who stay.",
    },
    {
      id: "q9-9",
      prompt:
        "In an A/B test, 100 of 500 control users convert and 125 of 500 treatment users convert. What is the relative lift in conversion rate?",
      options: ["5%", "20%", "25%", "80%"],
      correctIndex: 2,
      explanation:
        "Control CVR is 100 ÷ 500 = 20% and treatment CVR is 125 ÷ 500 = 25%. Relative lift is (25% − 20%) ÷ 20% = 25%. The absolute difference is 5 percentage points, and dividing by the treatment rate (5 ÷ 25 = 20%) would be the wrong baseline.",
    },
    {
      id: "q9-10",
      prompt:
        "A query using WHERE customer_id NOT IN (SELECT customer_id FROM orders) returns zero rows, even though several customers have never ordered. The subquery's column is nullable. What is the most likely cause?",
      options: [
        "NOT IN cannot be used with a subquery",
        "The outer query needs SELECT DISTINCT to return rows",
        "SQLite does not support NOT IN on integer columns",
        "At least one value returned by the subquery is NULL, making every comparison unknown; use NOT EXISTS or exclude NULLs from the subquery",
      ],
      correctIndex: 3,
      explanation:
        "x NOT IN (a, b, NULL) becomes x <> a AND x <> b AND x <> NULL. The comparison with NULL is unknown, so no row can satisfy the condition. NOT EXISTS is NULL-safe and avoids the trap; NOT IN works only when the subquery column is guaranteed non-NULL.",
    },
  ],
};
