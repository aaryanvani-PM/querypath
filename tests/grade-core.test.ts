import { beforeAll, describe, expect, it } from "vitest";
import type { SqlJsStatic } from "sql.js";
import { getNodeSql } from "../lib/sql/node";
import {
  canonicalCell,
  compareResults,
  getSchema,
  gradeExercise,
  runQuery,
} from "../lib/sql/grade-core";
import { ALL_DATASETS } from "../content/datasets";
import type { QueryResult } from "../lib/sql/types";

let SQL: SqlJsStatic;

beforeAll(async () => {
  SQL = await getNodeSql();
});

function q(columns: string[], rows: QueryResult["rows"]): QueryResult {
  return { columns, rows };
}

const PRODUCTS_SETUP = `
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT,
  price REAL NOT NULL
);
INSERT INTO products (id, name, category, price) VALUES
  (1, 'Laptop Stand', 'Office', 39.5),
  (2, 'Mechanical Keyboard', 'Office', 89.0),
  (3, 'Trail Backpack', 'Outdoors', 120.0),
  (4, 'Camp Stove', 'Outdoors', 54.25);
`;

describe("canonicalCell", () => {
  it("normalizes nulls, strings, numbers, and blobs", () => {
    expect(canonicalCell(null, 1e-6)).toBe("null");
    expect(canonicalCell("Harbor", 1e-6)).toBe("string:Harbor");
    expect(canonicalCell(42, 1e-6)).toBe("number:42");
    expect(canonicalCell(new Uint8Array([1, 2, 3]), 1e-6)).toBe("blob:1,2,3");
  });

  it("rounds numbers to the tolerance's decimal precision", () => {
    expect(canonicalCell(12.3456, 0.01)).toBe("number:12.35");
    expect(canonicalCell(1.0000004, 1e-6)).toBe("number:1");
    expect(canonicalCell(1.004, 0.01)).toBe(canonicalCell(1.0, 0.01));
  });

  it("keeps negative zero equivalent to zero", () => {
    expect(canonicalCell(-0, 1e-6)).toBe("number:0");
  });
});

describe("compareResults", () => {
  const expected = q(["name"], [["Laptop Stand"], ["Trail Backpack"]]);

  it("passes identical results", () => {
    const outcome = compareResults(
      q(["name"], [["Laptop Stand"], ["Trail Backpack"]]),
      expected,
    );
    expect(outcome.passed).toBe(true);
  });

  it("ignores row order by default", () => {
    const outcome = compareResults(
      q(["name"], [["Trail Backpack"], ["Laptop Stand"]]),
      expected,
    );
    expect(outcome.passed).toBe(true);
  });

  it("enforces row order when orderMatters is set", () => {
    const outcome = compareResults(
      q(["name"], [["Trail Backpack"], ["Laptop Stand"]]),
      expected,
      { orderMatters: true },
    );
    expect(outcome.passed).toBe(false);
    expect(outcome.feedback).toContain("ORDER BY");
  });

  it("reports column-count mismatches with a SELECT hint", () => {
    const outcome = compareResults(q(["name", "category"], [["Laptop Stand", "Office"]]), expected);
    expect(outcome.passed).toBe(false);
    expect(outcome.feedback).toContain("2 columns");
    expect(outcome.feedback).toContain("1 column");
  });

  it("reports row-count mismatches with both counts", () => {
    const outcome = compareResults(q(["name"], [["Laptop Stand"]]), expected);
    expect(outcome.passed).toBe(false);
    expect(outcome.feedback).toContain("1 row");
    expect(outcome.feedback).toContain("2 rows");
  });

  it("rejects differing values", () => {
    const outcome = compareResults(
      q(["name"], [["Laptop Stand"], ["Camp Stove"]]),
      expected,
    );
    expect(outcome.passed).toBe(false);
    expect(outcome.feedback).toContain("values don't match");
  });

  it("does not confuse NULL with an empty string or zero", () => {
    const outcome = compareResults(
      q(["value"], [[null], [0]]),
      q(["value"], [[""], [0]]),
    );
    expect(outcome.passed).toBe(false);
  });

  it("checks column aliases and order only when compareColumns is set", () => {
    const learner = q(["total"], [[2]]);
    const target = q(["order_count"], [[2]]);
    expect(compareResults(learner, target).passed).toBe(true);
    const strict = compareResults(learner, target, { compareColumns: true });
    expect(strict.passed).toBe(false);
    expect(strict.feedback).toContain("column names");
  });

  it("normalizes column names for compareColumns", () => {
    const outcome = compareResults(
      q(["  Order   Count "], [[2]]),
      q(["order count"], [[2]]),
      { compareColumns: true },
    );
    expect(outcome.passed).toBe(true);
  });

  it("uses numericTolerance for floating point comparisons", () => {
    const learner = q(["avg_price"], [[74.1875]]);
    const target = q(["avg_price"], [[74.19]]);
    expect(compareResults(learner, target, { numericTolerance: 0.01 }).passed).toBe(true);
    expect(compareResults(learner, target, { numericTolerance: 1e-6 }).passed).toBe(false);
  });
});

