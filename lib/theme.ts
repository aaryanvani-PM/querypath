import type { UnitAccent } from "@/lib/content/types";

export type AccentTheme = {
  /** Main accent color for fills, icons, and highlights. */
  base: string;
  /** Light tint for badges, icon wells, and soft panels. */
  soft: string;
  /** Darker accent that stays legible as text on light surfaces. */
  strong: string;
  /** Deep ink used on top of the soft tint. */
  ink: string;
  /** Border color paired with the soft tint. */
  border: string;
};

export const ACCENTS: Record<UnitAccent, AccentTheme> = {
  lime: { base: "#c2ec5f", soft: "#eef9d3", strong: "#5c8a1d", ink: "#1e3b0c", border: "#b6de52" },
  coral: { base: "#f19575", soft: "#fdeae2", strong: "#c25532", ink: "#4b1d0e", border: "#f0b5a0" },
  sky: { base: "#7fc3e2", soft: "#e4f3fb", strong: "#277da6", ink: "#0d3247", border: "#a7d7ec" },
  gold: { base: "#e9bd5e", soft: "#fbf1d8", strong: "#a77717", ink: "#463108", border: "#edcf88" },
  violet: { base: "#a78fe0", soft: "#efe9fb", strong: "#6b51bb", ink: "#2a1a55", border: "#c3b3ea" },
  mint: { base: "#74d4b2", soft: "#e1f6ef", strong: "#22876a", ink: "#0d3a2d", border: "#9de2ca" },
};

export function accentFor(accent: UnitAccent): AccentTheme {
  return ACCENTS[accent];
}

export const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 rounded-full bg-forest-900 px-5 py-3 text-sm font-bold text-cream-50 shadow-card transition hover:bg-forest-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:cursor-not-allowed disabled:opacity-45";

export const BTN_LIME =
  "inline-flex items-center justify-center gap-2 rounded-full bg-lime-400 px-5 py-3 text-sm font-bold text-forest-950 shadow-card transition hover:bg-lime-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:cursor-not-allowed disabled:opacity-45";

export const BTN_GHOST =
  "inline-flex items-center justify-center gap-2 rounded-full border border-forest-900/15 bg-cream-50 px-5 py-3 text-sm font-bold text-forest-900 transition hover:border-forest-900/30 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:cursor-not-allowed disabled:opacity-45";

export const BTN_QUIET =
  "inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-forest-800 transition hover:bg-forest-900/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:cursor-not-allowed disabled:opacity-45";

export const CARD = "rounded-3xl border border-forest-900/10 bg-cream-50/90 shadow-card";

export const EYEBROW =
  "text-[11px] font-extrabold uppercase tracking-[0.18em] text-forest-700/80";

export const CHIP =
  "inline-flex items-center gap-1.5 rounded-full border border-forest-900/10 bg-cream-100 px-3 py-1 text-xs font-bold text-forest-800";

export const CHIP_DONE =
  "inline-flex items-center gap-1.5 rounded-full border border-lime-500/50 bg-lime-200/70 px-3 py-1 text-xs font-bold text-forest-900";
