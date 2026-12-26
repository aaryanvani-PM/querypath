"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Filter,
  KeyRound,
  LoaderCircle,
  Play,
} from "lucide-react";
import { loadSchema, runSql } from "@/lib/sql/client";
import {
  buildDistributionSql,
  buildFilterByValueSql,
  buildQueryTableSql,
  buildSelectedColumnsSql,
  buildStatsSql,
  buildTablePageSql,
  parseStatsRow,
  type ExplorerSort,
  type TableStats,
} from "@/lib/data-explorer";
import type { QueryResult, SchemaInfo, SqlValue, TableInfo } from "@/lib/sql/types";
import { cn } from "@/lib/cn";
import { formatCell } from "./result-table";

export type ApplySqlOptions = {
  label?: string;
  view?: "table" | "chart";
  chartType?: "bar" | "line" | "scatter" | "kpi";
};

type SchemaBrowserProps = {
  setupSql: string;
  /** Preloaded schema (from useSchema). When omitted the explorer loads it. */
  schema?: SchemaInfo | null;
  className?: string;
  /**
   * Replace the editor SQL with a generated query. The caller runs it, records
   * Undo, and (for `view: "chart"`) opens the chart view.
   */
  onApplySql?: (sql: string, options?: ApplySqlOptions) => void;
  /** Older callback for table previews; used when onApplySql is not provided. */
  onQueryTable?: (sql: string) => void;
  previewRows?: number;
  /** Optional initial table to expand when mounted (used by story data cues). */
  defaultOpenTable?: string | null;
  /** Optional column name to highlight inside the open table. */
  highlightedColumn?: string | null;
};

type PreviewState = {
  key: string;
  rows: SqlValue[][];
  error?: string;
};

type StatsState = {
  table: string;
  stats: TableStats;
};

type SelectedCell = {
  column: string;
  value: SqlValue;
  rowIndex: number;
};

const SAMPLE_LIMIT = 5;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function previewKey(table: string, page: number, sort: ExplorerSort | null): string {
  return `${table}|${page}|${sort ? `${sort.column}:${sort.dir}` : ""}`;
}

