import { choiceStep, readStep, sqlStep } from "@/lib/content/helpers";
import type { Lesson, Project, Quiz, Unit } from "@/lib/content/types";
import { BOOKSTORE_SETUP, SHOP_SETUP } from "../datasets";

export const unit3: Unit = {
  id: "unit-3",
  number: 3,
  slug: "calculating-aggregates",
  title: "Calculating Aggregates",
  tagline: "Summarize thousands of rows into the handful of numbers that matter.",
  description:
    "Use COUNT, SUM, AVG, MIN, and MAX to calculate business metrics. Group rows into meaningful buckets, filter groups with HAVING, and build conditional metrics such as completion rates.",
  icon: "sigma",
  accent: "sky",
  lessonIds: ["u3-l1", "u3-l2", "u3-l3"],
  projectId: "p3",
  quizId: "q3",
};

const lesson31: Lesson = {
  id: "u3-l1",
  unitId: "unit-3",
  slug: "aggregate-functions",
  number: "3.1",
  title: "Aggregate Functions",
  summary: "Collapse many rows into a single summary value with COUNT, SUM, AVG, MIN, and MAX.",
  minutes: 18,
  objectives: [
    "Use COUNT, SUM, AVG, MIN, and MAX",
    "Distinguish COUNT(*) from COUNT(column)",
    "Explain how aggregates treat NULL values",
  ],
  steps: [
    readStep(
      "r1",
      "From many rows to one number",
      `
Most analytical questions are not about one row. "How many customers do we have?" "What was total revenue?" "What is the average product price?" These are **aggregate** questions, and SQL answers them with aggregate functions:

| Function | Returns | Example |
|---|---|---|
| <code>COUNT(*)</code> | Number of rows | <code>COUNT(*)</code> → 11 |
| <code>COUNT(column)</code> | Number of non-NULL values | <code>COUNT(published_year)</code> → 9 |
| <code>SUM(column)</code> | Total of numeric values | <code>SUM(quantity)</code> |
| <code>AVG(column)</code> | Arithmetic mean | <code>AVG(rating)</code> |
| <code>MIN(column)</code> | Smallest value | <code>MIN(unit_price)</code> |
| <code>MAX(column)</code> | Largest value | <code>MAX(unit_price)</code> |

An aggregate query with no <code>GROUP BY</code> returns **one row** for the entire table—even if the table is empty, where <code>COUNT(*)</code> returns 0 and the others return NULL.

Give each aggregate a clear alias like <code>AS avg_price</code> so the result is easy to read.
`,
      {
        example: {
          title: "Three catalog metrics in one query",
          sql: "SELECT\n  COUNT(*) AS product_count,\n  ROUND(AVG(unit_price), 2) AS avg_price,\n  MAX(unit_price) AS highest_price\nFROM products;",
          caption:
            "One row in, one summary row out. ROUND keeps money-looking averages readable.",
        },
      },
    ),
    readStep(
      "r2",
      "NULLs and COUNT",
      `
Aggregate functions treat <code>NULL</code> carefully:

- <code>COUNT(*)</code> counts **all rows**, including rows with NULLs.
- <code>COUNT(column)</code> counts only rows where that column is **not NULL**.
- <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, and <code>MAX</code> ignore NULLs.

That means these two counts can differ:

<code>SELECT COUNT(*) AS all_books, COUNT(published_year) AS with_year FROM books;</code>

There are 10 books, but only 9 have a published year, so the result is 10 and 9. Similarly, <code>AVG(published_year)</code> divides by 9, not 10, because the NULL row is skipped.

To count distinct values instead of rows, add <code>DISTINCT</code> inside the aggregate: <code>COUNT(DISTINCT customer_id)</code> counts each customer once, no matter how many orders they placed.
`,
      {
        callout: {
          tone: "warning",
          title: "NULL is not zero",
          body: "If a column has NULLs, SUM and AVG ignore those rows. If missing values should count as zero, convert them explicitly with COALESCE(column, 0).",
        },
      },
    ),
    sqlStep(
      "s1",
      "Summarize the product catalog",
      `
Using the <code>products</code> table, return **one row** with these columns:

- <code>product_count</code> — total number of products
- <code>avg_price</code> — average <code>unit_price</code>, rounded to 2 decimal places
- <code>lowest_price</code> — minimum <code>unit_price</code>
- <code>highest_price</code> — maximum <code>unit_price</code>

The starter returns only two unnamed columns.
`,
      {
        setup: SHOP_SETUP,
        starter: "SELECT COUNT(*), AVG(unit_price)\nFROM products;",
        solution:
          "SELECT\n  COUNT(*) AS product_count,\n  ROUND(AVG(unit_price), 2) AS avg_price,\n  MIN(unit_price) AS lowest_price,\n  MAX(unit_price) AS highest_price\nFROM products;",
        compareColumns: true,
        hints: [
          "You need four aggregate expressions, each with the exact alias from the instructions.",
          "Use COUNT(*) AS product_count, ROUND(AVG(unit_price), 2) AS avg_price, MIN(unit_price) AS lowest_price, and MAX(unit_price) AS highest_price.",
        ],
        explanation:
          "All four aggregates run over the 11 products and collapse into one summary row. Clear aliases make the output self-explanatory.",
      },
    ),
    sqlStep(
      "s2",
      "Count every book vs. known years",
      `
The <code>books</code> table has 10 books, but one has an unknown <code>published_year</code>. Return one row with:

- <code>all_books</code> — the total number of book rows
- <code>with_year</code> — the number of books where <code>published_year</code> is not NULL

The starter uses <code>COUNT(*)</code> for both and therefore reports 10 twice.
`,
      {
        setup: BOOKSTORE_SETUP,
        starter:
          "SELECT COUNT(*) AS all_books, COUNT(*) AS with_year\nFROM books;",
        solution:
          "SELECT COUNT(*) AS all_books, COUNT(published_year) AS with_year\nFROM books;",
        compareColumns: true,
        hints: [
          "COUNT(*) counts rows. To skip NULLs, pass the specific column to COUNT.",
          "Change the second expression to COUNT(published_year) AS with_year.",
        ],
        explanation:
          "The result is all_books = 10 and with_year = 9. COUNT(published_year) ignores the row where Tiny Habitats has a NULL publication year.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "A column contains the values <code>10, NULL, 20, 30</code>. What do <code>COUNT(column)</code> and <code>AVG(column)</code> return?",
      ["4 and 15", "3 and 15", "3 and 20", "4 and 20"],
      2,
      "Correct. COUNT(column) counts the 3 non-NULL values. AVG ignores NULL too, so it computes (10 + 20 + 30) / 3 = 20—not 60 / 4.",
      "Both COUNT(column) and AVG skip NULLs. How many non-NULL values are there, and what is their sum divided by that count?",
    ),
  ],
};

const lesson32: Lesson = {
  id: "u3-l2",
  unitId: "unit-3",
  slug: "group-by",
  number: "3.2",
  title: "Grouping with GROUP BY",
  summary: "Calculate one summary row per category, month, channel, or any other bucket.",
  minutes: 20,
  objectives: [
    "Group rows with GROUP BY",
    "Select grouping columns alongside aggregates",
    "Understand the logical order of a grouped query",
  ],
  steps: [
    readStep(
      "r1",
      "One summary row per group",
      `
A plain aggregate summarizes the whole table. Usually we want a summary **per group**: average price per category, orders per month, revenue per channel.

<code>GROUP BY</code> splits rows into groups that share the same value, then runs the aggregates once per group.

<code>SELECT category, COUNT(*) AS products, ROUND(AVG(unit_price), 2) AS avg_price FROM products GROUP BY category;</code>

This returns one row per distinct category.

### The golden rule

Every column in your <code>SELECT</code> list must either:

1. appear in the <code>GROUP BY</code> clause, or
2. be wrapped inside an aggregate function.

Asking for <code>product_name</code> while grouping only by <code>category</code> is ambiguous: a category has many product names, so which one should the single output row show? SQLite may silently pick one; PostgreSQL rejects the query. Write queries that work everywhere.

### Logical order of evaluation

Even though you write the clauses in a different order, SQL processes them like this:

<code>FROM → WHERE → GROUP BY → aggregates → HAVING → SELECT → ORDER BY → LIMIT</code>

That order explains why <code>WHERE</code> cannot filter on an aggregate result: the aggregates have not been computed yet.
`,
      {
        example: {
          title: "Orders and unique customers by month",
          sql: "SELECT\n  substr(order_date, 1, 7) AS month,\n  COUNT(*) AS orders,\n  COUNT(DISTINCT customer_id) AS customers\nFROM orders\nGROUP BY substr(order_date, 1, 7)\nORDER BY month;",
          caption:
            "substr(order_date, 1, 7) turns '2025-03-04' into '2025-03'. The same expression is used in SELECT, GROUP BY, and ORDER BY.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Category snapshot",
      `
Group the <code>products</code> table by <code>category</code>. Return one row per category with:

- <code>category</code>
- <code>product_count</code> — number of products
- <code>avg_price</code> — average <code>unit_price</code>, rounded to 2 decimals
- <code>highest_price</code> — maximum <code>unit_price</code>

Sort alphabetically by category. The starter forgets to group, so it returns one row for the whole table.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT category,\n  COUNT(*) AS product_count,\n  ROUND(AVG(unit_price), 2) AS avg_price,\n  MAX(unit_price) AS highest_price\nFROM products\nORDER BY category;",
        solution:
          "SELECT category,\n  COUNT(*) AS product_count,\n  ROUND(AVG(unit_price), 2) AS avg_price,\n  MAX(unit_price) AS highest_price\nFROM products\nGROUP BY category\nORDER BY category;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add GROUP BY category between FROM products and ORDER BY category.",
          "Every non-aggregated column in SELECT (just category) must be the grouping column.",
        ],
        explanation:
          "GROUP BY creates four buckets—Accessories, Home, Kitchen, and Stationery—and computes each aggregate within its bucket. Without GROUP BY, SQLite collapses everything into one row.",
      },
    ),
    sqlStep(
      "s2",
      "Orders by month",
      `
The <code>orders</code> table stores a full date in <code>order_date</code>, such as <code>2025-03-04</code>. Group orders by calendar month and return:

- <code>month</code> — the first 7 characters of <code>order_date</code> (for example, <code>2025-03</code>)
- <code>orders</code> — number of orders in that month
- <code>customers</code> — number of distinct customers who placed an order in that month

Sort by <code>month</code> ascending.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT order_date AS month,\n  COUNT(*) AS orders,\n  COUNT(DISTINCT customer_id) AS customers\nFROM orders\nGROUP BY order_date\nORDER BY month;",
        solution:
          "SELECT substr(order_date, 1, 7) AS month,\n  COUNT(*) AS orders,\n  COUNT(DISTINCT customer_id) AS customers\nFROM orders\nGROUP BY substr(order_date, 1, 7)\nORDER BY month;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter groups by the full date, producing one row per order instead of one row per month.",
          "Use substr(order_date, 1, 7) in SELECT, GROUP BY, and ORDER BY (or order by the alias month).",
        ],
        explanation:
          "There are three monthly groups: 2025-03, 2025-04, and 2025-05. COUNT(DISTINCT customer_id) prevents repeat customers from being counted twice within a month.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "Which query is valid under standard SQL rules when grouping products by category?",
      [
        "SELECT product_name, COUNT(*) FROM products GROUP BY category;",
        "SELECT category, COUNT(*) FROM products GROUP BY category;",
        "SELECT category, product_name, AVG(unit_price) FROM products GROUP BY category;",
        "SELECT COUNT(*) FROM products GROUP BY category;",
      ],
      1,
      "Correct. Every selected column is either the grouping column (category) or an aggregate. Selecting product_name per category is ambiguous because a category contains many products.",
      "Look for the option where every non-aggregated column is in GROUP BY.",
    ),
  ],
};

const lesson33: Lesson = {
  id: "u3-l3",
  unitId: "unit-3",
  slug: "having-and-conditional-aggregates",
  number: "3.3",
  title: "HAVING & Conditional Aggregates",
  summary: "Filter groups after aggregation and count subsets of rows inside a single query.",
  minutes: 22,
  objectives: [
    "Filter groups with HAVING",
    "Choose between WHERE and HAVING",
    "Build conditional metrics with SUM(CASE ...) and COUNT(CASE ...)",
  ],
  steps: [
    readStep(
      "r1",
      "Filtering groups with HAVING",
      `
<code>WHERE</code> filters **rows** before grouping. <code>HAVING</code> filters **groups** after aggregation.

To find categories that contain at least 3 products:

<code>SELECT category, COUNT(*) AS products FROM products GROUP BY category HAVING COUNT(*) >= 3;</code>

You cannot replace HAVING with <code>WHERE COUNT(*) >= 3</code>, because aggregates are not available when WHERE runs.

| Clause | Filters | Runs | Can use aggregates? |
|---|---|---|---|
| <code>WHERE</code> | Individual rows | Before grouping | No |
| <code>HAVING</code> | Groups | After grouping | Yes |

Both can appear in the same query. Put row-level filters in WHERE (they reduce the data before grouping) and group-level filters in HAVING.
`,
      {
        example: {
          title: "Keep only high-priced categories",
          sql: "SELECT category, COUNT(*) AS product_count, AVG(unit_price) AS avg_price\nFROM products\nWHERE unit_price >= 20\nGROUP BY category\nHAVING AVG(unit_price) > 35;",
          caption:
            "WHERE drops individual cheap products first; HAVING then removes entire categories whose remaining average is too low.",
        },
      },
    ),
    readStep(
      "r2",
      "Conditional aggregates",
      `
A single query can compute several metrics over different subsets of rows using <code>CASE</code> inside an aggregate.

<code>SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders</code>

For each row, CASE returns 1 if the order is completed and 0 otherwise. SUM then adds those 1s and 0s, effectively counting the completed rows.

For a rate, divide one aggregate by another:

<code>ROUND(100.0 * SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*), 1) AS completion_rate_pct</code>

### Watch out for integer division

In SQLite, dividing two integers performs integer division: <code>3 / 5</code> is <code>0</code>, not <code>0.6</code>. Multiply by <code>100.0</code> (or cast to REAL) to force decimal arithmetic. Without it, every percentage below 100% can silently become 0.

Use <code>SUM(CASE ... THEN 1 ELSE 0 END)</code> when non-matching rows should contribute zero. Use <code>COUNT(CASE ... THEN 1 END)</code> when you simply want to count matching rows—CASE returns NULL for everything else, and COUNT skips NULLs.
`,
      {
        example: {
          title: "Completed and cancelled orders per channel",
          sql: "SELECT channel,\n  COUNT(*) AS total_orders,\n  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders,\n  SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders\nFROM orders\nGROUP BY channel;",
        },
      },
    ),
    sqlStep(
      "s1",
      "Cities with at least two customers",
      `
Find the cities that have **at least 2 customers** in the <code>customers</code> table.

Return <code>city</code> and <code>customers</code> (the count), sorted alphabetically by city. The starter returns every city, including those with only one customer.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT city, COUNT(*) AS customers\nFROM customers\nGROUP BY city\nORDER BY city;",
        solution:
          "SELECT city, COUNT(*) AS customers\nFROM customers\nGROUP BY city\nHAVING COUNT(*) >= 2\nORDER BY city;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add a group-level filter after GROUP BY. Do not use WHERE, because COUNT(*) is an aggregate.",
          "Use HAVING COUNT(*) >= 2 between GROUP BY city and ORDER BY city.",
        ],
        explanation:
          "Only Portland (2 customers) and Seattle (2 customers) have at least two. HAVING removes the six single-customer city groups after counting them.",
      },
    ),
    sqlStep(
      "s2",
      "Channel completion scorecard",
      `
The operations team wants one row per order <code>channel</code> with:

- <code>channel</code>
- <code>total_orders</code> — all orders in that channel
- <code>completed_orders</code> — orders with status <code>'completed'</code>
- <code>completion_rate_pct</code> — completed orders ÷ total orders × 100, rounded to 1 decimal place

Sort by <code>channel</code> A–Z. Use a conditional aggregate for the completed count and make sure the percentage uses decimal arithmetic.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT channel,\n  COUNT(*) AS total_orders,\n  COUNT(*) AS completed_orders,\n  ROUND(100 * COUNT(*) / COUNT(*), 1) AS completion_rate_pct\nFROM orders\nGROUP BY channel\nORDER BY channel;",
        solution:
          "SELECT channel,\n  COUNT(*) AS total_orders,\n  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders,\n  ROUND(100.0 * SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*), 1) AS completion_rate_pct\nFROM orders\nGROUP BY channel\nORDER BY channel;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter counts every order as completed. Replace that COUNT(*) with SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END).",
          "Reuse the same CASE expression (or the completed_orders alias) for the rate, and multiply by 100.0 rather than 100.",
        ],
        explanation:
          "Email and organic complete 100% of their orders, social 75.0%, and paid_search 60.0%. Conditional aggregation lets you compute all of those metrics in one pass over the table.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "You group products by category and want to keep only categories containing at least 3 products. Where should <code>COUNT(*) &gt;= 3</code> go?",
      [
        "In a WHERE clause before GROUP BY",
        "In a HAVING clause after GROUP BY",
        "In the SELECT list only",
        "In the ORDER BY clause",
      ],
      1,
      "Correct. COUNT(*) is an aggregate, so the condition filters groups and belongs in HAVING after GROUP BY.",
      "Row filters go in WHERE. Which clause filters groups after aggregates are calculated?",
    ),
  ],
};

export const unit3Lessons: Lesson[] = [lesson31, lesson32, lesson33];

export const unit3Project: Project = {
  id: "p3",
  unitId: "unit-3",
  slug: "harbor-goods-sales-pulse",
  title: "Harbor Goods Sales Pulse",
  summary: "Build the core aggregate metrics a small e-commerce team reviews every month.",
  overview: `
Harbor Goods sells home, kitchen, and accessory products online. Leadership wants a concise "sales pulse" built from the <code>products</code>, <code>orders</code>, and <code>customers</code> tables.

So far you have only used single-table filters. This project stays at that level and asks you to summarize the business with aggregates, grouping, HAVING, and conditional counts. In Unit 4 you will connect the tables to calculate order-level revenue.

### Tables available

- <code>products</code> — product catalog with category, unit_price, and unit_cost
- <code>orders</code> — orders with date, status, and channel
- <code>customers</code> — customer profiles with loyalty_tier and signup_date
`,
  minutes: 40,
  difficulty: "Guided",
  skills: ["aggregates", "GROUP BY", "HAVING", "conditional aggregation", "ROUND"],
  tasks: [
    sqlStep(
      "t1",
      "Catalog value by category",
      `
Return one row per product <code>category</code> with:

- <code>category</code>
- <code>product_count</code> — number of products
- <code>avg_price</code> — average <code>unit_price</code>, rounded to 2 decimals
- <code>avg_margin_pct</code> — average of each product's margin percentage <code>((unit_price - unit_cost) / unit_price) * 100</code>, rounded to 1 decimal

Sort by <code>category</code> A–Z. The starter forgets to group and only returns overall totals.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT 'All' AS category,\n  COUNT(*) AS product_count,\n  ROUND(AVG(unit_price), 2) AS avg_price,\n  ROUND(100.0 * AVG((unit_price - unit_cost) / unit_price), 1) AS avg_margin_pct\nFROM products;",
        solution:
          "SELECT category,\n  COUNT(*) AS product_count,\n  ROUND(AVG(unit_price), 2) AS avg_price,\n  ROUND(100.0 * AVG((unit_price - unit_cost) / unit_price), 1) AS avg_margin_pct\nFROM products\nGROUP BY category\nORDER BY category;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Select the real category column and add GROUP BY category before ORDER BY category.",
          "The margin expression is already correct: (unit_price - unit_cost) / unit_price gives a decimal margin, and AVG averages it across the products in each category.",
        ],
        explanation:
          "Accessories, Home, Kitchen, and Stationery each get one summary row. Averaging per-product margin percentages weights every product equally, which is different from total profit divided by total revenue—be explicit about which metric you mean.",
      },
    ),
    sqlStep(
      "t2",
      "Order status mix by channel",
      `
For each <code>channel</code>, return:

- <code>channel</code>
- <code>total_orders</code> — all orders
- <code>completed_orders</code> — status <code>'completed'</code>
- <code>cancelled_orders</code> — status <code>'cancelled'</code>
- <code>pending_orders</code> — status <code>'pending'</code>
- <code>completion_rate_pct</code> — completed orders ÷ total orders × 100, rounded to 1 decimal

Sort by <code>channel</code> A–Z. Use conditional aggregates for the status-specific counts.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT channel,\n  COUNT(*) AS total_orders,\n  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders,\n  COUNT(*) AS cancelled_orders,\n  COUNT(*) AS pending_orders,\n  ROUND(100.0 * completed_orders / COUNT(*), 1) AS completion_rate_pct\nFROM orders\nGROUP BY channel\nORDER BY channel;",
        solution:
          "SELECT channel,\n  COUNT(*) AS total_orders,\n  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders,\n  SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders,\n  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,\n  ROUND(100.0 * SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*), 1) AS completion_rate_pct\nFROM orders\nGROUP BY channel\nORDER BY channel;\n",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Use SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) and the same pattern for pending.",
          "In SQLite you can refer to the alias completed_orders in the same SELECT list in some cases, but the portable solution repeats the CASE expression in the rate calculation.",
        ],
        explanation:
          "Each row now separates completed, cancelled, and pending orders. Only paid_search has a cancellation (1) and only paid_search has a pending order (1), so its completion rate is 60.0%.",
      },
    ),
    sqlStep(
      "t3",
      "Loyalty tiers with at least four customers",
      `
The CRM team only wants to invest in loyalty tiers that have **at least 4 customers**.

Group the <code>customers</code> table by <code>loyalty_tier</code> and return:

- <code>loyalty_tier</code>
- <code>customers</code> — number of customers in the tier
- <code>earliest_signup</code> — earliest <code>signup_date</code> in the tier
- <code>latest_signup</code> — latest <code>signup_date</code> in the tier

Keep only tiers with at least 4 customers and sort by <code>customers</code> descending. The starter returns every tier.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT loyalty_tier,\n  COUNT(*) AS customers,\n  MIN(signup_date) AS earliest_signup,\n  MAX(signup_date) AS latest_signup\nFROM customers\nGROUP BY loyalty_tier\nORDER BY customers DESC;",
        solution:
          "SELECT loyalty_tier,\n  COUNT(*) AS customers,\n  MIN(signup_date) AS earliest_signup,\n  MAX(signup_date) AS latest_signup\nFROM customers\nGROUP BY loyalty_tier\nHAVING COUNT(*) >= 4\nORDER BY customers DESC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add a HAVING clause after GROUP BY loyalty_tier; WHERE cannot see COUNT(*).",
          "Use HAVING COUNT(*) >= 4 before the ORDER BY.",
        ],
        explanation:
          "Only Bronze qualifies with 5 customers. Its earliest signup is 2025-02-20 and latest is 2025-05-05. MIN and MAX work on ISO date text as well as numbers.",
      },
    ),
    sqlStep(
      "t4",
      "Monthly order pulse",
      `
Build a monthly operations summary from <code>orders</code>. For each calendar month, return:

- <code>month</code> — the first 7 characters of <code>order_date</code> (for example, <code>2025-03</code>)
- <code>total_orders</code> — all orders in the month
- <code>completed_orders</code> — completed orders
- <code>lost_orders</code> — orders with status <code>'cancelled'</code> or <code>'refunded'</code>
- <code>completion_rate_pct</code> — completed ÷ total × 100, rounded to 1 decimal

Sort by <code>month</code> ascending.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT substr(order_date, 1, 7) AS month,\n  COUNT(*) AS total_orders,\n  SUM(CASE WHEN status IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) AS completed_orders,\n  SUM(CASE WHEN status IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) AS lost_orders,\n  ROUND(100.0 * SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*), 1) AS completion_rate_pct\nFROM orders\nGROUP BY substr(order_date, 1, 7)\nORDER BY month;",
        solution:
          "SELECT substr(order_date, 1, 7) AS month,\n  COUNT(*) AS total_orders,\n  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders,\n  SUM(CASE WHEN status IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) AS lost_orders,\n  ROUND(100.0 * SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*), 1) AS completion_rate_pct\nFROM orders\nGROUP BY substr(order_date, 1, 7)\nORDER BY month;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter uses the lost-order CASE for completed_orders. Completed orders need status = 'completed'.",
          "Keep lost_orders as status IN ('cancelled', 'refunded'), and use the completed CASE in both completed_orders and the rate.",
        ],
        explanation:
          "March had 5 orders (4 completed, 1 lost, 80.0%). April had 6 orders (5 completed, 1 refunded, 83.3%). May had 7 orders (6 completed, 0 lost, 85.7%; the seventh is pending, which is neither completed nor lost).",
      },
    ),
    sqlStep(
      "t5",
      "Broad categories with healthy prices",
      `
The merchandising team wants categories that have **at least 2 products** and an **average unit price above $20**.

Return <code>category</code>, <code>product_count</code>, and <code>avg_price</code> (rounded to 2 decimals). Sort by <code>avg_price</code> descending.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT category,\n  COUNT(*) AS product_count,\n  ROUND(AVG(unit_price), 2) AS avg_price\nFROM products\nGROUP BY category\nHAVING AVG(unit_price) > 20\nORDER BY avg_price DESC;",
        solution:
          "SELECT category,\n  COUNT(*) AS product_count,\n  ROUND(AVG(unit_price), 2) AS avg_price\nFROM products\nGROUP BY category\nHAVING COUNT(*) >= 2 AND AVG(unit_price) > 20\nORDER BY avg_price DESC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter filters on average price but forgets the requirement of at least two products. Stationery has a $22 average but only one product.",
          "Combine both conditions in HAVING with AND: COUNT(*) >= 2 AND AVG(unit_price) > 20.",
        ],
        explanation:
          "Home ($51.50, 4 products), Kitchen ($40.00, 4 products), and Accessories ($36.00, 2 products) qualify. Stationery averages $22.00 but has only one product, so the COUNT(*) condition removes it.",
      },
    ),
  ],
};

export const unit3Quiz: Quiz = {
  id: "q3",
  unitId: "unit-3",
  slug: "unit-3-aggregates",
  title: "Unit 3 Quiz: Aggregates",
  description: "Check your understanding of aggregates, grouping, HAVING, and conditional metrics.",
  minutes: 7,
  passPercent: 70,
  questions: [
    {
      id: "q3-1",
      prompt: "A column contains <code>5, NULL, 15</code>. What does <code>AVG(column)</code> return?",
      options: ["6.67", "10", "7.5", "NULL"],
      correctIndex: 1,
      explanation:
        "AVG ignores NULL values, so it computes (5 + 15) / 2 = 10. It does not treat NULL as zero.",
    },
    {
      id: "q3-2",
      prompt: "What is the difference between <code>COUNT(*)</code> and <code>COUNT(column)</code>?",
      options: [
        "COUNT(*) counts all rows; COUNT(column) counts only rows where column is not NULL",
        "COUNT(*) counts distinct rows; COUNT(column) counts duplicates",
        "They are identical in every case",
        "COUNT(column) counts all rows; COUNT(*) skips NULLs",
      ],
      correctIndex: 0,
      explanation:
        "COUNT(*) counts rows. COUNT(column) counts non-NULL values in that column, so they differ when NULLs are present.",
    },
    {
      id: "q3-3",
      prompt: "Which clause filters groups after aggregation?",
      options: ["WHERE", "HAVING", "ORDER BY", "LIMIT"],
      correctIndex: 1,
      explanation:
        "HAVING evaluates conditions on groups after aggregate functions run. WHERE filters rows before grouping.",
    },
    {
      id: "q3-4",
      prompt:
        "You group orders by channel. Which expression computes the number of completed orders in each channel?",
      options: [
        "COUNT(*) FILTER status = 'completed'",
        "SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END)",
        "COMPLETED_COUNT(status)",
        "COUNT(status = 'completed')",
      ],
      correctIndex: 1,
      explanation:
        "SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) turns each completed row into 1 and everything else into 0, then sums them. COUNT(status = 'completed') would count every row because a boolean expression is never NULL.",
    },
    {
      id: "q3-5",
      prompt: "Why might <code>100 * completed_orders / total_orders</code> return 0 for 3 completed orders out of 5?",
      options: [
        "Because aliases cannot be used in expressions",
        "Because integer division truncates 3/5 to 0; multiply by 100.0 to force decimals",
        "Because COUNT returns TEXT values",
        "Because completed_orders must be wrapped in MAX()",
      ],
      correctIndex: 1,
      explanation:
        "In SQLite, dividing two integers gives an integer. Use 100.0 or CAST(... AS REAL) so the division produces a decimal before rounding.",
    },
    {
      id: "q3-6",
      prompt:
        "Which SELECT list is valid with <code>GROUP BY category</code> under standard SQL rules?",
      options: [
        "SELECT category, AVG(unit_price) FROM products GROUP BY category",
        "SELECT product_name, COUNT(*) FROM products GROUP BY category",
        "SELECT category, product_name FROM products GROUP BY category",
        "SELECT AVG(unit_price) FROM products GROUP BY category HAVING product_name = 'Mug'",
      ],
      correctIndex: 0,
      explanation:
        "Every non-aggregated selected column must appear in GROUP BY. product_name is not grouped and is not inside an aggregate, so the other queries are invalid or non-portable.",
    },
  ],
};
