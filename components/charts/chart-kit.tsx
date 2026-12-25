"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** Tracks an element's rendered width with ResizeObserver for responsive SVG. */
export function useElementWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let frame = 0;
    const measure = () => {
      const next = Math.round(element.getBoundingClientRect().width);
      setWidth((current) => (current === next ? current : Math.max(0, next)));
    };
    frame = window.requestAnimationFrame(measure);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(element);
    } else {
      window.addEventListener("resize", measure);
    }
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return [ref, width];
}

export const CHART_COLORS = {
  ink: "#10291d",
  muted: "#4a6b5a",
  grid: "rgba(16, 41, 29, 0.12)",
  axis: "rgba(16, 41, 29, 0.3)",
  bar: "#1d4832",
  barActive: "#8cc23a",
  negative: "#e47853",
  line: "#1d4832",
  point: "#22876a",
  pointActive: "#10291d",
  scatter: "#277da6",
} as const;

export const SVG_FONT =
  'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

/** Cuts a label to fit a pixel width, adding an ellipsis when shortened. */
export function truncateLabel(text: string, pixelWidth: number): string {
  const maxChars = Math.max(4, Math.floor(pixelWidth / 6.4));
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

/** Tooltip positioned as a percentage of the plot container. */
export function PlotTooltip({
  x,
  y,
  width,
  height,
  title,
  lines,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  lines: string[];
}) {
  const left = Math.min(92, Math.max(8, (x / Math.max(1, width)) * 100));
  const top = Math.min(96, Math.max(4, (y / Math.max(1, height)) * 100));
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[115%] whitespace-nowrap rounded-lg bg-forest-950 px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-cream-50 shadow-card"
      style={{ left: `${left}%`, top: `${top}%` }}
    >
      <p className="font-bold">{title}</p>
      {lines.map((line) => (
        <p key={line} className="text-cream-100/80">
          {line}
        </p>
      ))}
    </div>
  );
}

/** Visible readout shown beneath every chart for hover, focus, and touch. */
export function ChartReadout({ text }: { text: string }) {
  return (
    <p
      aria-live="polite"
      className="mt-2 min-h-[1.25rem] text-center text-[11px] font-bold text-forest-800"
      data-testid="chart-readout"
    >
      {text}
    </p>
  );
}
