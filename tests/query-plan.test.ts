import { describe, expect, it } from "vitest";
import {
  addLimit,
  getStageGroups,
  maskSqlNoise,
  parseQuery,
  removeClause,
  removeDistinct,
  replaceSqlIdentifier,
  summarizeQuery,
} from "../lib/sql/query-plan";
import { buildExperiments } from "../lib/sql/experiments";
import { quoteSqlLiteral } from "../lib/sql/quote";

describe("maskSqlNoise", () => {
  it("preserves length and offsets while hiding strings, identifiers, and comments", () => {
    const sql = `SELECT 'FROM books' AS "where", "order by" -- JOIN here
      FROM catalog /* GROUP BY x */ WHERE note = 'it''s ok';`;
    const masked = maskSqlNoise(sql);
    expect(masked.length).toBe(sql.length);
    expect(masked).not.toMatch(/books|where|order by|JOIN here|GROUP BY x|it''s ok/);
    expect(masked).toContain("SELECT");
    expect(masked).toContain("FROM catalog");
    expect(masked).toContain("WHERE note =");
  });
});

describe("parseQuery", () => {
  it("segments a simple SELECT with exact offsets and bodies", () => {
    const sql = "SELECT title, price\nFROM books\nWHERE price > 10\nORDER BY price DESC\nLIMIT 5;";
    const parsed = parseQuery(sql);
    expect(parsed.kind).toBe("select");
    expect(parsed.statementCount).toBe(1);
    expect(parsed.canInspect).toBe(true);
    expect(parsed.isReadOnlySelect).toBe(true);
    expect(parsed.segments.map((segment) => segment.key)).toEqual([
      "select",
      "from",
      "where",
      "order",
      "limit",
    ]);
    const byKey = Object.fromEntries(parsed.segments.map((segment) => [segment.key, segment]));
    expect(byKey.select.body).toBe("title, price");
    expect(byKey.from.body).toBe("books");
    expect(byKey.where.body).toBe("price > 10");
    expect(byKey.order.body).toBe("price DESC");
    expect(byKey.limit.body).toBe("5");
    for (const segment of parsed.segments) {
      expect(sql.slice(segment.start, segment.end)).toBe(segment.text);
    }
    expect(parsed.contentEnd).toBe(sql.length - 1);
    expect(parsed.semicolonPos).toBe(sql.length - 1);
  });

  it("groups present clauses in evaluation order", () => {
    const sql =
      "SELECT genre, COUNT(*) AS n FROM books WHERE price > 10 GROUP BY genre HAVING COUNT(*) > 1 ORDER BY n DESC LIMIT 3";
    const groups = getStageGroups(parseQuery(sql));
    expect(groups.map((group) => group.key)).toEqual([
      "from",
      "where",
      "group",
      "having",
      "select",
      "order",
      "limit",
    ]);
    expect(groups.find((group) => group.key === "group")?.body).toBe("genre");
    expect(groups.find((group) => group.key === "select")?.body).toBe("genre, COUNT(*) AS n");
  });

  it("ignores keywords inside strings, quoted identifiers, comments, and subqueries", () => {
    const sql = `SELECT 'FROM x' AS "where",
      (SELECT MAX(price) FROM books) AS top -- JOIN books
    FROM catalog /* WHERE x = 1 */
    WHERE note <> 'LIMIT 3'
    ORDER BY top`;
    const parsed = parseQuery(sql);
    expect(parsed.segments.map((segment) => segment.key)).toEqual([
      "select",
      "from",
      "where",
      "order",
    ]);
    expect(parsed.segments.find((segment) => segment.key === "where")?.body).toBe("note <> 'LIMIT 3'");
  });

  it("recognizes JOIN variants and merges multiple joins into one stage", () => {
    const sql = `
      SELECT b.title, a.name
      FROM books b
      LEFT OUTER JOIN authors a ON a.author_id = b.author_id
      INNER JOIN publishers p ON p.publisher_id = b.publisher_id
      WHERE b.price > 5
    `;
    const parsed = parseQuery(sql);
    const joins = parsed.segments.filter((segment) => segment.key === "join");
    expect(joins).toHaveLength(2);
    expect(sql.slice(joins[0].start, joins[0].keywordEnd)).toBe("LEFT OUTER JOIN");
    expect(joins[0].body).toContain("authors a ON a.author_id = b.author_id");
    expect(joins[1].body).toContain("publishers p ON p.publisher_id = b.publisher_id");

    const groups = getStageGroups(parsed);
    const joinGroup = groups.find((group) => group.key === "join");
    expect(joinGroup?.occurrences).toBe(2);
    expect(joinGroup?.start).toBe(joins[0].start);
    expect(joinGroup?.end).toBe(joins[1].end);
  });

  it("handles SELECT without FROM and with trailing comments", () => {
    const parsed = parseQuery("SELECT 1 AS ready");
    expect(parsed.segments.map((segment) => segment.key)).toEqual(["select"]);
    expect(parsed.segments[0].body).toBe("1 AS ready");
    expect(parsed.segments[0].end).toBe(17);

    const commented = parseQuery("SELECT * FROM books -- trailing note");
    expect(commented.segments.find((segment) => segment.key === "from")?.body).toBe(
      "books -- trailing note",
    );
  });

  it("supports WITH ... SELECT and carries the CTE prefix", () => {
    const sql = `WITH RECURSIVE nums(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM nums WHERE n < 5),
      labels AS (SELECT n, 'num ' || n AS label FROM nums)
      SELECT n, label FROM labels WHERE n > 2 ORDER BY n LIMIT 2;`;
    const parsed = parseQuery(sql);
    expect(parsed.kind).toBe("with-select");
    expect(parsed.mainKind).toBe("with-select");
    expect(parsed.canInspect).toBe(true);
    expect(parsed.withPrefix?.text.startsWith("WITH RECURSIVE")).toBe(true);
    expect(parsed.segments.map((segment) => segment.key)).toEqual([
      "select",
      "from",
      "where",
      "order",
      "limit",
    ]);
    expect(parsed.segments.find((segment) => segment.key === "from")?.body).toBe("labels");
    const groups = getStageGroups(parsed);
    expect(groups[0].key).toBe("with");
    expect(groups.map((group) => group.key)).toEqual([
      "with",
      "from",
      "where",
      "select",
      "order",
      "limit",
    ]);
  });

  it("classifies set operations, DML, DDL, other statements, empty input, and scripts", () => {
    const union = parseQuery("SELECT title FROM books UNION SELECT name FROM authors");
    expect(union.kind).toBe("set-operation");
    expect(union.setOperator).toBe("UNION");
    expect(union.canInspect).toBe(false);
    expect(union.isReadOnlySelect).toBe(true);
    expect(union.segments.map((segment) => segment.key)).toEqual(["select", "from", "setops"]);
    expect(union.unsupportedReason).toContain("UNION");

    const dml = parseQuery("UPDATE books SET price = price + 1 WHERE genre = 'Fiction'");
    expect(dml.kind).toBe("dml");
    expect(dml.canInspect).toBe(false);
    expect(dml.isReadOnlySelect).toBe(false);
    expect(dml.segments).toEqual([]);

    const ddl = parseQuery("CREATE TABLE t (id INTEGER PRIMARY KEY)");
    expect(ddl.kind).toBe("ddl");
    expect(ddl.canInspect).toBe(false);

    expect(parseQuery("PRAGMA table_info(books)").kind).toBe("other");
    expect(parseQuery("   ").kind).toBe("empty");
    expect(parseQuery("; ;").kind).toBe("empty");

    const script = parseQuery("SELECT 1; SELECT 2;");
    expect(script.kind).toBe("multi");
    expect(script.statementCount).toBe(2);
    expect(script.canInspect).toBe(false);
    expect(script.isReadOnlySelect).toBe(false);
    expect(script.segments.map((segment) => segment.key)).toEqual(["select"]);
    expect(script.semicolonPos).toBe(8);

    const withDml = parseQuery(
      "WITH x AS (SELECT id FROM books) DELETE FROM books WHERE id IN (SELECT id FROM x)",
    );
    expect(withDml.kind).toBe("dml");
    expect(withDml.withPrefix?.text).toContain("WITH x AS");
    expect(withDml.canInspect).toBe(false);
  });

  it("does not treat bare words like 'order' or 'group' as clauses", () => {
    const parsed = parseQuery("SELECT order, grouped FROM t WHERE grouped = 1");
    expect(parsed.segments.map((segment) => segment.key)).toEqual(["select", "from", "where"]);
  });

  it("handles aggregates, window functions, and aliases in GROUP BY", () => {
    const sql = `SELECT genre AS g, COUNT(*) AS n,
      RANK() OVER (ORDER BY COUNT(*) DESC) AS r
      FROM books GROUP BY g HAVING COUNT(*) > 1 ORDER BY n DESC`;
    const parsed = parseQuery(sql);
    expect(parsed.segments.map((segment) => segment.key)).toEqual([
      "select",
      "from",
      "group",
      "having",
      "order",
    ]);
    expect(parsed.segments.find((segment) => segment.key === "group")?.body).toBe("g");
    expect(parsed.segments.find((segment) => segment.key === "select")?.body).toContain(
      "RANK() OVER (ORDER BY COUNT(*) DESC) AS r",
    );
  });
});

