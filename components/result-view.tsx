"use client";

import { useMemo, useState } from "react";
import { BarChart3, Table2 } from "lucide-react";
import {
  buildChartRows,
  canChartResult,
  formatChartMeasure,
  getLabelColumn,
  getNumericColumns,
  MAX_CHART_BARS,
} from "@/lib/result-chart";
import type { QueryResult } from "@/lib/sql/types";
import { cn } from "@/lib/cn";
import { formatCell, ResultTable } from "./result-table";

type ResultViewProps = {
  result: QueryResult;
  className?: string;
};

const VIEW_BTN =
  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] transition";

/**
 * Query result panel with a table view and an automatic bar-chart view.
 * Charting turns on when the result has a label column and at least one
 * numeric column with two or more rows, so grouped totals become visual.
 */
export function ResultView({ result, className }: ResultViewProps) {
  const [view, setView] = useState<"table" | "chart">("table");
  const [pickedMeasure, setPickedMeasure] = useState<number | null>(null);

  const numericIndexes = useMemo(() => getNumericColumns(result), [result]);
  const labelIndex = useMemo(() => getLabelColumn(result, numericIndexes), [result, numericIndexes]);
  const canChart = useMemo(() => canChartResult(result), [result]);
  const numericSet = useMemo(() => new Set(numericIndexes), [numericIndexes]);

  const measureIndex =
    pickedMeasure !== null && numericSet.has(pickedMeasure) && pickedMeasure !== labelIndex
      ? pickedMeasure
      : (numericIndexes[0] ?? -1);

  const chartRows = useMemo(() => {
    if (!canChart || measureIndex < 0 || labelIndex < 0) return [];
    return buildChartRows(result, labelIndex, measureIndex, MAX_CHART_BARS).map((row) => ({
      label: formatCell(row.label),
      value: row.value,
    }));
  }, [canChart, labelIndex, measureIndex, result]);

  const maxMagnitude = chartRows.reduce(
    (max, row) => Math.max(max, Math.abs(row.value)),
    0,
  );
  const showChart = canChart && view === "chart" && chartRows.length > 0;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {canChart ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex rounded-full border border-forest-900/12 bg-cream-100/75 p-0.5"
            role="group"
            aria-label="Result view"
          >
            <button
              type="button"
              onClick={() => setView("table")}
              aria-pressed={view === "table"}
              className={cn(
                VIEW_BTN,
                view === "table"
                  ? "bg-forest-900 text-cream-50 shadow-card"
                  : "text-forest-800/75 hover:text-forest-950",
              )}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setView("chart")}
              aria-pressed={view === "chart"}
              className={cn(
                VIEW_BTN,
                view === "chart"
                  ? "bg-forest-900 text-cream-50 shadow-card"
                  : "text-forest-800/75 hover:text-forest-950",
              )}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Chart
            </button>
          </div>
          {view === "chart" && numericIndexes.length > 1 ? (
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-forest-800">
              Chart value
              <select
                value={measureIndex}
                onChange={(event) => setPickedMeasure(Number(event.target.value))}
                className="rounded-full border border-forest-900/15 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-forest-950"
              >
                {numericIndexes.map((index) => (
                  <option key={index} value={index}>
                    {result.columns[index]}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      ) : null}

      {showChart ? (
        <figure
          aria-label="Result chart"
          className="rounded-xl border border-forest-900/12 bg-white/80 p-3"
        >
          <figcaption className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2 text-[11px] font-bold text-forest-800/80">
            <span className="font-mono uppercase tracking-[0.08em] text-forest-950">
              {result.columns[measureIndex]} by {result.columns[labelIndex]}
            </span>
            <span>
              {chartRows.length < result.rows.length
                ? `First ${chartRows.length} of ${result.rows.length} rows`
                : `${chartRows.length} rows`}
            </span>
          </figcaption>
          <div className="flex flex-col gap-1.5">
            {chartRows.map((row, index) => {
              const width =
                maxMagnitude > 0
                  ? Math.max(row.value === 0 ? 0 : 3, (Math.abs(row.value) / maxMagnitude) * 100)
                  : 0;
              return (
                <div
                  key={`${row.label}-${index}`}
                  className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)] items-center gap-2"
                >
                  <span
                    className="truncate text-[11.5px] font-bold text-forest-900"
                    title={row.label}
                  >
                    {row.label}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="h-5 flex-1 overflow-hidden rounded-md bg-forest-900/6">
                      <div
                        className={cn(
                          "h-full rounded-md transition-[width] duration-300",
                          row.value < 0 ? "bg-coral-500/80" : "bg-forest-700",
                        )}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right font-mono text-[11px] font-bold tabular-nums text-forest-950">
                      {formatChartMeasure(row.value)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-2.5 text-[10.5px] font-semibold text-forest-700/70">
            Bars are scaled to the largest value in the result so patterns pop out.
          </p>
        </figure>
      ) : (
        <ResultTable result={result} />
      )}
    </div>
  );
}
