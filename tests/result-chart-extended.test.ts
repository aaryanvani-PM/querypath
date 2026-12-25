import { describe, expect, it } from "vitest";
import {
  buildBarData,
  buildKpiCards,
  buildLineSeries,
  buildNumericScale,
  buildScatterPoints,
  canPlotChart,
  formatAxisValue,
  formatTemporalTick,
  getChartAxisOptions,
  getChartCapabilities,
  getDefaultChartType,
  parseTemporalValue,
  profileColumns,
  resolveChartPick,
  scaleLinear,
} from "../lib/result-chart";
import type { QueryResult } from "../lib/sql/types";

function q(columns: string[], rows: QueryResult["rows"]): QueryResult {
  return { columns, rows };
}

const sales = q(
  ["sold_on", "region", "revenue", "units", "margin"],
  [
    ["2024-01-05", "North", 120, 3, 0.25],
    ["2024-01-03", "South", 80, 2, 0.2],
    ["2024-01-04", "North", 60, 1, 0.15],
    ["2024-01-02", "East", 95, 4, null],
  ],
);

describe("column profiling", () => {
  it("classifies numeric, temporal, text, and empty columns", () => {
    const profiles = profileColumns(sales);
    expect(profiles.map((profile) => profile.kind)).toEqual([
      "temporal",
      "text",
      "numeric",
      "numeric",
      "numeric",
    ]);
    expect(profiles[0]).toMatchObject({ distinctCount: 4, nullCount: 0, min: null });
    expect(profiles[1]).toMatchObject({ distinctCount: 3, nullCount: 0 });
    expect(profiles[2]).toMatchObject({ min: 60, max: 120, nullCount: 0 });
    expect(profiles[4]).toMatchObject({ min: 0.15, max: 0.25, nullCount: 1 });

    const mixed = profileColumns(
      q(["mix", "empty"], [["2024-01-01", null], ["not a date", null], [5, null]]),
    );
    expect(mixed[0].kind).toBe("text");
    expect(mixed[1].kind).toBe("empty");

    expect(parseTemporalValue("2024-01-05")).toBe(Date.UTC(2024, 0, 5));
    expect(parseTemporalValue("2024-01-05 12:30:00")).toBe(Date.UTC(2024, 0, 5, 12, 30));
    expect(parseTemporalValue("2024-01-05T12:30:00Z")).toBe(Date.UTC(2024, 0, 5, 12, 30));
    expect(parseTemporalValue("January 2024")).toBeNull();
    expect(parseTemporalValue(20240105)).toBeNull();
  });
});

