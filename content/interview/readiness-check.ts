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
