import { choiceStep, readStep, sqlStep } from "@/lib/content/helpers";
import type { Lesson, Project, Quiz, Unit } from "@/lib/content/types";
import { SHOP_SETUP } from "../datasets";

export const unit4: Unit = {
  id: "unit-4",
  number: 4,
  slug: "joining-multiple-tables",
  title: "Joining Multiple Tables",
  tagline: "Connect customers, orders, products, and spend to see the whole business.",
  description:
    "Relational data is spread across tables on purpose. Learn to reconnect it with INNER and LEFT JOINs, combine several tables without double-counting, and organize complex logic with subqueries and CTEs.",
  icon: "merge",
  accent: "gold",
  lessonIds: ["u4-l1", "u4-l2", "u4-l3", "u4-l4"],
  projectId: "p4",
  quizId: "q4",
};

const lesson41: Lesson = {
  id: "u4-l1",
  unitId: "unit-4",
  slug: "inner-joins",
  number: "4.1",
  title: "INNER JOIN: Connecting Tables",
  summary: "Match rows across tables using primary and foreign keys.",
  minutes: 22,
  objectives: [
    "Explain why data is split across related tables",
    "Write an INNER JOIN with table aliases",
    "Join more than two tables in one query",
  ],
  steps: [
    readStep(
      "r1",
      "Why joins exist",
      `
The <code>orders</code> table does not store customer names. It stores a <code>customer_id</code>. Names live in <code>customers</code>. This separation avoids repeating a customer's name, city, and email on every order.

To answer "which customer placed each order?", we reconnect the tables with a <code>JOIN</code>:

<code>SELECT o.order_id, c.first_name, c.last_name FROM orders o JOIN customers c ON o.customer_id = c.customer_id;</code>

- <code>orders o</code> renames the <code>orders</code> table to <code>o</code> for this query. These short **table aliases** keep columns readable.
- <code>JOIN</code> (alone) means <code>INNER JOIN</code>: pair every row from the left table with rows from the right table where the <code>ON</code> condition is true.
- Rows with no match on either side are dropped. If a customer has never ordered, they do not appear. If an order had an invalid customer ID, it would not appear either.

Because both tables have <code>customer_id</code>, qualifying columns with <code>o.</code> or <code>c.</code> removes ambiguity.
`,
      {
        example: {
          title: "Attach customer names to orders",
          sql: "SELECT\n  o.order_id,\n  c.first_name || ' ' || c.last_name AS customer,\n  o.order_date,\n  o.status\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id;",
          caption:
            "The || operator concatenates first name, a space, and last name into one customer column.",
        },
      },
    ),
    readStep(
      "r2",
      "Chaining joins across several tables",
      `
You can keep adding <code>JOIN</code> clauses. Each new table needs its own <code>ON</code> condition that connects it to a table already in the query.

Consider the path from orders to products:

<code>orders → order_items → products</code>

- <code>order_items.order_id</code> connects to <code>orders.order_id</code>.
- <code>order_items.product_id</code> connects to <code>products.product_id</code>.

Notice the **grain**: one order can have many order_items, and each order_item points to one product. Joining orders to order_items produces one row per line item, not one row per order. That is why <code>COUNT(*)</code> after this join counts line items, while <code>COUNT(DISTINCT o.order_id)</code> counts orders.

Before writing any join, ask two questions:

1. What does one row of each table represent?
2. What does one row of the joined result represent?
`,
      {
        example: {
          title: "Orders → order items → products",
          sql: "SELECT\n  o.order_id,\n  p.product_name,\n  oi.quantity,\n  oi.unit_price\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id;",
        },
      },
    ),
    sqlStep(
      "s1",
      "Completed orders with customer names",
      `
Return every **completed** order with these columns:

- <code>order_id</code>
- <code>customer</code> — first name, a space, then last name
- <code>order_date</code>
- <code>channel</code>

Sort by <code>order_id</code> ascending. The starter filters for pending orders, so it returns only one row instead of all completed orders.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT o.order_id,\n  c.first_name || ' ' || c.last_name AS customer,\n  o.order_date,\n  o.channel\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id\nWHERE o.status = 'pending'\nORDER BY o.order_id;",
        solution:
          "SELECT o.order_id,\n  c.first_name || ' ' || c.last_name AS customer,\n  o.order_date,\n  o.channel\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id\nWHERE o.status = 'completed'\nORDER BY o.order_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The join condition is already right. Look at the WHERE clause—it asks for pending orders.",
          "Change the status filter to 'completed'.",
        ],
        explanation:
          "Fifteen completed orders remain, each matched to its customer through customer_id. Orders with cancelled, refunded, or pending status are excluded by WHERE after the join.",
      },
    ),
    sqlStep(
      "s2",
      "Line items for order 1001",
      `
Order <code>1001</code> contains two products. Join <code>order_items</code> to <code>products</code> and return:

- <code>product_name</code>
- <code>quantity</code>
- <code>unit_price</code>
- <code>line_total</code> — <code>quantity × unit_price</code>, rounded to 2 decimals

Filter to <code>order_id = 1001</code> and sort by <code>order_items.order_item_id</code> so the rows appear in the order they were added.

The starter joins products to order_items on the wrong pair of columns.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT p.product_name,\n  oi.quantity,\n  oi.unit_price,\n  ROUND(oi.quantity * oi.unit_price, 2) AS line_total\nFROM order_items oi\nJOIN products p ON p.product_id = oi.order_id\nWHERE oi.order_id = 1001\nORDER BY oi.order_item_id;",
        solution:
          "SELECT p.product_name,\n  oi.quantity,\n  oi.unit_price,\n  ROUND(oi.quantity * oi.unit_price, 2) AS line_total\nFROM order_items oi\nJOIN products p ON p.product_id = oi.product_id\nWHERE oi.order_id = 1001\nORDER BY oi.order_item_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "order_items has both order_id and product_id. It should connect to products through product_id.",
          "Change the ON clause to p.product_id = oi.product_id.",
        ],
        explanation:
          "The corrected join returns Pour-Over Kettle (2 × $48.00 = $96.00) and Ceramic Mug Set (1 × $32.00 = $32.00). order_items is the bridge between orders and products.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "What rows does <code>SELECT * FROM customers c JOIN orders o ON o.customer_id = c.customer_id;</code> return?",
      [
        "Every customer, with NULL order columns when they have no orders",
        "Only customers who have at least one matching order, repeated once per order",
        "Every order, with NULL customer columns when no customer matches",
        "One row per customer, with orders combined into a single column",
      ],
      1,
      "Correct. A plain JOIN is an INNER JOIN: it keeps only matches. Customers with no orders disappear, and a customer with three orders appears on three joined rows.",
      "Which side's unmatched rows survive in an INNER JOIN—neither, left, or right?",
    ),
  ],
};

