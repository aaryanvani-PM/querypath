"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Coffee,
  Sparkles,
  Star,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { CAFE_SETUP } from "@/content/datasets";
import { runSql } from "@/lib/sql/client";
import { cn } from "@/lib/cn";

type CafeRow = {
  cafe_id: number;
  name: string;
  neighborhood: string;
  rating: number;
  price_tier: string;
  seats: number;
  has_wifi: number;
  opened_year: number;
  signature_drink: string;
};

type CafeDataBoardProps = {
  beatId: string;
  solved?: boolean;
};

const PRICE_LABEL: Record<string, string> = {
  $: "Budget",
  $$: "Mid-range",
  $$$: "Premium",
};

const TOGGLE_BASE =
  "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700";

function toCafeRows(columns: string[], rows: unknown[][]): CafeRow[] {
  const idx = (col: string) => columns.indexOf(col);
  return rows.map((row) => ({
    cafe_id: Number(row[idx("cafe_id")]),
    name: String(row[idx("name")]),
    neighborhood: String(row[idx("neighborhood")]),
    rating: Number(row[idx("rating")]),
    price_tier: String(row[idx("price_tier")]),
    seats: Number(row[idx("seats")]),
    has_wifi: Number(row[idx("has_wifi")]),
    opened_year: Number(row[idx("opened_year")]),
    signature_drink: String(row[idx("signature_drink")]),
  }));
}

/**
 * Interactive visual data storyboard tied to the real `cafes` table (queried
 * via the in-browser SQLite worker). Each beat turns one SQL concept into a
 * tactile visual simulation before the learner writes the query.
 */
