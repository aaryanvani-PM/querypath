import { describe, expect, it } from "vitest";
import { analyzeClauses, stripSqlNoise } from "../lib/sql/clauses";

const CLAUSE_ORDER = [
  "from",
  "join",
  "where",
  "group",
  "having",
  "select",
  "order",
  "limit",
  "setops",
];

function presentKeys(sql: string): string[] {
  return analyzeClauses(sql)
    .filter((clause) => clause.present)
    .map((clause) => clause.key);
}

describe("analyzeClauses", () => {
  it("lists clauses in logical evaluation order, not written order", () => {
    const clauses = analyzeClauses("SELECT 1 FROM t WHERE x = 1");
    expect(clauses.map((clause) => clause.key)).toEqual(CLAUSE_ORDER);
    // SELECT is written first but evaluated after WHERE.
    const from = clauses.findIndex((clause) => clause.key === "from");
    const where = clauses.findIndex((clause) => clause.key === "where");
    const select = clauses.findIndex((clause) => clause.key === "select");
    expect(from).toBeLessThan(where);
    expect(where).toBeLessThan(select);
  });

  it("flags only the clauses a query actually contains", () => {
    expect(
      presentKeys("SELECT title FROM books WHERE price > 10 ORDER BY title LIMIT 5"),
    ).toEqual(["from", "where", "select", "order", "limit"]);
    expect(presentKeys("SELECT * FROM books")).toEqual(["from", "select"]);
  });

  it("detects joins, grouping, having, and set operations", () => {
    const sql = `
      SELECT a.name, COUNT(*) AS n
      FROM authors a
      LEFT OUTER JOIN books b ON b.author_id = a.author_id
      WHERE b.price > 10
      GROUP BY a.name
      HAVING COUNT(*) > 1
      UNION
      SELECT name, 0 FROM featured
      ORDER BY n DESC
      LIMIT 10;
    `;
    expect(presentKeys(sql)).toEqual(CLAUSE_ORDER);
  });

  it("ignores keywords inside strings, quoted identifiers, and comments", () => {
    const sql = `
      SELECT 'FROM books WHERE' AS "order by",
             "select" AS label -- JOIN groups here
      FROM catalog /* GROUP BY HAVING LIMIT */
      WHERE note <> 'UNION VALUES'
    `;
    expect(presentKeys(sql)).toEqual(["from", "where", "select"]);
    expect(stripSqlNoise(sql)).not.toMatch(/JOIN|GROUP BY|HAVING|LIMIT|UNION/);
  });

  it("handles escaped quotes inside string literals", () => {
    const sql = "SELECT 'it''s FROM here' AS note FROM books";
    expect(presentKeys(sql)).toEqual(["from", "select"]);
  });

  it("returns every clause marked absent for an empty query", () => {
    const clauses = analyzeClauses("   ");
    expect(clauses.map((clause) => clause.key)).toEqual(CLAUSE_ORDER);
    expect(clauses.every((clause) => !clause.present)).toBe(true);
  });
});
