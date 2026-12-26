"use client";

import { useEffect, useState } from "react";
import { BarChart3, Filter, TrendingUp, Users } from "lucide-react";
import { CAPSTONE_SETUP } from "@/content/datasets";
import { runSql } from "@/lib/sql/client";
import { cn } from "@/lib/cn";

type HarborMode = "pulse" | "fulfillment" | "growth" | "capstone";

type ChannelMetric = {
  channel: string;
  total_orders: number;
  completed_orders: number;
  lost_orders: number;
  revenue: number;
  spend: number;
};

type CategoryMetric = {
  category: string;
  units: number;
  revenue: number;
  profit: number;
};

type ExperimentMetric = {
  device: string;
  variant: string;
  users: number;
  conversions: number;
  cvr_pct: number;
  arpu: number;
};

const TOGGLE_BASE =
  "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700";

export function HarborGoodsDataBoard({
  mode,
  beatId,
}: {
  mode: HarborMode;
  beatId: string;
}) {
  const [channels, setChannels] = useState<ChannelMetric[] | null>(null);
  const [categories, setCategories] = useState<CategoryMetric[] | null>(null);
  const [expRows, setExpRows] = useState<ExperimentMetric[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joinTrap, setJoinTrap] = useState<"where" | "on">("where");
  const [viewMode, setViewMode] = useState<"overall" | "device">("overall");

  useEffect(() => {
    let active = true;
    Promise.all([
      runSql(
        CAPSTONE_SETUP,
        `WITH o_rev AS (
           SELECT o.order_id, o.channel, o.status,
                  COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS rev
           FROM orders o
           LEFT JOIN order_items oi ON oi.order_id = o.order_id
           GROUP BY o.order_id, o.channel, o.status
         ),
         sp AS (
           SELECT channel, SUM(spend) AS spend FROM marketing_spend GROUP BY channel
         )
         SELECT o_rev.channel,
                COUNT(*) AS total_orders,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders,
                SUM(CASE WHEN status IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) AS lost_orders,
                ROUND(SUM(CASE WHEN status = 'completed' THEN rev ELSE 0 END), 2) AS revenue,
                COALESCE(sp.spend, 0) AS spend
         FROM o_rev
         LEFT JOIN sp ON sp.channel = o_rev.channel
         GROUP BY o_rev.channel
         ORDER BY revenue DESC;`,
        20,
      ),
      runSql(
        CAPSTONE_SETUP,
        `SELECT p.category,
                SUM(oi.quantity) AS units,
                ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue,
                ROUND(SUM(oi.quantity * (oi.unit_price - p.unit_cost)), 2) AS profit
         FROM orders o
         JOIN order_items oi ON oi.order_id = o.order_id
         JOIN products p ON p.product_id = oi.product_id
         WHERE o.status = 'completed'
         GROUP BY p.category
         ORDER BY profit DESC;`,
        20,
      ),
      runSql(
        CAPSTONE_SETUP,
        `SELECT device, variant,
                COUNT(*) AS users,
                SUM(converted) AS conversions,
                ROUND(100.0 * SUM(converted) / COUNT(*), 1) AS cvr_pct,
                ROUND(AVG(revenue), 2) AS arpu
         FROM experiment_users
         GROUP BY device, variant
         ORDER BY device, variant;`,
        20,
      ),
    ])
      .then(([chRes, catRes, eRes]) => {
        if (!active) return;
        setChannels(
          chRes.rows.map((r) => ({
            channel: String(r[0]),
            total_orders: Number(r[1]),
            completed_orders: Number(r[2]),
            lost_orders: Number(r[3]),
            revenue: Number(r[4]),
            spend: Number(r[5]),
          })),
        );
        setCategories(
          catRes.rows.map((r) => ({
            category: String(r[0]),
            units: Number(r[1]),
            revenue: Number(r[2]),
            profit: Number(r[3]),
          })),
        );
        setExpRows(
          eRes.rows.map((r) => ({
            device: String(r[0]),
            variant: String(r[1]),
            users: Number(r[2]),
            conversions: Number(r[3]),
            cvr_pct: Number(r[4]),
            arpu: Number(r[5]),
          })),
        );
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-coral-400/50 bg-coral-300/20 p-3 text-xs font-semibold text-forest-950">
        Could not load Harbor Goods preview: {error}
      </div>
    );
  }

  if (!channels || !categories || !expRows) {
    return (
      <div className="flex min-h-[140px] items-center justify-center rounded-2xl border border-dashed border-forest-900/15 bg-cream-100/40 p-4 text-xs font-bold text-forest-700">
        Loading live Harbor Goods tables…
      </div>
    );
  }

  // Fulfillment t3: Classic LEFT JOIN + WHERE trap visualizer.
  if (mode === "fulfillment" && beatId === "t3") {
    return (
      <div className="space-y-3" data-testid="story-data-board" data-board="hg-left-join-trap">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Compare filter placement">
            <button
              type="button"
              aria-pressed={joinTrap === "where"}
              onClick={() => setJoinTrap("where")}
              className={cn(
                TOGGLE_BASE,
                joinTrap === "where"
                  ? "border-coral-500 bg-coral-300/30 text-[#7d2c19]"
                  : "border-forest-900/15 bg-white text-forest-800",
              )}
            >
              <Filter className="h-3 w-3" aria-hidden="true" />
              WHERE o.status = &apos;completed&apos;
            </button>
            <button
              type="button"
              aria-pressed={joinTrap === "on"}
              onClick={() => setJoinTrap("on")}
              className={cn(
                TOGGLE_BASE,
                joinTrap === "on"
                  ? "border-forest-900 bg-forest-900 text-lime-300"
                  : "border-forest-900/15 bg-white text-forest-800",
              )}
            >
              Filter inside ON clause
            </button>
          </div>
          <span className="rounded-full bg-forest-900/8 px-2.5 py-0.5 text-[11px] font-bold text-forest-800">
            {joinTrap === "where" ? "0 zero-order customers shown!" : "3 customers preserved"}
          </span>
        </div>
        <p className="text-[11.5px] leading-relaxed text-forest-800">
          {joinTrap === "where"
            ? "Putting o.status = 'completed' in WHERE throws away every NULL row the LEFT JOIN tried to save — hiding Kenji, Lucas, and Olivia."
            : "Moving the status filter into the LEFT JOIN ON clause keeps all 3 customers with 0 completed orders."}
        </p>
        <div className="grid gap-1.5 sm:grid-cols-3">
          {["Kenji Sato", "Lucas Martin", "Olivia Grant"].map((name) => (
            <div
              key={name}
              className={cn(
                "rounded-xl border px-2.5 py-2 text-[11px] transition-all",
                joinTrap === "where"
                  ? "border-dashed border-coral-500/60 bg-coral-300/15 text-[#7d2c19] line-through"
                  : "border-lime-500/60 bg-lime-200/35 font-bold text-forest-950",
              )}
            >
              <p className="truncate">{name}</p>
              <p className="font-mono text-[10px]">
                {joinTrap === "where" ? "dropped by WHERE" : "completed_orders: 0"}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Capstone t6: Simpson's Paradox experiment readout by device.
  if (mode === "capstone" && beatId === "t6") {
    return (
      <div className="space-y-3" data-testid="story-data-board" data-board="hg-experiment">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Experiment slice view">
            <button
              type="button"
              aria-pressed={viewMode === "overall"}
              onClick={() => setViewMode("overall")}
              className={cn(
                TOGGLE_BASE,
                viewMode === "overall"
                  ? "border-coral-500 bg-coral-300/30 text-[#7d2c19]"
                  : "border-forest-900/15 bg-white text-forest-800",
              )}
            >
              Blended total
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "device"}
              onClick={() => setViewMode("device")}
              className={cn(
                TOGGLE_BASE,
                viewMode === "device"
                  ? "border-forest-900 bg-forest-900 text-lime-300"
                  : "border-forest-900/15 bg-white text-forest-800",
              )}
            >
              Split by device
            </button>
          </div>
          <span className="rounded-full bg-forest-900/8 px-2.5 py-0.5 text-[11px] font-bold text-forest-800">
            40 randomized users
          </span>
        </div>
        {viewMode === "overall" ? (
          <div className="rounded-2xl border border-coral-500/40 bg-coral-300/15 p-3 text-[11.5px] text-forest-950">
            <p className="font-bold">Looks like a modest +43% lift blended (35% → 50% CVR).</p>
            <p className="mt-1 text-forest-800">
              That blended number hides a major split between mobile and desktop. Click{" "}
              <strong>Split by device</strong> before shipping!
            </p>
          </div>
        ) : (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {expRows.map((row) => (
              <div
                key={`${row.device}-${row.variant}`}
                className={cn(
                  "rounded-xl border px-3 py-2 text-[11px]",
                  row.device === "mobile" && row.variant === "treatment"
                    ? "border-lime-500/60 bg-lime-200/35 text-forest-950"
                    : row.device === "desktop" && row.variant === "treatment"
                      ? "border-coral-500/60 bg-coral-300/20 text-forest-950"
                      : "border-forest-900/12 bg-white/90 text-forest-900",
                )}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="capitalize">
                    {row.device} · {row.variant}
                  </span>
                  <span className="font-mono">{row.cvr_pct}% CVR</span>
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-forest-700 tabular-nums">
                  {row.conversions}/{row.users} converted · ARPU ${row.arpu.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Category profit pool view.
  if (beatId === "t1" && mode === "pulse" || beatId === "t5" && mode !== "growth" || beatId === "t3" && (mode === "growth" || mode === "capstone")) {
    const maxProfit = Math.max(...categories.map((c) => c.profit), 1);
    return (
      <div className="space-y-2.5" data-testid="story-data-board" data-board={`hg-${mode}-categories`}>
        <div className="flex items-center justify-between text-xs font-extrabold text-forest-950">
          <span className="flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Category revenue vs. gross profit
          </span>
          <span className="text-[11px] font-semibold text-forest-700">Completed orders</span>
        </div>
        <div className="space-y-2">
          {categories.map((cat) => (
            <div key={cat.category} className="rounded-xl border border-forest-900/10 bg-white/90 px-3 py-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-forest-950">
                  {cat.category} <span className="font-normal text-forest-700">({cat.units} units)</span>
                </span>
                <span className="font-mono font-bold text-forest-900 tabular-nums">
                  ${cat.revenue} rev · ${cat.profit} profit
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-forest-900/8">
                <div
                  className="h-full rounded-full bg-[#1a6e56]"
                  style={{ width: `${(cat.profit / maxProfit) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Default: Channel scorecard (live from SQLite).
  const maxRev = Math.max(...channels.map((c) => c.revenue), 1);
  return (
    <div className="space-y-2.5" data-testid="story-data-board" data-board={`hg-${mode}-channels`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-forest-950">
        <span className="flex items-center gap-1.5">
          {mode === "growth" || mode === "capstone" ? (
            <TrendingUp className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
          ) : (
            <Users className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
          )}
          Harbor Goods channel scorecard (live)
        </span>
        <span className="text-[11px] font-semibold text-forest-700">
          15 completed · $1,728 rev
        </span>
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {channels.map((ch) => (
          <div key={ch.channel} className="rounded-xl border border-forest-900/10 bg-white/90 px-3 py-2 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-forest-950">{ch.channel}</span>
              <span className="font-mono font-bold text-[#1a6e56] tabular-nums">
                ${ch.revenue}
              </span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-forest-900/8">
              <div
                className="h-full rounded-full bg-forest-700"
                style={{ width: `${(ch.revenue / maxRev) * 100}%` }}
              />
            </div>
            <p className="mt-1 flex justify-between font-mono text-[10px] text-forest-700 tabular-nums">
              <span>{ch.completed_orders}/{ch.total_orders} completed</span>
              <span>spend ${ch.spend}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