const lesson42: Lesson = {
  id: "u4-l2",
  unitId: "unit-4",
  slug: "left-joins-and-missing-data",
  number: "4.2",
  title: "LEFT JOIN & Finding Missing Data",
  summary: "Keep unmatched rows, count them correctly, and hunt for gaps.",
  minutes: 22,
  objectives: [
    "Write LEFT JOIN queries that preserve all left-table rows",
    "Count matches without accidentally counting NULL rows",
    "Use the anti-join pattern to find rows with no match",
    "Place filters correctly in ON versus WHERE",
  ],
  steps: [
    readStep(
      "r1",
      "Keep every row from the left table",
      `
An <code>INNER JOIN</code> quietly drops unmatched rows. But "every customer and their order count" must include customers with zero orders.

A <code>LEFT JOIN</code> keeps **all rows from the left table**. When no matching right-table row exists, the right-table columns are filled with <code>NULL</code>:

<code>customers c LEFT JOIN orders o ON o.customer_id = c.customer_id</code>

Olivia has no orders, so her joined row has <code>o.order_id = NULL</code>.

### Count the right key, not the star

After a LEFT JOIN, an unmatched customer still produces **one row**, so <code>COUNT(*)</code> returns 1 for Olivia—wrong. <code>COUNT(o.order_id)</code> ignores NULLs and returns 0, which is what "number of orders" should mean.

### Filters: ON versus WHERE

This distinction is critical:

- A condition in the <code>ON</code> clause decides **which right rows may match**. Unmatched left rows still survive.
- A condition in <code>WHERE</code> filters the **joined result**, including NULL-extended rows. Testing a right-table column can silently turn your LEFT JOIN back into an INNER JOIN.

To count only completed orders while keeping every customer, put <code>o.status = 'completed'</code> in the <code>ON</code> clause—not in WHERE.
`,
      {
        example: {
          title: "Every customer, with completed-order count",
          sql: "SELECT\n  c.first_name || ' ' || c.last_name AS customer,\n  COUNT(o.order_id) AS completed_orders\nFROM customers c\nLEFT JOIN orders o\n  ON o.customer_id = c.customer_id\n AND o.status = 'completed'\nGROUP BY c.customer_id, c.first_name, c.last_name;",
        },
      },
    ),
    readStep(
      "r2",
      "The anti-join: finding what is missing",
      `
Sometimes the question is about absence: Which products have never been ordered? Which customers have no completed orders?

The **anti-join** pattern uses a LEFT JOIN and then keeps only rows where the right side failed to match:

<code>SELECT p.product_name FROM products p LEFT JOIN order_items oi ON oi.product_id = p.product_id WHERE oi.order_item_id IS NULL;</code>

The unmatched rows are exactly the ones where every right-table column is NULL. Testing the right table's primary key with <code>IS NULL</code> is reliable; testing some other nullable column could confuse "no match" with "matched row whose value is NULL".

Other databases also support <code>RIGHT JOIN</code> and <code>FULL OUTER JOIN</code>; newer SQLite versions support them too, but <code>LEFT JOIN</code> is the most portable tool for these questions. <code>NOT EXISTS</code> is another common way to express an anti-join, which you will meet later.
`,
      {
        callout: {
          tone: "warning",
          title: "WHERE o.status = 'completed' breaks the LEFT JOIN",
          body: "For an unmatched customer, o.status is NULL, so the WHERE condition evaluates to unknown and the customer is removed. Put the status filter in the ON clause instead.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Every customer's order count",
      `
List **every customer**—including customers who have never placed an order—with:

- <code>customer</code> — first name, a space, then last name
- <code>order_count</code> — the number of orders the customer has placed, across all statuses

Sort by <code>customer</code> A–Z. The starter uses an inner join and <code>COUNT(*)</code>, so it drops Olivia (who has no orders).
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT c.first_name || ' ' || c.last_name AS customer,\n  COUNT(*) AS order_count\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id, c.first_name, c.last_name\nORDER BY customer;",
        solution:
          "SELECT c.first_name || ' ' || c.last_name AS customer,\n  COUNT(o.order_id) AS order_count\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id, c.first_name, c.last_name\nORDER BY customer;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Use LEFT JOIN so customers without orders are preserved.",
          "Count o.order_id rather than * so an unmatched row counts as 0, not 1.",
        ],
        explanation:
          "Olivia Grant now appears with 0 orders, and every other customer's count is unchanged. Counting the right-table key is what makes zero counts possible.",
      },
    ),
    sqlStep(
      "s2",
      "Products that have never been ordered",
      `
The merchandising team wants to know which products have **never appeared in any order**, regardless of the order's status.

Return a single column <code>product_name</code>, sorted A–Z. Use a LEFT JOIN and an <code>IS NULL</code> check. The starter uses an inner join, where <code>order_item_id IS NULL</code> can never be true.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT p.product_name\nFROM products p\nJOIN order_items oi ON oi.product_id = p.product_id\nWHERE oi.order_item_id IS NULL\nORDER BY p.product_name;",
        solution:
          "SELECT p.product_name\nFROM products p\nLEFT JOIN order_items oi ON oi.product_id = p.product_id\nWHERE oi.order_item_id IS NULL\nORDER BY p.product_name;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Change JOIN to LEFT JOIN so products with no order_items survive with NULLs on the right.",
          "Keep WHERE oi.order_item_id IS NULL and ORDER BY p.product_name.",
        ],
        explanation:
          "Only Cedar Cutting Board has never been ordered. In an INNER JOIN there are no unmatched rows, so the NULL check filters everything out.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "You want every customer, plus how many **completed** orders each has (including 0). Where should the condition <code>o.status = 'completed'</code> go?",
      [
        "In a WHERE clause after the LEFT JOIN",
        "In the ON clause of the LEFT JOIN",
        "In the SELECT list only",
        "In the GROUP BY clause",
      ],
      1,
      "Correct. Putting the status filter in ON keeps unmatched customers in the result. Putting it in WHERE removes rows where o.status is NULL, turning the LEFT JOIN into an inner join.",
      "Think about what happens to a customer with no completed orders when WHERE checks a NULL right-table column.",
    ),
  ],
};

const lesson43: Lesson = {
  id: "u4-l3",
  unitId: "unit-4",
  slug: "multi-table-joins-and-aggregation",
  number: "4.3",
  title: "Multi-Table Joins & Revenue",
  summary: "Join orders, items, products, and customers, then aggregate at the right grain.",
  minutes: 24,
  objectives: [
    "Aggregate measures across several joined tables",
    "Avoid double-counting caused by one-to-many joins",
    "Use COUNT(DISTINCT ...) at the correct grain",
  ],
  steps: [
    readStep(
      "r1",
      "From line items to revenue",
      `
Each row in <code>order_items</code> is a line on an order: a product, a quantity, and the unit price at the time of purchase. The line's revenue is:

<code>oi.quantity * oi.unit_price</code>

To report revenue by order channel:

1. Join <code>orders</code> to <code>order_items</code> to attach each line to its order.
2. Filter to <code>o.status = 'completed'</code> so cancelled, refunded, and pending orders do not count as revenue.
3. Group by <code>o.channel</code>.
4. Sum <code>oi.quantity * oi.unit_price</code>.

Use <code>COUNT(DISTINCT o.order_id)</code> for order counts. After the join there is one row per line item, so <code>COUNT(*)</code> would count lines, not orders.

### Joining a second one-to-many table inflates sums

If you also join <code>marketing_spend</code> (one row per channel per month) directly, every order line pairs with every spend row for that channel. Revenue is counted once per spend row, and spend is counted once per line item. The fix is to aggregate each table to the needed grain in its own subquery or CTE, then join those summaries—a pattern you will use repeatedly.
`,
      {
        example: {
          title: "Completed revenue by channel",
          sql: "SELECT\n  o.channel,\n  COUNT(DISTINCT o.order_id) AS completed_orders,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'completed'\nGROUP BY o.channel\nORDER BY revenue DESC;",
        },
      },
    ),
    sqlStep(
      "s1",
      "Completed revenue by channel",
      `
Using <code>orders</code> and <code>order_items</code>, return one row per <code>channel</code> for **completed orders only**:

- <code>channel</code>
- <code>completed_orders</code> — number of distinct completed orders
- <code>units_sold</code> — total quantity sold
- <code>revenue</code> — total <code>quantity × unit_price</code>, rounded to 2 decimals

Sort by <code>revenue</code> descending. The starter forgets to exclude non-completed orders and uses <code>COUNT(*)</code> for completed orders.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT o.channel,\n  COUNT(*) AS completed_orders,\n  SUM(oi.quantity) AS units_sold,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nGROUP BY o.channel\nORDER BY revenue DESC;",
        solution:
          "SELECT o.channel,\n  COUNT(DISTINCT o.order_id) AS completed_orders,\n  SUM(oi.quantity) AS units_sold,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'completed'\nGROUP BY o.channel\nORDER BY revenue DESC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add WHERE o.status = 'completed' after the JOIN and before GROUP BY.",
          "Switch COUNT(*) to COUNT(DISTINCT o.order_id): after the join, rows are line items, not orders.",
        ],
        explanation:
          "Completed revenue totals $554 for email, $542 for organic, $340 for paid_search, and $292 for social. The starter inflated these numbers by including cancelled, refunded, and pending orders—and counted line items as orders.",
      },
    ),
    sqlStep(
      "s2",
      "Top five customers by completed revenue",
      `
Join <code>customers</code>, <code>orders</code>, and <code>order_items</code> to return the **five customers** with the highest completed-order revenue.

Columns:

- <code>customer</code> — first name, space, last name
- <code>completed_orders</code> — distinct completed orders
- <code>revenue</code> — total completed revenue, rounded to 2 decimals

Include only completed orders. Sort by <code>revenue</code> descending, then <code>customer</code> A–Z, and return the top 5. The starter counts all orders and leaves out the tie-break sort.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT c.first_name || ' ' || c.last_name AS customer,\n  COUNT(*) AS completed_orders,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nGROUP BY c.customer_id, c.first_name, c.last_name\nORDER BY revenue DESC\nLIMIT 5;",
        solution:
          "SELECT c.first_name || ' ' || c.last_name AS customer,\n  COUNT(DISTINCT o.order_id) AS completed_orders,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'completed'\nGROUP BY c.customer_id, c.first_name, c.last_name\nORDER BY revenue DESC, customer ASC\nLIMIT 5;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add WHERE o.status = 'completed' before GROUP BY.",
          "Use COUNT(DISTINCT o.order_id) and sort by revenue DESC, customer ASC.",
        ],
        explanation:
          "The top five are Liam Chen ($340.00, 3 orders), Harper Davis ($288.00, 2), Ava Thompson ($264.00, 2), Noah Williams ($248.00, 2), and Priya Nair ($242.00, 2). Always add a deterministic tie-breaker when limiting results.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "You join <code>orders</code> (18 rows) to <code>order_items</code> (36 rows) and also directly to <code>marketing_spend</code> (12 rows, one per channel/month). What is the main danger?",
      [
        "The query will fail because three tables cannot be joined",
        "Each order line will pair with every matching spend row, inflating SUM(spend) and SUM(revenue)",
        "LEFT JOIN must be used for every table",
        "SQLite automatically ignores the third table",
      ],
      1,
      "Correct. Joining two one-to-many tables at once multiplies rows. Aggregate each table to the required grain first (for example, in CTEs), then join the summaries.",
      "If one order has 3 line items and its channel has 3 monthly spend rows, how many joined rows does that order produce?",
    ),
  ],
};