describe("chart capabilities", () => {
  it("picks bar, line, scatter, and KPI defaults from the result shape", () => {
    const caps = getChartCapabilities(sales);
    expect(caps.bar).toEqual({ x: 0, y: 2 });
    expect(caps.line).toEqual({ x: 0, y: 2 });
    expect(caps.scatter).toEqual({ x: 2, y: 3 });
    expect(caps.kpi).toBeNull();
    expect(getDefaultChartType(caps)).toBe("bar");

    const lineOnly = q(
      ["day", "total"],
      [
        ["2024-01-01", 5],
        ["2024-01-02", 8],
        ["2024-01-03", 6],
      ],
    );
    const lineCaps = getChartCapabilities(lineOnly);
    // A date column can also label bars, so bars stay the default here.
    expect(lineCaps.bar).toEqual({ x: 0, y: 1 });
    expect(lineCaps.line).toEqual({ x: 0, y: 1 });
    expect(getDefaultChartType(lineCaps)).toBe("bar");

    const twoNumeric = q(
      ["height", "weight"],
      [
        [160, 60],
        [170, 70],
        [180, 82],
      ],
    );
    expect(getChartCapabilities(twoNumeric)).toEqual({
      bar: null,
      line: { x: 0, y: 1 },
      scatter: { x: 0, y: 1 },
      kpi: null,
    });
    expect(getDefaultChartType(getChartCapabilities(twoNumeric))).toBe("line");

    const single = q(["label", "total"], [["All", 42]]);
    const singleCaps = getChartCapabilities(single);
    expect(singleCaps).toEqual({ bar: null, line: null, scatter: null, kpi: { y: 1 } });
    expect(getDefaultChartType(singleCaps)).toBe("kpi");

    const noNumeric = q(["a", "b"], [["x", "y"], ["z", "w"]]);
    expect(getDefaultChartType(getChartCapabilities(noNumeric))).toBeNull();
  });

  it("lists axis options and validates chart plots", () => {
    const caps = getChartCapabilities(sales);
    expect(getChartAxisOptions(sales, caps, "bar")).toEqual({
      xOptions: [0, 1],
      yOptions: [2, 3, 4],
    });
    expect(getChartAxisOptions(sales, caps, "kpi")).toEqual({ xOptions: [], yOptions: [2, 3, 4] });
    expect(getChartAxisOptions(sales, caps, "line")).toEqual({
      xOptions: [0, 2, 3, 4],
      yOptions: [2, 3, 4],
    });
    expect(getChartAxisOptions(sales, caps, "scatter")).toEqual({
      xOptions: [2, 3, 4],
      yOptions: [2, 3, 4],
    });

    expect(canPlotChart(sales, "bar", 1, 2)).toBe(true);
    expect(canPlotChart(sales, "bar", 2, 2)).toBe(false);
    expect(canPlotChart(sales, "bar", 2, 3)).toBe(false);
    expect(canPlotChart(sales, "line", 0, 2)).toBe(true);
    expect(canPlotChart(sales, "line", 1, 2)).toBe(false);
    expect(canPlotChart(sales, "scatter", 2, 3)).toBe(true);
    expect(canPlotChart(sales, "scatter", 0, 2)).toBe(false);
    expect(canPlotChart(sales, "kpi", null, 2)).toBe(false);
    expect(canPlotChart(q(["n"], [[5]]), "kpi", null, 0)).toBe(true);

    expect(resolveChartPick(sales, caps, "bar", 2, 3)).toEqual({ x: 0, y: 3 });
    expect(resolveChartPick(sales, caps, "bar", 0, 4)).toEqual({ x: 0, y: 4 });
    expect(resolveChartPick(sales, caps, "scatter", 2, 4)).toEqual({ x: 2, y: 4 });
    expect(resolveChartPick(sales, caps, "scatter", 2, 2)).toEqual({ x: 2, y: 3 });
    expect(resolveChartPick(sales, caps, "kpi", null, 2)).toBeNull();
  });
});

