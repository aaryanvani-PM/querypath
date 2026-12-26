"use client";

import { useCallback, useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

type ScrollState = "none" | "more" | "end";

/**
 * Wraps rendered markdown tables so wide tables scroll horizontally instead of
 * being silently clipped on small screens. Once the table overflows, it becomes
 * a keyboard-focusable region and shows a short swipe hint on mobile until the
 * learner reaches the last column.
 */
export function ScrollableTable({ children, ...props }: ComponentPropsWithoutRef<"table">) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollState, setScrollState] = useState<ScrollState>("none");

  const update = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    const maxScroll = element.scrollWidth - element.clientWidth;
    if (maxScroll <= 2) {
      setScrollState("none");
    } else if (element.scrollLeft >= maxScroll - 2) {
      setScrollState("end");
    } else {
      setScrollState("more");
    }
  }, []);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    // Measure after layout without calling setState synchronously inside the effect.
    const frame = window.requestAnimationFrame(update);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [update]);

  const scrollable = scrollState !== "none";
  return (
    <div className="table-scroll-wrap">
      <div
        ref={scrollRef}
        onScroll={update}
        tabIndex={scrollable ? 0 : undefined}
        role={scrollable ? "region" : undefined}
        aria-label={scrollable ? "Table, scroll sideways to see every column" : undefined}
        className={cn("table-scroll scroll-slim", scrollable && "table-scroll-overflow")}
      >
        <table {...props}>{children}</table>
      </div>
      {scrollable ? (
        <p className="table-scroll-hint" aria-hidden="true">
          {scrollState === "end" ? "End of table" : "Swipe table sideways →"}
        </p>
      ) : null}
    </div>
  );
}
