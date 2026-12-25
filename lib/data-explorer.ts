import { quoteSqlIdentifier, quoteSqlLiteral } from "./sql/quote";
import type { SqlValue } from "./sql/types";

/**
 * Pure SQL builders and parsers for the data explorer. Every preview, sort,
 * page, filter, distribution, and stat is a real SQL query executed by the
 * local SQLite worker, so the explorer behaves exactly like the editor.
 */

export const DEFAULT_PAGE_SIZE = 5;
export const FILTER_LIMIT = 50;
export const DISTRIBUTION_LIMIT = 12;
export const SELECTED_COLUMNS_LIMIT = 100;

export type ExplorerSort = {
  column: string;
  dir: "asc" | "desc";
};

export type ColumnStats = {
  name: string;
  filled: number;
  empty: number;
  unique: number;
  min: SqlValue;
  max: SqlValue;
  avg: number | null;
};

export type TableStats = {
  total: number;
  columns: ColumnStats[];
};

export type ExplorerColumn = {
  name: string;
  pk?: boolean;
};

function nonNegativeInt(value: number, fallback = 0): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.floor(value));
}

/** `SELECT COUNT(*)` for the whole table (true total, not the page size). */
export function buildCountSql(table: string): string {
  return `SELECT COUNT(*) AS total\nFROM ${quoteSqlIdentifier(table)};`;
}

/** Preview rows for one page, optionally sorted. */
export function buildTablePageSql(
  table: string,
  options: {
    page?: number;
    pageSize?: number;
    sort?: ExplorerSort | null;
    primaryKey?: string | null;
  } = {},
): string {
  const page = nonNegativeInt(options.page ?? 0);
  const pageSize = Math.max(1, nonNegativeInt(options.pageSize ?? DEFAULT_PAGE_SIZE, DEFAULT_PAGE_SIZE));
  const order: string[] = [];
  const sort = options.sort;
  if (sort) {
    order.push(
      `${quoteSqlIdentifier(sort.column)} ${sort.dir === "desc" ? "DESC" : "ASC"}`,
    );
    if (options.primaryKey && options.primaryKey !== sort.column) {
      order.push(`${quoteSqlIdentifier(options.primaryKey)} ASC`);
    }
  }
  const orderBy = order.length > 0 ? `\nORDER BY ${order.join(", ")}` : "";
  return `SELECT *\nFROM ${quoteSqlIdentifier(table)}${orderBy}\nLIMIT ${pageSize} OFFSET ${page * pageSize};`;
}

/**
 * One query that returns COUNT(*) plus per-column stats in positional order:
 * filled, unique, min, max, and numeric average (NULL for text columns).
 */
export function buildStatsSql(table: string, columns: string[]): string {
  const exprs = ["COUNT(*) AS c_total"];
  columns.forEach((column, index) => {
    const quoted = quoteSqlIdentifier(column);
    exprs.push(`COUNT(${quoted}) AS c_${index}_filled`);
    exprs.push(`COUNT(DISTINCT ${quoted}) AS c_${index}_unique`);
    exprs.push(`MIN(${quoted}) AS c_${index}_min`);
    exprs.push(`MAX(${quoted}) AS c_${index}_max`);
    exprs.push(
      `AVG(CASE WHEN typeof(${quoted}) IN ('integer', 'real') THEN ${quoted} END) AS c_${index}_avg`,
    );
  });
  return `SELECT ${exprs.join(", ")}\nFROM ${quoteSqlIdentifier(table)};`;
}

function toCount(value: SqlValue | undefined): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" || typeof value === "bigint") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function toAvg(value: SqlValue | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** Parses the single row returned by `buildStatsSql`. */
export function parseStatsRow(columns: string[], row: SqlValue[] | undefined): TableStats {
  const total = toCount(row?.[0]);
  const stats: ColumnStats[] = columns.map((name, index) => {
    const base = 1 + index * 5;
    const filled = toCount(row?.[base]);
    return {
      name,
      filled,
      empty: Math.max(0, total - filled),
      unique: toCount(row?.[base + 1]),
      min: row?.[base + 2] ?? null,
      max: row?.[base + 3] ?? null,
      avg: toAvg(row?.[base + 4]),
    };
  });
  return { total, columns: stats };
}

/** Query that replaces the editor SQL with one row per distinct cell value. */
export function buildDistributionSql(
  table: string,
  column: string,
  limit = DISTRIBUTION_LIMIT,
): string {
  const quoted = quoteSqlIdentifier(column);
  return [
    `SELECT ${quoted} AS value, COUNT(*) AS count`,
    `FROM ${quoteSqlIdentifier(table)}`,
    `GROUP BY ${quoted}`,
    "ORDER BY count DESC, value ASC",
    `LIMIT ${Math.max(1, limit)};`,
  ].join("\n");
}

/** Query that replaces the editor SQL with rows matching one cell value. */
export function buildFilterByValueSql(
  table: string,
  column: string,
  value: SqlValue,
  limit = FILTER_LIMIT,
): string {
  const quotedColumn = quoteSqlIdentifier(column);
  const condition =
    value === null ? `${quotedColumn} IS NULL` : `${quotedColumn} = ${quoteSqlLiteral(value)}`;
  return `SELECT *\nFROM ${quoteSqlIdentifier(table)}\nWHERE ${condition}\nLIMIT ${Math.max(1, limit)};`;
}

/** Query returning only the checked columns of a table. */
export function buildSelectedColumnsSql(table: string, columns: string[]): string | null {
  if (columns.length === 0) return null;
  const list = columns.map((column) => quoteSqlIdentifier(column)).join(", ");
  return `SELECT ${list}\nFROM ${quoteSqlIdentifier(table)}\nLIMIT ${SELECTED_COLUMNS_LIMIT};`;
}

/** The canonical "Query this table" SQL used by the explorer button. */
export function buildQueryTableSql(table: string, limit = 10): string {
  return `SELECT *\nFROM ${quoteSqlIdentifier(table)}\nLIMIT ${Math.max(1, limit)};`;
}

/** Maps a SQL column type name to a short human label for stat chips. */
export function statsKindLabel(column: { pk?: boolean; name: string }): string {
  return column.pk ? "primary key" : "column";
}
