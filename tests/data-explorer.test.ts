import { beforeAll, describe, expect, it } from "vitest";
import type { SqlJsStatic } from "sql.js";
import { getNodeSql } from "../lib/sql/node";
import {
  buildCountSql,
  buildDistributionSql,
  buildFilterByValueSql,
  buildQueryTableSql,
  buildSelectedColumnsSql,
  buildStatsSql,
  buildTablePageSql,
  parseStatsRow,
} from "../lib/data-explorer";
import type { SqlValue } from "../lib/sql/types";

let SQL: SqlJsStatic;

const SETUP = `
CREATE TABLE books (
  book_id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  genre TEXT,
  price REAL
);
INSERT INTO books (book_id, title, genre, price) VALUES
  (1, 'One', 'Fiction', 10),
  (2, 'Two', 'Fiction', 20),
  (3, 'Three', 'Sci-Fi', 30),
  (4, 'Four', 'Sci-Fi', NULL),
  (5, 'Five', 'Poetry', 5),
  (6, 'Six', NULL, 15),
  (7, 'Seven', 'Fiction', 12.5);
CREATE TABLE "odd table" ("select" TEXT, "with ""quote""" INTEGER);
INSERT INTO "odd table" VALUES ('a', 1), (NULL, 2);
`;

beforeAll(async () => {
  SQL = await getNodeSql();
});

function exec(sql: string, setup = SETUP): SqlValue[][] {
  const db = new SQL.Database();
  try {
    db.run(setup);
    const result = db.exec(sql);
    return (result[0]?.values ?? []) as SqlValue[][];
  } finally {
    db.close();
  }
}

describe("data explorer SQL builders", () => {
  it("counts rows and quotes identifiers", () => {
    expect(buildCountSql("books")).toBe('SELECT COUNT(*) AS total\nFROM "books";');
    expect(exec(buildCountSql("books"))[0][0]).toBe(7);
    expect(exec(buildCountSql("odd table"))[0][0]).toBe(2);
  });

  it("pages, sorts, and breaks ties with the primary key", () => {
    const firstPage = buildTablePageSql("books", { page: 0, pageSize: 3 });
    expect(firstPage).toContain("LIMIT 3 OFFSET 0;");
    expect(exec(firstPage)).toHaveLength(3);

    const secondPage = exec(buildTablePageSql("books", { page: 1, pageSize: 3 }));
    expect(secondPage.map((row) => row[0])).toEqual([4, 5, 6]);

    const sorted = exec(
      buildTablePageSql("books", {
        page: 0,
        pageSize: 3,
        sort: { column: "genre", dir: "asc" },
        primaryKey: "book_id",
      }),
    );
    expect(sorted.map((row) => row[0])).toEqual([6, 1, 2]);

    const desc = exec(
      buildTablePageSql("books", {
        page: 0,
        pageSize: 2,
        sort: { column: "price", dir: "desc" },
        primaryKey: "book_id",
      }),
    );
    expect(desc.map((row) => row[0])).toEqual([3, 2]);

    // Malformed numbers never produce negative or fractional SQL clauses.
    const clamped = buildTablePageSql("books", { page: -3, pageSize: 0 });
    expect(clamped).toContain("LIMIT 1 OFFSET 0;");
  });

  it("collects per-column stats in one query and parses them positionally", () => {
    const columns = ["book_id", "title", "genre", "price"];
    const rows = exec(buildStatsSql("books", columns));
    const stats = parseStatsRow(columns, rows[0]);
    expect(stats.total).toBe(7);
    const byName = Object.fromEntries(stats.columns.map((column) => [column.name, column]));
    expect(byName.genre).toMatchObject({ filled: 6, empty: 1, unique: 3, avg: null });
    expect(byName.genre.min).toBe("Fiction");
    expect(byName.genre.max).toBe("Sci-Fi");
    expect(byName.price.filled).toBe(6);
    expect(byName.price.empty).toBe(1);
    expect(byName.price.unique).toBe(6);
    expect(byName.price.min).toBe(5);
    expect(byName.price.max).toBe(30);
    expect(byName.price.avg).toBeCloseTo(92.5 / 6, 5);

    // Empty tables still parse cleanly.
    const empty = parseStatsRow(columns, exec(buildStatsSql("books", columns), "CREATE TABLE books (book_id INTEGER, title TEXT, genre TEXT, price REAL);")[0]);
    expect(empty.total).toBe(0);
    expect(empty.columns.every((column) => column.filled === 0 && column.avg === null)).toBe(true);
  });

  it("filters by typed cell values, including NULL, strings with quotes, and blobs", () => {
    const sciFi = exec(buildFilterByValueSql("books", "genre", "Fiction"));
    expect(sciFi).toHaveLength(3);
    expect(sciFi.every((row) => row[2] === "Fiction")).toBe(true);

    const nulls = exec(buildFilterByValueSql("books", "price", null));
    expect(nulls.map((row) => row[0])).toEqual([4]);

    expect(buildFilterByValueSql("books", "title", "O'Brien")).toContain("= 'O''Brien'");
    expect(buildFilterByValueSql("books", "genre", "Fiction", 2)).toContain("LIMIT 2;");

    exec("CREATE TABLE blobs (id INTEGER PRIMARY KEY, data BLOB); INSERT INTO blobs VALUES (1, X'00ff'), (2, X'01');");
    const audio = exec(
      buildFilterByValueSql("blobs", "data", new Uint8Array([0, 255])),
      "CREATE TABLE blobs (id INTEGER PRIMARY KEY, data BLOB); INSERT INTO blobs VALUES (1, X'00ff'), (2, X'01');",
    );
    expect(audio.map((row) => row[0])).toEqual([1]);
  });

  it("builds distribution queries ordered by count then value", () => {
    const sql = buildDistributionSql("books", "genre");
    expect(sql).toContain('GROUP BY "genre"');
    expect(sql).toContain("ORDER BY count DESC, value ASC");
    const rows = exec(sql);
    expect(rows[0]).toEqual(["Fiction", 3]);
    expect(rows[1]).toEqual(["Sci-Fi", 2]);
    expect(rows).toHaveLength(4); // includes the NULL group
    expect(exec(buildDistributionSql("books", "genre", 2))).toHaveLength(2);
  });

  it("builds selected-columns, query-table, and odd-identifier queries", () => {
    const selected = buildSelectedColumnsSql("books", ["title", "price"]);
    expect(selected).toBe('SELECT "title", "price"\nFROM "books"\nLIMIT 100;');
    const rows = exec(selected as string);
    expect(rows[0]).toEqual(["One", 10]);
    expect(buildSelectedColumnsSql("books", [])).toBeNull();

    expect(exec(buildQueryTableSql("books"))).toHaveLength(7);
    expect(exec(buildQueryTableSql("books", 2))).toHaveLength(2);

    const odd = exec(buildSelectedColumnsSql("odd table", ["select", 'with "quote"']) as string);
    expect(odd).toEqual([
      ["a", 1],
      [null, 2],
    ]);
    expect(exec(buildCountSql("odd table"))[0][0]).toBe(2);
  });
});
