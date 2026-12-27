"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import { dismissWeakArea, readWeakAreas, type WeakAreaItem } from "@/lib/weak-areas";
import { cn } from "@/lib/cn";
import { CARD, EYEBROW } from "@/lib/theme";

/**
 * Home dashboard "5-minute review" widget surfacing SQL steps where the
 * learner previously missed a Check or needed a Hint. Hidden when empty so
 * brand-new accounts stay focused on the main path.
 */
export function WeakAreaReview() {
  const [items, setItems] = useState<WeakAreaItem[]>([]);

  useEffect(() => {
    // Read after mount to avoid hydration mismatches in static exports.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(readWeakAreas().items.slice(0, 4));
  }, []);

  if (items.length === 0) return null;

  const handleDismiss = (item: WeakAreaItem) => {
    const next = dismissWeakArea(item.itemType, item.itemId, item.stepId);
    setItems(next.items.slice(0, 4));
  };

  return (
    <section
      className={cn(CARD, "mt-10 border-gold-400/45 bg-gold-300/15 p-5 sm:p-6")}
      aria-labelledby="weak-review-heading"
      data-testid="weak-area-review"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={cn(EYEBROW, "flex items-center gap-1.5 text-[#6b4a0d]")}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            5-minute review queue
          </p>
          <h2 id="weak-review-heading" className="mt-0.5 font-display text-xl font-semibold text-forest-950">
            Revisit what tripped you up
          </h2>
        </div>
        <span className="rounded-full bg-gold-400/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#5c420d]">
          {items.length} queued
        </span>
      </div>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li
            key={item.key}
            className="flex items-center justify-between gap-3 rounded-2xl border border-forest-900/10 bg-white/90 px-3.5 py-2.5"
          >
            <Link
              href={item.href}
              className="group min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
            >
              <p className="truncate text-sm font-bold text-forest-950 group-hover:text-forest-700">
                {item.title}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-forest-700">
                {item.reason === "failed-check" ? "Missed check" : "Used hint"} · {item.attempts}{" "}
                {item.attempts === 1 ? "time" : "times"}
              </p>
            </Link>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleDismiss(item)}
                title="Mark reviewed"
                aria-label={`Mark ${item.title} reviewed`}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-forest-900/15 bg-white text-forest-800 transition hover:bg-lime-200/70"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <Link
                href={item.href}
                aria-label={`Open ${item.title}`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-forest-900 text-lime-300 transition hover:bg-forest-800"
              >
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
