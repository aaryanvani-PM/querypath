import { beforeAll, describe, expect, it } from "vitest";
import type { SqlJsStatic } from "sql.js";
import { getNodeSql } from "../lib/sql/node";
import {
  buildInspectionPlan,
  extractFirstTableRef,
  formatStageBadge,
  inspectQuery,
} from "../lib/sql/inspect";
import type { SqlValue } from "../lib/sql/types";

let SQL: SqlJsStatic;

beforeAll(async () => {
  SQL = await getNodeSql();
});

const SETUP = `
CREATE TABLE authors (
  author_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE books (
  book_id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  genre TEXT,
  price REAL,
  author_id INTEGER
);
INSERT INTO authors (author_id, name) VALUES (1, 'Ada'), (2, 'Bo'), (3, 'Cy');
INSERT INTO books (book_id, title, genre, price, author_id) VALUES
  (1, 'One', 'Fiction', 10, 1),
  (2, 'Two', 'Fiction', 20, 1),
  (3, 'Three', 'Sci-Fi', 30, 2),
  (4, 'Four', 'Sci-Fi', NULL, NULL),
  (5, 'Five', 'Poetry', 5, 3);
`;

function makeExec(setupSql = SETUP) {
  return async (sql: string) => {
    const db = new SQL.Database();
    try {
      db.run(setupSql);
      const result = db.exec(sql);
      return { rows: (result[0]?.values ?? []) as SqlValue[][] };
    } finally {
      db.close();
    }
  };
}

function countsByKey(
  stages: { key: string; count: number | null; unit: string | null }[],
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const stage of stages) {
    out[stage.key] = `${stage.count ?? "null"} ${stage.unit ?? ""}`.trim();
  }
  return out;
}

describe("extractFirstTableRef", () => {
  it("reads plain, qualified, and quoted table references", () => {
    expect(extractFirstTableRef("books b")).toBe("books");
    expect(extractFirstTableRef("main.books AS b")).toBe("main.books");
    expect(extractFirstTableRef('"my books" b')).toBe('"my books"');
    expect(extractFirstTableRef("(SELECT * FROM books) b")).toBeNull();
    expect(extractFirstTableRef("")).toBeNull();
  });
});