describe("summarizeQuery", () => {
  it("describes clauses in evaluation order", () => {
    const summary = summarizeQuery(
      parseQuery(
        "SELECT genre, COUNT(*) AS books FROM books WHERE price > 10 GROUP BY genre ORDER BY books DESC LIMIT 3;",
      ),
    );
    expect(summary).toBe(
      "Starts from books → keeps rows where price > 10 → groups by genre → returns genre, COUNT(*) AS books → sorts by books DESC → limits to 3.",
    );
  });

  it("describes joins, DISTINCT, and WITH queries", () => {
    expect(
      summarizeQuery(
        parseQuery("SELECT DISTINCT b.genre FROM books b LEFT JOIN authors a ON a.author_id = b.author_id"),
      ),
    ).toBe(
      "Starts from books b → joins authors a ON a.author_id = b.author_id → returns DISTINCT b.genre.",
    );
    expect(
      summarizeQuery(parseQuery("WITH top AS (SELECT * FROM books) SELECT * FROM top")),
    ).toContain("Builds a temporary WITH result → starts from top → returns *");
    expect(summarizeQuery(parseQuery("SELECT 1 AS ready"))).toBe("Returns 1 AS ready.");
    expect(summarizeQuery(parseQuery("DELETE FROM books"))).toContain("Changes rows");
    expect(summarizeQuery(parseQuery(""))).toContain("Write a SELECT query");
  });
});

