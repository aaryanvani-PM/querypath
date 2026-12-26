import { describe, expect, it } from "vitest";
import { coachSqlError, SQLITE_FUNCTIONS } from "../lib/sql/coach";
import type { SchemaInfo } from "../lib/sql/types";

const SCHEMA: SchemaInfo = {
  tables: [
    {
      name: "books",
      rowCount: 10,
      columns: [
        { name: "id", type: "INTEGER", notnull: false, pk: true },
        { name: "title", type: "TEXT", notnull: true, pk: false },
        { name: "genre", type: "TEXT", notnull: false, pk: false },
        { name: "price", type: "REAL", notnull: true, pk: false },
        { name: "author_id", type: "INTEGER", notnull: false, pk: false },
      ],
    },
    {
      name: "authors",
      rowCount: 5,
      columns: [
        { name: "author_id", type: "INTEGER", notnull: false, pk: true },
        { name: "name", type: "TEXT", notnull: true, pk: false },
      ],
    },
  ],
};

describe("coachSqlError", () => {
  it("suggests the closest table and builds a fix", () => {
    const coach = coachSqlError("no such table: bookz", "SELECT *\nFROM bookz\nLIMIT 5;", SCHEMA);
    expect(coach.title).toBe("No table named bookz");
    expect(coach.detail).toContain("books");
    expect(coach.fixes[0].label).toBe("Use books");
    expect(coach.fixes[0].sql).toBe("SELECT *\nFROM books\nLIMIT 5;");
    expect(coach.raw).toBe("no such table: bookz");
  });

  it("handles quoted table names and lists available tables when nothing is close", () => {
    const quoted = coachSqlError('no such table: bookz', 'SELECT * FROM "bookz";', SCHEMA);
    expect(quoted.fixes[0].sql).toBe('SELECT * FROM "books";');

    const far = coachSqlError("no such table: zzzzzz", "SELECT * FROM zzzzzz;", SCHEMA);
    expect(far.title).toBe("No table named zzzzzz");
    expect(far.detail).toContain("books, authors");
    expect(far.fixes).toEqual([]);
  });

  it("suggests columns across the schema or scoped to a table", () => {
    const generic = coachSqlError(
      "no such column: titel",
      "SELECT titel FROM books;",
      SCHEMA,
    );
    expect(generic.title).toBe("No column named titel");
    expect(generic.detail).toContain("title");
    expect(generic.fixes[0].sql).toBe("SELECT title FROM books;");

    const scoped = coachSqlError(
      "table authors has no column named titel",
      "INSERT INTO authors (nmae) VALUES ('Ada');",
      SCHEMA,
    );
    expect(scoped.title).toBe("authors has no column titel");
    // title belongs to books, not authors, so it should not be suggested.
    expect(scoped.fixes.some((fix) => fix.sql.includes("title"))).toBe(false);
    expect(scoped.detail).toContain("author_id, name");

    const insertFix = coachSqlError(
      "table authors has no column named nmae",
      "INSERT INTO authors (nmae) VALUES ('Ada');",
      SCHEMA,
    );
    expect(insertFix.fixes[0].sql).toBe("INSERT INTO authors (name) VALUES ('Ada');");
  });

  it("resolves table aliases when suggesting columns", () => {
    const coach = coachSqlError(
      "no such column: b.titel",
      "SELECT b.titel FROM books b JOIN authors a ON a.author_id = b.author_id;",
      SCHEMA,
    );
    expect(coach.detail).toContain("title");
    expect(coach.fixes[0].sql).toContain("b.title");
  });

  it("explains ambiguous columns and offers qualified fixes", () => {
    const coach = coachSqlError(
      "ambiguous column name: author_id",
      "SELECT author_id, name FROM books JOIN authors ON books.author_id = authors.author_id;",
      SCHEMA,
    );
    expect(coach.title).toBe("Ambiguous column author_id");
    expect(coach.detail).toContain("books, authors");
    const labels = coach.fixes.map((fix) => fix.label);
    expect(labels).toContain("Qualify as books.author_id");
    expect(labels).toContain("Qualify as authors.author_id");
    expect(coach.fixes[0].sql).toBe(
      "SELECT books.author_id, name FROM books JOIN authors ON books.author_id = authors.author_id;",
    );
  });

  it("explains aggregate misuse in WHERE", () => {
    const coach = coachSqlError(
      "misuse of aggregate function COUNT()",
      "SELECT genre FROM books WHERE COUNT(*) > 1 GROUP BY genre;",
      SCHEMA,
    );
    expect(coach.title).toBe("Aggregate used in the wrong place");
    expect(coach.detail).toContain("HAVING");
    expect(coach.fixes).toEqual([]);
  });

  it("suggests SQLite functions", () => {
    const coach = coachSqlError(
      "no such function: LEN",
      "SELECT LEN(title) FROM books;",
      SCHEMA,
    );
    expect(coach.title).toBe("No function named LEN");
    expect(coach.detail).toContain("LENGTH");
    expect(coach.fixes.some((fix) => fix.sql === "SELECT LENGTH(title) FROM books;")).toBe(true);
    expect(SQLITE_FUNCTIONS).toContain("STRFTIME");
  });

  it("coaches syntax errors and fixes a trailing comma before FROM", () => {
    const coach = coachSqlError('near "FROM": syntax error', "SELECT title,\nFROM books;", SCHEMA);
    expect(coach.title).toBe("Syntax error near FROM");
    expect(coach.detail).toBe("SQLite stopped at “FROM”.");
    expect(coach.tips.join(" ")).toContain("trailing comma");
    // The detail sentence stays short; the guidance is not repeated twice.
    expect(coach.detail).not.toContain("trailing comma");
    expect(coach.fixes[0].label).toBe("Remove trailing comma");
    expect(coach.fixes[0].sql).toBe("SELECT title\nFROM books;");

    const other = coachSqlError('near "WHERE": syntax error', "SELECT * FROM books WHERE;", SCHEMA);
    expect(other.fixes).toEqual([]);
    expect(other.tips.join(" ")).toContain("WHERE");
  });

  it("offers a one-click keyword fix for misspelled keywords", () => {
    const typo = coachSqlError('near "SELEC": syntax error', "SELEC title FROM books;", SCHEMA);
    expect(typo.title).toBe("Syntax error near SELEC");
    expect(typo.detail).toBe("SQLite stopped at “SELEC”.");
    expect(typo.tips[0]).toContain("SELECT");
    expect(typo.fixes).toHaveLength(1);
    expect(typo.fixes[0].label).toBe("Use SELECT");
    expect(typo.fixes[0].sql).toBe("SELECT title FROM books;");

    const joined = coachSqlError('near "FORM": syntax error', "SELECT title FORM books;", SCHEMA);
    expect(joined.fixes.some((fix) => fix.label === "Use FROM" && fix.sql === "SELECT title FROM books;")).toBe(true);

    // Unrelated identifiers should not be rewritten into keywords.
    const identifier = coachSqlError('near "book": syntax error', "SELECT * FROM book;", SCHEMA);
    expect(identifier.fixes).toEqual([]);
  });

  it("coaches incomplete input and constraint failures", () => {
    const incomplete = coachSqlError("incomplete input", "SELECT (1 + 2", SCHEMA);
    expect(incomplete.title).toBe("The query looks unfinished");
    expect(incomplete.detail).toContain("parenthesis");

    const unique = coachSqlError("UNIQUE constraint failed: books.id", "INSERT INTO books VALUES (1);", SCHEMA);
    expect(unique.title).toBe("Duplicate value not allowed");

    const notNull = coachSqlError("NOT NULL constraint failed: books.title", "INSERT INTO books VALUES (99, NULL);", SCHEMA);
    expect(notNull.title).toBe("A required value is missing");
    expect(notNull.detail).toContain("books.title");

    const fk = coachSqlError("FOREIGN KEY constraint failed", "INSERT INTO books VALUES (1, 'x');", SCHEMA);
    expect(fk.title).toBe("Foreign key mismatch");

    const check = coachSqlError("CHECK constraint failed: price", "UPDATE books SET price = -1;", SCHEMA);
    expect(check.title).toBe("A table rule rejected the row");
  });

  it("falls back gracefully without a schema", () => {
    const coach = coachSqlError("no such table: missing", "SELECT * FROM missing;", null);
    expect(coach.title).toBe("No table named missing");
    expect(coach.fixes).toEqual([]);

    const unknown = coachSqlError("database disk image is malformed", "SELECT 1;", undefined);
    expect(unknown.title).toBe("SQLite couldn’t run that query");
    expect(unknown.raw).toBe("database disk image is malformed");
  });
});
