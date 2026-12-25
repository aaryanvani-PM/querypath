"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Database, KeyRound, LoaderCircle, Play } from "lucide-react";
import { loadSchema, runSql } from "@/lib/sql/client";
import { quoteSqlIdentifier } from "@/lib/sql/quote";
import type { QueryResult, SchemaInfo, SqlValue } from "@/lib/sql/types";
import { cn } from "@/lib/cn";
import { formatCell } from "./result-table";

type SchemaBrowserProps = {
  setupSql: string;
  className?: string;
  /** When provided, expanded tables show a button that loads a preview query into an editor. */
  onQueryTable?: (sql: string) => void;
  previewRows?: number;
};

type PreviewState =
  | { table: string; rows: SqlValue[][]; totalRows: number }
  | { table: string; error: string };

const SAMPLE_LIMIT = 5;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Interactive dataset browser: tables, row counts, typed columns, and a sample
 * of real rows for the expanded table. Used by the workbench Data tab, the
 * practice playground, and the SQL playground sidebar.
 */
export function SchemaBrowser({
  setupSql,
  className,
  onQueryTable,
  previewRows = SAMPLE_LIMIT,
}: SchemaBrowserProps) {
  const [schema, setSchema] = useState<SchemaInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openTable, setOpenTable] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);

  useEffect(() => {
    let active = true;
    loadSchema(setupSql)
      .then((next) => {
        if (!active) return;
        setSchema(next);
        setOpenTable(next.tables[0]?.name ?? null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(errorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [setupSql]);

  useEffect(() => {
    if (!openTable) return;
    let active = true;
    runSql(
      setupSql,
      `SELECT *\nFROM ${quoteSqlIdentifier(openTable)}\nLIMIT ${previewRows};`,
      previewRows,
    )
      .then((result: QueryResult & { rowCount: number }) => {
        if (!active) return;
        setPreview({
          table: openTable,
          rows: result.rows,
          totalRows: result.rowCount,
        });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setPreview({ table: openTable, error: errorMessage(cause) });
      });
    return () => {
      active = false;
    };
  }, [openTable, previewRows, setupSql]);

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
      <p className={cn("rounded-xl border border-coral-400/50 bg-coral-300/20 px-3 py-2 text-sm text-forest-950", className)}>
        {error}
      </p>
    );
  }

  if (!schema || schema.tables.length === 0) {
    return <p className={cn("px-1 py-4 text-sm text-forest-800/70", className)}>No tables in this dataset.</p>;
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {schema.tables.map((table) => {
        const open = openTable === table.name;
        const activePreview = preview?.table === table.name ? preview : null;
        return (
          <div
            key={table.name}
            className="overflow-hidden rounded-xl border border-forest-900/12 bg-white/70"
          >
            <button
              type="button"
              onClick={() => setOpenTable(open ? null : table.name)}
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
                  {onQueryTable ? (
                    <button
                      type="button"
                      onClick={() =>
                        onQueryTable(
                          `SELECT *\nFROM ${quoteSqlIdentifier(table.name)}\nLIMIT 10;`,
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-forest-900/15 bg-white/85 px-2.5 py-1 text-[10.5px] font-extrabold text-forest-900 transition hover:border-forest-900/30 hover:bg-white"
                    >
                      <Play className="h-3 w-3" aria-hidden="true" />
                      Query this table
                    </button>
                  ) : null}
                </div>

                <div className="scroll-slim max-h-[230px] overflow-auto rounded-xl border border-forest-900/10 bg-white/85">
                  <table className="w-full border-collapse text-left">
                    <thead className="sticky top-0 z-10 bg-cream-100/95 backdrop-blur">
                      <tr>
                        {table.columns.map((column) => (
                          <th
                            key={column.name}
                            scope="col"
                            className="whitespace-nowrap border-b border-forest-900/12 px-2.5 py-1.5 align-bottom"
                          >
                            <span className="flex items-center gap-1 font-mono text-[11px] font-bold text-forest-950">
                              {column.pk ? (
                                <KeyRound
                                  className="h-3 w-3 shrink-0 text-gold-500"
                                  aria-label="Primary key"
                                />
                              ) : null}
                              <span>{column.name}</span>
                            </span>
                            <span className="block font-mono text-[9px] font-semibold uppercase tracking-wide text-forest-700/65">
                              {column.type || "ANY"}
                              {column.pk ? " · PK" : ""}
                              {!column.pk && column.notnull ? " · NOT NULL" : ""}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {!activePreview ? (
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
                      ) : "error" in activePreview ? (
                        <tr>
                          <td
                            colSpan={Math.max(1, table.columns.length)}
                            className="px-2.5 py-3 text-xs font-semibold text-coral-500"
                          >
                            {activePreview.error}
                          </td>
                        </tr>
                      ) : activePreview.rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={Math.max(1, table.columns.length)}
                            className="px-2.5 py-3 text-xs font-semibold text-forest-800/65"
                          >
                            This table has no rows yet. Try inserting one in the editor.
                          </td>
                        </tr>
                      ) : (
                        activePreview.rows.map((row, rowIndex) => (
                          <tr
                            key={rowIndex}
                            className={cn(
                              "border-b border-forest-900/8 last:border-b-0",
                              rowIndex % 2 === 1 && "bg-cream-100/35",
                            )}
                          >
                            {table.columns.map((column, columnIndex) => {
                              const cell = row[columnIndex] ?? null;
                              return (
                                <td
                                  key={column.name}
                                  className={cn(
                                    "max-w-[220px] truncate whitespace-nowrap px-2.5 py-1 font-mono text-[11.5px] text-forest-950",
                                    typeof cell === "number" && "text-right tabular-nums",
                                  )}
                                  title={cell === null ? "NULL" : formatCell(cell)}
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
                {activePreview && !("error" in activePreview) ? (
                  <p className="mt-1.5 px-0.5 text-[10.5px] font-semibold text-forest-700/70 tabular-nums">
                    {activePreview.totalRows === 0
                      ? "0 rows"
                      : activePreview.rows.length < activePreview.totalRows
                        ? `Showing ${activePreview.rows.length} of ${activePreview.totalRows} rows`
                        : `All ${activePreview.totalRows} ${activePreview.totalRows === 1 ? "row" : "rows"} shown`}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