describe("rewrite helpers", () => {
  it("removes a middle clause and keeps surrounding whitespace clean", () => {
    expect(
      removeClause(
        "SELECT title, price\nFROM books\nWHERE price > 10\nORDER BY price DESC;",
        "where",
      ),
    ).toBe("SELECT title, price\nFROM books\nORDER BY price DESC;");
    expect(removeClause("SELECT * FROM books WHERE price > 10;", "where")).toBe(
      "SELECT * FROM books;",
    );
    expect(removeClause("SELECT * FROM books", "where")).toBeNull();
  });

  it("removes a trailing LIMIT clause without losing the semicolon", () => {
    expect(
      removeClause("SELECT *\nFROM books\nORDER BY price DESC\nLIMIT 5;", "limit"),
    ).toBe("SELECT *\nFROM books\nORDER BY price DESC;");
    expect(removeClause("SELECT * FROM books LIMIT 2 OFFSET 1", "limit")).toBe(
      "SELECT * FROM books",
    );
  });

  it("does not alter keywords inside string literals or comments", () => {
    const sql = "SELECT 'WHERE x' AS note, title FROM books\nWHERE price > 10\nLIMIT 2;";
    expect(removeClause(sql, "where")).toBe("SELECT 'WHERE x' AS note, title FROM books\nLIMIT 2;");
  });

  it("removes DISTINCT and appends LIMIT safely", () => {
    expect(removeDistinct("SELECT DISTINCT genre\nFROM books;")).toBe("SELECT genre\nFROM books;");
    expect(removeDistinct("SELECT genre FROM books;")).toBeNull();
    expect(addLimit("SELECT * FROM books;", 10)).toBe("SELECT * FROM books\nLIMIT 10;");
    expect(addLimit("SELECT * FROM books", 10)).toBe("SELECT * FROM books\nLIMIT 10");
    expect(addLimit("SELECT * FROM books LIMIT 5;", 10)).toBeNull();
    expect(addLimit("DELETE FROM books", 10)).toBeNull();
  });

  it("replaces only unquoted identifier tokens", () => {
    expect(replaceSqlIdentifier("SELECT * FROM bookz WHERE x = 1", "bookz", "books")).toBe(
      "SELECT * FROM books WHERE x = 1",
    );
    expect(replaceSqlIdentifier("SELECT 'bookz' AS s FROM bookz", "bookz", "books")).toBe(
      "SELECT 'bookz' AS s FROM books",
    );
    expect(replaceSqlIdentifier("SELECT * FROM t", "missing", "other")).toBe("SELECT * FROM t");
  });
});

