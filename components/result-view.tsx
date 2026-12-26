"use client";

import { useMemo, useState } from "react";
import { BarChart3, Table2 } from "lucide-react";
import {
  buildBarData,
  buildKpiCards,
  buildLineSeries,
  buildScatterPoints,
  CHART_TYPE_LABELS,
  getChartAxisOptions,
  getChartCapabilities,
  getDefaultChartType,
  resolveChartPick,
  type ChartType,
} from "@/lib/result-chart";
import type { QueryResult } from "@/lib/sql/types";
import { cn } from "@/lib/cn";
import { BarChart } from "./charts/bar-chart";
import { KpiCards } from "./charts/kpi-cards";
import { LineChart } from "./charts/line-chart";
import { ScatterChart } from "./charts/scatter-chart";
import { ResultTable } from "./result-table";

type ResultViewProps = {
  result: QueryResult;
  className?: string;
  /** Initial view; defaults to the table. */
  initialView?: "table" | "chart";
  /** Chart type to start on when the chart view opens. */
  initialChartType?: ChartType;
  /** Extra classes for the table viewport (for example a taller playground table). */
  tableClassName?: string;
};

const VIEW_BTN =
  "inline-flex min-h-7 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] transition";
const CHIP_BTN =
  "inline-flex min-h-7 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700";
const SELECT_CLASS =
  "min-h-7 rounded-full border border-forest-900/15 bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-forest-950";

const CHART_TYPES: ChartType[] = ["bar", "line", "scatter", "kpi"];

/**
 * Query result panel: table plus a chart builder with bar, line, scatter, and
 * KPI views. Charts are hand-built SVG so they add no dependencies, respond to
 * container width, and support hover, tap, and keyboard focus tooltips.
 */
export function ResultView({
  result,
  className,
  initialView = "table",
  initialChartType,
  tableClassName,
}: ResultViewProps) {
  const [view, setView] = useState<"table" | "chart">(initialView);
  const [pickedType, setPickedType] = useState<ChartType | null>(initialChartType ?? null);
  const [pickedX, setPickedX] = useState<number | null>(null);
  const [pickedY, setPickedY] = useState<number | null>(null);

  const capabilities = useMemo(() => getChartCapabilities(result), [result]);
  const availableTypes = useMemo(
    () => CHART_TYPES.filter((type) => capabilities[type] !== null),
    [capabilities],
  );
  const defaultType = useMemo(() => getDefaultChartType(capabilities), [capabilities]);
  const effectiveType: ChartType | null =
    pickedType && capabilities[pickedType] ? pickedType : defaultType;

  const pick = useMemo(() => {
    if (!effectiveType) return null;
    return resolveChartPick(result, capabilities, effectiveType, pickedX, pickedY);
  }, [capabilities, effectiveType, pickedX, pickedY, result]);

  const axisOptions = useMemo(() => {
    if (!effectiveType) return { xOptions: [] as number[], yOptions: [] as number[] };
    return getChartAxisOptions(result, capabilities, effectiveType);
  }, [capabilities, effectiveType, result]);

  // Keep the two axis pickers from offering the same column when alternatives exist.
  const xChoices = axisOptions.xOptions.filter(
    (index) => index !== pick?.y || axisOptions.xOptions.length === 1,
  );
  const yChoices = axisOptions.yOptions.filter(
    (index) => index !== pick?.x || axisOptions.yOptions.length === 1,
  );

  const canToggle = availableTypes.length > 0;
  const showChart = canToggle && view === "chart" && effectiveType !== null && pick !== null;

  const chooseType = (type: ChartType) => {
    setPickedType(type);
    setPickedX(null);
    setPickedY(null);
  };

  const xName = pick?.x !== undefined ? result.columns[pick.x] : "";
  const yName = pick?.y !== undefined ? result.columns[pick.y] : "";

  let chartBody: React.ReactNode = null;
  let chartTitle = "";
  let chartNote = "";

  if (showChart && effectiveType && pick) {
    if (effectiveType === "bar" && pick.x !== undefined && pick.y !== undefined) {
      const { bars, total } = buildBarData(result, pick.x, pick.y);
      chartTitle = `${yName} by ${xName}`;
      chartNote = total > bars.length ? `First ${bars.length} of ${total} rows` : `${bars.length} rows`;
      chartBody = <BarChart bars={bars} total={total} xLabel={xName} yLabel={yName} />;
    } else if (effectiveType === "line" && pick.x !== undefined && pick.y !== undefined) {
      const series = buildLineSeries(result, pick.x, pick.y);
      chartTitle = `${yName} by ${xName}`;
      chartNote = `${series.points.length}${series.total > series.points.length ? ` of ${series.total}` : ""} points`;
      chartBody = (
        <LineChart
          points={series.points}
          total={series.total}
          temporal={series.temporal}
          xLabel={xName}
          yLabel={yName}
        />
      );
    } else if (effectiveType === "scatter" && pick.x !== undefined && pick.y !== undefined) {
      const scatter = buildScatterPoints(result, pick.x, pick.y);
      chartTitle = `${yName} vs ${xName}`;
      chartNote = `${scatter.points.length}${scatter.total > scatter.points.length ? ` of ${scatter.total}` : ""} points`;
      chartBody = (
        <ScatterChart
          points={scatter.points}
          total={scatter.total}
          xLabel={xName}
          yLabel={yName}
        />
      );
    } else if (effectiveType === "kpi") {
      const cards = buildKpiCards(result);
      chartTitle = "Single-row summary";
      chartNote = "1 row";
      chartBody = <KpiCards cards={cards} />;
    }
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {canToggle ? (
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

          {showChart && effectiveType ? (
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-full border border-forest-900/12 bg-cream-100/75 p-0.5"
                role="group"
                aria-label="Chart type"
              >
                {availableTypes.map((type) => {
                  const active = type === effectiveType;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => chooseType(type)}
                      aria-pressed={active}
                      className={cn(
                        CHIP_BTN,
                        active
                          ? "border-forest-900 bg-forest-900 text-cream-50"
                          : "border-transparent text-forest-800/75 hover:text-forest-950",
                      )}
                    >
                      {CHART_TYPE_LABELS[type]}
                    </button>
                  );
                })}
              </div>

              {effectiveType !== "kpi" && xChoices.length > 1 ? (
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-forest-800">
                  X axis
                  <select
                    value={pick?.x ?? ""}
                    onChange={(event) => setPickedX(Number(event.target.value))}
                    className={SELECT_CLASS}
                  >
                    {xChoices.map((index) => (
                      <option key={index} value={index}>
                        {result.columns[index]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              {yChoices.length > 1 ? (
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-forest-800">
                  {effectiveType === "kpi" ? "KPI" : "Y axis"}
                  <select
                    value={pick?.y ?? ""}
                    onChange={(event) => setPickedY(Number(event.target.value))}
                    className={SELECT_CLASS}
                  >
                    {yChoices.map((index) => (
                      <option key={index} value={index}>
                        {result.columns[index]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {showChart ? (
        <figure
          aria-label="Result chart"
          className="rounded-xl border border-forest-900/12 bg-white/80 p-3"
        >
          <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-[11px] font-bold text-forest-800/80">
            <span className="font-mono uppercase tracking-[0.08em] text-forest-950">
              {chartTitle}
            </span>
            <span>{chartNote}</span>
          </figcaption>
          {chartBody}
        </figure>
      ) : (
        <ResultTable result={result} className={tableClassName} />
      )}
    </div>
  );
}
