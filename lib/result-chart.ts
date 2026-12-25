import type { QueryResult, SqlValue } from "./sql/types";

export type ChartRow = { label: SqlValue; value: number };

/** Bar charts cap at a dozen rows so labels stay readable. */
export const MAX_CHART_BARS = 12;
/** Scatter plots stop at 300 points so 1,000-row results stay smooth. */
export const MAX_SCATTER_POINTS = 300;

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

/* -------------------------------------------------------------------------- */
/* Column profiling                                                            */
/* -------------------------------------------------------------------------- */

export type ColumnKind = "numeric" | "temporal" | "text" | "empty";

export type ColumnProfile = {
  index: number;
  name: string;
  kind: ColumnKind;
  numeric: boolean;
  temporal: boolean;
  distinctCount: number;
  nullCount: number;
  /** Numeric min/max when the column is numeric, otherwise null. */
  min: number | null;
  max: number | null;
};

const TEMPORAL_PATTERN =
  /^\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:[T ]\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

const TEMPORAL_PARTS =
  /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

/** Parses ISO-like date and datetime strings into UTC epoch milliseconds. */
export function parseTemporalValue(value: SqlValue | undefined): number | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!TEMPORAL_PATTERN.test(trimmed)) return null;
  const match = TEMPORAL_PARTS.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hours = match[4] ? Number(match[4]) : 0;
  const minutes = match[5] ? Number(match[5]) : 0;
  const seconds = match[6] ? Number(match[6]) : 0;
  const millis = match[7] ? Number(match[7].slice(0, 3).padEnd(3, "0")) : 0;
  if (month < 1 || month > 12 || day < 1 || day > 31 || hours > 23 || minutes > 59) return null;
  let stamp = Date.UTC(year, month - 1, day, hours, minutes, seconds, millis);
  // Reject rolled-over dates such as 2024-02-31.
  const check = new Date(stamp);
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  const zone = match[8];
  if (zone && zone !== "Z") {
    const sign = zone.startsWith("-") ? -1 : 1;
    const digits = zone.slice(1).replace(":", "");
    const offsetMinutes = Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2, 4));
    stamp -= sign * offsetMinutes * 60_000;
  }
  return Number.isFinite(stamp) ? stamp : null;
}

export function isTemporalColumn(rows: SqlValue[][], columnIndex: number): boolean {
  let sawValue = false;
  for (const row of rows) {
    const cell = row[columnIndex];
    if (cell === null || cell === undefined) continue;
    if (parseTemporalValue(cell) === null) return false;
    sawValue = true;
  }
  return sawValue;
}