describe("gradeExercise", () => {
  it("passes a result-equivalent query even with different formatting and aliases", () => {
    const outcome = gradeExercise(SQL, {
      setupSql: PRODUCTS_SETUP,
      learnerSql: "select name from products where category = 'Office'",
      solutionSql: "SELECT name FROM products WHERE category = 'Office' ORDER BY name;",
      orderMatters: false,
    });
    expect(outcome.passed).toBe(true);
    expect(outcome.learnerRowCount).toBe(2);
    expect(outcome.expectedRowCount).toBe(2);
    expect(outcome.learnerResult?.columns).toEqual(["name"]);
  });

  it("fails a query whose rows don't match the reference", () => {
    const wrongRowCount = gradeExercise(SQL, {
      setupSql: PRODUCTS_SETUP,
      learnerSql: "SELECT name FROM products WHERE category = 'Office' LIMIT 1;",
      solutionSql: "SELECT name FROM products WHERE category = 'Office';",
    });
    expect(wrongRowCount.passed).toBe(false);
    expect(wrongRowCount.feedback).toContain("1 row");
    expect(wrongRowCount.feedback).toContain("2 rows");
    expect(wrongRowCount.learnerRowCount).toBe(1);
    expect(wrongRowCount.expectedRowCount).toBe(2);

    const wrongValues = gradeExercise(SQL, {
      setupSql: PRODUCTS_SETUP,
      learnerSql: "SELECT name FROM products WHERE category = 'Outdoors';",
      solutionSql: "SELECT name FROM products WHERE category = 'Office';",
    });
    expect(wrongValues.passed).toBe(false);
    expect(wrongValues.feedback).toContain("values don't match");
    expect(wrongValues.learnerResult?.rows).toHaveLength(2);
  });

  it("enforces ORDER BY when orderMatters is true", () => {
    const base = {
      setupSql: PRODUCTS_SETUP,
      solutionSql: "SELECT name FROM products ORDER BY price DESC;",
      learnerSql: "SELECT name FROM products ORDER BY price ASC;",
    };
    expect(gradeExercise(SQL, { ...base, orderMatters: true }).passed).toBe(false);
    expect(gradeExercise(SQL, { ...base, orderMatters: false }).passed).toBe(true);
  });

  it("reports learner SQL errors without throwing", () => {
    const outcome = gradeExercise(SQL, {
      setupSql: PRODUCTS_SETUP,
      learnerSql: "SELECT name FROM missing_table;",
      solutionSql: "SELECT name FROM products;",
    });
    expect(outcome.passed).toBe(false);
    expect(outcome.errorStage).toBe("learner");
    expect(outcome.error).toMatch(/missing_table/);
  });

  it("validates DDL/DML tasks through checkSql", () => {
    const setupSql = "CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT NOT NULL);";
    const checkSql = "SELECT body FROM notes ORDER BY id;";
    const solutionSql =
      "INSERT INTO notes (id, body) VALUES (1, 'first'), (2, 'second');";

    const good = gradeExercise(SQL, {
      setupSql,
      checkSql,
      solutionSql,
      learnerSql: "INSERT INTO notes (body, id) VALUES ('first', 1); INSERT INTO notes (id, body) VALUES (2, 'second');",
      orderMatters: true,
    });
    expect(good.passed).toBe(true);
    expect(good.learnerResult?.rows).toEqual([["first"], ["second"]]);

    const badRows = gradeExercise(SQL, {
      setupSql,
      checkSql,
      solutionSql,
      learnerSql: "INSERT INTO notes (id, body) VALUES (1, 'first');",
    });
    expect(badRows.passed).toBe(false);
    expect(badRows.feedback).toContain("1 row");
    expect(badRows.feedback).toContain("2 rows");

    const brokenCheck = gradeExercise(SQL, {
      setupSql,
      checkSql,
      solutionSql,
      learnerSql: "DROP TABLE notes;",
    });
    expect(brokenCheck.passed).toBe(false);
    expect(brokenCheck.errorStage).toBe("learner");
    expect(brokenCheck.feedback).toContain("verification query failed");
  });

  it("throws when the reference solution itself is broken", () => {
    expect(() =>
      gradeExercise(SQL, {
        setupSql: PRODUCTS_SETUP,
        learnerSql: "SELECT 1;",
        solutionSql: "SELECT nope FROM products;",
      }),
    ).toThrow(/Reference solution failed/);
  });

  it("applies numericTolerance when grading computed columns", () => {
    const spec = {
      setupSql: PRODUCTS_SETUP,
      solutionSql: "SELECT ROUND(AVG(price), 2) AS avg_price FROM products;",
      learnerSql: "SELECT 75.6875 AS avg_price;",
    };
    expect(gradeExercise(SQL, { ...spec, numericTolerance: 0.01 }).passed).toBe(true);
    expect(gradeExercise(SQL, { ...spec, numericTolerance: 1e-6 }).passed).toBe(false);
  });

  it("supports compareColumns for alias-sensitive tasks", () => {
    const spec = {
      setupSql: PRODUCTS_SETUP,
      solutionSql: "SELECT COUNT(*) AS product_count FROM products;",
      learnerSql: "SELECT COUNT(*) AS total FROM products;",
    };
    expect(gradeExercise(SQL, { ...spec, compareColumns: true }).passed).toBe(false);
    expect(gradeExercise(SQL, { ...spec, compareColumns: false }).passed).toBe(true);
    expect(
      gradeExercise(SQL, {
        ...spec,
        learnerSql: "SELECT COUNT(*) AS product_count FROM products;",
        compareColumns: true,
      }).passed,
    ).toBe(true);
  });
});

