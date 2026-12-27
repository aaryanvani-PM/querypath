import { describe, expect, it } from "vitest";
import { parseQuery } from "../lib/sql/query-plan";
import { analyzeQueryInsights, computeJoinFanOut } from "../lib/sql/query-insights";

describe("analyzeQueryInsights", () => {
  it("extracts regular and recursive CTEs without confusing nested subqueries", () => {
    const parsed = parseQuery(`
      WITH RECURSIVE spine AS (
        SELECT '2025-01' AS month
      ),
      totals AS (
        SELECT month, 100 AS rev FROM spine
      )
      SELECT * FROM totals;
    `);
    const insights = analyzeQueryInsights(parsed);
    expect(insights.ctes).toEqual([
      { name: "spine", recursive: true },
      { name: "totals", recursive: false },
    ]);
    expect(insights.warnings.some((w) => w.id === "select-star")).toBe(true);
  });

  it("extracts window functions with PARTITION BY, ORDER BY, and frame clauses", () => {
    const parsed = parseQuery(`
      SELECT
        order_date,
        SUM(amount) OVER (ORDER BY order_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS rolling,
        LAST_VALUE(amount) OVER (PARTITION BY customer_id ORDER BY order_date) AS risky_last
      FROM orders;
    `);
    const insights = analyzeQueryInsights(parsed);
    expect(insights.windows).toEqual([
      { fn: "SUM", hasPartitionBy: false, hasOrderBy: true, hasFrame: true },
      { fn: "LAST_VALUE", hasPartitionBy: true, hasOrderBy: true, hasFrame: false },
    ]);
    expect(insights.warnings.some((w) => w.id === "last-value-frame")).toBe(true);
  });

  it("flags NOT IN + NULL trap, unparenthesized OR/AND, and LEFT JOIN + WHERE", () => {
    const notIn = analyzeQueryInsights(
      parseQuery("SELECT title FROM books WHERE book_id NOT IN (SELECT book_id FROM loans);"),
    );
    expect(notIn.warnings.some((w) => w.id === "not-in-null")).toBe(true);

    const orAnd = analyzeQueryInsights(
      parseQuery("SELECT name FROM cafes WHERE has_wifi = 1 OR rating >= 4.5 AND seats > 20;"),
    );
    expect(orAnd.warnings.some((w) => w.id === "or-and-precedence")).toBe(true);

    const leftWhere = analyzeQueryInsights(
      parseQuery(
        "SELECT c.name, SUM(o.total) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.status = 'completed' GROUP BY c.name;",
      ),
    );
    expect(leftWhere.warnings.some((w) => w.id === "left-join-where")).toBe(true);
    expect(leftWhere.warnings.some((w) => w.id === "join-agg-check")).toBe(true);
  });

  it("distinguishes UNION ALL from UNION / EXCEPT / INTERSECT", () => {
    expect(
      analyzeQueryInsights(parseQuery("SELECT id FROM a UNION ALL SELECT id FROM b;")).setOperator,
    ).toBe("UNION ALL");
    expect(
      analyzeQueryInsights(parseQuery("SELECT id FROM a EXCEPT SELECT id FROM b;")).setOperator,
    ).toBe("EXCEPT");
  });

  it("detects join fan-out ratios cleanly", () => {
    expect(computeJoinFanOut(18, 42)).toEqual({ ratio: 42 / 18, fromCount: 18, joinCount: 42 });
    expect(computeJoinFanOut(18, 18)).toBeNull();
    expect(computeJoinFanOut(18, 10)).toBeNull();
    expect(computeJoinFanOut(0, 10)).toBeNull();
  });
});
