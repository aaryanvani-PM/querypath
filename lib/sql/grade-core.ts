import type { Database, SqlJsStatic } from "sql.js";
import { quoteSqlIdentifier } from "./quote";
import type {
  ColumnInfo,
  GradeOutcome,
  GradeSpec,
  QueryResult,
  RunResult,
  SchemaInfo,
  SqlValue,
  TableInfo,
} from "./types";

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

/**
 * Execute SQL and return the final result set produced by sql.js.
 *
 * `Database.exec()` drops result sets with zero rows, which makes a valid
 * `SELECT … WHERE 1 = 0` look like a statement with no result set. Stepping
 * through statements keeps the column metadata so the UI can still render the
 * result grid for an empty result.
 */
export function execSql(db: Database, sql: string): QueryResult {
  let last: QueryResult | null = null;
  for (const statement of db.iterateStatements(sql)) {
    try {
      const columns = statement.getColumnNames();
      const rows: SqlValue[][] = [];
      while (statement.step()) {
        rows.push(statement.get() as SqlValue[]);
      }
      if (columns.length > 0) {
        last = { columns, rows };
      }
    } finally {
      statement.free();
    }
  }
  return last ?? { columns: [], rows: [] };
}

function decimalPlaces(tolerance: number): number {
  if (tolerance <= 0) return 12;
  return Math.max(0, Math.min(12, Math.ceil(-Math.log10(tolerance))));
}

export function canonicalCell(value: SqlValue, tolerance: number): string {
  if (value === null) return "null";
  if (typeof value === "number") {
    if (Number.isNaN(value)) return "number:NaN";
    if (!Number.isFinite(value)) return `number:${String(value)}`;
    const decimals = decimalPlaces(tolerance);
    const rounded = Number(value.toFixed(decimals));
    return `number:${Object.is(rounded, -0) ? "0" : String(rounded)}`;
  }
  if (typeof value === "string") return `string:${value}`;
  return `blob:${Array.from(value).join(",")}`;
}

function normalizeColumnName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function compareCanonicalRows(a: string[], b: string[]): number {
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    const left = a[index] ?? "";
    const right = b[index] ?? "";
    if (left < right) return -1;
    if (left > right) return 1;
  }
  return 0;
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

export function compareResults(
  learner: QueryResult,
  expected: QueryResult,
  options: { orderMatters?: boolean; compareColumns?: boolean; numericTolerance?: number } = {},
): { passed: boolean; feedback: string } {
  const tolerance = options.numericTolerance ?? 1e-6;

  if (learner.columns.length !== expected.columns.length) {
    return {
      passed: false,
      feedback: `Your result has ${plural(learner.columns.length, "column")}, but this task expects ${plural(expected.columns.length, "column")}. Check your SELECT list.`,
    };
  }

  const learnerRows = learner.rows.map((row) => row.map((cell) => canonicalCell(cell, tolerance)));
  const expectedRows = expected.rows.map((row) => row.map((cell) => canonicalCell(cell, tolerance)));

  if (learnerRows.length !== expectedRows.length) {
    return {
      passed: false,
      feedback: `Your query ran, but returned ${plural(learnerRows.length, "row")}. This task expects ${plural(expectedRows.length, "row")}. Revisit your filters, joins, or grouping.`,
    };
  }

  const orderedLearner = options.orderMatters
    ? learnerRows
    : [...learnerRows].sort(compareCanonicalRows);
  const orderedExpected = options.orderMatters
    ? expectedRows
    : [...expectedRows].sort(compareCanonicalRows);

  let firstMismatch = -1;
  for (let index = 0; index < orderedLearner.length; index += 1) {
    if (compareCanonicalRows(orderedLearner[index], orderedExpected[index]) !== 0) {
      firstMismatch = index;
      break;
    }
  }

  if (firstMismatch !== -1) {
    const orderHint = options.orderMatters
      ? " Row order matters for this task, so double-check your ORDER BY clause."
      : "";
    return {
      passed: false,
      feedback: `Your query returned the right number of rows, but the values don't match yet. Compare your columns, filters, calculations, and joins one at a time.${orderHint}`,
    };
  }

  if (options.compareColumns) {
    const learnerColumns = learner.columns.map(normalizeColumnName);
    const expectedColumns = expected.columns.map(normalizeColumnName);
    const namesMatch = learnerColumns.every((name, index) => name === expectedColumns[index]);
    if (!namesMatch) {
      return {
        passed: false,
        feedback:
          "The rows are correct, but the column names or their order don't match. Check your aliases and SELECT column order.",
      };
    }
  }

  return { passed: true, feedback: "Correct — your SQL produced the expected result." };
}