export function CafeDataBoard({ beatId, solved = false }: CafeDataBoardProps) {
  const [cafes, setCafes] = useState<CafeRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Per-scene interactive simulation controls.
  const [t1Logic, setT1Logic] = useState<"OR" | "AND">("OR");
  const [t2Range, setT2Range] = useState<"starter" | "brief">("starter");
  const [t3Translated, setT3Translated] = useState(false);
  const [t4Mode, setT4Mode] = useState<"latte-only" | "unparenthesized" | "grouped">("latte-only");
  const [t5Sort, setT5Sort] = useState<"rating" | "seats">("rating");

  useEffect(() => {
    let active = true;
    runSql(
      CAFE_SETUP,
      "SELECT cafe_id, name, neighborhood, rating, price_tier, seats, has_wifi, opened_year, signature_drink FROM cafes ORDER BY cafe_id ASC;",
      100,
    )
      .then((result) => {
        if (!active) return;
        setCafes(toCafeRows(result.columns, result.rows));
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      active = false;
    };
  }, []);

  const neighborhoods = useMemo(() => {
    if (!cafes) return [];
    const groups = new Map<string, CafeRow[]>();
    for (const cafe of cafes) {
      const list = groups.get(cafe.neighborhood) ?? [];
      list.push(cafe);
      groups.set(cafe.neighborhood, list);
    }
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [cafes]);

  if (error) {
    return (
      <div className="rounded-2xl border border-coral-400/50 bg-coral-300/20 p-3 text-xs font-semibold text-forest-950">
        Could not load the live café preview: {error}
      </div>
    );
  }

  if (!cafes) {
    return (
      <div className="flex min-h-[160px] items-center justify-center rounded-2xl border border-dashed border-forest-900/15 bg-cream-100/40 p-4 text-xs font-bold text-forest-700">
        Loading live cafés table…
      </div>
    );
  }

  // Overview: Meet the 14 cafés by neighborhood.
  if (beatId === "intro" || beatId === "outro") {
    return (
      <div className="space-y-3" data-testid="story-data-board" data-board="overview">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-forest-950">
            All {cafes.length} cafés in <code className="rounded bg-forest-900/8 px-1 py-0.5 font-mono text-[11px]">cafes</code>
          </p>
          <span className="text-[11px] font-semibold text-forest-700">
            4 neighborhoods · real table rows
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {neighborhoods.map(([area, items]) => (
            <div key={area} className="rounded-2xl border border-forest-900/10 bg-white/90 p-2.5">
              <p className="flex items-center justify-between text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-forest-700">
                <span>{area}</span>
                <span className="rounded-full bg-forest-900/8 px-2 py-0.5 text-[10px] font-bold text-forest-900">
                  {items.length}
                </span>
              </p>
              <ul className="mt-1.5 space-y-1">
                {items.map((cafe) => (
                  <li
                    key={cafe.cafe_id}
                    className="flex items-center justify-between gap-2 text-[11.5px] text-forest-950"
                  >
                    <span className="truncate font-semibold">{cafe.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10.5px] text-forest-700 tabular-nums">
                      <span>{cafe.price_tier}</span>
                      <span>★{cafe.rating}</span>
                      {cafe.has_wifi === 1 ? (
                        <Wifi className="h-3 w-3 text-[#1a6e56]" aria-label="Has Wi-Fi" />
                      ) : (
                        <WifiOff className="h-3 w-3 text-forest-700" aria-label="No Wi-Fi" />
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Task 1: Visual OR vs AND filter board.
  if (beatId === "t1") {
    const ranked = [...cafes].sort(
      (a, b) => b.rating - a.rating || a.name.localeCompare(b.name),
    );
    const passes = (cafe: CafeRow) =>
      t1Logic === "AND"
        ? cafe.has_wifi === 1 && cafe.rating >= 4.2
        : cafe.has_wifi === 1 || cafe.rating >= 4.2;
    const matchCount = ranked.filter(passes).length;

    return (
      <div className="space-y-3" data-testid="story-data-board" data-board="t1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Compare OR vs AND filter">
            {(["OR", "AND"] as const).map((op) => (
              <button
                key={op}
                type="button"
                aria-pressed={t1Logic === op}
                onClick={() => setT1Logic(op)}
                className={cn(
                  TOGGLE_BASE,
                  t1Logic === op
                    ? op === "AND"
                      ? "border-forest-900 bg-forest-900 text-lime-300"
                      : "border-coral-500 bg-coral-300/30 text-[#7d2c19]"
                    : "border-forest-900/15 bg-white text-forest-800 hover:border-forest-900/35",
                )}
              >
                {op === "OR" ? "Try OR (starter)" : "Try AND (both true)"}
              </button>
            ))}
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums",
              matchCount === 7 ? "bg-lime-200/80 text-forest-950" : "bg-coral-300/30 text-[#7d2c19]",
            )}
          >
            {matchCount} / {ranked.length} pass
          </span>
        </div>

        <p className="text-[11.5px] leading-relaxed text-forest-800">
          {t1Logic === "OR"
            ? "With OR, Bluebird Espresso slips in without Wi-Fi and Corner Cup slips in at 3.6 stars. Flip to AND to catch both traps."
            : "With AND, only cafés that pass both checks make the remote-work shortlist — 7 cafés total."}
        </p>

        <div
          tabIndex={0}
          role="region"
          aria-label="Cafés filter preview"
          className="grid max-h-[205px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 sm:grid-cols-2"
        >
          {ranked.map((cafe) => {
            const ok = passes(cafe);
            const isTrap =
              (cafe.name === "Bluebird Espresso" || cafe.name === "Corner Cup") &&
              t1Logic === "OR";
            return (
              <div
                key={cafe.cafe_id}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] transition-all",
                  isTrap
                    ? "border-coral-500/60 bg-coral-300/20 text-forest-950"
                    : ok
                      ? "border-lime-500/50 bg-lime-200/30 text-forest-950"
                      : "border-forest-900/15 bg-white/85 text-forest-800 line-through",
                )}
              >
                <div className="min-w-0">
                  <p className="truncate font-bold">{cafe.name}</p>
                  <p className="flex items-center gap-1.5 font-mono text-[10px] tabular-nums">
                    <span className={cafe.rating >= 4.2 ? "text-[#1a6e56]" : "text-[#9f2d20]"}>
                      ★{cafe.rating}
                    </span>
                    <span className={cafe.has_wifi === 1 ? "text-[#1a6e56]" : "text-[#9f2d20]"}>
                      {cafe.has_wifi === 1 ? "Wi-Fi" : "No Wi-Fi"}
                    </span>
                    {isTrap ? (
                      <span className="rounded bg-[#9f2d20] px-1 py-px font-sans text-[9px] font-bold text-white no-underline">
                        Trap!
                      </span>
                    ) : null}
                  </p>
                </div>
                {ok ? (
                  <Check className={cn("h-3.5 w-3.5 shrink-0", isTrap ? "text-[#9f2d20]" : "text-[#1a6e56]")} aria-hidden="true" />
                ) : (
                  <X className="h-3.5 w-3.5 shrink-0 text-forest-700" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Task 2: Visual opening-year timeline for Harbor District & Riverside.
  if (beatId === "t2") {
    const target = cafes
      .filter((c) => c.neighborhood === "Harbor District" || c.neighborhood === "Riverside")
      .sort((a, b) => a.opened_year - b.opened_year);
    const [minYear, maxYear] = t2Range === "brief" ? [2016, 2021] : [2017, 2020];
    const inRange = (year: number) => year >= minYear && year <= maxYear;
    const count = target.filter((c) => inRange(c.opened_year)).length;

    return (
      <div className="space-y-3" data-testid="story-data-board" data-board="t2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Compare year range">
            <button
              type="button"
              aria-pressed={t2Range === "starter"}
              onClick={() => setT2Range("starter")}
              className={cn(
                TOGGLE_BASE,
                t2Range === "starter"
                  ? "border-coral-500 bg-coral-300/30 text-[#7d2c19]"
                  : "border-forest-900/15 bg-white text-forest-800 hover:border-forest-900/35",
              )}
            >
              2017–2020 (starter)
            </button>
            <button
              type="button"
              aria-pressed={t2Range === "brief"}
              onClick={() => setT2Range("brief")}
              className={cn(
                TOGGLE_BASE,
                t2Range === "brief"
                  ? "border-forest-900 bg-forest-900 text-lime-300"
                  : "border-forest-900/15 bg-white text-forest-800 hover:border-forest-900/35",
              )}
            >
              2016–2021 (inclusive)
            </button>
          </div>
          <span className="rounded-full bg-forest-900/8 px-2.5 py-0.5 text-[11px] font-extrabold text-forest-900 tabular-nums">
            {count} cafés
          </span>
        </div>

        <p className="text-[11.5px] leading-relaxed text-forest-800">
          {t2Range === "starter"
            ? "Look at 2021 on the timeline: Cedar & Steam gets left right outside the starter's window."
            : "Opening both edges to 2016–2021 captures all three waterfront newcomers, newest first."}
        </p>

        <div className="relative rounded-2xl border border-forest-900/10 bg-white/90 p-3">
          <div className="mb-2 flex justify-between font-mono text-[10px] font-bold text-forest-700">
            <span>2013</span>
            <span className="rounded bg-lime-200/80 px-1.5 text-forest-950">
              {minYear} – {maxYear}
            </span>
            <span>2024</span>
          </div>
          <div className="relative h-2 rounded-full bg-forest-900/10">
            <div
              className="absolute inset-y-0 rounded-full bg-[#4f8799] transition-all duration-300"
              style={{
                left: `${((minYear - 2013) / 11) * 100}%`,
                width: `${((maxYear - minYear) / 11) * 100}%`,
              }}
            />
          </div>
          <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {target.map((cafe) => {
              const ok = inRange(cafe.opened_year);
              const isEdge = cafe.opened_year === 2021;
              return (
                <li
                  key={cafe.cafe_id}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] transition-all",
                    ok
                      ? "border-[#4f8799]/50 bg-[#e4f3fb] font-bold text-[#0d3247]"
                      : isEdge && t2Range === "starter"
                        ? "border-coral-500/60 bg-coral-300/20 text-forest-950"
                        : "border-forest-900/12 bg-cream-50/90 text-forest-800",
                  )}
                >
                  <span className="truncate">{cafe.name}</span>
                  <span className="ml-2 shrink-0 font-mono text-[10.5px] tabular-nums">
                    {cafe.opened_year}
                    {isEdge && t2Range === "starter" ? " (clipped)" : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    );
  }

  // Task 3: Menu-board price-tier flipper (CASE expression intuition).
  if (beatId === "t3") {
    const subset = cafes
      .filter(
        (c) => (c.neighborhood === "Old Town" || c.neighborhood === "Midtown") && c.rating >= 4.0,
      )
      .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name));

    return (
      <div className="space-y-3" data-testid="story-data-board" data-board="t3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            aria-pressed={t3Translated}
            onClick={() => setT3Translated((v) => !v)}
            className={cn(
              TOGGLE_BASE,
              t3Translated
                ? "border-forest-900 bg-forest-900 text-lime-300"
                : "border-gold-400 bg-gold-300/35 text-[#6b4a0d] hover:bg-gold-300/55",
            )}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t3Translated ? "Showing price_label" : "Flip symbols → words"}
          </button>
          <span className="text-[11px] font-bold text-forest-700">
            Old Town &amp; Midtown · ★ ≥ 4.0 ({subset.length})
          </span>
        </div>

        <p className="text-[11.5px] leading-relaxed text-forest-800">
          SQL&apos;s <code className="rounded bg-forest-900/8 px-1 font-mono text-[10.5px]">CASE</code> acts like a lookup rule — translating each raw symbol into a friendly label while keeping the original column beside it.
        </p>

        <div className="grid gap-1.5 sm:grid-cols-2">
          {subset.map((cafe) => (
            <div
              key={cafe.cafe_id}
              className="flex items-center justify-between gap-2 rounded-xl border border-forest-900/12 bg-white/95 px-3 py-2 text-[11.5px]"
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-forest-950">{cafe.name}</p>
                <p className="text-[10.5px] text-forest-700">
                  {cafe.neighborhood} · ★{cafe.rating}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 font-mono">
                <span className="rounded bg-forest-900/8 px-1.5 py-0.5 text-[10.5px] font-bold text-forest-900">
                  {cafe.price_tier}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-sans text-[10.5px] font-extrabold transition-all",
                    t3Translated
                      ? "bg-lime-200/80 text-forest-950"
                      : "bg-forest-900/10 text-forest-800",
                  )}
                >
                  {t3Translated ? PRICE_LABEL[cafe.price_tier] ?? cafe.price_tier : "???"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Task 4: Latte & mocha matching + parentheses intuition.
  if (beatId === "t4") {
    const drinks = cafes
      .filter(
        (c) =>
          c.signature_drink.toLowerCase().endsWith("latte") ||
          c.signature_drink.toLowerCase().includes("mocha"),
      )
      .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name));

    const match = (cafe: CafeRow) => {
      const d = cafe.signature_drink.toLowerCase();
      const isLatte = d.endsWith("latte");
      const isMocha = d.includes("mocha");
      if (t4Mode === "latte-only") return isLatte;
      if (t4Mode === "unparenthesized") return isLatte || (isMocha && cafe.rating >= 4.3);
      return (isLatte || isMocha) && cafe.rating >= 4.3;
    };

    const count = drinks.filter(match).length;

    return (
      <div className="space-y-3" data-testid="story-data-board" data-board="t4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Compare drink filter rules">
          <button
            type="button"
            aria-pressed={t4Mode === "latte-only"}
            onClick={() => setT4Mode("latte-only")}
            className={cn(
              TOGGLE_BASE,
              t4Mode === "latte-only"
                ? "border-coral-500 bg-coral-300/30 text-[#7d2c19]"
                : "border-forest-900/15 bg-white text-forest-800",
            )}
          >
            latte only
          </button>
          <button
            type="button"
            aria-pressed={t4Mode === "unparenthesized"}
            onClick={() => setT4Mode("unparenthesized")}
            className={cn(
              TOGGLE_BASE,
              t4Mode === "unparenthesized"
                ? "border-coral-500 bg-coral-300/30 text-[#7d2c19]"
                : "border-forest-900/15 bg-white text-forest-800",
            )}
          >
            no ( ) trap
          </button>
          <button
            type="button"
            aria-pressed={t4Mode === "grouped"}
            onClick={() => setT4Mode("grouped")}
            className={cn(
              TOGGLE_BASE,
              t4Mode === "grouped"
                ? "border-forest-900 bg-forest-900 text-lime-300"
                : "border-forest-900/15 bg-white text-forest-800",
            )}
          >
            (latte OR mocha) AND ≥4.3
          </button>
        </div>

        <p className="text-[11.5px] leading-relaxed text-forest-800">
          {t4Mode === "latte-only"
            ? "Misses Nook & Cranny's mocha completely — and lets low-rated lattes sneak in."
            : t4Mode === "unparenthesized"
              ? "Without parentheses, rating ≥ 4.3 only attaches to mocha! The Reading Room (Chai latte, 4.0) slips right through."
              : "Grouping (latte OR mocha) ensures all 4 crawl stops clear the 4.3 espresso bar."}
        </p>

        <div className="grid gap-1.5 sm:grid-cols-2">
          {drinks.map((cafe) => {
            const ok = match(cafe);
            const warn =
              t4Mode !== "grouped" && ok && (cafe.rating < 4.3 || !cafe.signature_drink.toLowerCase().endsWith("latte"));
            return (
              <div
                key={cafe.cafe_id}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] transition-all",
                  warn
                    ? "border-coral-500/60 bg-coral-300/20 text-forest-950"
                    : ok
                      ? "border-lime-500/50 bg-lime-200/35 text-forest-950"
                      : "border-forest-900/15 bg-white/85 text-forest-800 line-through",
                )}
              >
                <div className="min-w-0">
                  <p className="truncate font-bold">{cafe.name}</p>
                  <p className="flex items-center gap-1.5 text-[10.5px] text-forest-800">
                    <Coffee className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{cafe.signature_drink}</span>
                    <span className="font-mono font-bold">★{cafe.rating}</span>
                  </p>
                </div>
                {ok ? (
                  <Check className={cn("h-3.5 w-3.5 shrink-0", warn ? "text-[#9f2d20]" : "text-[#1a6e56]")} aria-hidden="true" />
                ) : (
                  <X className="h-3.5 w-3.5 shrink-0 text-forest-700" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
        <p className="text-right text-[10.5px] font-bold text-forest-700 tabular-nums">
          {count} cafés selected
        </p>
      </div>
    );
  }

  // Task 5: Sort key + LIMIT 5 cutline visualizer.
  const qualified = cafes
    .filter((c) => c.has_wifi === 1 && c.seats >= 28 && (c.price_tier === "$" || c.price_tier === "$$"))
    .sort((a, b) =>
      t5Sort === "seats"
        ? b.seats - a.seats || b.rating - a.rating
        : b.rating - a.rating || b.seats - a.seats,
    );

  return (
    <div className="space-y-3" data-testid="story-data-board" data-board="t5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" role="group" aria-label="Compare primary sort order">
          <button
            type="button"
            aria-pressed={t5Sort === "rating"}
            onClick={() => setT5Sort("rating")}
            className={cn(
              TOGGLE_BASE,
              t5Sort === "rating"
                ? "border-coral-500 bg-coral-300/30 text-[#7d2c19]"
                : "border-forest-900/15 bg-white text-forest-800",
            )}
          >
            <Star className="h-3 w-3" aria-hidden="true" />
            rating first (starter)
          </button>
          <button
            type="button"
            aria-pressed={t5Sort === "seats"}
            onClick={() => setT5Sort("seats")}
            className={cn(
              TOGGLE_BASE,
              t5Sort === "seats"
                ? "border-forest-900 bg-forest-900 text-lime-300"
                : "border-forest-900/15 bg-white text-forest-800",
            )}
          >
            <Users className="h-3 w-3" aria-hidden="true" />
            seats first (brief)
          </button>
        </div>
        <span className="text-[11px] font-bold text-forest-700">
          {qualified.length} fit · print limit: 5
        </span>
      </div>

      <p className="text-[11.5px] leading-relaxed text-forest-800">
        {t5Sort === "rating"
          ? "Sorting by rating first pushes Cedar & Steam down and drops Lantern House right off the print page."
          : "Sorting by seats first gives the roomiest café the top slot — and pushes Lantern House (28 seats) below the LIMIT 5 cut."}
      </p>

      <div className="space-y-1.5">
        {qualified.map((cafe, index) => {
          const cut = index >= 5;
          return (
            <div key={cafe.cafe_id}>
              {index === 5 ? (
                <div className="my-1.5 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9f2d20]">
                  <span className="h-px flex-1 border-t border-dashed border-coral-500/70" />
                  <span>LIMIT 5 cutline</span>
                  <span className="h-px flex-1 border-t border-dashed border-coral-500/70" />
                </div>
              ) : null}
              <div
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[11.5px] transition-all",
                  cut
                    ? "border-dashed border-forest-900/20 bg-white/80 text-forest-800 line-through"
                    : "border-forest-900/12 bg-white/95 text-forest-950",
                  !cut && index === 0 && t5Sort === "seats" && solved && "border-lime-500/60 bg-lime-200/35",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-900/8 font-mono text-[10px] font-bold text-forest-900">
                    {index + 1}
                  </span>
                  <span className="truncate font-bold">{cafe.name}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 font-mono text-[10.5px] tabular-nums">
                  <span className={t5Sort === "seats" ? "font-extrabold text-[#1a6e56]" : "text-forest-700"}>
                    {cafe.seats} seats
                  </span>
                  <span className={t5Sort === "rating" ? "font-extrabold text-[#6b4a0d]" : "text-forest-700"}>
                    ★{cafe.rating}
                  </span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
