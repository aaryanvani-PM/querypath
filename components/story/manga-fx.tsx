"use client";

import type { StoryBackdropId } from "@/lib/story/types";
import { cn } from "@/lib/cn";

type MangaFxProps = {
  backdrop: StoryBackdropId;
  sfx?: string;
  solved?: boolean;
  /** Changing this key triggers a fresh manga pop burst on line advance. */
  triggerKey: string | number;
};

const MOTES = [
  { left: "14%", top: "24%", size: 5, delay: "0s", dur: "6.5s" },
  { left: "28%", top: "48%", size: 4, delay: "-1.8s", dur: "7.2s" },
  { left: "44%", top: "20%", size: 6, delay: "-3.1s", dur: "8s" },
  { left: "58%", top: "38%", size: 4, delay: "-0.9s", dur: "6.8s" },
  { left: "72%", top: "22%", size: 5, delay: "-4.2s", dur: "7.6s" },
  { left: "84%", top: "44%", size: 4, delay: "-2.3s", dur: "6.2s" },
];

const BOKEH = [
  { left: "12%", top: "14%", size: 34, delay: "0s" },
  { left: "36%", top: "10%", size: 28, delay: "-1.1s" },
  { left: "62%", top: "12%", size: 38, delay: "-2.2s" },
  { left: "86%", top: "16%", size: 30, delay: "-0.6s" },
];

const CONFETTI = [
  { left: "18%", color: "#f4dc9c", delay: "0s", rot: "-18deg" },
  { left: "32%", color: "#c2ec5f", delay: "0.08s", rot: "22deg" },
  { left: "48%", color: "#f19575", delay: "0.14s", rot: "-28deg" },
  { left: "62%", color: "#7fc3e2", delay: "0.06s", rot: "16deg" },
  { left: "76%", color: "#f4dc9c", delay: "0.12s", rot: "-12deg" },
  { left: "88%", color: "#c2ec5f", delay: "0.18s", rot: "26deg" },
];

/**
 * Animated atmospheric & comic VFX overlay placed directly above the painted
 * scene illustration: sunlit motes, coffee steam wisps, waterfront shimmer,
 * terrace bokeh lights, subtle manga SFX callouts, and solve confetti.
 */
export function MangaFx({ backdrop, sfx, solved = false, triggerKey }: MangaFxProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Soft warm diagonal sunbeam pulse */}
      <div className="manga-sunbeam absolute -inset-y-10 -left-1/4 w-1/2 rotate-12 bg-gradient-to-r from-transparent via-[#fff3c4]/22 to-transparent" />

      {/* Backdrop-specific ambient motion */}
      {backdrop === "cafe-counter" ? (
        <>
          {/* Rising steam ribbons */}
          <svg
            viewBox="0 0 100 100"
            className="absolute bottom-[18%] left-[42%] h-[42%] w-[20%] opacity-65"
            fill="none"
          >
            <path
              className="manga-steam"
              d="M30 92 Q20 70 36 52 Q48 34 32 10"
              stroke="#fffdf5"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              className="manga-steam manga-steam-delay"
              d="M64 92 Q74 70 58 50 Q46 32 62 12"
              stroke="#fffdf5"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </>
      ) : null}

      {backdrop === "cafe-waterfront" ? (
        <div className="manga-shimmer absolute inset-x-0 bottom-[16%] h-[28%] bg-gradient-to-r from-transparent via-[#fff8dc]/25 to-transparent" />
      ) : null}

      {backdrop === "cafe-terrace" ? (
        <>
          {BOKEH.map((orb, index) => (
            <span
              key={index}
              className="manga-bokeh absolute rounded-full bg-[#ffe596]/35 blur-md"
              style={{
                left: orb.left,
                top: orb.top,
                width: orb.size,
                height: orb.size,
                animationDelay: orb.delay,
              }}
            />
          ))}
        </>
      ) : null}

      {/* Drifting sunlit golden motes across every scene */}
      {MOTES.map((mote, index) => (
        <span
          key={index}
          className="manga-mote absolute rounded-full bg-[#fff5cf]/80 shadow-[0_0_8px_rgba(255,240,180,0.9)]"
          style={{
            left: mote.left,
            top: mote.top,
            width: mote.size,
            height: mote.size,
            animationDelay: mote.delay,
            animationDuration: mote.dur,
          }}
        />
      ))}

      {/* Subtle manga corner speed-line pulse on line advance */}
      <div
        key={`fx-${triggerKey}`}
        className="manga-speed-flash absolute inset-0"
      />

      {/* Hand-lettered comic sound effect callout */}
      {sfx ? (
        <span
          key={`sfx-${triggerKey}`}
          className={cn(
            "manga-sfx-pop absolute right-3 top-14 select-none rounded-lg border-2 border-forest-950 bg-[#fff5c7] px-2.5 py-0.5 font-display text-sm font-black italic tracking-wider text-forest-950 shadow-[3px_3px_0_#163827] sm:right-4 sm:top-16 sm:text-base",
          )}
        >
          {sfx}
        </span>
      ) : null}

      {/* Celebratory confetti burst once the task passes */}
      {solved ? (
        <div className="absolute inset-x-0 top-0 h-full overflow-hidden">
          {CONFETTI.map((piece, index) => (
            <span
              key={index}
              className="manga-confetti absolute -top-3 h-2.5 w-2 rounded-[2px] border border-forest-950/30"
              style={{
                left: piece.left,
                backgroundColor: piece.color,
                animationDelay: piece.delay,
                transform: `rotate(${piece.rot})`,
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
