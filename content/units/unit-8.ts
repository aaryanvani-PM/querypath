import { choiceStep, readStep, sqlStep } from "@/lib/content/helpers";
import type { Lesson, Project, Unit } from "@/lib/content/types";
import { LIBRARY_SETUP, SHOP_SETUP } from "../datasets";

export const unit8: Unit = {
  id: "unit-8",
  number: 8,
  slug: "advanced-sql-interview-prep",
  title: "Advanced SQL & Interview Prep",
  tagline: "Practice the patterns that show up again and again in SQL interviews and on the job.",
  description:
    "Sharpen the query patterns interviewers love: anti-joins and set operations, date and string logic, top-N per group, running comparisons, and pivots. Each lesson pairs a pattern with a realistic exercise and a timed-feeling challenge project.",
  icon: "flag",
  accent: "violet",
  lessonIds: ["u8-l1", "u8-l2", "u8-l3"],
  projectId: "p8",
};

const lesson81: Lesson = {
  id: "u8-l1",
  unitId: "unit-8",
  slug: "subqueries-antijoins-set-ops",
  number: "8.1",
  title: "Subqueries, Anti-Joins & Set Operations",
  summary: "Express 'does not exist' safely with NOT EXISTS, and compare whole result sets with INTERSECT and EXCEPT.",
  minutes: 22,
  objectives: [
    "Choose between scalar, list, and correlated subqueries",
    "Use EXISTS and NOT EXISTS as NULL-safe anti-joins",
    "Avoid the NOT IN with NULL trap",
    "Combine result sets with INTERSECT and EXCEPT",
  ],
  steps: [
    readStep(
      "r1",
      "Subqueries and the anti-join",
      `
A **subquery** is a query inside another query. You have already used them in <code>FROM</code> and for scalar comparisons. Two more forms matter in interviews:

- **List subquery:** <code>WHERE customer_id IN (SELECT customer_id FROM orders)</code> checks membership in a result set.
- **Correlated subquery:** references a column from the outer query, so it is evaluated per outer row. <code>EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)</code> is true if at least one matching row exists.

Flipping <code>EXISTS</code> to <code>NOT EXISTS</code> gives a **NULL-safe anti-join**: keep every outer row for which no matching inner row exists. That is the cleanest way to answer "which customers have never ordered?", "which products were never sold?", or "which employees have no direct reports?"—including checking extra conditions such as <code>status = 'completed'</code>.

### The NOT IN trap

<code>customer_id NOT IN (SELECT customer_id FROM orders)</code> looks equivalent, but if the subquery returns even one <code>NULL</code>, SQL evaluates comparisons like <code>1 &lt;&gt; NULL</code>, which is unknown—never true—so the whole query returns **zero rows**. Since inner <code>SELECT</code>s often come from nullable columns, <code>NOT EXISTS</code> (or <code>NOT IN</code> with a guaranteed <code>NOT NULL</code> column) is safer.

<code>EXISTS</code> also stops scanning the inner table as soon as it finds one match, and unlike a join it never multiplies the outer rows.
`,
      {
        example: {
          title: "Customers with no completed orders",
          sql: "SELECT c.first_name || ' ' || c.last_name AS customer\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM orders o\n  WHERE o.customer_id = c.customer_id\n    AND o.status = 'completed'\n)\nORDER BY customer;",
          caption:
            "Kenji Sato (pending order), Lucas Martin (refunded order), and Olivia Grant (no orders) appear. Each customer is tested once, and no rows are duplicated.",
        },
      },
    ),
    readStep(
      "r2",
      "Set operations: INTERSECT and EXCEPT",
      `
Set operators stack the results of two <code>SELECT</code> statements vertically. Both queries must return the same number of columns with compatible types; column names come from the first query.

| Operator | Returns |
|---|---|
| <code>UNION</code> | All rows from both queries, duplicates removed |
| <code>UNION ALL</code> | All rows from both queries, duplicates kept |
| <code>INTERSECT</code> | Only rows that appear in **both** results |
| <code>EXCEPT</code> | Rows from the first result that do **not** appear in the second |

Both <code>INTERSECT</code> and <code>EXCEPT</code> remove duplicate rows. A single <code>ORDER BY</code> at the very end sorts the combined result.

<code>EXCEPT</code> is a wonderfully concise anti-join when the key uniquely identifies rows and you do not need extra filter conditions. <code>NOT EXISTS</code> is more flexible—it allows extra conditions inside the subquery and works in every SQL dialect, including MySQL versions that lack <code>EXCEPT</code>.

Because set operators compare **entire rows**, a mismatch in an extra column changes the result. If two tables both carry a title and a year, select only the key or columns you truly want to compare.
`,
      {
        example: {
          title: "Books that have never been borrowed",
          sql: "SELECT title FROM books\nEXCEPT\nSELECT b.title FROM books b JOIN loans l ON l.book_id = b.book_id\nORDER BY title;",
          practice: false,
          caption:
            "Returns Field Notes from Tomorrow. The first query lists all 12 titles; the second lists the 11 titles that appear in loans; EXCEPT removes the overlap.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Customers with no completed orders",
      `
Return every customer who has **no completed order**, including customers who have only a cancelled, refunded, or pending order—and customers with no orders at all.

Return one column <code>customer</code> (first name, a space, then last name), sorted A–Z. The starter joins customers to orders and filters on <code>status &lt;&gt; 'completed'</code>, so it only finds customers who have some non-completed order.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT DISTINCT c.first_name || ' ' || c.last_name AS customer\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nWHERE o.status <> 'completed'\nORDER BY customer;",
        solution:
          "SELECT c.first_name || ' ' || c.last_name AS customer\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM orders o\n  WHERE o.customer_id = c.customer_id\n    AND o.status = 'completed'\n)\nORDER BY customer;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Start from customers and ask, for each one, whether a completed order exists. NOT EXISTS keeps the customer when none does.",
          "Put both o.customer_id = c.customer_id and o.status = 'completed' inside the EXISTS subquery, then negate it with NOT EXISTS. Olivia Grant has no orders, so an inner join can never find her.",
        ],
        explanation:
          "Three customers have zero completed orders: Kenji Sato (only a pending order), Lucas Martin (only a refunded order), and Olivia Grant (no orders at all). The starter's inner join can only see customers with an order, so it misses Olivia. NOT EXISTS checks for the absence of a matching completed order without duplicating rows.",
      },
    ),
    sqlStep(
      "s2",
      "Above-average units sold",
      `
Find products that sold more units than the average product on **completed orders only**.

Return:

- <code>product_name</code>
- <code>units_sold</code> — total quantity sold on completed orders (0 for products never sold)

Include every product in the average—even products with zero completed sales. Sort by <code>units_sold</code> descending, then <code>product_name</code> ascending. The starter counts quantities from every order regardless of status, so cancelled, refunded, and pending items inflate some totals.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "WITH product_units AS (\n  SELECT p.product_id, p.product_name, COALESCE(SUM(oi.quantity), 0) AS units_sold\n  FROM products p\n  LEFT JOIN order_items oi ON oi.product_id = p.product_id\n  GROUP BY p.product_id, p.product_name\n)\nSELECT product_name, units_sold\nFROM product_units\nWHERE units_sold > (SELECT AVG(units_sold) FROM product_units)\nORDER BY units_sold DESC, product_name ASC;",
        solution:
          "WITH product_units AS (\n  SELECT p.product_id, p.product_name,\n    COALESCE(SUM(CASE WHEN o.status = 'completed' THEN oi.quantity ELSE 0 END), 0) AS units_sold\n  FROM products p\n  LEFT JOIN order_items oi ON oi.product_id = p.product_id\n  LEFT JOIN orders o ON o.order_id = oi.order_id\n  GROUP BY p.product_id, p.product_name\n)\nSELECT product_name, units_sold\nFROM product_units\nWHERE units_sold > (SELECT AVG(units_sold) FROM product_units)\nORDER BY units_sold DESC, product_name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Join orders so you can see each item's status, then sum only completed quantities: SUM(CASE WHEN o.status = 'completed' THEN oi.quantity ELSE 0 END).",
          "Keep LEFT JOINs from products so Cedar Cutting Board still appears with 0 units. The average is over all 11 products: 46 ÷ 11 ≈ 4.18 units, so four products qualify.",
        ],
        explanation:
          "Wool Socks (8), Amber Candle (6), Canvas Storage Bin (5), and Pour-Over Kettle (5). The average is 46 units ÷ 11 products ≈ 4.18. Counting every order would give Amber Candle 8 instead of 6 (a pending order contains 2) and inflate the average. Zero-sale products belong in the average as zeros, which is why the query starts from products and uses outer joins.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "A subquery used in <code>WHERE customer_id NOT IN ( ... )</code> returns a list of customer IDs that includes a <code>NULL</code>. What does the outer query return?",
      [
        "All customers whose ID does not appear in the list",
        "No rows, because comparing with NULL makes every candidate row evaluate to unknown",
        "All customers except those whose ID is NULL",
        "Only the customers whose ID is NULL",
      ],
      1,
      "Correct. x NOT IN (a, b, NULL) expands to x <> a AND x <> b AND x <> NULL. The last comparison is always unknown, so the WHERE clause is never true and zero rows are returned. Use NOT EXISTS, or exclude NULLs from the subquery.",
      "Think about how x NOT IN (a, NULL) expands into <> comparisons joined by AND.",
    ),
  ],
};

const lesson82: Lesson = {
  id: "u8-l2",
  unitId: "unit-8",
  slug: "dates-strings-conditional-logic",
  number: "8.2",
  title: "Dates, Strings & Conditional Logic",
  summary: "Bucket dates, parse text, and write CASE expressions that hold up in real reports.",
  minutes: 22,
  objectives: [
    "Use SQLite date functions and ISO date arithmetic",
    "Apply CASE in the right branch order for status and cohort buckets",
    "Clean and extract from strings with substr, instr, and concatenation",
  ],
  steps: [
    readStep(
      "r1",
      "Date arithmetic and status logic",
      `
Dates are everywhere in interviews: aging reports, retention windows, month-over-month trends, "as of" snapshots. SQLite stores dates as ISO-8601 text (<code>'2025-06-10'</code>), which sorts and compares correctly as text.

| Need | SQLite expression |
|---|---|
| Today | <code>date('now')</code> |
| Shift a date | <code>date('2025-06-10', '-14 days')</code> |
| Difference in days | <code>julianday(end) - julianday(start)</code> |
| Extract year or month | <code>strftime('%Y', d)</code> or <code>substr(d, 1, 7)</code> |

Most date questions hide a <code>CASE</code> expression. "As of" reports classify each row against a fixed reference date, and the order of branches decides the answer:

- Test the most specific conditions first.
- Once a branch matches, later branches are skipped.
- Always provide <code>ELSE</code> so unexpected rows land in a visible bucket instead of becoming NULL.

Date functions are also where SQL dialects diverge most: PostgreSQL has <code>DATE_TRUNC</code> and interval math, MySQL has <code>DATE_FORMAT</code> and <code>DATEDIFF</code>, and warehouses vary further. When you write a "days since" or "month bucket" expression, say which engine it targets.
`,
      {
        example: {
          title: "Loan status as of June 10, 2025",
          sql: "SELECT loan_id, due_date, returned_date,\n  CASE\n    WHEN returned_date IS NOT NULL AND returned_date <= due_date THEN 'returned_on_time'\n    WHEN returned_date IS NOT NULL THEN 'returned_late'\n    WHEN due_date < '2025-06-10' THEN 'overdue'\n    ELSE 'on_loan'\n  END AS loan_status\nFROM loans\nORDER BY loan_id;",
          caption:
            "Returned loans are settled first; only unreturned loans can be overdue or still on loan.",
        },
      },
    ),
    readStep(
      "r2",
      "Strings and NULL handling",
      `
String work is usually about extracting, cleaning, or combining text:

| Function | Example | Result |
|---|---|---|
| <code>substr(text, start, len)</code> | <code>substr('2025-06-10', 1, 7)</code> | <code>'2025-06'</code> |
| <code>instr(text, search)</code> | <code>instr('a@b.com', '@')</code> | <code>2</code> (1-based position) |
| <code>length(text)</code> | <code>length('hello')</code> | <code>5</code> |
| <code>upper(text)</code>, <code>lower(text)</code> | <code>upper('sql')</code> | <code>'SQL'</code> |
| <code>trim(text)</code> | <code>trim('  hi  ')</code> | <code>'hi'</code> |
| <code>replace(text, from, to)</code> | <code>replace('a-b', '-', '_')</code> | <code>'a_b'</code> |
| <code>a || b</code> | <code>'first' || ' ' || 'last'</code> | <code>'first last'</code> |

Positions in <code>substr</code> and <code>instr</code> are **1-based**, not 0-based as in most programming languages. Omitting the length in <code>substr(text, start)</code> returns everything from that position to the end—handy for extracting everything after a character such as <code>@</code>.

Two NULL tools show up constantly:

- <code>COALESCE(a, b, c, ...)</code> returns the first non-NULL argument. It is standard SQL and works in every database. Use it to replace missing values with a label or a zero.
- <code>NULLIF(a, b)</code> returns NULL when <code>a = b</code>, otherwise <code>a</code>. Wrapping a denominator in <code>NULLIF(denominator, 0)</code> turns division by zero into a NULL result instead of an error or a misleading 0.

Remember that <code>NULL || 'x'</code> is <code>NULL</code>: concatenating a missing value silently blanks the whole expression. Wrap nullable parts in <code>COALESCE</code> when building labels.
`,
      {
        example: {
          title: "Email domain and membership-era buckets",
          sql: "SELECT full_name,\n  substr(email, instr(email, '@') + 1) AS email_domain,\n  CAST(strftime('%Y', joined_on) AS INTEGER) AS joined_year,\n  CASE\n    WHEN joined_on < '2024-01-01' THEN 'Founding (2023 or earlier)'\n    WHEN joined_on < '2025-01-01' THEN 'Recent (2024)'\n    ELSE 'New (2025)'\n  END AS member_group\nFROM members\nORDER BY joined_on;",
          caption:
            "instr finds the @ position; adding 1 starts the slice at the first character of the domain.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Classify library loans as of June 10, 2025",
      `
Using the Riverbend Library <code>loans</code> table, classify every loan as of **June 10, 2025** and return one row per status with its count:

- <code>returned_on_time</code> — returned on or before <code>due_date</code>
- <code>returned_late</code> — returned after <code>due_date</code>
- <code>overdue</code> — not returned and <code>due_date</code> is before <code>2025-06-10</code>
- <code>on_loan</code> — not returned and not yet due

Return <code>loan_status</code> and <code>loan_count</code>, sorted by <code>loan_status</code> A–Z. The starter puts the dates and conditions in an order that mislabels returned loans and misses the not-yet-due case.
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "WITH classified AS (\n  SELECT CASE\n    WHEN due_date < '2025-06-10' THEN 'overdue'\n    WHEN returned_date IS NOT NULL THEN 'returned_late'\n    ELSE 'returned_on_time'\n  END AS loan_status\n  FROM loans\n)\nSELECT loan_status, COUNT(*) AS loan_count\nFROM classified\nGROUP BY loan_status\nORDER BY loan_status;",
        solution:
          "WITH classified AS (\n  SELECT CASE\n    WHEN returned_date IS NOT NULL AND returned_date <= due_date THEN 'returned_on_time'\n    WHEN returned_date IS NOT NULL THEN 'returned_late'\n    WHEN due_date < '2025-06-10' THEN 'overdue'\n    ELSE 'on_loan'\n  END AS loan_status\n  FROM loans\n)\nSELECT loan_status, COUNT(*) AS loan_count\nFROM classified\nGROUP BY loan_status\nORDER BY loan_status;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Check returned loans before due dates: a returned loan is on time when returned_date <= due_date and late otherwise.",
          "Only when returned_date IS NULL does the due date matter: before 2025-06-10 is overdue; anything else is on_loan.",
        ],
        explanation:
          "on_loan 1 (loan 19, due June 17), overdue 4 (loans 7, 10, 15, 17), returned_late 6 (loans 2, 5, 9, 12, 14, 20), returned_on_time 9 — 20 loans in total. Ordering CASE branches from the most specific condition to the fallback stops returned loans from being mislabeled.",
      },
    ),
    sqlStep(
      "s2",
      "Member groups by join year",
      `
The library wants a quick breakdown of its members by when they joined. Bucket every member into one of three groups:

- <code>'Founding (2023 or earlier)'</code> — joined before <code>2024-01-01</code>
- <code>'Recent (2024)'</code> — joined during 2024 (before <code>2025-01-01</code>)
- <code>'New (2025)'</code> — joined in 2025 or later

Return one row per group with <code>member_group</code>, <code>members</code> (the count), <code>earliest_join</code>, and <code>latest_join</code>. Sort by <code>member_group</code> A–Z. The starter's CASE thresholds are reversed, so nearly everyone lands in the wrong group.
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "WITH grouped AS (\n  SELECT CASE\n    WHEN joined_on >= '2024-01-01' THEN 'Founding (2023 or earlier)'\n    WHEN joined_on >= '2025-01-01' THEN 'Recent (2024)'\n    ELSE 'New (2025)'\n  END AS member_group,\n  joined_on\n  FROM members\n)\nSELECT member_group,\n  COUNT(*) AS members,\n  MIN(joined_on) AS earliest_join,\n  MAX(joined_on) AS latest_join\nFROM grouped\nGROUP BY member_group\nORDER BY member_group;",
        solution:
          "WITH grouped AS (\n  SELECT CASE\n    WHEN joined_on < '2024-01-01' THEN 'Founding (2023 or earlier)'\n    WHEN joined_on < '2025-01-01' THEN 'Recent (2024)'\n    ELSE 'New (2025)'\n  END AS member_group,\n  joined_on\n  FROM members\n)\nSELECT member_group,\n  COUNT(*) AS members,\n  MIN(joined_on) AS earliest_join,\n  MAX(joined_on) AS latest_join\nFROM grouped\nGROUP BY member_group\nORDER BY member_group;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Check the earliest period first: joined_on < '2024-01-01' is Founding, joined_on < '2025-01-01' is Recent, and ELSE is New (2025).",
          "ISO date text compares chronologically, so no date parsing is needed—just fix the three CASE branches.",
        ],
        explanation:
          "Founding (2023 or earlier): 3 members, earliest 2023-01-15, latest 2023-09-19. New (2025): 3 members, 2025-01-09 to 2025-03-22. Recent (2024): 4 members, 2024-02-11 to 2024-11-14. With CASE, the first true branch wins, so the boundaries must run in chronological order.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "Which expression extracts <code>example.com</code> from an email column like <code>'amara.okafor@example.com'</code>?",
      [
        "<code>substr(email, instr(email, '@') + 1)</code>",
        "<code>substr(email, instr(email, '@'))</code>",
        "<code>substr(email, 1, instr(email, '@'))</code>",
        "<code>instr(email, '@')</code>",
      ],
      0,
      "Correct. instr returns the 1-based position of '@' (12 here). Adding 1 starts at the first character after it, and substr without a length returns the rest of the string.",
      "Positions are 1-based. Which argument would start right after the @ instead of on it?",
    ),
  ],
};

const lesson83: Lesson = {
  id: "u8-l3",
  unitId: "unit-8",
  slug: "interview-sql-patterns",
  number: "8.3",
  title: "Interview Patterns: Top-N, Dedup & Pivots",
  summary: "Recognize the classic interview shapes and reach for the right window function each time.",
  minutes: 24,
  objectives: [
    "Solve second-highest and top-N-per-group questions with DENSE_RANK and ROW_NUMBER",
    "Pick the latest row per group deterministically",
    "Pivot rows into columns with conditional aggregation",
    "Explain de-duplication and sessionization patterns",
  ],
  steps: [
    readStep(
      "r1",
      "Second-highest and top-N per group",
      `
"Find the second-highest salary in each department" is one of the most-asked SQL interview questions. The pattern generalizes to any top-N-per-group problem:

1. In a CTE, compute a rank with <code>OVER (PARTITION BY group ORDER BY metric DESC)</code>.
2. In the outer query, filter to the rank you want.

Choosing the ranking function is the part interviewers probe:

| Function | "Second-highest" behavior |
|---|---|
| <code>DENSE_RANK()</code> | Returns the second-highest **distinct** value. If the top value is tied, the next lower value is rank 2. |
| <code>RANK()</code> | Skips numbers after ties, so rank 2 can belong to a tied row—or be skipped entirely if the top two rows tie. |
| <code>ROW_NUMBER()</code> | Always returns exactly one row: the second row in the ordering. With ties at the top, it may return the same value as rank 1. |
| <code>LIMIT 1 OFFSET 1</code> | Works for "second-highest overall" (no groups) but not per group, and it counts rows, not distinct values. |

So: **second-highest distinct value per group → DENSE_RANK = 2**. "The second most recent order per customer" → ROW_NUMBER = 2 with a deterministic ORDER BY (date descending plus a unique tie-breaker). "The single best day per channel" → ROW_NUMBER = 1.

Two recurring bugs: forgetting <code>PARTITION BY</code> (the rank is global, so only one group appears after filtering) and forgetting a tie-breaker in <code>ORDER BY</code> (results can change between runs).
`,
      {
        example: {
          title: "Second-highest priced product in each category",
          sql: "WITH ranked AS (\n  SELECT product_name, category, unit_price,\n    DENSE_RANK() OVER (PARTITION BY category ORDER BY unit_price DESC) AS price_rank\n  FROM products\n)\nSELECT category, product_name, unit_price\nFROM ranked\nWHERE price_rank = 2\nORDER BY category;",
          caption:
            "Accessories: Wool Socks $18. Home: Waffle Throw Blanket $68. Kitchen: Cedar Cutting Board $42. Stationery has only one product, so it produces no row.",
        },
      },
    ),
    readStep(
      "r2",
      "Pivots, de-duplication, and sessions",
      `
Four more patterns cover a surprising share of real analytics work and interview follow-ups.

### 1. Pivot rows into columns

Some warehouses provide a <code>PIVOT</code> keyword, but **conditional aggregation** works everywhere:

<code>SUM(CASE WHEN channel = 'email' THEN revenue ELSE 0 END) AS email</code>

Group by the row identifier (such as month) and create one aggregate column per category. The <code>ELSE 0</code> matters: without it, months with no email revenue would show NULL instead of 0.

### 2. De-duplicate rows

When a table has duplicate records, rank each set of duplicates and keep one:

<code>ROW_NUMBER() OVER (PARTITION BY email ORDER BY updated_at DESC) AS rn</code>

Filter <code>rn = 1</code> to keep the most recently updated record per email. To inspect duplicates first, group by the business key and use <code>HAVING COUNT(*) &gt; 1</code>.

### 3. Period-over-period change

Compute a metric per period in a CTE, then <code>metric - LAG(metric) OVER (ORDER BY period)</code> for absolute change or <code>metric / LAG(metric) - 1</code> for relative growth. The first period returns NULL because there is no prior row—leave it as NULL rather than inventing a default.

### 4. Sessions from event logs

Given events with timestamps, <code>LAG(event_time) OVER (PARTITION BY user_id ORDER BY event_time)</code> finds the gap since the previous event. Flag a new session when the gap exceeds (or the previous row is missing) a threshold such as 30 minutes, then take a running <code>SUM</code> of that flag to assign a session number. This "flag with LAG, group with running SUM" idea also powers gaps-and-islands problems.

Every pattern in this unit builds on the same three tools: a CTE to name intermediate results, CASE for conditional logic, and window functions to compare rows without losing them.
`,
      {
        example: {
          title: "Monthly completed revenue pivoted by channel",
          sql: "SELECT substr(o.order_date, 1, 7) AS month,\n  ROUND(SUM(CASE WHEN o.channel = 'email' THEN oi.quantity * oi.unit_price ELSE 0 END), 2) AS email,\n  ROUND(SUM(CASE WHEN o.channel = 'organic' THEN oi.quantity * oi.unit_price ELSE 0 END), 2) AS organic,\n  ROUND(SUM(CASE WHEN o.channel = 'paid_search' THEN oi.quantity * oi.unit_price ELSE 0 END), 2) AS paid_search,\n  ROUND(SUM(CASE WHEN o.channel = 'social' THEN oi.quantity * oi.unit_price ELSE 0 END), 2) AS social\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'completed'\nGROUP BY substr(o.order_date, 1, 7)\nORDER BY month;",
          caption:
            "April shows 0 for social because no completed social order occurred that month—ELSE 0 makes the zero appear.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Second-highest priced product per category",
      `
For each product category that has at least two distinct prices, return the **second-highest priced product**:

- <code>category</code>
- <code>product_name</code>
- <code>unit_price</code>

Sort by <code>category</code> A–Z. The starter ranks prices from lowest to highest, so its rank 2 is the second-cheapest product instead.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "WITH ranked AS (\n  SELECT product_name, category, unit_price,\n    DENSE_RANK() OVER (PARTITION BY category ORDER BY unit_price ASC) AS price_rank\n  FROM products\n)\nSELECT category, product_name, unit_price\nFROM ranked\nWHERE price_rank = 2\nORDER BY category;",
        solution:
          "WITH ranked AS (\n  SELECT product_name, category, unit_price,\n    DENSE_RANK() OVER (PARTITION BY category ORDER BY unit_price DESC) AS price_rank\n  FROM products\n)\nSELECT category, product_name, unit_price\nFROM ranked\nWHERE price_rank = 2\nORDER BY category;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Second-highest requires ranking from the most expensive down. Change ORDER BY unit_price ASC to ORDER BY unit_price DESC inside DENSE_RANK().",
          "Keep WHERE price_rank = 2 in the outer query; Stationery has only one product, so it will not appear.",
        ],
        explanation:
          "Accessories: Wool Socks ($18, behind the $54 Weekend Tote). Home: Waffle Throw Blanket ($68, behind the $86 Brass Desk Lamp). Kitchen: Cedar Cutting Board ($42, behind the $48 Pour-Over Kettle). Stationery has only one product, so it has no second-highest price and drops out automatically.",
      },
    ),
    sqlStep(
      "s2",
      "Best revenue day per channel",
      `
For each acquisition <code>channel</code>, find the single day with the highest completed-order revenue. If two days tie, choose the earliest date.

Return:

- <code>channel</code>
- <code>order_date</code>
- <code>daily_revenue</code> — rounded to 2 decimals

Sort by <code>channel</code> A–Z. Aggregate to one row per channel per day first, then rank within each channel. The starter's ranking window has no <code>PARTITION BY</code>, so only one channel survives the filter.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "WITH daily AS (\n  SELECT o.channel, o.order_date,\n    SUM(oi.quantity * oi.unit_price) AS daily_revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.channel, o.order_date\n),\nranked AS (\n  SELECT channel, order_date, daily_revenue,\n    ROW_NUMBER() OVER (ORDER BY daily_revenue DESC, order_date ASC) AS rn\n  FROM daily\n)\nSELECT channel, order_date, ROUND(daily_revenue, 2) AS daily_revenue\nFROM ranked\nWHERE rn = 1\nORDER BY channel;",
        solution:
          "WITH daily AS (\n  SELECT o.channel, o.order_date,\n    SUM(oi.quantity * oi.unit_price) AS daily_revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.channel, o.order_date\n),\nranked AS (\n  SELECT channel, order_date, daily_revenue,\n    ROW_NUMBER() OVER (PARTITION BY channel ORDER BY daily_revenue DESC, order_date ASC) AS rn\n  FROM daily\n)\nSELECT channel, order_date, ROUND(daily_revenue, 2) AS daily_revenue\nFROM ranked\nWHERE rn = 1\nORDER BY channel;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add PARTITION BY channel inside the ROW_NUMBER() window so each channel gets its own rn = 1.",
          "Keep the tie-breaker in the window: ORDER BY daily_revenue DESC, order_date ASC. The CTE must already be at one row per channel per day.",
        ],
        explanation:
          "email: 2025-04-29, $146.00 (order 1011). organic: 2025-05-28, $142.00 (order 1017). paid_search: 2025-03-06, $122.00 (order 1002). social: 2025-05-30, $120.00 (order 1018). Aggregating to one row per channel per day in a CTE and then ranking within each channel is the standard top-N-per-group pattern.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "You need the **second-highest distinct salary in each department**, and salaries can tie. Which ranking filter is most appropriate?",
      [
        "<code>ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC) AS rn</code>, then <code>WHERE rn = 2</code>",
        "<code>DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk</code>, then <code>WHERE rnk = 2</code>",
        "<code>RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk</code>, then <code>WHERE rnk = 2</code>",
        "<code>NTILE(2) OVER (PARTITION BY department ORDER BY salary DESC) AS bucket</code>, then <code>WHERE bucket = 2</code>",
      ],
      1,
      "Correct. DENSE_RANK gives tied salaries the same rank and leaves no gap, so rank 2 is always the second-highest distinct salary. ROW_NUMBER might return the tied top salary again, RANK can skip rank 2 when the top salary is tied, and NTILE splits rows into halves rather than ranking values.",
      "Which function gives ties the same rank and never skips the next rank number?",
    ),
    readStep(
      "r3",
      "Advanced interview toolkit: frames, streaks, spines, medians & performance",
      `
Six high-frequency Product Analyst, Data Analyst, and PM screen patterns round out your SQL toolkit:

### 1. Window frame clauses (\`ROWS BETWEEN\`) and \`LAST_VALUE\`
By default, \`SUM(x) OVER (ORDER BY dt)\` uses \`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\`. For exact rolling windows (such as 3-order or 7-day rolling averages), declare \`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW\`. And remember the classic \`LAST_VALUE\` trap: without \`ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING\`, \`LAST_VALUE\` stops at the current row!

### 2. Streaks (gaps & islands)
To find consecutive active days per user, subtract \`ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY active_date)\` from \`julianday(active_date)\`. Consecutive days produce the **exact same constant** (the "island" ID), so \`GROUP BY user_id, island\` gives every streak's length and start/end dates.

### 3. Date spines with \`WITH RECURSIVE\`
Regular \`GROUP BY\` silently drops days or months with zero orders. Build a calendar CTE with \`WITH RECURSIVE\` and \`LEFT JOIN\` your aggregated metrics to guarantee every period appears with \`COALESCE(..., 0)\`.

### 4. Medians, percentiles, LTV & stickiness
- **Median:** In SQLite, rank rows with \`ROW_NUMBER()\` and average the middle 1 or 2 rows (\`rn IN ((cnt + 1) / 2, (cnt + 2) / 2)\`). In PostgreSQL/BigQuery, use \`PERCENTILE_CONT(0.5)\`.
- **LTV & Payback:** Cumulative cohort revenue per customer divided by CAC.
- **Stickiness:** \`DAU / MAU\` — beware comparing mixed-age cohorts (Simpson's Paradox / mix shift).

### 5. Query performance & indexing (\`CREATE INDEX\`)
When asked *"how would you speed up this query?"*: add targeted indexes on join/filter keys (\`CREATE INDEX idx_orders_date ON orders(order_date)\`), keep \`WHERE\` filters **sargable** (prefer \`order_date >= '2025-03-01' AND order_date < '2025-04-01'\` over \`substr(order_date, 1, 7) = '2025-03'\`), and pre-aggregate before joining large fact tables. Inspect the plan with \`EXPLAIN QUERY PLAN\`.
`,
    ),
    sqlStep(
      "s3",
      "Running total & 3-order rolling average",
      `
For all **completed** orders, compute each order's total (\`quantity * unit_price\`), then add:

- \`running_total\` — cumulative completed revenue ordered by \`order_date, order_id\`, rounded to 2 decimals
- \`rolling_3_avg\` — rolling average of the current order and the 2 preceding completed orders (\`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW\`), rounded to 2 decimals

Return \`order_id\`, \`order_date\`, \`order_total\`, \`running_total\`, and \`rolling_3_avg\`, sorted by \`order_date, order_id\`.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "WITH totals AS (\n  SELECT o.order_id, o.order_date, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id, o.order_date\n)\nSELECT order_id, order_date, order_total,\n  ROUND(SUM(order_total) OVER (ORDER BY order_date, order_id), 2) AS running_total,\n  ROUND(AVG(order_total) OVER (ORDER BY order_date, order_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW), 2) AS rolling_3_avg\nFROM totals\nORDER BY order_date, order_id;",
        solution:
          "WITH totals AS (\n  SELECT o.order_id, o.order_date, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id, o.order_date\n)\nSELECT order_id, order_date, order_total,\n  ROUND(SUM(order_total) OVER (ORDER BY order_date, order_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW), 2) AS running_total,\n  ROUND(AVG(order_total) OVER (ORDER BY order_date, order_id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS rolling_3_avg\nFROM totals\nORDER BY order_date, order_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter uses 1 PRECEDING (a 2-order window). Change it to 2 PRECEDING for a 3-order rolling window.",
          "Explicitly specify ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW on running_total to make tie behavior unambiguous.",
        ],
        explanation:
          "All 15 completed orders accumulate from $128.00 up to $1,728.00, and the final 3-order rolling average (orders 1016, 1017, 1018) is $133.33.",
      },
    ),
    sqlStep(
      "s4",
      "Median completed order total",
      `
Compute the **median** order total across all completed orders (one row per order) as a single column named \`median_order_total\`, rounded to 2 decimals.

In SQLite (which has no built-in \`MEDIAN\`), rank orders with \`ROW_NUMBER()\` and \`COUNT(*) OVER ()\`, then average the middle row(s). *(In PostgreSQL you'd use \`PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY order_total)\`.)*
`,
      {
        setup: SHOP_SETUP,
        starter:
          "WITH totals AS (\n  SELECT o.order_id, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id\n)\nSELECT ROUND(AVG(order_total), 2) AS median_order_total\nFROM totals;",
        solution:
          "WITH totals AS (\n  SELECT o.order_id, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id\n), ranked AS (\n  SELECT order_total,\n    ROW_NUMBER() OVER (ORDER BY order_total) AS rn,\n    COUNT(*) OVER () AS cnt\n  FROM totals\n)\nSELECT ROUND(AVG(order_total), 2) AS median_order_total\nFROM ranked\nWHERE rn IN ((cnt + 1) / 2, (cnt + 2) / 2);",
        compareColumns: true,
        orderMatters: false,
        hints: [
          "The starter returns the mean, not the median.",
          "Add a ranked CTE with ROW_NUMBER() OVER (ORDER BY order_total) AS rn and COUNT(*) OVER () AS cnt, then filter WHERE rn IN ((cnt + 1) / 2, (cnt + 2) / 2).",
        ],
        explanation:
          "The 15 completed orders have a median total of $120.00 (order 1018). The (cnt + 1) / 2 and (cnt + 2) / 2 integer-division trick works for both odd and even row counts.",
      },
    ),
    sqlStep(
      "s5",
      "Zero-fill monthly date spine (WITH RECURSIVE)",
      `
Build a complete monthly calendar from **\`2025-01\` through \`2025-06\`** using \`WITH RECURSIVE\`, then \`LEFT JOIN\` completed orders so months with **zero** orders appear with \`0\` instead of vanishing.

Return \`month\` and \`completed_orders\`, sorted chronologically.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT substr(o.order_date, 1, 7) AS month, COUNT(*) AS completed_orders\nFROM orders o\nWHERE o.status = 'completed'\nGROUP BY substr(o.order_date, 1, 7)\nORDER BY month;",
        solution:
          "WITH RECURSIVE months(m) AS (\n  SELECT '2025-01'\n  UNION ALL\n  SELECT strftime('%Y-%m', m || '-01', '+1 month') FROM months WHERE m < '2025-06'\n), monthly AS (\n  SELECT substr(o.order_date, 1, 7) AS month, COUNT(*) AS completed_orders\n  FROM orders o\n  WHERE o.status = 'completed'\n  GROUP BY substr(o.order_date, 1, 7)\n)\nSELECT months.m AS month, COALESCE(monthly.completed_orders, 0) AS completed_orders\nFROM months\nLEFT JOIN monthly ON monthly.month = months.m\nORDER BY months.m;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter only returns 2025-03, 2025-04, and 2025-05 — silent gaps drop Jan, Feb, and Jun.",
          "Generate 2025-01..2025-06 in a WITH RECURSIVE CTE, LEFT JOIN your monthly counts, and wrap the count with COALESCE(..., 0).",
        ],
        explanation:
          "All 6 months appear: 2025-01 (0), 2025-02 (0), 2025-03 (4), 2025-04 (5), 2025-05 (6), and 2025-06 (0). Date spines prevent dashboards and executive charts from hiding quiet months.",
      },
    ),
    sqlStep(
      "s6",
      "Days between repeat orders (LEAD)",
      `
For every **completed** order that has a *following* completed order from the same customer, calculate how many days elapsed until the next order.

Return \`customer_id\`, \`order_id\`, \`order_date\`, \`next_order_date\`, and \`days_to_next\` (as an integer), sorted by \`days_to_next\` ascending, then \`customer_id\`, then \`order_date\`.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "WITH seq AS (\n  SELECT customer_id, order_id, order_date,\n    LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date, order_id) AS next_order_date\n  FROM orders\n  WHERE status = 'completed'\n)\nSELECT customer_id, order_id, order_date, next_order_date,\n  CAST(julianday(next_order_date) - julianday(order_date) AS INTEGER) AS days_to_next\nFROM seq\nWHERE next_order_date IS NOT NULL\nORDER BY days_to_next ASC, customer_id ASC, order_date ASC;",
        solution:
          "WITH seq AS (\n  SELECT customer_id, order_id, order_date,\n    LEAD(order_date) OVER (PARTITION BY customer_id ORDER BY order_date, order_id) AS next_order_date\n  FROM orders\n  WHERE status = 'completed'\n)\nSELECT customer_id, order_id, order_date, next_order_date,\n  CAST(julianday(next_order_date) - julianday(order_date) AS INTEGER) AS days_to_next\nFROM seq\nWHERE next_order_date IS NOT NULL\nORDER BY days_to_next ASC, customer_id ASC, order_date ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter uses LAG() (previous order), which produces negative day differences.",
          "Switch LAG(order_date) to LEAD(order_date) to look forward to the next completed order.",
        ],
        explanation:
          "Seven repeat-order pairs exist. Customers 1 and 9 tie for the fastest turnaround at 29 days. LEAD() powers inter-purchase timing and inactivity sessionization in Product Analyst interviews.",
      },
    ),
    sqlStep(
      "s7",
      "Consecutive active-day streaks (Gaps & Islands)",
      `
Find every user's **longest streak of consecutive login days** (deduplicating multiple logins on the same day). Return \`user_id\` and \`max_streak\`, keeping only users whose longest streak is **at least 3 days**, sorted by \`max_streak\` descending, then \`user_id\` ascending.
`,
      {
        setup: `
CREATE TABLE user_logins (
  user_id INTEGER NOT NULL,
  login_date TEXT NOT NULL
);
INSERT INTO user_logins (user_id, login_date) VALUES
  (1, '2025-05-01'), (1, '2025-05-02'), (1, '2025-05-03'), (1, '2025-05-03'), (1, '2025-05-06'), (1, '2025-05-07'),
  (2, '2025-05-01'), (2, '2025-05-03'), (2, '2025-05-04'),
  (3, '2025-05-02'), (3, '2025-05-03'), (3, '2025-05-04'), (3, '2025-05-05'), (3, '2025-05-08');
`,
        starter:
          "SELECT user_id, COUNT(DISTINCT login_date) AS max_streak\nFROM user_logins\nGROUP BY user_id\nHAVING COUNT(DISTINCT login_date) >= 3\nORDER BY max_streak DESC, user_id ASC;",
        solution:
          "WITH daily AS (\n  SELECT DISTINCT user_id, login_date\n  FROM user_logins\n), islands AS (\n  SELECT user_id, login_date,\n    CAST(julianday(login_date) - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) AS INTEGER) AS grp\n  FROM daily\n), streaks AS (\n  SELECT user_id, grp, COUNT(*) AS streak_len\n  FROM islands\n  GROUP BY user_id, grp\n)\nSELECT user_id, MAX(streak_len) AS max_streak\nFROM streaks\nGROUP BY user_id\nHAVING MAX(streak_len) >= 3\nORDER BY max_streak DESC, user_id ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter counts total distinct login days, ignoring gaps (so user 2 wrongly counts 3 days).",
          "Deduplicate with SELECT DISTINCT user_id, login_date first, then compute julianday(login_date) - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) as the island key.",
        ],
        explanation:
          "User 3 leads with a 4-day streak (May 2–5), followed by user 1 with a 3-day streak (May 1–3; duplicate May 3 logins are deduplicated). User 2 has 3 total login days but only a 2-day max streak, so they drop out.",
      },
    ),
    sqlStep(
      "s8",
      "Write a sargable index-friendly date query",
      `
Performance interviews test whether your \`WHERE\` clause can use a B-tree index on \`order_date\`. Wrapping the column in \`substr(order_date, 1, 7)\` forces a full table scan.

Rewrite the query to use an **index-friendly (sargable) half-open range** for **May 2025 completed orders** (\`order_date >= '2025-05-01' AND order_date < '2025-06-01'\`), returning \`order_id\`, \`order_date\`, and \`channel\`, sorted by \`order_date ASC, order_id ASC\`.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT order_id, order_date, channel\nFROM orders\nWHERE substr(order_date, 1, 7) = '2025-04'\nORDER BY order_date ASC, order_id ASC;",
        solution:
          "SELECT order_id, order_date, channel\nFROM orders\nWHERE status = 'completed'\n  AND order_date >= '2025-05-01'\n  AND order_date < '2025-06-01'\nORDER BY order_date ASC, order_id ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Remove substr(order_date, 1, 7) and compare order_date directly with >= '2025-05-01' and < '2025-06-01'.",
          "Remember to filter status = 'completed' so pending or cancelled May orders don't slip through.",
        ],
        explanation:
          "Six completed orders fall in May 2025. Using a direct range (`>=` start AND `<` next month start) lets SQLite and PostgreSQL perform an index range seek instead of scanning every row — and avoids the `23:59:59` timestamp edge case of `BETWEEN`.",
      },
    ),
    choiceStep(
      "c2",
      "Indexing & EXPLAIN QUERY PLAN check",
      "A 50M-row `orders` table slows down on `WHERE status = 'completed' AND order_date >= '2025-05-01' ORDER BY order_date`. Which composite index and query habit gives the fastest seek?",
      [
        "`CREATE INDEX idx_orders_month ON orders(substr(order_date, 1, 7))` with `WHERE substr(order_date, 1, 7) = '2025-05'`",
        "`CREATE INDEX idx_orders_status_date ON orders(status, order_date)` with a direct range filter `order_date >= '2025-05-01' AND order_date < '2025-06-01'`",
        "`CREATE INDEX idx_orders_date_status ON orders(order_date, status)` with `WHERE LOWER(status) = 'completed'`",
        "Add no index because `ORDER BY` always sorts in memory faster than a B-tree.",
      ],
      1,
      "Correct! Put the equality filter (`status`) first and the range/sort column (`order_date`) second, and keep both columns unwrapped (sargable) so the planner can jump straight into the matching slice and read it in order.",
      "Equality columns go before range columns in a composite B-tree index — and avoid wrapping indexed columns in functions.",
    ),
  ],
};

export const unit8Lessons: Lesson[] = [lesson81, lesson82, lesson83];

export const unit8Project: Project = {
  id: "p8",
  unitId: "unit-8",
  slug: "sql-interview-query-set",
  title: "SQL Interview Query Set",
  summary: "Work through five classic interview-style questions on the library and e-commerce databases.",
  overview: `
This project is a mock interview loop. Each task is a self-contained question of the kind asked in analyst and data engineer screens—set operations, anti-joins, aggregates compared to an average, window functions, and top-N-per-group.

Work through them without peeking at the hints first. For each task, say the grain of your result out loud before writing SQL: one row per what?

### Databases

- **Riverbend Library** (tasks 1, 2, and 4): <code>books</code> (12 titles), <code>members</code> (10), <code>loans</code> (20). Each loan has <code>loan_date</code>, <code>due_date</code>, and a nullable <code>returned_date</code>.
- **Harbor Goods** (tasks 3 and 5): <code>orders</code> (18, with statuses completed/cancelled/refunded/pending), <code>order_items</code> (36), and supporting tables. Revenue always means completed orders, <code>quantity × unit_price</code>.

Each task starts from a fresh copy of its database. After the project, try the certificate capstone in Unit 9 for a full end-to-end analysis.
`,
  minutes: 50,
  difficulty: "Challenge",
  skills: ["EXCEPT", "NOT EXISTS", "CTEs", "window functions", "LAG", "top-N per group"],
  tasks: [
    sqlStep(
      "t1",
      "Never borrowed",
      `
**Interview question:** *"Return the title of every book that has never been borrowed, sorted alphabetically."*

Return a single column <code>title</code>, sorted A–Z. Solve it with <code>EXCEPT</code> or an anti-join—not by eyeballing the data. The starter simply lists every book.
`,
      {
        setup: LIBRARY_SETUP,
        starter: "SELECT title\nFROM books\nORDER BY title;",
        solution:
          "SELECT title\nFROM books\nEXCEPT\nSELECT b.title\nFROM books b\nJOIN loans l ON l.book_id = b.book_id\nORDER BY title;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Take all book titles, then subtract the titles that appear in loans: SELECT title FROM books EXCEPT SELECT b.title FROM books b JOIN loans l ON l.book_id = b.book_id.",
          "Equivalently: FROM books b LEFT JOIN loans l ON l.book_id = b.book_id WHERE l.loan_id IS NULL. Keep ORDER BY title at the end.",
        ],
        explanation:
          "Only Field Notes from Tomorrow (book 11) has zero rows in loans; each of the other 11 titles appears at least once. EXCEPT removes the 11 borrowed titles from the list of 12, and its single ORDER BY sorts the final result.",
      },
    ),
    sqlStep(
      "t2",
      "Above-average borrowers",
      `
**Interview question:** *"Which members have borrowed more books than the average member? Return each member's full name and total loan count, highest count first, then by name A–Z."*

Return <code>member</code> and <code>loan_count</code>. Count all loans regardless of whether they were returned. The starter uses a fixed threshold of <code>&gt;= 2</code>, which returns members who are merely at the average.
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "WITH member_loans AS (\n  SELECT m.member_id, m.full_name, COUNT(l.loan_id) AS loan_count\n  FROM members m\n  LEFT JOIN loans l ON l.member_id = m.member_id\n  GROUP BY m.member_id, m.full_name\n)\nSELECT full_name AS member, loan_count\nFROM member_loans\nWHERE loan_count >= 2\nORDER BY loan_count DESC, member ASC;",
        solution:
          "WITH member_loans AS (\n  SELECT m.member_id, m.full_name, COUNT(l.loan_id) AS loan_count\n  FROM members m\n  LEFT JOIN loans l ON l.member_id = m.member_id\n  GROUP BY m.member_id, m.full_name\n)\nSELECT full_name AS member, loan_count\nFROM member_loans\nWHERE loan_count > (SELECT AVG(loan_count) FROM member_loans)\nORDER BY loan_count DESC, member ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "There are 20 loans across 10 members, so the average is 2.0. The condition must be strictly greater than the average, not >= 2.",
          "Replace WHERE loan_count >= 2 with WHERE loan_count > (SELECT AVG(loan_count) FROM member_loans). The LEFT JOIN matters: a member with zero loans would still belong in the average.",
        ],
        explanation:
          "Amara Okafor, Chloe Park, and Farah Ahmed each have 3 loans. Ben Castillo, Devon Reed, Hannah Cole, and Idris Bello have 2; Elena Rossi, Gavin Liu, and Jules Martin have 1. The average is 20 ÷ 10 = 2.0, so only the three members with 3 loans are strictly above it.",
      },
    ),
    sqlStep(
      "t3",
      "Monthly revenue momentum",
      `
**Interview question:** *"Show monthly completed revenue and the month-over-month growth rate, from earliest month to latest."*

Return:

- <code>month</code> — <code>YYYY-MM</code>
- <code>revenue</code> — completed revenue for the month, rounded to 2 decimals
- <code>mom_growth_pct</code> — percentage change from the previous month, rounded to 1 decimal, <b>NULL</b> for the first month

Sort by <code>month</code> ascending. The starter passes <code>revenue</code> as the third argument to <code>LAG</code>, which turns the first month's growth into 0.0 instead of NULL.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "WITH monthly AS (\n  SELECT substr(o.order_date, 1, 7) AS month,\n    SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY substr(o.order_date, 1, 7)\n)\nSELECT month,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(100.0 * (revenue / LAG(revenue, 1, revenue) OVER (ORDER BY month) - 1), 1) AS mom_growth_pct\nFROM monthly\nORDER BY month;",
        solution:
          "WITH monthly AS (\n  SELECT substr(o.order_date, 1, 7) AS month,\n    SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY substr(o.order_date, 1, 7)\n)\nSELECT month,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(100.0 * (revenue / LAG(revenue) OVER (ORDER BY month) - 1), 1) AS mom_growth_pct\nFROM monthly\nORDER BY month;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Remove the offset and default from LAG: use LAG(revenue) OVER (ORDER BY month). With no default, the first row's previous revenue is NULL and the growth calculation yields NULL.",
          "Keep the monthly aggregation in a CTE so LAG operates on one row per month, not on individual order items.",
        ],
        explanation:
          "March: $466.00 revenue, NULL growth (no prior month). April: $588.00, +26.2% (588 ÷ 466 − 1). May: $674.00, +14.6% (674 ÷ 588 − 1). Passing revenue as LAG's default hides the fact that March has nothing to compare against.",
      },
    ),
    sqlStep(
      "t4",
      "Second most recent loan",
      `
**Interview question:** *"For every member with at least two loans, return their second most recent loan."*

A loan's recency is ordered by <code>loan_date</code> descending, with <code>loan_id</code> descending as a tie-breaker. Return:

- <code>member</code> — full name
- <code>loan_id</code>
- <code>book</code> — book title
- <code>loan_date</code>

Sort by <code>member</code> A–Z. The starter ranks loans from oldest to newest, so its rank 2 is the second-oldest loan.
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "WITH ranked AS (\n  SELECT m.full_name AS member, l.loan_id, b.title AS book, l.loan_date,\n    ROW_NUMBER() OVER (PARTITION BY l.member_id ORDER BY l.loan_date ASC, l.loan_id ASC) AS rn\n  FROM loans l\n  JOIN members m ON m.member_id = l.member_id\n  JOIN books b ON b.book_id = l.book_id\n)\nSELECT member, loan_id, book, loan_date\nFROM ranked\nWHERE rn = 2\nORDER BY member;",
        solution:
          "WITH ranked AS (\n  SELECT m.full_name AS member, l.loan_id, b.title AS book, l.loan_date,\n    ROW_NUMBER() OVER (PARTITION BY l.member_id ORDER BY l.loan_date DESC, l.loan_id DESC) AS rn\n  FROM loans l\n  JOIN members m ON m.member_id = l.member_id\n  JOIN books b ON b.book_id = l.book_id\n)\nSELECT member, loan_id, book, loan_date\nFROM ranked\nWHERE rn = 2\nORDER BY member;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Rank each member's loans from newest to oldest: ORDER BY l.loan_date DESC, l.loan_id DESC inside ROW_NUMBER().",
          "Members with only one loan have no rn = 2 row, so they are excluded automatically. Keep the outer WHERE rn = 2 and ORDER BY member.",
        ],
        explanation:
          "Amara Okafor: loan 9, Salt Roads, 2025-04-21. Ben Castillo: loan 2, The Night Market, 2025-04-03. Chloe Park: loan 11, The Cartographer's Apprentice, 2025-05-01. Devon Reed: loan 4, The Glass Observatory, 2025-04-08. Farah Ahmed: loan 13, Letters to the Harbor, 2025-05-06. Hannah Cole: loan 8, Midnight in Oaxaca, 2025-04-18. Idris Bello: loan 10, Codebreakers of the River, 2025-04-24. Elena Rossi, Gavin Liu, and Jules Martin have only one loan each and drop out. The loan_id tie-breaker guarantees a stable answer even if two loans share a date.",
      },
    ),
    sqlStep(
      "t5",
      "Top channel each month",
      `
**Interview question:** *"For each month, find the channel with the highest completed revenue and show how much of that month's completed revenue it represented."*

Return one row per month with:

- <code>month</code> — <code>YYYY-MM</code>
- <code>channel</code> — the highest-revenue channel that month (break ties by channel name A–Z)
- <code>revenue</code> — that channel's completed revenue, rounded to 2 decimals
- <code>month_total</code> — total completed revenue across all channels that month, rounded to 2 decimals
- <code>revenue_share_pct</code> — revenue ÷ month_total × 100, rounded to 1 decimal

Sort by <code>month</code> ascending. The starter computes every column correctly but returns every channel in every month instead of only the top one.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "WITH monthly_channel AS (\n  SELECT substr(o.order_date, 1, 7) AS month, o.channel,\n    SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY substr(o.order_date, 1, 7), o.channel\n),\nranked AS (\n  SELECT month, channel, revenue,\n    SUM(revenue) OVER (PARTITION BY month) AS month_total,\n    ROW_NUMBER() OVER (PARTITION BY month ORDER BY revenue DESC, channel ASC) AS rn\n  FROM monthly_channel\n)\nSELECT month, channel,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(month_total, 2) AS month_total,\n  ROUND(100.0 * revenue / month_total, 1) AS revenue_share_pct\nFROM ranked\nORDER BY month;",
        solution:
          "WITH monthly_channel AS (\n  SELECT substr(o.order_date, 1, 7) AS month, o.channel,\n    SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY substr(o.order_date, 1, 7), o.channel\n),\nranked AS (\n  SELECT month, channel, revenue,\n    SUM(revenue) OVER (PARTITION BY month) AS month_total,\n    ROW_NUMBER() OVER (PARTITION BY month ORDER BY revenue DESC, channel ASC) AS rn\n  FROM monthly_channel\n)\nSELECT month, channel,\n  ROUND(revenue, 2) AS revenue,\n  ROUND(month_total, 2) AS month_total,\n  ROUND(100.0 * revenue / month_total, 1) AS revenue_share_pct\nFROM ranked\nWHERE rn = 1\nORDER BY month;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add WHERE rn = 1 in the final SELECT, after the window functions have been computed.",
          "A window function cannot go in WHERE directly, which is why the rank is calculated in the ranked CTE and filtered in the outer query. SUM(revenue) OVER (PARTITION BY month) gives month_total without a second aggregation.",
        ],
        explanation:
          "2025-03: email, $134.00 of $466.00 (28.8%). 2025-04: email, $282.00 of $588.00 (48.0%). 2025-05: organic, $212.00 of $674.00 (31.5%). The window SUM gives month_total on each row without collapsing the channel detail, and filtering rn = 1 in the outer query applies after the window functions are evaluated.",
      },
    ),
  ],
};
