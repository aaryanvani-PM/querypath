import { describe, expect, it } from "vitest";
import {
  buildChartRows,
  canChartResult,
  formatChartMeasure,
  getLabelColumn,
  getNumericColumns,
  isNumericColumn,
  isNumericValue,
  MAX_CHART_BARS,
} from "../lib/result-chart";
import type { QueryResult } from "../lib/sql/types";

function q(columns: string[], rows: QueryResult["rows"]): QueryResult {
  return { columns, rows };
}

describe("result chart helpers", () => {
  it("identifies numeric values and columns with nullable cells", () => {
    expect(isNumericValue(3.5)).toBe(true);
    expect(isNumericValue(null)).toBe(false);
    expect(isNumericValue("3.5")).toBe(false);
    expect(isNumericValue(Number.NaN)).toBe(false);
    expect(isNumericValue(Number.POSITIVE_INFINITY)).toBe(false);

    expect(isNumericColumn([[1], [null], [2.5]], 0)).toBe(true);
    expect(isNumericColumn([[1], ["two"]], 0)).toBe(false);
    expect(isNumericColumn([[null], [null]], 0)).toBe(false);
  });

  it("finds numeric measures and the first non-numeric label column", () => {
    const result = q(
      ["name", "copies_sold", "rating", "note"],
      [
        ["Salt & Circuit", 4, 4.5, "x"],
        ["Tiny Habitats", 7, 4.8, "y"],
      ],
    );
    const numeric = getNumericColumns(result);
    expect(numeric).toEqual([1, 2]);
    expect(getLabelColumn(result, numeric)).toBe(0);
    expect(getLabelColumn(q(["a", "b"], [[1, 2]]), [0, 1])).toBe(-1);
  });

  it("only offers a chart when labels and measures are both present with 2+ rows", () => {
    expect(
      canChartResult(
        q(["name", "total"], [["A", 1], ["B", 2]]),
      ),
    ).toBe(true);
    expect(canChartResult(q(["name", "total"], [["A", 1]]))).toBe(false);
    expect(canChartResult(q(["name"], [["A"], ["B"]]))).toBe(false);
    expect(canChartResult(q(["name", "total"], [["A", "B"], ["C", "D"]]))).toBe(false);
    expect(canChartResult(q(["a", "b"], [[1, 2], [3, 4]]))).toBe(false);
  });

  it("builds chart rows capped at maxBars, including negative measures", () => {
    const result = q(
      ["region", "delta"],
      [
        ["North", 10],
        ["South", -4],
        ["East", null],
        ["West", 6],
      ],
    );
    expect(buildChartRows(result, 0, 1, 2)).toEqual([
      { label: "North", value: 10 },
      { label: "South", value: -4 },
    ]);
    expect(buildChartRows(result, 0, 1)).toHaveLength(3);
    expect(buildChartRows(result, 1, 1)).toEqual([]);
    expect(buildChartRows(result, -1, 1)).toEqual([]);

    const manyRows = Array.from({ length: 20 }, (_, index) => [`row ${index}`, index]);
    expect(buildChartRows(q(["label", "n"], manyRows), 0, 1)).toHaveLength(MAX_CHART_BARS);
  });

  it("formats measure labels for display", () => {
    expect(formatChartMeasure(1200)).toBe("1,200");
    expect(formatChartMeasure(12.345)).toBe("12.35");
    expect(formatChartMeasure(-0.5)).toBe("-0.5");
  });
});
