"use client";

import { useState } from "react";
import {
  buildNumericScale,
  formatAxisValue,
  formatChartMeasure,
  scaleLinear,
  type ScatterPoint,
} from "@/lib/result-chart";
import {
  CHART_COLORS,
  ChartReadout,
  PlotTooltip,
  SVG_FONT,
  useElementWidth,
} from "./chart-kit";

type ScatterChartProps = {
  points: ScatterPoint[];
  total: number;
  xLabel: string;
  yLabel: string;
};

const HEIGHT = 244;
const MARGIN = { top: 16, right: 18, bottom: 34, left: 50 };

/** SVG scatter plot for comparing two numeric columns. */
export function ScatterChart({ points, total, xLabel, yLabel }: ScatterChartProps) {
  const [containerRef, measured] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const width = Math.max(280, measured || 560);

  if (points.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-5 text-sm text-forest-800/80">
        No plottable points for this scatter plot.
      </p>
    );
  }

  const plotLeft = MARGIN.left;
  const plotRight = width - MARGIN.right;
  const plotTop = MARGIN.top;
  const plotBottom = HEIGHT - MARGIN.bottom;

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const xScale = buildNumericScale(Math.min(...xs), Math.max(...xs), { tickCount: 4 });
  const yScale = buildNumericScale(Math.min(...ys), Math.max(...ys), {
    tickCount: 4,
    includeZero: Math.min(...ys) >= 0,
  });

  const xPos = (value: number) => scaleLinear(value, xScale.min, xScale.max, plotLeft, plotRight);
  const yPos = (value: number) => scaleLinear(value, yScale.min, yScale.max, plotBottom, plotTop);

  const activePoint = active !== null && active < points.length ? points[active] : null;
  const xTickStep = xScale.max - xScale.min > 0 ? xScale.ticks.length : 0;
  const maxXTicks = Math.max(2, Math.floor((plotRight - plotLeft) / 58));
  const xTicks =
    xTickStep <= maxXTicks
      ? xScale.ticks
      : xScale.ticks.filter((_, index) => index % Math.ceil(xTickStep / maxXTicks) === 0);

  return (
    <div ref={containerRef} className="relative">
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        width="100%"
        height={HEIGHT}
        role="group"
        aria-label={`Scatter plot of ${yLabel} against ${xLabel}`}
        style={{ fontFamily: SVG_FONT, display: "block", touchAction: "manipulation" }}
      >
        {yScale.ticks.map((tick) => {
          const y = yPos(tick);
          return (
            <g key={`y-${tick}`}>
              <line
                x1={plotLeft}
                x2={plotRight}
                y1={y}
                y2={y}
                stroke={CHART_COLORS.grid}
                strokeWidth={1}
              />
              <text
                x={plotLeft - 7}
                y={y + 3.5}
                textAnchor="end"
                fontSize={9.5}
                fill={CHART_COLORS.muted}
              >
                {formatAxisValue(tick)}
              </text>
            </g>
          );
        })}

        {xTicks.map((tick) => {
          const x = xPos(tick);
          return (
            <g key={`x-${tick}`}>
              <line
                x1={x}
                x2={x}
                y1={plotTop}
                y2={plotBottom}
                stroke={CHART_COLORS.grid}
                strokeWidth={1}
              />
              <text
                x={x}
                y={HEIGHT - 13}
                textAnchor="middle"
                fontSize={9.5}
                fill={CHART_COLORS.muted}
              >
                {formatAxisValue(tick)}
              </text>
            </g>
          );
        })}

        <line
          x1={plotLeft}
          x2={plotRight}
          y1={plotBottom}
          y2={plotBottom}
          stroke={CHART_COLORS.axis}
          strokeWidth={1.25}
        />

        <text x={plotRight} y={HEIGHT - 1} textAnchor="end" fontSize={9} fill={CHART_COLORS.muted}>
          {xLabel}
        </text>
        <text x={4} y={11} textAnchor="start" fontSize={9} fill={CHART_COLORS.muted}>
          {yLabel}
        </text>

        {points.map((point, index) => {
          const isActive = active === index;
          const label = `${xLabel} ${formatChartMeasure(point.x)}, ${yLabel} ${formatChartMeasure(point.y)}`;
          return (
            <circle
              key={`${point.label}-${index}`}
              cx={xPos(point.x)}
              cy={yPos(point.y)}
              r={isActive ? 6.5 : 4.5}
              fill={isActive ? CHART_COLORS.pointActive : CHART_COLORS.scatter}
              fillOpacity={isActive ? 1 : 0.72}
              stroke="#ffffff"
              strokeWidth={isActive ? 2 : 1}
              role="img"
              tabIndex={0}
              aria-label={label}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive((current) => (current === index ? null : current))}
              onFocus={() => setActive(index)}
              onBlur={() => setActive((current) => (current === index ? null : current))}
              onClick={() => setActive(index)}
              style={{ cursor: "pointer", outline: "none" }}
            >
              <title>{`${point.label}: ${label}`}</title>
            </circle>
          );
        })}
      </svg>

      {activePoint && active !== null ? (
        <PlotTooltip
          x={xPos(activePoint.x)}
          y={yPos(activePoint.y) - 4}
          width={width}
          height={HEIGHT}
          title={activePoint.label}
          lines={[
            `${xLabel}: ${formatChartMeasure(activePoint.x)}`,
            `${yLabel}: ${formatChartMeasure(activePoint.y)}`,
          ]}
        />
      ) : null}

      <ChartReadout
        text={
          activePoint
            ? `${activePoint.label} — ${xLabel}: ${formatChartMeasure(activePoint.x)}, ${yLabel}: ${formatChartMeasure(activePoint.y)}`
            : `Hover, tap, or focus a dot for exact values. ${points.length}${total > points.length ? ` of ${total}` : ""} points.`
        }
      />
    </div>
  );
}