describe("inspectQuery", () => {
  it("counts rows through the full pipeline in evaluation order", async () => {
    const sql = `SELECT genre, COUNT(*) AS n
      FROM books
      WHERE price > 5
      GROUP BY genre
      HAVING COUNT(*) >= 1
      ORDER BY n DESC
      LIMIT 1;`;
    const inspection = await inspectQuery(sql, makeExec());
    expect(inspection.supported).toBe(true);
    expect(inspection.stages.map((stage) => stage.key)).toEqual([
      "from",
      "where",
      "group",
      "having",
      "select",
      "order",
      "limit",
    ]);
    expect(countsByKey(inspection.stages)).toEqual({
      from: "5 rows",
      where: "3 rows",
      group: "2 groups",
      having: "2 groups",
      select: "2 rows",
      order: "2 rows",
      limit: "1 rows",
    });
    expect(inspection.finalRowCount).toBe(1);
  });

  it("counts DISTINCT rows separately from rows before projection", async () => {
    const inspection = await inspectQuery(
      "SELECT DISTINCT genre FROM books ORDER BY genre;",
      makeExec(),
    );
    expect(countsByKey(inspection.stages)).toEqual({
      from: "5 rows",
      select: "3 rows",
      order: "3 rows",
    });
    expect(inspection.finalRowCount).toBe(3);
  });

  it("counts joins before and after matching rows", async () => {
    const left = await inspectQuery(
      `SELECT b.title, a.name
       FROM books b
       LEFT JOIN authors a ON a.author_id = b.author_id
       WHERE b.price IS NOT NULL;`,
      makeExec(),
    );
    expect(countsByKey(left.stages)).toEqual({
      from: "5 rows",
      join: "5 rows",
      where: "4 rows",
      select: "4 rows",
    });

    const inner = await inspectQuery(
      `SELECT b.title, a.name
       FROM books b
       INNER JOIN authors a ON a.author_id = b.author_id;`,
      makeExec(),
    );
    expect(countsByKey(inner.stages)).toEqual({
      from: "5 rows",
      join: "4 rows",
      select: "4 rows",
    });
    expect(inner.stages.find((stage) => stage.key === "join")?.query).toContain("SELECT 1");
  });

  it("handles aggregates without GROUP BY and SELECT without FROM", async () => {
    const aggregate = await inspectQuery(
      "SELECT COUNT(*) AS total, AVG(price) AS avg_price FROM books;",
      makeExec(),
    );
    expect(countsByKey(aggregate.stages)).toEqual({ from: "5 rows", select: "1 rows" });
    expect(aggregate.finalRowCount).toBe(1);

    const literal = await inspectQuery("SELECT 1 AS ready;", makeExec());
    expect(literal.supported).toBe(true);
    expect(countsByKey(literal.stages)).toEqual({ select: "1 rows" });
  });

  it("handles LIMIT with OFFSET and reports the final limited count", async () => {
    const inspection = await inspectQuery(
      "SELECT title FROM books ORDER BY title LIMIT 2 OFFSET 1;",
      makeExec(),
    );
    expect(countsByKey(inspection.stages)).toEqual({
      from: "5 rows",
      select: "5 rows",
      order: "5 rows",
      limit: "2 rows",
    });
    expect(inspection.finalRowCount).toBe(2);
  });

  it("supports simple WITH queries by carrying the CTE prefix into counts", async () => {
    const sql = `WITH expensive AS (SELECT * FROM books WHERE price > 10)
      SELECT genre, COUNT(*) AS n
      FROM expensive
      GROUP BY genre
      ORDER BY n DESC
      LIMIT 5;`;
    const inspection = await inspectQuery(sql, makeExec());
    expect(inspection.supported).toBe(true);
    expect(countsByKey(inspection.stages)).toEqual({
      from: "2 rows",
      group: "2 groups",
      select: "2 rows",
      order: "2 rows",
      limit: "2 rows",
    });
    expect(inspection.stages.find((stage) => stage.key === "from")?.query).toContain("WITH expensive");
  });

  it("degrades a stage whose count query fails without losing the rest", async () => {
    const sql = "SELECT price * 2 AS doubled FROM books WHERE doubled > 20;";
    const inspection = await inspectQuery(sql, makeExec());
    expect(inspection.supported).toBe(true);
    const byKey = Object.fromEntries(inspection.stages.map((stage) => [stage.key, stage]));
    expect(byKey.where.count).toBeNull();
    expect(byKey.select.count).toBe(2);
    expect(inspection.finalRowCount).toBe(2);
  });

  it("counts zero rows correctly", async () => {
    const inspection = await inspectQuery(
      "SELECT title FROM books WHERE price > 100;",
      makeExec(),
    );
    expect(countsByKey(inspection.stages)).toEqual({
      from: "5 rows",
      where: "0 rows",
      select: "0 rows",
    });
    expect(inspection.finalRowCount).toBe(0);
  });

  it("reports unsupported statement shapes without running counts", async () => {
    let calls = 0;
    const exec = async (sql: string) => {
      calls += 1;
      return makeExec()(sql);
    };
    const union = await inspectQuery("SELECT genre FROM books UNION SELECT name FROM authors;", exec);
    expect(union.supported).toBe(false);
    expect(union.stages).toEqual([]);
    expect(union.reason).toContain("UNION");

    const dml = await inspectQuery("UPDATE books SET price = 1;", exec);
    expect(dml.supported).toBe(false);
    expect(dml.reason).toContain("changes data");

    const script = await inspectQuery("SELECT 1; SELECT 2;", exec);
    expect(script.supported).toBe(false);
    expect(script.reason).toContain("one SELECT statement");
    expect(calls).toBe(0);
  });

  it("builds plan queries without touching the database", () => {
    const plan = buildInspectionPlan("SELECT * FROM books WHERE price > 10 LIMIT 2;");
    expect(plan.map((step) => step.key)).toEqual(["from", "where", "select", "limit"]);
    expect(plan[1].query).toContain("WHERE price > 10");
    expect(buildInspectionPlan("DELETE FROM books")).toEqual([]);
  });

  it("formats stage badges", () => {
    expect(formatStageBadge({ count: 2, unit: "groups" })).toBe("2 groups");
    expect(formatStageBadge({ count: 1, unit: "groups" })).toBe("1 group");
    expect(formatStageBadge({ count: 0, unit: "rows" })).toBe("0 rows");
    expect(formatStageBadge({ count: null, unit: "rows" })).toBeNull();
  });
});