describe("chart data builders", () => {
  it("builds labeled bar data and reports the total row count", () => {
    const result = q(
      ["genre", "count"],
      [
        ["Fiction", 4],
        ["Sci-Fi", 3],
        [null, 1],
        ["Poetry", null],
        ["Mystery", 2],
      ],
    );
    const { bars, total } = buildBarData(result, 0, 1, 2);
    expect(total).toBe(4);
    expect(bars).toEqual([
      { label: "Fiction", value: 4, raw: "Fiction" },
      { label: "Sci-Fi", value: 3, raw: "Sci-Fi" },
    ]);
    expect(buildBarData(result, 0, 1).bars[2].label).toBe("NULL");
    expect(buildBarData(result, 1, 1).bars).toEqual([]);
  });

  it("sorts line series by x and skips invalid points", () => {
    const series = buildLineSeries(sales, 0, 2);
    expect(series.temporal).toBe(true);
    expect(series.total).toBe(4);
    expect(series.points.map((point) => point.xLabel)).toEqual([
      "2024-01-02",
      "2024-01-03",
      "2024-01-04",
      "2024-01-05",
    ]);
    expect(series.points.map((point) => point.y)).toEqual([95, 80, 60, 120]);
    expect(series.points[0].x).toBe(Date.UTC(2024, 0, 2));

    // Numeric X can be out of order in the source rows.
    const reordered = q(
      ["x", "y"],
      [
        [3, 9],
        [1, 1],
        [2, null],
        [0, 0],
      ],
    );
    const numericSeries = buildLineSeries(reordered, 0, 1);
    expect(numericSeries.temporal).toBe(false);
    expect(numericSeries.points.map((point) => point.x)).toEqual([0, 1, 3]);
    expect(buildLineSeries(sales, 1, 2).points).toEqual([]);
  });

  it("builds scatter points and caps them", () => {
    const points = buildScatterPoints(sales, 2, 3);
    expect(points.total).toBe(4);
    expect(points.points[0]).toEqual({ x: 120, y: 3, label: "Row 1" });
    expect(buildScatterPoints(sales, 2, 1).points).toEqual([]);
    expect(buildScatterPoints(sales, 2, 2).points).toEqual([]);

    const many = Array.from({ length: 350 }, (_, index) => [index, index * 2]);
    expect(buildScatterPoints(q(["x", "y"], many), 0, 1).points).toHaveLength(300);
  });

  it("builds KPI cards for single-row results", () => {
    const cards = buildKpiCards(q(["label", "total", "avg"], [["All books", 10, 12.5]]));
    expect(cards).toEqual([
      { name: "label", value: "All books", numeric: false },
      { name: "total", value: 10, numeric: true },
      { name: "avg", value: 12.5, numeric: true },
    ]);
    expect(buildKpiCards(q(["a"], []))).toEqual([]);
  });
});

describe("scales and formatting", () => {
  it("builds nice tick scales, including zero-inclusive and flat data", () => {
    const scale = buildNumericScale(3, 97, { tickCount: 5, includeZero: true });
    expect(scale.min).toBe(0);
    expect(scale.max).toBe(100);
    expect(scale.ticks[0]).toBe(0);
    expect(scale.ticks[scale.ticks.length - 1]).toBe(100);
    expect(scale.ticks).toEqual([0, 20, 40, 60, 80, 100]);

    const negative = buildNumericScale(-37, 42, { includeZero: true });
    expect(negative.min).toBeLessThanOrEqual(-37);
    expect(negative.max).toBeGreaterThanOrEqual(42);
    expect(negative.ticks).toContain(0);

    const flat = buildNumericScale(5, 5);
    expect(flat.min).toBeLessThan(5);
    expect(flat.max).toBeGreaterThan(5);

    const zero = buildNumericScale(0, 0, { includeZero: true });
    expect(zero).toMatchObject({ min: 0, max: 1 });

    const decimal = buildNumericScale(0.1, 0.9);
    expect(decimal.ticks.length).toBeGreaterThanOrEqual(2);
    expect(decimal.ticks[0]).toBeLessThanOrEqual(0.1);
    expect(decimal.ticks[decimal.ticks.length - 1]).toBeGreaterThanOrEqual(0.9);
  });

  it("formats compact axis labels, temporal ticks, and maps linear scales", () => {
    expect(formatAxisValue(1200)).toBe("1,200");
    expect(formatAxisValue(12000)).toBe("12k");
    expect(formatAxisValue(2_500_000)).toBe("2.5M");
    expect(formatAxisValue(0.5)).toBe("0.5");
    expect(formatAxisValue(-1500000)).toBe("-1.5M");
    expect(formatAxisValue(0)).toBe("0");

    expect(formatTemporalTick(Date.UTC(2024, 0, 5))).toBe("2024-01-05");
    expect(formatTemporalTick(Date.UTC(2024, 0, 5, 14, 5))).toBe("2024-01-05 14:05");

    expect(scaleLinear(5, 0, 10, 0, 100)).toBe(50);
    expect(scaleLinear(5, 5, 5, 0, 100)).toBe(50);
    expect(scaleLinear(0, 0, 10, 100, 0)).toBe(100);
  });
});