describe("runQuery", () => {
  it("returns columns, rows, and execution metadata", () => {
    const result = runQuery(SQL, PRODUCTS_SETUP, "SELECT name, price FROM products ORDER BY id;");
    expect(result.columns).toEqual(["name", "price"]);
    expect(result.rows).toHaveLength(4);
    expect(result.rowCount).toBe(4);
    expect(result.truncated).toBe(false);
    expect(result.executionMs).toBeGreaterThanOrEqual(0);
  });

  it("truncates large results but reports the true row count", () => {
    const result = runQuery(SQL, PRODUCTS_SETUP, "SELECT id FROM products ORDER BY id;", 2);
    expect(result.rows).toHaveLength(2);
    expect(result.rowCount).toBe(4);
    expect(result.truncated).toBe(true);
  });

  it("throws a readable error for invalid SQL", () => {
    expect(() => runQuery(SQL, PRODUCTS_SETUP, "SELEC name FROM products;")).toThrow();
  });

  it("returns an empty result for statements with no result set", () => {
    expect(runQuery(SQL, PRODUCTS_SETUP, "UPDATE products SET price = price + 1;")).toEqual({
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      executionMs: expect.any(Number),
    });
  });

  it("keeps column metadata for a SELECT that matches zero rows", () => {
    const result = runQuery(SQL, PRODUCTS_SETUP, "SELECT name, price FROM products WHERE 1 = 0;");
    expect(result.columns).toEqual(["name", "price"]);
    expect(result.rows).toEqual([]);
    expect(result.rowCount).toBe(0);
    expect(result.truncated).toBe(false);
  });
});

describe("getSchema", () => {
  it("lists tables with columns, keys, nullability, and row counts", () => {
    const schema = getSchema(SQL, PRODUCTS_SETUP);
    expect(schema.tables).toHaveLength(1);
    const products = schema.tables[0];
    expect(products.name).toBe("products");
    expect(products.rowCount).toBe(4);
    expect(products.columns.map((column) => column.name)).toEqual([
      "id",
      "name",
      "category",
      "price",
    ]);
    expect(products.columns[0]).toMatchObject({ pk: true, notnull: false, type: "INTEGER" });
    expect(products.columns[1]).toMatchObject({ pk: false, notnull: true, type: "TEXT" });
    expect(products.columns[2]).toMatchObject({ notnull: false });
  });

  it("orders tables alphabetically and hides sqlite internals", () => {
    const setup = `
      CREATE TABLE zebras (id INTEGER PRIMARY KEY AUTOINCREMENT);
      CREATE TABLE apples (id INTEGER PRIMARY KEY);
      INSERT INTO apples (id) VALUES (1), (2);
    `;
    const schema = getSchema(SQL, setup);
    expect(schema.tables.map((table) => table.name)).toEqual(["apples", "zebras"]);
    expect(schema.tables[0].rowCount).toBe(2);
  });
});

describe("built-in datasets", () => {
  it("every playground dataset builds cleanly with tables and rows", () => {
    expect(Object.keys(ALL_DATASETS)).toEqual([
      "bookstore",
      "cafes",
      "shop",
      "growth",
      "library",
      "capstone",
    ]);
    for (const dataset of Object.values(ALL_DATASETS)) {
      const schema = getSchema(SQL, dataset.sql);
      expect(schema.tables.length).toBeGreaterThan(0);
      for (const table of schema.tables) {
        expect(table.columns.length).toBeGreaterThan(0);
      }
    }
  });

  it("bookstore has authors, books, and orders with deterministic counts", () => {
    const schema = getSchema(SQL, ALL_DATASETS.bookstore.sql);
    const counts = Object.fromEntries(schema.tables.map((table) => [table.name, table.rowCount]));
    expect(counts).toEqual({ authors: 5, books: 10, orders: 10 });
  });

  it("the capstone combines Harbor Goods shop and growth data", () => {
    const capstone = getSchema(SQL, ALL_DATASETS.capstone.sql);
    const names = capstone.tables.map((table) => table.name);
    expect(names.length).toBeGreaterThan(Object.keys(getSchema(SQL, ALL_DATASETS.shop.sql).tables).length);
    expect(names).toContain("orders");
    expect(names).toContain("order_items");
  });
});