const lesson44: Lesson = {
  id: "u4-l4",
  unitId: "unit-4",
  slug: "union-subqueries-ctes",
  number: "4.4",
  title: "UNION, Subqueries & CTE Basics",
  summary: "Stack result sets, nest questions inside questions, and organize multi-step queries.",
  minutes: 24,
  objectives: [
    "Combine result sets with UNION and UNION ALL",
    "Use subqueries in FROM, WHERE, and scalar positions",
    "Write a common table expression with WITH",
  ],
  steps: [
    readStep(
      "r1",
      "Subqueries and common table expressions",
      `
A **subquery** is a query inside another query. Three common places it appears:

- **In FROM** as a derived table: <code>FROM (SELECT ... ) AS summary</code>.
- **In WHERE** for membership or comparison: <code>WHERE customer_id IN (SELECT customer_id FROM orders)</code>.
- **As a scalar value**: <code>WHERE price > (SELECT AVG(price) FROM products)</code>.

A **common table expression (CTE)** gives a subquery a name at the top of the statement with <code>WITH</code>:

<code>WITH order_totals AS (SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id) SELECT * FROM order_totals WHERE total > 100;</code>

CTEs make multi-step logic easier to read and debug: each step has a name, and later steps can refer to earlier CTEs. They are especially helpful for "compute a metric per group, then filter or compare those groups" questions.
`,
      {
        example: {
          title: "Filter after aggregating with a CTE",
          sql: "WITH category_stats AS (\n  SELECT category, AVG(unit_price) AS avg_price\n  FROM products\n  GROUP BY category\n)\nSELECT category, ROUND(avg_price, 2) AS avg_price\nFROM category_stats\nWHERE avg_price > 35\nORDER BY avg_price DESC;",
        },
      },
    ),
    readStep(
      "r2",
      "Set operators: UNION, UNION ALL, INTERSECT, EXCEPT",
      `
Set operators stack the results of two queries vertically. Both queries must have the same number of columns with compatible types.

| Operator | Keeps |
|---|---|
| <code>UNION</code> | All rows from both queries, removing exact duplicates |
| <code>UNION ALL</code> | All rows from both queries, keeping duplicates and running faster |
| <code>INTERSECT</code> | Only rows that appear in both results |
| <code>EXCEPT</code> | Rows in the first result that do not appear in the second |

A single <code>ORDER BY</code> at the very end sorts the combined result. Column names come from the first query. If you know duplicates cannot exist—or you want to preserve them—prefer <code>UNION ALL</code>, because <code>UNION</code> has to do extra duplicate-removal work.
`,
      {
        example: {
          title: "A deduplicated list of locations",
          sql: "SELECT city AS location FROM customers\nUNION\nSELECT state AS location FROM customers\nORDER BY location;",
        },
      },
    ),
    sqlStep(
      "s1",
      "Every channel in one list",
      `
Channels appear in both <code>orders</code> and <code>marketing_spend</code>. Return a single deduplicated column <code>channel</code> containing every channel that appears in either table, sorted A–Z.

The starter uses <code>UNION ALL</code>, which keeps every duplicate occurrence.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT channel FROM orders\nUNION ALL\nSELECT channel FROM marketing_spend\nORDER BY channel;",
        solution:
          "SELECT channel FROM orders\nUNION\nSELECT channel FROM marketing_spend\nORDER BY channel;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "UNION ALL keeps duplicates. Remove the word ALL to let UNION deduplicate the combined rows.",
          "Keep a single ORDER BY channel at the very end.",
        ],
        explanation:
          "The result has four rows: email, organic, paid_search, and social. UNION removes duplicates across both queries; UNION ALL returned one row per order plus one row per spend record.",
      },
    ),
    sqlStep(
      "s2",
      "High-value completed orders with a CTE",
      `
Using a CTE named <code>order_totals</code>, compute the total value of every **completed** order:

- Join <code>orders</code> and <code>order_items</code>.
- For each completed order, calculate <code>SUM(quantity × unit_price)</code> as <code>order_total</code>.

Then return completed orders whose <code>order_total</code> is **at least 130.00**, with columns <code>order_id</code> and <code>order_total</code> (rounded to 2 decimals). Sort by <code>order_total</code> descending, then <code>order_id</code> ascending.

The starter repeats a single query with a looser threshold of 100.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT o.order_id,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS order_total\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'completed'\nGROUP BY o.order_id\nHAVING SUM(oi.quantity * oi.unit_price) > 100\nORDER BY order_total DESC, o.order_id ASC;",
        solution:
          "WITH order_totals AS (\n  SELECT o.order_id, SUM(oi.quantity * oi.unit_price) AS order_total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'completed'\n  GROUP BY o.order_id\n)\nSELECT order_id, ROUND(order_total, 2) AS order_total\nFROM order_totals\nWHERE order_total >= 130\nORDER BY order_total DESC, order_id ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Define WITH order_totals AS ( ... ) first. Inside it, select order_id and SUM(quantity * unit_price) AS order_total for completed orders, grouped by order_id.",
          "In the outer query use FROM order_totals, filter WHERE order_total >= 130, round it, and sort by order_total DESC, order_id ASC.",
        ],
        explanation:
          "Five orders reach $130: 1011 ($146), 1017 ($142), 1016 ($138), 1006 ($136), and 1004 ($134). The CTE separates calculating each order's total from filtering those totals, which makes the query easier to read and reuse.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "Which set operator returns all rows from both queries **without removing duplicates**?",
      ["UNION", "UNION ALL", "INTERSECT", "EXCEPT"],
      1,
      "Correct. UNION ALL keeps every row, including duplicates. UNION removes duplicate rows and requires extra work to do so.",
      "Which operator skips the duplicate-removal step?",
    ),
  ],
};

