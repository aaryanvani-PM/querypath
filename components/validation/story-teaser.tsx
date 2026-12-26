"use client";

import Link from "next/link";
import { ArrowRight, Headphones, Sparkles, Table2 } from "lucide-react";
import { harborCafesStory } from "@/content/stories/harbor-cafes";
import { StoryStage } from "@/components/story/story-stage";
import { cn } from "@/lib/cn";
import { BTN_PRIMARY, EYEBROW } from "@/lib/theme";
import { trackFunnelEvent } from "@/lib/validation/store";

/**
 * Playable hero showcase on `/start`: drops first-time visitors straight into
 * the voiced Neighborhood Cafés Task 1 manga scene + OR/AND live data board
 * so they experience QueryPath's core differentiator within 15 seconds.
 */
export function StoryTeaser() {
  const beat = harborCafesStory.beats.t1;
  if (!beat) return null;

  return (
    <section className="mt-14" aria-labelledby="story-demo-heading">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className={cn(EYEBROW, "inline-flex items-center gap-1.5")}>
            <Sparkles className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Try the interactive story engine · zero signup
          </p>
          <h2
            id="story-demo-heading"
            className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl"
          >
            SQL taught like a graphic novel, not a textbook.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-800/90 sm:text-base">
            Listen to real stakeholders explain messy data, ask a clarifying question, flip{" "}
            <code className="rounded bg-forest-900/8 px-1 font-mono text-xs font-bold">OR</code>{" "}
            vs{" "}
            <code className="rounded bg-forest-900/8 px-1 font-mono text-xs font-bold">AND</code>{" "}
            on real rows, and then write the query yourself.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 text-[11px] font-bold text-forest-800">
          <span className="inline-flex items-center gap-1 rounded-full border border-forest-900/12 bg-white px-2.5 py-1">
            <Headphones className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Neural voices + SFX
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-forest-900/12 bg-white px-2.5 py-1">
            <Table2 className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Live SQLite board
          </span>
        </div>
      </div>

      <StoryStage
        world={harborCafesStory}
        beat={beat}
        sceneNumber={2}
        sceneCount={harborCafesStory.order.length}
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest-900/10 bg-cream-50/90 px-4 py-3 sm:px-5">
        <p className="text-sm font-semibold text-forest-900">
          Ready to solve this brief against the live <code className="font-mono text-xs font-bold">cafes</code> table?
        </p>
        <Link
          href="/projects/neighborhood-cafes-field-guide?task=t1"
          onClick={() =>
            trackFunnelEvent("start_cta_click", {
              location: "story-teaser",
              target: "neighborhood-cafes-t1",
            })
          }
          className={cn(BTN_PRIMARY, "px-4 py-2.5 text-xs")}
        >
          Open Task 1 in the SQL editor
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