/**
 * Grade a learner's SQL against a fresh seeded database and a reference solution.
 * Deterministic and shared by the browser worker, tests, and content validator.
 */
export function gradeExercise(SQL: SqlJsStatic, spec: GradeSpec): GradeOutcome {
  let learnerResult: QueryResult;

  // 1. Run the learner attempt on its own fresh copy of the database.
  {
    const db = new SQL.Database();
    try {
      db.run(spec.setupSql);
      try {
        learnerResult = execSql(db, spec.learnerSql);
      } catch (error) {
        return {
          passed: false,
          error: errorMessage(error),
          errorStage: "learner",
          feedback: "Your SQL couldn't run. Read the error message, fix the query, and try again.",
        };
      }

      if (spec.checkSql) {
        try {
          learnerResult = execSql(db, spec.checkSql);
        } catch (error) {
          return {
            passed: false,
            error: errorMessage(error),
            errorStage: "learner",
            feedback:
              "Your SQL ran, but the task's verification query failed. That usually means a table, column, or row required by the task is missing.",
            learnerResult,
            learnerRowCount: learnerResult.rows.length,
          };
        }
      }
    } catch (error) {
      return {
        passed: false,
        error: errorMessage(error),
        errorStage: "solution",
        feedback: "The exercise database could not be prepared.",
      };
    } finally {
      db.close();
    }
  }

  // 2. Compute the expected result from the reference solution.
  let expectedResult: QueryResult;
  {
    const db = new SQL.Database();
    try {
      db.run(spec.setupSql);
      const solutionResult = execSql(db, spec.solutionSql);
      expectedResult = spec.checkSql ? execSql(db, spec.checkSql) : solutionResult;
    } catch (error) {
      throw new Error(`Reference solution failed: ${errorMessage(error)}`);
    } finally {
      db.close();
    }
  }

  // 3. Compare using the task's matching rules.
  const comparison = compareResults(learnerResult, expectedResult, {
    orderMatters: spec.orderMatters,
    compareColumns: spec.compareColumns,
    numericTolerance: spec.numericTolerance,
  });

  return {
    passed: comparison.passed,
    feedback: comparison.feedback,
    learnerResult,
    learnerRowCount: learnerResult.rows.length,
    expectedRowCount: expectedResult.rows.length,
  };
}

export function runQuery(
  SQL: SqlJsStatic,
  setupSql: string,
  sql: string,
  maxRows = 200,
): RunResult {
  const startedAt = Date.now();
  const db = new SQL.Database();
  try {
    db.run(setupSql);
    let result: QueryResult;
    try {
      result = execSql(db, sql);
    } catch (error) {
      throw new Error(errorMessage(error));
    }
    const rowCount = result.rows.length;
    const truncated = rowCount > maxRows;
    return {
      columns: result.columns,
      rows: truncated ? result.rows.slice(0, maxRows) : result.rows,
      rowCount,
      truncated,
      executionMs: Date.now() - startedAt,
    };
  } finally {
    db.close();
  }
}

export function getSchema(SQL: SqlJsStatic, setupSql: string): SchemaInfo {
  const db = new SQL.Database();
  try {
    db.run(setupSql);
    const tableRows = db.exec(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    );
    const names: string[] = tableRows.length
      ? (tableRows[0].values.map((row) => String(row[0])) as string[])
      : [];

    const tables: TableInfo[] = names.map((name) => {
      const quoted = quoteSqlIdentifier(name);
      const info = db.exec(`PRAGMA table_info(${quoted})`);
      const columns: ColumnInfo[] = info.length
        ? info[0].values.map((row) => ({
            name: String(row[1]),
            type: row[2] ? String(row[2]) : "",
            notnull: Number(row[3]) === 1,
            pk: Number(row[5]) > 0,
          }))
        : [];
      const countResult = db.exec(`SELECT COUNT(*) FROM ${quoted}`);
      const rowCount = countResult.length ? Number(countResult[0].values[0][0]) : 0;
      return { name, columns, rowCount };
    });

    return { tables };
  } finally {
    db.close();
  }
}
