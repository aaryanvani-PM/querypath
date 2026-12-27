import type { InterviewPrompt } from "@/lib/interview/types";

/**
 * Free three-question SQL interview readiness check (Phase 0 validation kit).
 * Every prompt runs against an existing original QueryPath dataset and is
 * validated by `npm run validate:content` (starter fails, solution passes).
 */
export const readinessCheck: InterviewPrompt[] = [
  {
    id: "repeat-buyers",
    title: "Repeat buyers",
    skill: "aggregation",
    skillLabel: "GROUP BY & HAVING",
    difficulty: "Warm-up",
    minutes: 4,
    datasetId: "bookstore",
    datasetLabel: "Readwell Bookstore",
    scenario:
      "You're helping **Readwell Bookstore** choose which titles to feature on a \"reader favorites\" shelf. Its `books` and `orders` tables are loaded below — use the Data tab to inspect them.",
    prompt:
      "Return the `title` and total copies sold (aliased as `copies_sold`) for every book that has sold **more than 3 copies** across all orders. Sort by `copies_sold` highest first, then `title` A–Z.",
    starterSql: [
      "SELECT b.title, SUM(o.quantity) AS copies_sold",
      "FROM books AS b",
      "JOIN orders AS o ON o.book_id = b.book_id",
      "GROUP BY b.book_id, b.title",
      "ORDER BY copies_sold DESC, b.title ASC;",
    ].join("\n"),
    solutionSql: [
      "SELECT b.title, SUM(o.quantity) AS copies_sold",
      "FROM books AS b",
      "JOIN orders AS o ON o.book_id = b.book_id",
      "GROUP BY b.book_id, b.title",
      "HAVING SUM(o.quantity) > 3",
      "ORDER BY copies_sold DESC, b.title ASC;",
    ].join("\n"),
    orderMatters: true,
    compareColumns: true,
    numericTolerance: 0.01,
    hints: [
      "You need one row per book, so group by the book's id and title.",
      "Filter groups *after* aggregating with `HAVING`, not with `WHERE`.",
    ],
    explanation:
      "`WHERE` filters rows before grouping; `HAVING` filters groups after `SUM`. Joining orders to books and grouping by `b.book_id, b.title` gives one row per title, and `HAVING SUM(o.quantity) > 3` keeps only **Salt & Circuit** and **Tiny Habitats** (4 copies each).",
    followUp:
      "How would you list books that have never sold a single copy? (Hint: think anti-join or LEFT JOIN … IS NULL.)",
    reviewLessonSlug: "having-and-conditional-aggregates",
  },
  {
    id: "completed-revenue-by-category",
    title: "Completed revenue by category",
    skill: "joins",
    skillLabel: "Multi-table JOINs & filters",
    difficulty: "Core",
    minutes: 5,
    datasetId: "shop",
    datasetLabel: "Harbor Goods",
    scenario:
      "**Harbor Goods** sells home goods through several channels. The `orders` table includes orders with different statuses, and line-item prices live in `order_items` alongside the `products` catalog.",
    prompt:
      "Return each product `category` and its total revenue from **completed** orders only (`quantity × unit_price`), rounded to 2 decimal places and aliased as `revenue`. Include only categories with more than **$500** in completed revenue. Sort by `revenue` highest first.",
    starterSql: [
      "SELECT p.category, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue",
      "FROM order_items AS oi",
      "JOIN products AS p ON p.product_id = oi.product_id",
      "GROUP BY p.category",
      "ORDER BY revenue DESC;",
    ].join("\n"),
    solutionSql: [
      "SELECT p.category, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue",
      "FROM order_items AS oi",
      "JOIN orders AS o ON o.order_id = oi.order_id",
      "JOIN products AS p ON p.product_id = oi.product_id",
      "WHERE o.status = 'completed'",
      "GROUP BY p.category",
      "HAVING SUM(oi.quantity * oi.unit_price) > 500",
      "ORDER BY revenue DESC, p.category ASC;",
    ].join("\n"),
    orderMatters: true,
    compareColumns: true,
    numericTolerance: 0.01,
    hints: [
      "Order status lives in `orders`, so you need three tables: `order_items`, `orders`, and `products`.",
      "Filter completed orders with `WHERE o.status = 'completed'` before grouping, then keep high-revenue categories with `HAVING`.",
    ],
    explanation:
      "Revenue comes from `order_items`, category names come from `products`, and order status comes from `orders`. Filtering `o.status = 'completed'` *before* grouping removes cancelled, refunded, and pending orders; `HAVING SUM(...) > 500` then keeps only **Home** ($814.00) and **Kitchen** ($520.00).",
    followUp:
      "What changes if you move `o.status = 'completed'` into a LEFT JOIN's WHERE clause when starting from `products`? Which categories would you lose?",
    reviewLessonSlug: "multi-table-joins-and-aggregation",
  },
  {
    id: "top-cafe-per-neighborhood",
    title: "Top café in each neighborhood",
    skill: "window",
    skillLabel: "Window functions & Top-N per group",
    difficulty: "Stretch",
    minutes: 6,
    datasetId: "cafes",
    datasetLabel: "Neighborhood Cafés",
    scenario:
      "A local magazine is building a neighborhood café guide from the `cafes` table below (one row per café, with neighborhood, rating, price tier, and more).",
    prompt:
      "Return exactly one row per neighborhood: its highest-rated café, with columns `neighborhood`, `name`, and `rating`. Sort by `neighborhood` A–Z. If cafés tie on rating, the alphabetically first `name` wins.",
    starterSql: [
      "SELECT neighborhood, name, rating",
      "FROM cafes",
      "ORDER BY neighborhood ASC, rating DESC, name ASC;",
    ].join("\n"),
    solutionSql: [
      "WITH ranked AS (",
      "  SELECT",
      "    neighborhood,",
      "    name,",
      "    rating,",
      "    ROW_NUMBER() OVER (",
      "      PARTITION BY neighborhood",
      "      ORDER BY rating DESC, name ASC",
      "    ) AS rn",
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
    hints: [
      "A window function can rank cafés *inside each neighborhood* without collapsing the rows.",
      "`ROW_NUMBER() OVER (PARTITION BY neighborhood ORDER BY rating DESC, name ASC)` gives one ranking per neighborhood; keep `rn = 1`.",
    ],
    explanation:
      "`ROW_NUMBER()` numbers rows within each `PARTITION BY neighborhood`, ordered by rating (highest first) and then name to break ties. Wrapping it in a CTE and filtering `rn = 1` returns one row per neighborhood: **Driftwood Coffee** (Harbor District), **Daybreak Roasters** (Midtown), **Bluebird Espresso** (Old Town), and **Paper Kite Cafe** (Riverside).",
    followUp:
      "How would `RANK()` differ from `ROW_NUMBER()` if two cafés tied for the top rating in a neighborhood?",
    reviewLessonSlug: "interview-sql-patterns",
  },
];

/**
 * Harder Tier 2 interview prompts (join fan-out & window frames) powering
 * experienced-analyst practice and the Interview Sprints simulator.
 */
export const readinessCheckTier2: InterviewPrompt[] = [
  {
    id: "channel-roas-no-fanout",
    title: "Channel ROAS without fan-out",
    skill: "joins",
    skillLabel: "Pre-aggregated CTEs & NULLIF",
    difficulty: "Stretch",
    minutes: 7,
    datasetId: "shop",
    datasetLabel: "Harbor Goods",
    scenario:
      "A growth stakeholder wants **true Return on Ad Spend (ROAS)** by marketing channel. Joining `orders`, `order_items`, and `marketing_spend` directly multiplies both revenue and spend!",
    prompt:
      "Return one row per `channel` with `completed_orders`, `revenue` (completed, rounded to 2 decimals), `spend` (total marketing spend), and `roas` (`revenue / NULLIF(spend, 0)`, rounded to 2 decimals). Sort by `channel` A–Z.",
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
    hints: [
      "Aggregate revenue to channel grain in one CTE and marketing_spend to channel grain in a second CTE.",
      "Join the two channel-level CTEs with LEFT JOIN and wrap spend inside NULLIF(..., 0) for organic.",
    ],
    explanation:
      "Pre-aggregating both sides to one row per channel eliminates the many-to-many fan-out completely: email hits 0.53 ROAS, organic is NULL (zero spend), paid_search is 0.08, and social is 0.10.",
    followUp:
      "How would your recommendation change if you looked at gross profit after spend instead of top-line ROAS?",
    reviewLessonSlug: "interview-sql-patterns",
  },
  {
    id: "rolling-three-order-avg",
    title: "3-order rolling revenue average",
    skill: "window",
    skillLabel: "Window frames (ROWS BETWEEN)",
    difficulty: "Stretch",
    minutes: 6,
    datasetId: "shop",
    datasetLabel: "Harbor Goods",
    scenario:
      "Operations wants to smooth noisy single-order totals for **completed orders** using a rolling 3-order average ordered chronologically.",
    prompt:
      "Compute each completed order's total (`order_id`, `order_date`, `order_total`), plus `rolling_3_avg` = average of the current order and the 2 preceding completed orders (`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`), rounded to 2 decimals. Sort by `order_date ASC, order_id ASC`.",
    starterSql: [
      "WITH totals AS (",
      "  SELECT o.order_id, o.order_date, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS order_total",
      "  FROM orders AS o",
      "  JOIN order_items AS oi ON oi.order_id = o.order_id",
      "  WHERE o.status = 'completed'",
      "  GROUP BY o.order_id, o.order_date",
      ")",
      "SELECT",
      "  order_id,",
      "  order_date,",
      "  order_total,",
      "  ROUND(AVG(order_total) OVER (ORDER BY order_date, order_id), 2) AS rolling_3_avg",
      "FROM totals",
      "ORDER BY order_date ASC, order_id ASC;",
    ].join("\n"),
    solutionSql: [
      "WITH totals AS (",
      "  SELECT o.order_id, o.order_date, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS order_total",
      "  FROM orders AS o",
      "  JOIN order_items AS oi ON oi.order_id = o.order_id",
      "  WHERE o.status = 'completed'",
      "  GROUP BY o.order_id, o.order_date",
      ")",
      "SELECT",
      "  order_id,",
      "  order_date,",
      "  order_total,",
      "  ROUND(AVG(order_total) OVER (ORDER BY order_date, order_id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS rolling_3_avg",
      "FROM totals",
      "ORDER BY order_date ASC, order_id ASC;",
    ].join("\n"),
    orderMatters: true,
    compareColumns: true,
    numericTolerance: 0.01,
    hints: [
      "Without a frame clause, AVG() OVER (ORDER BY ...) computes a cumulative expanding average.",
      "Add ROWS BETWEEN 2 PRECEDING AND CURRENT ROW inside the OVER (...) clause.",
    ],
    explanation:
      "The explicit 3-row frame averages the current order and the 2 preceding completed orders — finishing at $133.33 across the final three orders (1016, 1017, 1018).",
    followUp:
      "How does ROWS BETWEEN 2 PRECEDING AND CURRENT ROW differ from a true 3-calendar-day RANGE window when orders skip days?",
    reviewLessonSlug: "interview-sql-patterns",
  },
];