describe("buildExperiments", () => {
  it("offers WHERE, LIMIT, DISTINCT, and add-LIMIT experiments", () => {
    const sql =
      "SELECT DISTINCT genre\nFROM books\nWHERE price > 10\nORDER BY genre\nLIMIT 3;";
    const experiments = buildExperiments(sql);
    expect(experiments.map((experiment) => experiment.label)).toEqual([
      "Run without WHERE",
      "Run without LIMIT",
      "Run without DISTINCT",
    ]);
    expect(experiments[0].sql).toBe(
      "SELECT DISTINCT genre\nFROM books\nORDER BY genre\nLIMIT 3;",
    );
    expect(experiments[1].sql).toBe(
      "SELECT DISTINCT genre\nFROM books\nWHERE price > 10\nORDER BY genre;",
    );
    expect(experiments[2].sql).toBe(
      "SELECT genre\nFROM books\nWHERE price > 10\nORDER BY genre\nLIMIT 3;",
    );

    const limited = buildExperiments("SELECT title FROM books;");
    expect(limited.map((experiment) => experiment.label)).toEqual(["Add LIMIT 10"]);
    expect(limited[0].sql).toBe("SELECT title FROM books\nLIMIT 10;");
  });

  it("offers nothing for non-SELECT or multi-statement input", () => {
    expect(buildExperiments("DELETE FROM books;")).toEqual([]);
    expect(buildExperiments("SELECT 1 FROM books UNION SELECT 1 FROM authors")).toEqual([]);
    expect(buildExperiments("SELECT 1; SELECT 2;")).toEqual([]);
  });
});

describe("quoteSqlLiteral", () => {
  it("quotes strings, numbers, nulls, and blobs", () => {
    expect(quoteSqlLiteral("O'Brien")).toBe("'O''Brien'");
    expect(quoteSqlLiteral(42)).toBe("42");
    expect(quoteSqlLiteral(-1.5)).toBe("-1.5");
    expect(quoteSqlLiteral(null)).toBe("NULL");
    expect(quoteSqlLiteral(new Uint8Array([0, 255]))).toBe("X'00ff'");
  });
});
