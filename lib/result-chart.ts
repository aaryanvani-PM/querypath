import type { QueryResult, SqlValue } from "./sql/types";

export type ChartRow = { label: SqlValue; value: number };

/** Bar charts cap at a dozen rows so labels stay readable. */
export const MAX_CHART_BARS = 12;

export function isNumericValue(value: SqlValue | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** A column is numeric when it contains at least one finite number and no other value type. */
export function isNumericColumn(rows: SqlValue[][], columnIndex: number): boolean {
  let sawNumber = false;
  for (const row of rows) {
    const cell = row[columnIndex];
    if (cell === null || cell === undefined) continue;
    if (!isNumericValue(cell)) return false;
    sawNumber = true;
  }
  return sawNumber;
}

export function getNumericColumns(result: QueryResult): number[] {
  return result.columns
    .map((_, index) => (isNumericColumn(result.rows, index) ? index : -1))
    .filter((index) => index >= 0);
}

/** Label axis: the first column that is not numeric, or -1 when every column is numeric. */
export function getLabelColumn(result: QueryResult, numericColumns: number[]): number {
  const numeric = new Set(numericColumns);
  for (let index = 0; index < result.columns.length; index += 1) {
    if (!numeric.has(index)) return index;
  }
  return -1;
}

/**
 * Charting turns on when the result has a label column, at least one numeric
 * measure, and two or more rows, so grouped totals become visual.
 */
export function canChartResult(result: QueryResult): boolean {
  if (result.columns.length < 2 || result.rows.length < 2) return false;
  const numeric = getNumericColumns(result);
  return numeric.length > 0 && numeric.length < result.columns.length;
}

export function buildChartRows(
  result: QueryResult,
  labelIndex: number,
  measureIndex: number,
  maxBars = MAX_CHART_BARS,
): ChartRow[] {
  if (labelIndex < 0 || measureIndex < 0 || labelIndex === measureIndex) return [];
  const rows: ChartRow[] = [];
  for (const row of result.rows) {
    const value = row[measureIndex];
    if (!isNumericValue(value)) continue;
    rows.push({ label: row[labelIndex] ?? null, value });
    if (rows.length >= maxBars) break;
  }
  return rows;
}

export function formatChartMeasure(value: number): string {
  if (Number.isInteger(value)) return value.toLocaleString("en-US");
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