export const unit4Lessons: Lesson[] = [lesson41, lesson42, lesson43, lesson44];

export const unit4Project: Project = {
  id: "p4",
  unitId: "unit-4",
  slug: "harbor-goods-fulfillment-audit",
  title: "Harbor Goods Fulfillment Audit",
  summary: "Audit completed orders, customer value, and product profitability across four tables.",
  overview: `
Harbor Goods is preparing for a planning meeting and needs a trustworthy view of **completed** revenue. Your job is to connect the company's normalized tables—<code>customers</code>, <code>orders</code>, <code>order_items</code>, and <code>products</code>—without falling for the classic join traps.

### What counts as revenue?

Only orders with <code>status = 'completed'</code> count as revenue. Cancelled, refunded, and pending orders must be excluded. Revenue for a line item is <code>quantity * unit_price</code>.

### Tables

- <code>orders</code> — one row per order, including status and channel
- <code>order_items</code> — one row per product line within an order
- <code>products</code> — catalog with category, price, and unit cost
- <code>customers</code> — one row per customer, including customers with no completed orders
`,
  minutes: 45,
  difficulty: "Guided",
  skills: ["INNER JOIN", "LEFT JOIN", "multi-table joins", "aggregation", "profitability"],
  tasks: [
    sqlStep(
      "t1",
      "May order receipts",
      `
Build the line-item receipt for every **completed order placed in May 2025** (<code>order_date &gt;= '2025-05-01'</code> and <code>order_date &lt; '2025-06-01'</code>).

Return:

- <code>order_id</code>
- <code>customer</code> — first name, space, last name
- <code>product_name</code>
- <code>quantity</code>
- <code>line_total</code> — <code>quantity × unit_price</code>, rounded to 2 decimals

Sort by <code>order_id</code> ascending, then <code>product_name</code> ascending. The starter uses the wrong date range and forgets the completed filter.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT o.order_id,\n  c.first_name || ' ' || c.last_name AS customer,\n  p.product_name,\n  oi.quantity,\n  ROUND(oi.quantity * oi.unit_price, 2) AS line_total\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.order_date >= '2025-04-01'\n  AND o.order_date < '2025-05-01'\nORDER BY o.order_id ASC, p.product_name ASC;",
        solution:
          "SELECT o.order_id,\n  c.first_name || ' ' || c.last_name AS customer,\n  p.product_name,\n  oi.quantity,\n  ROUND(oi.quantity * oi.unit_price, 2) AS line_total\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'completed'\n  AND o.order_date >= '2025-05-01'\n  AND o.order_date < '2025-06-01'\nORDER BY o.order_id ASC, p.product_name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter's date range selects April, not May. Change both date boundaries.",
          "Add o.status = 'completed' and use order_date >= '2025-05-01' AND order_date < '2025-06-01'.",
        ],
        explanation:
          "Six completed May orders produce 15 receipt lines. Using >= the first day of May and < the first day of June includes every May date without hard-coding the last day.",
      },
    ),
    sqlStep(
      "t2",
      "Revenue by product category",
      `
Return completed revenue for each product <code>category</code>:

- <code>category</code>
- <code>units_sold</code> — total quantity sold on completed orders
- <code>revenue</code> — total <code>quantity × unit_price</code> on completed orders, rounded to 2 decimals

Sort by <code>revenue</code> descending, then <code>category</code> A–Z. The starter forgets to filter on completed status.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT p.category,\n  SUM(oi.quantity) AS units_sold,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nGROUP BY p.category\nORDER BY revenue DESC, p.category ASC;",
        solution:
          "SELECT p.category,\n  SUM(oi.quantity) AS units_sold,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'completed'\nGROUP BY p.category\nORDER BY revenue DESC, p.category ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add WHERE o.status = 'completed' before GROUP BY p.category.",
          "Your joins and aggregate expressions are otherwise correct.",
        ],
        explanation:
          "Home leads completed revenue, followed by Kitchen and Accessories, with Stationery last. Without the status filter, cancelled, refunded, and pending items would inflate the category totals.",
      },
    ),
    sqlStep(
      "t3",
      "Customers without completed orders",
      `
The success team wants to follow up with customers who have **zero completed orders**—even if they have a cancelled, refunded, or pending order, or no orders at all.

Return <code>customer</code> (first name, space, last name) and <code>completed_orders</code> (always 0 for rows in this result). Sort by <code>customer</code> A–Z.

The starter lists every customer with all their order counts; you need to turn it into an anti-join on completed orders.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT c.first_name || ' ' || c.last_name AS customer,\n  COUNT(o.order_id) AS completed_orders\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id, c.first_name, c.last_name\nORDER BY customer;",
        solution:
          "SELECT c.first_name || ' ' || c.last_name AS customer,\n  COUNT(o.order_id) AS completed_orders\nFROM customers c\nLEFT JOIN orders o\n  ON o.customer_id = c.customer_id\n AND o.status = 'completed'\nGROUP BY c.customer_id, c.first_name, c.last_name\nHAVING COUNT(o.order_id) = 0\nORDER BY customer;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Move the status condition into the ON clause: LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'completed'.",
          "Then keep only zero-count groups with HAVING COUNT(o.order_id) = 0.",
        ],
        explanation:
          "Three customers have no completed orders: Kenji Sato (pending order only), Lucas Martin (refunded order only), and Olivia Grant (no orders). Filtering completed in the ON clause preserves all customers; HAVING then keeps only those with zero completed orders.",
      },
    ),
    sqlStep(
      "t4",
      "Top three customers by completed value",
      `
Return the **three customers** with the highest completed-order revenue:

- <code>customer</code> — first name, space, last name
- <code>completed_orders</code> — number of distinct completed orders
- <code>revenue</code> — total completed revenue, rounded to 2 decimals

Sort by <code>revenue</code> descending, then <code>customer</code> A–Z, and return only 3 rows. The starter groups by order status and counts line items as orders.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT c.first_name || ' ' || c.last_name AS customer,\n  COUNT(*) AS completed_orders,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nGROUP BY o.status, c.first_name, c.last_name\nORDER BY revenue DESC\nLIMIT 3;",
        solution:
          "SELECT c.first_name || ' ' || c.last_name AS customer,\n  COUNT(DISTINCT o.order_id) AS completed_orders,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'completed'\nGROUP BY c.customer_id, c.first_name, c.last_name\nORDER BY revenue DESC, customer ASC\nLIMIT 3;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Group by the customer, not by status, and filter WHERE o.status = 'completed' instead.",
          "Use COUNT(DISTINCT o.order_id) to count orders rather than line items, then order by revenue DESC, customer ASC.",
        ],
        explanation:
          "The top three are Liam Chen ($340.00 across 3 orders), Harper Davis ($288.00 across 2), and Ava Thompson ($264.00 across 2). Grouping by status splits a customer into multiple rows; grouping by customer gives one accurate row per person.",
      },
    ),
    sqlStep(
      "t5",
      "Gross profit by category",
      `
Completed revenue is not the whole story. Gross profit subtracts what each item costs the company:

<code>gross_profit = SUM(quantity × (unit_price − unit_cost))</code>

For each <code>category</code> on **completed orders**, return:

- <code>category</code>
- <code>units_sold</code>
- <code>revenue</code> — rounded to 2 decimals
- <code>gross_profit</code> — rounded to 2 decimals

Sort by <code>gross_profit</code> descending, then <code>category</code> A–Z. The starter multiplies line revenue by cost incorrectly and includes every order status.
`,
      {
        setup: SHOP_SETUP,
        starter:
          "SELECT p.category,\n  SUM(oi.quantity) AS units_sold,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue,\n  ROUND(SUM(oi.quantity * oi.unit_price - p.unit_cost), 2) AS gross_profit\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nGROUP BY p.category\nORDER BY gross_profit DESC, p.category ASC;",
        solution:
          "SELECT p.category,\n  SUM(oi.quantity) AS units_sold,\n  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue,\n  ROUND(SUM(oi.quantity * (oi.unit_price - p.unit_cost)), 2) AS gross_profit\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'completed'\nGROUP BY p.category\nORDER BY gross_profit DESC, p.category ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Subtract unit_cost from unit_price before multiplying by quantity: SUM(oi.quantity * (oi.unit_price - p.unit_cost)).",
          "Add WHERE o.status = 'completed' before GROUP BY.",
        ],
        explanation:
          "Gross profit is calculated per line as quantity times the per-unit margin, then summed. The corrected query filters to completed orders and produces the same category ordering as revenue in this dataset, but the profit figures—and margins—tell a more complete story.",
      },
    ),
  ],
};