/** Summarizes every result column so the chart builder knows what it can plot. */
export function profileColumns(result: QueryResult): ColumnProfile[] {
  return result.columns.map((name, index) => {
    const numericFlags: boolean[] = [];
    const temporalFlags: boolean[] = [];
    const distinct = new Set<string>();
    let nullCount = 0;
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    let sawValue = false;

    for (const row of result.rows) {
      const cell = row[index] ?? null;
      if (cell === null) {
        nullCount += 1;
        continue;
      }
      sawValue = true;
      if (typeof cell === "number" && Number.isFinite(cell)) {
        numericFlags.push(true);
        min = Math.min(min, cell);
        max = Math.max(max, cell);
        distinct.add(String(cell));
      } else {
        numericFlags.push(false);
      }
      if (cell instanceof Uint8Array) {
        temporalFlags.push(false);
        distinct.add(`blob:${cell.length}:${cell[0] ?? 0}:${cell[cell.length - 1] ?? 0}`);
      } else {
        temporalFlags.push(parseTemporalValue(cell) !== null);
        distinct.add(String(cell));
      }
    }

    const numeric = numericFlags.length > 0 && numericFlags.every(Boolean);
    const temporal = !numeric && temporalFlags.length > 0 && temporalFlags.every(Boolean);
    const kind: ColumnKind = numeric
      ? "numeric"
      : temporal
        ? "temporal"
        : sawValue
          ? "text"
          : "empty";
    return {
      index,
      name,
      kind,
      numeric,
      temporal,
      distinctCount: distinct.size,
      nullCount,
      min: numeric ? min : null,
      max: numeric ? max : null,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Chart capabilities                                                          */
/* -------------------------------------------------------------------------- */

export type ChartType = "bar" | "line" | "scatter" | "kpi";

export type ChartPick = { x?: number; y?: number };

export type ChartCapabilities = {
  bar: ChartPick | null;
  line: ChartPick | null;
  scatter: ChartPick | null;
  kpi: ChartPick | null;
};

export const CHART_TYPE_LABELS: Record<ChartType, string> = {
  bar: "Bar",
  line: "Line",
  scatter: "Scatter",
  kpi: "KPI",
};

export function getChartCapabilities(result: QueryResult): ChartCapabilities {
  const profiles = profileColumns(result);
  const numeric = profiles.filter((profile) => profile.kind === "numeric");
  const temporal = profiles.filter((profile) => profile.kind === "temporal");
  const label = profiles.find((profile) => profile.kind !== "numeric" && profile.kind !== "empty");

  let bar: ChartPick | null = null;
  if (result.columns.length >= 2 && result.rows.length >= 2 && label && numeric.length > 0) {
    bar = { x: label.index, y: numeric[0].index };
  }

  let line: ChartPick | null = null;
  if (result.rows.length >= 2) {
    if (temporal.length > 0 && numeric.length > 0) {
      line = { x: temporal[0].index, y: numeric[0].index };
    } else if (numeric.length >= 2) {
      const validX = numeric.find((x) =>
        result.rows.some((row) => isNumericValue(row[x.index])),
      );
      const validY = numeric.find(
        (y) =>
          y.index !== validX?.index &&
          result.rows.some((row) => isNumericValue(row[y.index])),
      );
      if (validX && validY) line = { x: validX.index, y: validY.index };
    }
  }

  let scatter: ChartPick | null = null;
  if (numeric.length >= 2 && result.rows.length >= 2) {
    const points = buildScatterPoints(result, numeric[0].index, numeric[1].index);
    if (points.total >= 2) scatter = { x: numeric[0].index, y: numeric[1].index };
  }

  let kpi: ChartPick | null = null;
  if (result.rows.length === 1 && numeric.length > 0) {
    kpi = { y: numeric[0].index };
  }

  return { bar, line, scatter, kpi };
}

/** The chart type shown first when the learner opens the Chart tab. */
export function getDefaultChartType(capabilities: ChartCapabilities): ChartType | null {
  if (capabilities.bar) return "bar";
  if (capabilities.line) return "line";
  if (capabilities.scatter) return "scatter";
  if (capabilities.kpi) return "kpi";
  return null;
}

export function isChartTypeAvailable(
  capabilities: ChartCapabilities,
  type: ChartType,
): boolean {
  return capabilities[type] !== null;
}

/** Valid X/Y choices for a chart type, keeping the picker options in sync. */
export function getChartAxisOptions(
  result: QueryResult,
  capabilities: ChartCapabilities,
  type: ChartType,
): { xOptions: number[]; yOptions: number[] } {
  const profiles = profileColumns(result);
  const numeric = profiles.filter((profile) => profile.kind === "numeric").map((p) => p.index);
  const temporal = profiles.filter((profile) => profile.kind === "temporal").map((p) => p.index);
  if (type === "bar") {
    const xOptions = profiles
      .filter((profile) => profile.kind === "text" || profile.kind === "temporal")
      .map((profile) => profile.index);
    return { xOptions, yOptions: numeric };
  }
  if (type === "line") {
    const xOptions = [...temporal, ...numeric];
    return { xOptions, yOptions: numeric };
  }
  if (type === "scatter") {
    return { xOptions: numeric, yOptions: numeric };
  }
  return { xOptions: [], yOptions: numeric };
}

/** Whether an X/Y pair can render the given chart type. */
export function canPlotChart(
  result: QueryResult,
  type: ChartType,
  x: number | null,
  y: number | null,
): boolean {
  const profiles = profileColumns(result);
  if (type === "kpi") {
    return result.rows.length === 1 && y !== null && profiles[y]?.kind === "numeric";
  }
  if (x === null || y === null || x === y) return false;
  const xp = profiles[x];
  const yp = profiles[y];
  if (!xp || !yp || yp.kind !== "numeric") return false;
  if (type === "bar") return xp.kind !== "numeric" && xp.kind !== "empty";
  if (type === "line") return xp.kind === "temporal" || xp.kind === "numeric";
  if (type === "scatter") return xp.kind === "numeric";
  return false;
}

/** Picks the best valid X/Y pair for a chart type, or null when unavailable. */
export function resolveChartPick(
  result: QueryResult,
  capabilities: ChartCapabilities,
  type: ChartType,
  x: number | null,
  y: number | null,
): ChartPick | null {
  const fallback = capabilities[type];
  if (!fallback) return null;
  if (type === "kpi") {
    if (y !== null && canPlotChart(result, type, null, y)) return { y };
    return fallback;
  }
  if (x !== null && y !== null && canPlotChart(result, type, x, y)) return { x, y };
  if (y !== null && fallback.x !== undefined && canPlotChart(result, type, fallback.x, y)) {
    return { x: fallback.x, y };
  }
  if (x !== null && fallback.y !== undefined && canPlotChart(result, type, x, fallback.y)) {
    return { x, y: fallback.y };
  }
  return fallback;
}

/* -------------------------------------------------------------------------- */
/* Chart data builders                                                         */
/* -------------------------------------------------------------------------- */

export type BarDatum = { label: string; value: number; raw: SqlValue };

export function labelToText(value: SqlValue | undefined): string {
  if (value === null || value === undefined) return "NULL";
  if (value instanceof Uint8Array) return "<blob>";
  if (typeof value === "number") {
    return Number.isInteger(value)
      ? value.toLocaleString("en-US")
      : value.toLocaleString("en-US", { maximumFractionDigits: 6 });
  }
  return value;
}

/** Builds bar data as text labels so NULL, numbers, and dates all render. */
export function buildBarData(
  result: QueryResult,
  labelIndex: number,
  measureIndex: number,
  maxBars = MAX_CHART_BARS,
): { bars: BarDatum[]; total: number } {
  const bars: BarDatum[] = [];
  let total = 0;
  if (labelIndex < 0 || measureIndex < 0 || labelIndex === measureIndex) {
    return { bars, total };
  }
  for (const row of result.rows) {
    const value = row[measureIndex];
    if (!isNumericValue(value)) continue;
    total += 1;
    if (bars.length < maxBars) {
      bars.push({ label: labelToText(row[labelIndex]), value, raw: row[labelIndex] ?? null });
    }
  }
  return { bars, total };
}

export type SeriesPoint = { x: number; xLabel: string; y: number };

export function buildLineSeries(
  result: QueryResult,
  xIndex: number,
  yIndex: number,
  maxPoints = 500,
): { points: SeriesPoint[]; total: number; temporal: boolean } {
  const profiles = profileColumns(result);
  const temporal = profiles[xIndex]?.kind === "temporal";
  const points: SeriesPoint[] = [];
  let total = 0;
  for (const row of result.rows) {
    const y = row[yIndex];
    if (!isNumericValue(y)) continue;
    let x: number | null = null;
    let xLabel = "";
    if (temporal) {
      x = parseTemporalValue(row[xIndex]);
      if (x === null) continue;
      xLabel = labelToText(row[xIndex]);
    } else {
      const raw = row[xIndex];
      if (!isNumericValue(raw)) continue;
      x = raw;
      xLabel = labelToText(raw);
    }
    total += 1;
    if (points.length < maxPoints) points.push({ x, xLabel, y });
  }
  points.sort((a, b) => a.x - b.x);
  return { points, total, temporal };
}

export type ScatterPoint = { x: number; y: number; label: string };

export function buildScatterPoints(
  result: QueryResult,
  xIndex: number,
  yIndex: number,
  maxPoints = MAX_SCATTER_POINTS,
): { points: ScatterPoint[]; total: number } {
  const points: ScatterPoint[] = [];
  let total = 0;
  if (xIndex < 0 || yIndex < 0 || xIndex === yIndex) return { points, total };
  for (let rowIndex = 0; rowIndex < result.rows.length; rowIndex += 1) {
    const row = result.rows[rowIndex];
    const x = row[xIndex];
    const y = row[yIndex];
    if (!isNumericValue(x) || !isNumericValue(y)) continue;
    total += 1;
    if (points.length < maxPoints) {
      points.push({ x, y, label: `Row ${rowIndex + 1}` });
    }
  }
  return { points, total };
}

export type ChartSummaryColumn = {
  name: string;
  value: SqlValue;
  numeric: boolean;
};

/** KPI cards for a single-row result: every column becomes one metric. */
export function buildKpiCards(result: QueryResult): ChartSummaryColumn[] {
  const row = result.rows[0];
  if (!row) return [];
  return result.columns.map((name, index) => ({
    name,
    value: row[index] ?? null,
    numeric: isNumericValue(row[index]),
  }));
}

/* -------------------------------------------------------------------------- */
/* Scales and formatting                                                       */
/* -------------------------------------------------------------------------- */

export type NumericScale = {
  min: number;
  max: number;
  step: number;
  ticks: number[];
};

function niceStep(rough: number): number {
  if (!Number.isFinite(rough) || rough <= 0) return 1;
  const exponent = Math.floor(Math.log10(rough));
  const fraction = rough / 10 ** exponent;
  const nice =
    fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * 10 ** exponent;
}

/**
 * Builds a "nice" numeric axis: rounded bounds and evenly spaced ticks.
 * Pass `includeZero` for bar charts so bar lengths stay proportional.
 */
export function buildNumericScale(
  dataMin: number,
  dataMax: number,
  options: { tickCount?: number; includeZero?: boolean } = {},
): NumericScale {
  const tickCount = Math.max(2, options.tickCount ?? 5);
  let min = Number.isFinite(dataMin) ? dataMin : 0;
  let max = Number.isFinite(dataMax) ? dataMax : 1;
  if (options.includeZero) {
    min = Math.min(0, min);
    max = Math.max(0, max);
  }
  if (min === max) {
    if (min === 0) {
      min = 0;
      max = 1;
    } else {
      const pad = Math.abs(min) * 0.1 || 1;
      min -= pad;
      max += pad;
      if (options.includeZero) {
        min = Math.min(0, min);
        max = Math.max(0, max);
      }
    }
  }
  const step = niceStep((max - min) / tickCount);
  const niceMin = Math.floor(min / step) * step;
  const niceMax = Math.ceil(max / step) * step;

  const ticks: number[] = [];
  const precision = Math.max(0, Math.ceil(-Math.log10(step)) + 1);
  for (let value = niceMin; value <= niceMax + step / 2; value += step) {
    ticks.push(Number(value.toFixed(precision)));
    if (ticks.length > 50) break;
  }
  return { min: niceMin, max: niceMax, step, ticks };
}

/** Compact axis tick labels: 1,200 → 1.2k, 2,500,000 → 2.5M. */
export function formatAxisValue(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${trimTrailing(value / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${trimTrailing(value / 1_000_000)}M`;
  if (abs >= 10_000) return `${trimTrailing(value / 1_000)}k`;
  if (abs >= 1_000) return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (Number.isInteger(value)) return String(value);
  if (abs < 0.01) return value.toPrecision(2);
  return trimTrailing(Number(value.toFixed(2)));
}

function trimTrailing(value: number): string {
  return value
    .toLocaleString("en-US", { maximumFractionDigits: 2 })
    .replace(/\.0+$/, "");
}

/** Formats a temporal epoch value for tooltips and axis labels. */
export function formatTemporalTick(ms: number): string {
  const date = new Date(ms);
  if (!Number.isFinite(date.getTime())) return String(ms);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();
  if (hours === 0 && minutes === 0) return `${year}-${month}-${day}`;
  return `${year}-${month}-${day} ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/** Maps a number from a data range onto [0, length]; handles flat ranges. */
export function scaleLinear(
  value: number,
  domainMin: number,
  domainMax: number,
  rangeMin: number,
  rangeMax: number,
): number {
  if (domainMax === domainMin) return (rangeMin + rangeMax) / 2;
  const ratio = (value - domainMin) / (domainMax - domainMin);
  return rangeMin + ratio * (rangeMax - rangeMin);
}
