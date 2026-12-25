"use client";

import { useState } from "react";
import {
  buildNumericScale,
  formatAxisValue,
  formatChartMeasure,
  formatTemporalTick,
  scaleLinear,
  type SeriesPoint,
} from "@/lib/result-chart";
import {
  CHART_COLORS,
  ChartReadout,
  PlotTooltip,
  SVG_FONT,
  useElementWidth,
} from "./chart-kit";

type LineChartProps = {
  points: SeriesPoint[];
  total: number;
  temporal: boolean;
  xLabel: string;
  yLabel: string;
};

const HEIGHT = 236;
const MARGIN = { top: 16, right: 18, bottom: 30, left: 50 };

function xTickLabel(point: SeriesPoint, temporal: boolean): string {
  if (!temporal) return formatAxisValue(point.x);
  return formatTemporalTick(point.x);
}

function pickTickIndexes(count: number, maxTicks = 4): number[] {
  if (count <= maxTicks) return Array.from({ length: count }, (_, index) => index);
  const indexes = new Set<number>([0, count - 1]);
  const middle = maxTicks - 2;
  for (let step = 1; step <= middle; step += 1) {
    indexes.add(Math.round((step * (count - 1)) / (middle + 1)));
  }
  return Array.from(indexes).sort((a, b) => a - b);
}

/** SVG line chart for trends over time or ordered numeric values. */
export function LineChart({ points, total, temporal, xLabel, yLabel }: LineChartProps) {
  const [containerRef, measured] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const width = Math.max(280, measured || 560);

  if (points.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-forest-900/20 bg-cream-100/40 px-4 py-5 text-sm text-forest-800/80">
        No plottable points for this line chart.
      </p>
    );
  }

  const plotLeft = MARGIN.left;
  const plotRight = width - MARGIN.right;
  const plotTop = MARGIN.top;
  const plotBottom = HEIGHT - MARGIN.bottom;

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const dataXMin = Math.min(...xs);
  const dataXMax = Math.max(...xs);
  const dataYMin = Math.min(...ys);
  const dataYMax = Math.max(...ys);

  let xMin = dataXMin;
  let xMax = dataXMax;
  if (xMin === xMax) {
    const pad = temporal ? 86_400_000 : Math.abs(xMin) * 0.1 || 1;
    xMin -= pad;
    xMax += pad;
  }
  const yScale = buildNumericScale(dataYMin, dataYMax, {
    tickCount: 4,
    includeZero: dataYMin >= 0,
  });

  const xPos = (value: number) => scaleLinear(value, xMin, xMax, plotLeft, plotRight);
  const yPos = (value: number) => scaleLinear(value, yScale.min, yScale.max, plotBottom, plotTop);

  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${xPos(point.x).toFixed(1)},${yPos(point.y).toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 1
      ? `${path} L${xPos(points[points.length - 1].x).toFixed(1)},${plotBottom} L${xPos(points[0].x).toFixed(1)},${plotBottom} Z`
      : "";

  const tickIndexes = pickTickIndexes(points.length);
  const activePoint = active !== null && active < points.length ? points[active] : null;
  const activeX = active !== null && active < points.length ? xPos(points[active].x) : 0;
  const activeY = active !== null && active < points.length ? yPos(points[active].y) : 0;

  return (
    <div ref={containerRef} className="relative">
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        width="100%"
        height={HEIGHT}
        role="group"
        aria-label={`Line chart of ${yLabel} by ${xLabel}`}
        style={{ fontFamily: SVG_FONT, display: "block", touchAction: "manipulation" }}
      >
        <defs>
          <linearGradient id="line-area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#74d4b2" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#74d4b2" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yScale.ticks.map((tick) => {
          const y = yPos(tick);
          return (
            <g key={tick}>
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

        <line
          x1={plotLeft}
          x2={plotRight}
          y1={plotBottom}
          y2={plotBottom}
          stroke={CHART_COLORS.axis}
          strokeWidth={1.25}
        />

        {tickIndexes.map((index) => (
          <text
            key={index}
            x={Math.min(plotRight - 18, Math.max(plotLeft + 18, xPos(points[index].x)))}
            y={HEIGHT - 9}
            textAnchor="middle"
            fontSize={9.5}
            fill={CHART_COLORS.muted}
          >
            {xTickLabel(points[index], temporal)}
          </text>
        ))}

        {areaPath ? <path d={areaPath} fill="url(#line-area-fill)" /> : null}
        {points.length > 1 ? (
          <path
            d={path}
            fill="none"
            stroke={CHART_COLORS.line}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {activePoint && active !== null ? (
          <line
            x1={activeX}
            x2={activeX}
            y1={plotTop}
            y2={plotBottom}
            stroke={CHART_COLORS.axis}
            strokeDasharray="3 3"
          />
        ) : null}

        {points.map((point, index) => {
          const isActive = active === index;
          const showCircle = points.length <= 40 || isActive || index === 0 || index === points.length - 1;
          const cx = xPos(point.x);
          const cy = yPos(point.y);
          const label = `${xTickLabel(point, temporal)}: ${formatChartMeasure(point.y)}`;
          return (
            <g key={`${point.x}-${index}`}>
              {showCircle ? (
                <circle
                  cx={cx}
                  cy={cy}
                  r={isActive ? 5.5 : points.length <= 40 ? 3.5 : 2.5}
                  fill={isActive ? CHART_COLORS.pointActive : CHART_COLORS.point}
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
                  <title>{label}</title>
                </circle>
              ) : null}
              {/* Larger invisible hit target keeps thin series easy to touch. */}
              {!showCircle ? (
                <circle
                  cx={cx}
                  cy={cy}
                  r={8}
                  fill="transparent"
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
                  <title>{label}</title>
                </circle>
              ) : null}
            </g>
          );
        })}
      </svg>

      {activePoint && active !== null ? (
        <PlotTooltip
          x={activeX}
          y={activeY - 4}
          width={width}
          height={HEIGHT}
          title={xTickLabel(activePoint, temporal)}
          lines={[`${yLabel}: ${formatChartMeasure(activePoint.y)}`]}
        />
      ) : null}

      <ChartReadout
        text={
          activePoint
            ? `${xTickLabel(activePoint, temporal)} — ${yLabel}: ${formatChartMeasure(activePoint.y)}`
            : `Hover, tap, or focus a point for exact values. ${points.length}${total > points.length ? ` of ${total}` : ""} points.`
        }
      />
    </div>
  );
}