export const unit4Quiz: Quiz = {
  id: "q4",
  unitId: "unit-4",
  slug: "unit-4-joins",
  title: "Unit 4 Quiz: Joining Tables",
  description: "Test your join logic, NULL handling, fan-out awareness, and set operators.",
  minutes: 8,
  passPercent: 70,
  questions: [
    {
      id: "q4-1",
      prompt: "Which join returns only rows that have a match in both tables?",
      options: ["LEFT JOIN", "INNER JOIN", "FULL JOIN", "CROSS JOIN"],
      correctIndex: 1,
      explanation:
        "INNER JOIN (written simply as JOIN) keeps only rows where the ON condition matches rows from both tables.",
    },
    {
      id: "q4-2",
      prompt:
        "You run <code>customers c LEFT JOIN orders o ON o.customer_id = c.customer_id</code>. A customer has no orders. What does <code>COUNT(*)</code> return for that customer, and what does <code>COUNT(o.order_id)</code> return?",
      options: ["0 and 0", "1 and 0", "0 and 1", "1 and 1"],
      correctIndex: 1,
      explanation:
        "The LEFT JOIN produces one row for the unmatched customer, so COUNT(*) counts that row (1). COUNT(o.order_id) ignores the NULL order ID and returns 0.",
    },
    {
      id: "q4-3",
      prompt:
        "To list every customer with their number of completed orders (including zero), where should <code>o.status = 'completed'</code> go?",
      options: [
        "In the WHERE clause after the LEFT JOIN",
        "In the ON clause of the LEFT JOIN",
        "In the SELECT list",
        "After the GROUP BY clause, as a WHERE condition",
      ],
      correctIndex: 1,
      explanation:
        "A right-table filter in ON restricts which orders can match while preserving unmatched customers. In WHERE, NULL statuses fail the condition and unmatched customers are dropped.",
    },
    {
      id: "q4-4",
      prompt: "Which pattern finds products that have never been ordered?",
      options: [
        "products INNER JOIN order_items ... WHERE order_items.order_item_id IS NULL",
        "products LEFT JOIN order_items ... WHERE order_items.order_item_id IS NULL",
        "products LEFT JOIN order_items ... WHERE order_items.quantity > 0",
        "products CROSS JOIN order_items ... WHERE order_items.order_item_id > 0",
      ],
      correctIndex: 1,
      explanation:
        "The LEFT JOIN preserves products with no matching order_items as NULL-extended rows; the IS NULL check isolates them. An INNER JOIN has no unmatched rows.",
    },
    {
      id: "q4-5",
      prompt:
        "You join <code>orders</code> to <code>order_items</code> and also directly to <code>marketing_spend</code> (one row per channel/month). What happens to <code>SUM(marketing_spend.spend)</code>?",
      options: [
        "It stays correct because SUM ignores duplicates",
        "It is inflated because each spend row is repeated once per matching order line",
        "It becomes NULL",
        "SQLite raises an error when summing across three tables",
      ],
      correctIndex: 1,
      explanation:
        "Joining two one-to-many tables multiplies rows. Each spend row pairs with every matching order item, so SUM(spend) counts it multiple times. Aggregate separately first, then join the summaries.",
    },
    {
      id: "q4-6",
      prompt: "What is the difference between <code>UNION</code> and <code>UNION ALL</code>?",
      options: [
        "UNION keeps duplicates; UNION ALL removes them",
        "UNION removes duplicate rows; UNION ALL keeps all rows",
        "UNION works only on numbers; UNION ALL works on text",
        "They are identical in every database",
      ],
      correctIndex: 1,
      explanation:
        "UNION returns distinct rows across both queries. UNION ALL returns every row, including duplicates, and avoids the cost of duplicate elimination.",
    },
    {
      id: "q4-7",
      prompt: "Which query correctly defines and uses a CTE named <code>totals</code>?",
      options: [
        "SELECT * FROM totals WITH totals AS (SELECT order_id, SUM(quantity) FROM order_items GROUP BY order_id);",
        "WITH totals AS (SELECT order_id, SUM(quantity) AS qty FROM order_items GROUP BY order_id) SELECT * FROM totals;",
        "WITH totals (SELECT order_id FROM order_items) AS SELECT * FROM totals;",
        "CREATE CTE totals AS (SELECT * FROM order_items) SELECT * FROM totals;",
      ],
      correctIndex: 1,
      explanation:
        "A CTE starts with WITH name AS (query), followed by the main SELECT that can reference the named result.",
    },
  ],
};
