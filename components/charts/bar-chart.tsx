"use client";

import { useState } from "react";
import {
  buildNumericScale,
  formatChartMeasure,
  scaleLinear,
  type BarDatum,
} from "@/lib/result-chart";
import {
  CHART_COLORS,
  ChartReadout,
  PlotTooltip,
  SVG_FONT,
  truncateLabel,
  useElementWidth,
} from "./chart-kit";

type BarChartProps = {
  bars: BarDatum[];
  /** Total valid rows in the result (bars may be capped). */
  total: number;
  xLabel: string;
  yLabel: string;
};

const ROW_HEIGHT = 30;
const TOP = 10;
const BOTTOM = 24;
const VALUE_GUTTER = 58;

/** Horizontal SVG bar chart with keyboard-focusable bars and a tooltip. */
export function BarChart({ bars, total, xLabel, yLabel }: BarChartProps) {
  const [containerRef, measured] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const width = Math.max(280, measured || 560);
  const height = TOP + Math.max(1, bars.length) * ROW_HEIGHT + BOTTOM;

  if (bars.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-5 text-sm text-forest-800/80">
        No plottable rows for this chart.
      </p>
    );
  }

  const labelWidth = Math.min(Math.max(92, width * 0.26), 176);
  const x0 = labelWidth + 8;
  const x1 = width - VALUE_GUTTER - 8;
  const plotWidth = Math.max(40, x1 - x0);

  const values = bars.map((bar) => bar.value);
  const scale = buildNumericScale(Math.min(...values), Math.max(...values), {
    tickCount: 4,
    includeZero: true,
  });
  const zeroX = scaleLinear(0, scale.min, scale.max, x0, x1);
  const activeBar = active !== null && active < bars.length ? bars[active] : null;

  return (
    <div ref={containerRef} className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="group"
        aria-label={`Bar chart of ${yLabel} by ${xLabel}`}
        style={{ fontFamily: SVG_FONT, display: "block", touchAction: "manipulation" }}
      >
        {/* Grid lines and tick labels */}
        {scale.ticks.map((tick) => {
          const x = scaleLinear(tick, scale.min, scale.max, x0, x1);
          return (
            <g key={tick}>
              <line
                x1={x}
                x2={x}
                y1={TOP - 2}
                y2={TOP + bars.length * ROW_HEIGHT}
                stroke={CHART_COLORS.grid}
                strokeWidth={1}
              />
              <text
                x={x}
                y={height - 6}
                textAnchor="middle"
                fontSize={9.5}
                fill={CHART_COLORS.muted}
              >
                {formatChartMeasure(tick)}
              </text>
            </g>
          );
        })}
        <line
          x1={zeroX}
          x2={zeroX}
          y1={TOP - 2}
          y2={TOP + bars.length * ROW_HEIGHT}
          stroke={CHART_COLORS.axis}
          strokeWidth={1.5}
        />

        {bars.map((bar, index) => {
          const y = TOP + index * ROW_HEIGHT;
          const valueX = scaleLinear(bar.value, scale.min, scale.max, x0, x1);
          const rawWidth = Math.abs(valueX - zeroX);
          const barWidth = bar.value === 0 ? 0 : Math.max(2, rawWidth);
          const barX = bar.value < 0 ? zeroX - barWidth : zeroX;
          const isActive = active === index;
          const negative = bar.value < 0;
          const textAnchor = bar.value < 0 ? "end" : "start";
          const valueTextX = bar.value < 0 ? barX - 5 : barX + barWidth + 5;
          return (
            <g key={`${bar.label}-${index}`}>
              <text
                x={labelWidth}
                y={y + ROW_HEIGHT / 2 + 4}
                textAnchor="end"
                fontSize={11.5}
                fontWeight={700}
                fill={CHART_COLORS.ink}
              >
                {truncateLabel(bar.label, labelWidth - 6)}
              </text>
              <rect
                x={barX}
                y={y + 6}
                width={barWidth}
                height={ROW_HEIGHT - 12}
                rx={5}
                fill={isActive ? CHART_COLORS.barActive : negative ? CHART_COLORS.negative : CHART_COLORS.bar}
                opacity={active === null || isActive ? 1 : 0.55}
                role="img"
                tabIndex={0}
                aria-label={`${bar.label}: ${formatChartMeasure(bar.value)}`}
                onMouseEnter={() => setActive(index)}
                onMouseLeave={() => setActive((current) => (current === index ? null : current))}
                onFocus={() => setActive(index)}
                onBlur={() => setActive((current) => (current === index ? null : current))}
                onClick={() => setActive(index)}
                style={{ cursor: "pointer", outline: "none" }}
              >
                <title>{`${bar.label}: ${formatChartMeasure(bar.value)}`}</title>
              </rect>
              <text
                x={valueTextX}
                y={y + ROW_HEIGHT / 2 + 4}
                textAnchor={textAnchor}
                fontSize={11}
                fontWeight={700}
                fill={CHART_COLORS.ink}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatChartMeasure(bar.value)}
              </text>
            </g>
          );
        })}
      </svg>

      {activeBar && active !== null ? (
        <PlotTooltip
          x={Math.min(width - 60, Math.max(60, labelWidth + plotWidth * 0.5))}
          y={TOP + active * ROW_HEIGHT + 4}
          width={width}
          height={height}
          title={activeBar.label}
          lines={[`${yLabel}: ${formatChartMeasure(activeBar.value)}`]}
        />
      ) : null}

      <ChartReadout
        text={
          activeBar
            ? `${activeBar.label} — ${yLabel}: ${formatChartMeasure(activeBar.value)}`
            : `Hover, tap, or focus a bar for exact values. Showing ${bars.length}${total > bars.length ? ` of ${total}` : ""} ${xLabel} values.`
        }
      />
    </div>
  );
}