function formatAvg(avg: number): string {
  return avg.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/**
 * Data explorer: tables, row counts, typed columns, per-column stats, and a
 * real-SQL preview grid with sorting, pagination, column selection, cell
 * actions (filter / distribution chart), and one-click query hand-off.
 */
export function SchemaBrowser({
  setupSql,
  schema: providedSchema,
  className,
  onApplySql,
  onQueryTable,
  previewRows = SAMPLE_LIMIT,
  defaultOpenTable,
  highlightedColumn,
}: SchemaBrowserProps) {
  const usesInternalSchema = providedSchema === undefined;
  const [internalSchema, setInternalSchema] = useState<SchemaInfo | null>(null);
  const [internalError, setInternalError] = useState<string | null>(null);
  const [internalLoading, setInternalLoading] = useState(usesInternalSchema);

  // undefined = default to the first table, null = all collapsed.
  const [openTable, setOpenTable] = useState<string | null | undefined>(defaultOpenTable);
  const [sort, setSort] = useState<ExplorerSort | null>(null);
  const [page, setPage] = useState(0);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [statsState, setStatsState] = useState<StatsState | null>(null);

  useEffect(() => {
    if (!usesInternalSchema) return;
    let active = true;
    loadSchema(setupSql)
      .then((next) => {
        if (!active) return;
        setInternalSchema(next);
        setInternalError(null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setInternalError(errorMessage(cause));
      })
      .finally(() => {
        if (active) setInternalLoading(false);
      });
    return () => {
      active = false;
    };
  }, [setupSql, usesInternalSchema]);

  const schema = usesInternalSchema ? internalSchema : providedSchema;
  const loading = usesInternalSchema ? internalLoading && !schema : schema === null;
  const error = usesInternalSchema ? internalError : null;

  const tables = useMemo(() => schema?.tables ?? [], [schema]);
  const activeTable: TableInfo | null = useMemo(() => {
    if (tables.length === 0) return null;
    if (openTable === null) return null;
    if (openTable === undefined) return tables[0];
    return tables.find((table) => table.name === openTable) ?? tables[0];
  }, [openTable, tables]);
  const activeName = activeTable?.name ?? null;
  const activeColumns = useMemo(() => activeTable?.columns ?? [], [activeTable]);
  const columnsKey = useMemo(
    () => activeColumns.map((column) => column.name).join("\u0001"),
    [activeColumns],
  );
  const primaryKey = useMemo(
    () => activeColumns.find((column) => column.pk)?.name ?? null,
    [activeColumns],
  );

  const activeKey = activeName ? previewKey(activeName, page, sort) : "";
  const activePreview = preview && preview.key === activeKey ? preview : null;
  const activeStats = statsState && statsState.table === activeName ? statsState.stats : null;
  const tableRowCount = activeTable?.rowCount ?? 0;
  const totalRows = activeStats?.total ?? tableRowCount;
  const pageSize = Math.max(1, previewRows);
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const safePage = Math.min(page, pageCount - 1);

  useEffect(() => {
    if (!activeName) return;
    let active = true;
    const key = previewKey(activeName, page, sort);
    const sql = buildTablePageSql(activeName, {
      page,
      pageSize: previewRows,
      sort,
      primaryKey,
    });
    runSql(setupSql, sql, previewRows)
      .then((result: QueryResult & { rowCount: number }) => {
        if (!active) return;
        setPreview({ key, rows: result.rows });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setPreview({ key, rows: [], error: errorMessage(cause) });
      });
    return () => {
      active = false;
    };
  }, [activeName, page, previewRows, primaryKey, setupSql, sort]);

  useEffect(() => {
    if (!activeName || activeColumns.length === 0) return;
    let active = true;
    const columns = activeColumns.map((column) => column.name);
    runSql(setupSql, buildStatsSql(activeName, columns), 1)
      .then((result) => {
        if (!active) return;
        const row = result.rows[0];
        setStatsState({ table: activeName, stats: parseStatsRow(columns, row) });
      })
      .catch(() => {
        // Stats are a bonus; the grid and footer still work from schema counts.
      });
    return () => {
      active = false;
    };
  }, [activeColumns, activeName, columnsKey, setupSql]);

  const applySql = (sql: string, options?: ApplySqlOptions) => {
    if (onApplySql) onApplySql(sql, options);
    else onQueryTable?.(sql);
  };
  const canApply = Boolean(onApplySql || onQueryTable);

  const selectTable = (name: string | null) => {
    setOpenTable(name);
    setSort(null);
    setPage(0);
    setSelectedColumns([]);
    setSelectedCell(null);
  };

  const toggleSort = (column: string) => {
    setSort((current) => {
      if (!current || current.column !== column) return { column, dir: "asc" };
      if (current.dir === "asc") return { column, dir: "desc" };
      return null;
    });
    setPage(0);
    setSelectedCell(null);
  };

  const goToPage = (next: number) => {
    setPage(Math.max(0, Math.min(pageCount - 1, next)));
    setSelectedCell(null);
  };

  const toggleColumn = (name: string) => {
    setSelectedColumns((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
    );
  };

  const toggleCell = (column: string, value: SqlValue, rowIndex: number) => {
    setSelectedCell((current) =>
      current &&
      current.column === column &&
      current.rowIndex === rowIndex &&
      current.value === value
        ? null
        : { column, value, rowIndex },
    );
  };

  if (loading) {
    return (
      <div className={cn("flex items-center gap-2 px-1 py-6 text-sm text-forest-800/70", className)}>
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        Loading schema…
      </div>
    );
  }

  if (error) {
    return (
      <p
        className={cn(
          "rounded-xl border border-coral-400/50 bg-coral-300/20 px-3 py-2 text-sm text-forest-950",
          className,
        )}
      >
        {error}
      </p>
    );
  }

  if (!schema || schema.tables.length === 0) {
    return (
      <p className={cn("px-1 py-4 text-sm text-forest-800/70", className)}>
        No tables in this dataset.
      </p>
    );
  }

  const startRow = totalRows === 0 ? 0 : safePage * pageSize + 1;
  const endRow = Math.min(totalRows, safePage * pageSize + pageSize);

  return (
    <div
      role="region"
      aria-label="Data explorer"
      className={cn("flex flex-col gap-2", className)}
    >
      {schema.tables.map((table) => {
        const open = activeName === table.name;
        const tablePreview = open ? activePreview : null;
        return (
          <div
            key={table.name}
            className="overflow-hidden rounded-xl border border-forest-900/12 bg-white/70"
          >
            <button
              type="button"
              onClick={() => selectTable(open ? null : table.name)}
              aria-expanded={open}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-forest-900/5"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Database className="h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                <span className="truncate font-mono text-[13px] font-bold text-forest-950">
                  {table.name}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="rounded-full bg-forest-900/8 px-2 py-0.5 font-mono text-[11px] font-semibold text-forest-800">
                  {table.rowCount} {table.rowCount === 1 ? "row" : "rows"}
                </span>
                <ChevronDown
                  className={cn("h-4 w-4 text-forest-700 transition-transform", open && "rotate-180")}
                  aria-hidden="true"
                />
              </span>
            </button>

            {open ? (
              <div className="border-t border-forest-900/10 bg-cream-50/45 px-2.5 py-2.5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-forest-700/70">
                    Columns &amp; sample rows
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {canApply && selectedColumns.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const sql = buildSelectedColumnsSql(table.name, selectedColumns);
                          if (sql) applySql(sql, { label: "Query selected columns", view: "table" });
                        }}
                        className="inline-flex min-h-7 items-center gap-1 rounded-full border border-forest-900 bg-forest-900 px-2.5 py-1 text-[10.5px] font-extrabold text-cream-50 transition hover:bg-forest-800"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        Query selected columns ({selectedColumns.length})
                      </button>
                    ) : null}
                    {canApply ? (
                      <button
                        type="button"
                        onClick={() =>
                          applySql(buildQueryTableSql(table.name, 10), {
                            label: "Query this table",
                            view: "table",
                          })
                        }
                        className="inline-flex min-h-7 items-center gap-1 rounded-full border border-forest-900/15 bg-white/85 px-2.5 py-1 text-[10.5px] font-extrabold text-forest-900 transition hover:border-forest-900/30 hover:bg-white"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        Query this table
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Column stats strip */}
                <div
                  className="mb-2 flex flex-wrap items-center gap-1"
                  aria-label={`${table.name} column stats`}
                >
                  {activeStats ? (
                    activeStats.columns.map((column) => (
                      <span
                        key={column.name}
                        title={
                          column.avg !== null
                            ? `${column.name}: ${column.filled} filled, ${column.empty} null, min ${formatCell(column.min)}, max ${formatCell(column.max)}`
                            : `${column.name}: ${column.filled} filled, ${column.empty} null, ${column.unique} distinct`
                        }
                        className="inline-flex items-center rounded-full border border-forest-900/10 bg-white/65 px-2 py-0.5 text-[10px] font-semibold text-forest-700/80"
                      >
                        {`${column.name} · ${column.unique} distinct${
                          column.avg !== null ? ` · avg ${formatAvg(column.avg)}` : ""
                        }${column.empty > 0 ? ` · ${column.empty} null` : ""}`}
                      </span>
                    ))
                  ) : (
                    <span className="inline-flex items-center gap-1 px-0.5 text-[10px] font-semibold text-forest-700/70">
                      <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
                      Profiling columns…
                    </span>
                  )}
                </div>

                {/* Selected cell action bar */}
                {selectedCell && canApply ? (
                  <div className="mb-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-forest-900/12 bg-white/85 px-2.5 py-1.5">
                    <span className="font-mono text-[10.5px] font-bold text-forest-950">
                      {selectedCell.column} ={" "}
                      {selectedCell.value === null ? "NULL" : formatCell(selectedCell.value)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        applySql(
                          buildFilterByValueSql(
                            table.name,
                            selectedCell.column,
                            selectedCell.value,
                          ),
                          { label: "Filter by this value", view: "table" },
                        )
                      }
                      className="inline-flex min-h-7 items-center gap-1 rounded-full bg-forest-900 px-2.5 py-1 text-[10.5px] font-extrabold text-cream-50 transition hover:bg-forest-800"
                    >
                      <Filter className="h-3 w-3" aria-hidden="true" />
                      Filter by this value
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        applySql(buildDistributionSql(table.name, selectedCell.column), {
                          label: `Chart distribution of ${selectedCell.column}`,
                          view: "chart",
                        })
                      }
                      className="inline-flex min-h-7 items-center gap-1 rounded-full border border-forest-900/15 bg-white px-2.5 py-1 text-[10.5px] font-extrabold text-forest-900 transition hover:border-forest-900/30"
                    >
                      <BarChart3 className="h-3 w-3" aria-hidden="true" />
                      Chart distribution of {selectedCell.column}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCell(null)}
                      className="ml-auto inline-flex min-h-7 items-center rounded-full px-2.5 py-1 text-[10.5px] font-bold text-forest-700/75 transition hover:bg-forest-900/8 hover:text-forest-950"
                    >
                      Clear
                    </button>
                  </div>
                ) : null}

                <div className="scroll-slim max-h-[260px] overflow-auto rounded-xl border border-forest-900/10 bg-white/85">
                  <table className="w-full border-collapse text-left">
                    <thead className="sticky top-0 z-10 bg-cream-100/95 backdrop-blur">
                      <tr>
                        {table.columns.map((column) => {
                          const activeSort = sort?.column === column.name ? sort.dir : null;
                          const checked = selectedColumns.includes(column.name);
                          const isHighlighted =
                            highlightedColumn === column.name &&
                            (!defaultOpenTable || defaultOpenTable === table.name);
                          return (
                            <th
                              key={column.name}
                              scope="col"
                              data-highlighted={isHighlighted ? "true" : undefined}
                              className={cn(
                                "whitespace-nowrap border-b border-forest-900/12 px-2.5 py-1.5 align-bottom transition-colors",
                                isHighlighted &&
                                  "bg-gold-300/35 shadow-[inset_0_-2px_0_0_#b3821c]",
                              )}
                            >
                              <span className="flex items-center gap-1">
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={checked}
                                  aria-label={`Select ${column.name} column`}
                                  onClick={() => toggleColumn(column.name)}
                                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition hover:bg-forest-900/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
                                >
                                  <span
                                    className={cn(
                                      "flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border transition",
                                      checked
                                        ? "border-forest-900 bg-forest-900 text-lime-300"
                                        : "border-forest-900/30 bg-white",
                                    )}
                                    aria-hidden="true"
                                  >
                                    {checked ? <Check className="h-2.5 w-2.5" strokeWidth={4} /> : null}
                                  </span>
                                </button>
                                {column.pk ? (
                                  <KeyRound
                                    className="h-3 w-3 shrink-0 text-gold-500"
                                    aria-label="Primary key"
                                  />
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => toggleSort(column.name)}
                                  aria-label={`Sort by ${column.name}${
                                    activeSort === "asc"
                                      ? ", ascending"
                                      : activeSort === "desc"
                                        ? ", descending"
                                        : ""
                                  }`}
                                  className="inline-flex min-h-6 items-center gap-1 rounded font-mono text-[11px] font-bold text-forest-950 transition hover:text-forest-700"
                                >
                                  <span>{column.name}</span>
                                  {activeSort === "asc" ? (
                                    <ArrowUp className="h-3 w-3" aria-hidden="true" />
                                  ) : activeSort === "desc" ? (
                                    <ArrowDown className="h-3 w-3" aria-hidden="true" />
                                  ) : (
                                    <ArrowUpDown
                                      className="h-3 w-3 text-forest-700/40"
                                      aria-hidden="true"
                                    />
                                  )}
                                </button>
                                {canApply ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      applySql(buildDistributionSql(table.name, column.name), {
                                        label: `Chart distribution of ${column.name}`,
                                        view: "chart",
                                      })
                                    }
                                    aria-label={`Chart distribution of ${column.name}`}
                                    title={`Chart distribution of ${column.name}`}
                                    className="flex h-6 w-6 items-center justify-center rounded-full text-forest-700/55 transition hover:bg-forest-900/8 hover:text-forest-950"
                                  >
                                    <BarChart3 className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                ) : null}
                              </span>
                              <span className="block font-mono text-[9px] font-semibold uppercase tracking-wide text-forest-700/65">
                                {column.type || "ANY"}
                                {column.pk ? " · PK" : ""}
                                {!column.pk && column.notnull ? " · NOT NULL" : ""}
                              </span>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {!tablePreview ? (
                        <tr>
                          <td
                            colSpan={Math.max(1, table.columns.length)}
                            className="px-2.5 py-3 text-xs font-semibold text-forest-800/70"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              Loading sample rows…
                            </span>
                          </td>
                        </tr>
                      ) : tablePreview.error ? (
                        <tr>
                          <td
                            colSpan={Math.max(1, table.columns.length)}
                            className="px-2.5 py-3 text-xs font-semibold text-coral-500"
                          >
                            {tablePreview.error}
                          </td>
                        </tr>
                      ) : tablePreview.rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={Math.max(1, table.columns.length)}
                            className="px-2.5 py-3 text-xs font-semibold text-forest-800/65"
                          >
                            This table has no rows yet. Try inserting one in the editor.
                          </td>
                        </tr>
                      ) : (
                        tablePreview.rows.map((row, rowIndex) => (
                          <tr
                            key={rowIndex}
                            className={cn(
                              "border-b border-forest-900/8 last:border-b-0",
                              rowIndex % 2 === 1 && "bg-cream-100/35",
                            )}
                          >
                            {table.columns.map((column, columnIndex) => {
                              const cell = row[columnIndex] ?? null;
                              const isSelected =
                                selectedCell?.column === column.name &&
                                selectedCell.rowIndex === rowIndex;
                              const isHighlighted =
                                highlightedColumn === column.name &&
                                (!defaultOpenTable || defaultOpenTable === table.name);
                              return (
                                <td
                                  key={column.name}
                                  tabIndex={0}
                                  onClick={() => toggleCell(column.name, cell, rowIndex)}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                      event.preventDefault();
                                      toggleCell(column.name, cell, rowIndex);
                                    }
                                  }}
                                  title={
                                    cell === null
                                      ? "NULL — click for cell actions"
                                      : `${formatCell(cell)} — click for cell actions`
                                  }
                                  className={cn(
                                    "max-w-[220px] cursor-pointer truncate whitespace-nowrap px-2.5 py-1.5 font-mono text-[11.5px] text-forest-950 transition hover:bg-lime-200/50",
                                    typeof cell === "number" && "text-right tabular-nums",
                                    isHighlighted && "bg-gold-300/18",
                                    isSelected &&
                                      "bg-lime-200/70 shadow-[inset_0_0_0_1.5px_#7aa52f]",
                                  )}
                                >
                                  {cell === null ? (
                                    <span className="font-sans text-[10px] font-bold uppercase tracking-wide text-forest-900/40">
                                      NULL
                                    </span>
                                  ) : (
                                    formatCell(cell)
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <p className="text-[10.5px] font-semibold text-forest-700/70 tabular-nums">
                    {totalRows === 0
                      ? "0 rows"
                      : tablePreview && tablePreview.rows.length > 0
                        ? `Showing ${startRow}–${Math.min(endRow, totalRows)} of ${totalRows} ${totalRows === 1 ? "row" : "rows"}`
                        : tablePreview
                          ? "0 rows"
                          : "Loading rows…"}
                    {sort
                      ? ` · sorted by ${sort.column} ${sort.dir === "asc" ? "↑" : "↓"}`
                      : ""}
                  </p>
                  {pageCount > 1 ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => goToPage(safePage - 1)}
                        disabled={safePage <= 0}
                        aria-label="Previous page"
                        className="inline-flex min-h-7 items-center gap-0.5 rounded-full border border-forest-900/15 bg-white/85 px-2.5 py-0.5 text-[10.5px] font-bold text-forest-900 transition hover:border-forest-900/30 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft className="h-3 w-3" aria-hidden="true" />
                        Prev
                      </button>
                      <span className="px-1 font-mono text-[10px] font-bold text-forest-800 tabular-nums">
                        {safePage + 1}/{pageCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => goToPage(safePage + 1)}
                        disabled={safePage >= pageCount - 1}
                        aria-label="Next page"
                        className="inline-flex min-h-7 items-center gap-0.5 rounded-full border border-forest-900/15 bg-white/85 px-2.5 py-0.5 text-[10.5px] font-bold text-forest-900 transition hover:border-forest-900/30 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next
                        <ChevronRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
