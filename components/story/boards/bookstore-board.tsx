"use client";

import { useEffect, useState } from "react";
import { BookOpen, Check, Database, ShieldAlert } from "lucide-react";
import { BOOKSTORE_SETUP } from "@/content/datasets";
import { runSql } from "@/lib/sql/client";
import { cn } from "@/lib/cn";
import type { DataBoardProps } from "./index";

type BookRow = {
  book_id: number;
  title: string;
  genre: string;
  price: number;
  published_year: number | null;
};

type OrderRow = {
  order_id: number;
  book_id: number;
  quantity: number;
  order_date: string;
};

const TOGGLE_BASE =
  "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700";

const MEMBER_COLUMNS = [
  { name: "member_id", spec: "INTEGER PRIMARY KEY", why: "Unique ID" },
  { name: "name", spec: "TEXT NOT NULL", why: "Required" },
  { name: "email", spec: "TEXT NOT NULL UNIQUE", why: "No duplicates" },
  { name: "joined_on", spec: "TEXT NOT NULL", why: "ISO date" },
  { name: "city", spec: "TEXT", why: "Optional" },
  { name: "active", spec: "INTEGER NOT NULL DEFAULT 1", why: "1 = active" },
];

export function BookstoreDataBoard({ beatId }: DataBoardProps) {
  const [books, setBooks] = useState<BookRow[] | null>(null);
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [priceScope, setPriceScope] = useState<"all" | "tech">("all");
  const [archiveCutoff, setArchiveCutoff] = useState<"jan15" | "feb01">("jan15");

  useEffect(() => {
    let active = true;
    Promise.all([
      runSql(
        BOOKSTORE_SETUP,
        "SELECT book_id, title, genre, price, published_year FROM books ORDER BY book_id;",
        50,
      ),
      runSql(
        BOOKSTORE_SETUP,
        "SELECT order_id, book_id, quantity, order_date FROM orders ORDER BY order_date;",
        50,
      ),
    ])
      .then(([bRes, oRes]) => {
        if (!active) return;
        setBooks(
          bRes.rows.map((r) => ({
            book_id: Number(r[0]),
            title: String(r[1]),
            genre: String(r[2]),
            price: Number(r[3]),
            published_year: r[4] == null ? null : Number(r[4]),
          })),
        );
        setOrders(
          oRes.rows.map((r) => ({
            order_id: Number(r[0]),
            book_id: Number(r[1]),
            quantity: Number(r[2]),
            order_date: String(r[3]),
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
        Could not load the live bookstore preview: {error}
      </div>
    );
  }

  if (beatId === "t1" || beatId === "t2") {
    return (
      <div className="space-y-3" data-testid="story-data-board" data-board={`bookstore-${beatId}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-forest-950">
            <Database className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            <span>
              {beatId === "t1" ? "Schema blueprint: members" : "First 3 rows to insert"}
            </span>
          </p>
          <span className="rounded-full bg-forest-900/8 px-2 py-0.5 text-[10.5px] font-bold text-forest-800">
            6 columns
          </span>
        </div>
        {beatId === "t1" ? (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {MEMBER_COLUMNS.map((col) => (
              <div
                key={col.name}
                className="flex items-center justify-between gap-2 rounded-xl border border-forest-900/12 bg-white/95 px-2.5 py-2 text-[11px]"
              >
                <div className="min-w-0">
                  <p className="font-mono font-bold text-forest-950">{col.name}</p>
                  <p className="truncate font-mono text-[9.5px] text-forest-700">{col.spec}</p>
                </div>
                <span className="shrink-0 rounded-full bg-lime-200/70 px-2 py-0.5 text-[9.5px] font-extrabold text-forest-950">
                  {col.why}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-forest-900/10 bg-white/95">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-forest-900/10 bg-cream-100/70 text-[10px] uppercase tracking-wider text-forest-700">
                <tr>
                  <th className="px-2.5 py-1.5">id</th>
                  <th className="px-2.5 py-1.5">name</th>
                  <th className="px-2.5 py-1.5">email</th>
                  <th className="px-2.5 py-1.5">city</th>
                  <th className="px-2.5 py-1.5">active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest-900/8 font-mono text-[10.5px]">
                <tr>
                  <td className="px-2.5 py-1.5 font-bold">1</td>
                  <td className="px-2.5 py-1.5 font-sans font-semibold">Nora Fields</td>
                  <td className="px-2.5 py-1.5 text-forest-700">nora@readwell.example</td>
                  <td className="px-2.5 py-1.5 font-sans">Portland</td>
                  <td className="px-2.5 py-1.5">1</td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-bold">2</td>
                  <td className="px-2.5 py-1.5 font-sans font-semibold">Samir Patel</td>
                  <td className="px-2.5 py-1.5 text-forest-700">samir@readwell.example</td>
                  <td className="px-2.5 py-1.5 font-sans">Seattle</td>
                  <td className="px-2.5 py-1.5">1</td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-bold">3</td>
                  <td className="px-2.5 py-1.5 font-sans font-semibold">Tessa Lin</td>
                  <td className="px-2.5 py-1.5 text-forest-700">tessa@readwell.example</td>
                  <td className="px-2.5 py-1.5 font-sans text-forest-800">NULL</td>
                  <td className="px-2.5 py-1.5">0</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (!books || !orders) {
    return (
      <div className="flex min-h-[140px] items-center justify-center rounded-2xl border border-dashed border-forest-900/15 bg-cream-100/40 p-4 text-xs font-bold text-forest-700">
        Loading live bookstore tables…
      </div>
    );
  }

  if (beatId === "t4") {
    return (
      <div className="space-y-3" data-testid="story-data-board" data-board="bookstore-t4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Compare UPDATE scope">
            <button
              type="button"
              aria-pressed={priceScope === "all"}
              onClick={() => setPriceScope("all")}
              className={cn(
                TOGGLE_BASE,
                priceScope === "all"
                  ? "border-coral-500 bg-coral-300/30 text-[#7d2c19]"
                  : "border-forest-900/15 bg-white text-forest-800",
              )}
            >
              No WHERE (starter trap)
            </button>
            <button
              type="button"
              aria-pressed={priceScope === "tech"}
              onClick={() => setPriceScope("tech")}
              className={cn(
                TOGGLE_BASE,
                priceScope === "tech"
                  ? "border-forest-900 bg-forest-900 text-lime-300"
                  : "border-forest-900/15 bg-white text-forest-800",
              )}
            >
              WHERE genre = &apos;Technology&apos;
            </button>
          </div>
          <span className="rounded-full bg-forest-900/8 px-2.5 py-0.5 text-[11px] font-bold text-forest-800">
            {priceScope === "all" ? "10 changed (7 wrong!)" : "3 changed"}
          </span>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-label="Books price update preview"
          className="grid max-h-[195px] gap-1.5 overflow-y-auto pr-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 sm:grid-cols-2"
        >
          {books.map((book) => {
            const isTech = book.genre === "Technology";
            const affected = priceScope === "all" || isTech;
            const nextPrice = affected ? Math.round(book.price * 110) / 100 : book.price;
            const mistake = priceScope === "all" && !isTech;
            return (
              <div
                key={book.book_id}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-[11px]",
                  mistake
                    ? "border-coral-500/60 bg-coral-300/20 text-forest-950"
                    : affected
                      ? "border-lime-500/60 bg-lime-200/35 text-forest-950"
                      : "border-forest-900/10 bg-white/80 text-forest-700",
                )}
              >
                <div className="min-w-0">
                  <p className="truncate font-bold">{book.title}</p>
                  <p className="text-[10px] text-forest-700">{book.genre}</p>
                </div>
                <span className="shrink-0 font-mono text-[10.5px] font-bold tabular-nums">
                  ${book.price.toFixed(2)}
                  {affected ? ` → $${nextPrice.toFixed(2)}` : ""}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (beatId === "t5") {
    const cutoff = archiveCutoff === "feb01" ? "2025-02-01" : "2025-01-15";
    const removed = orders.filter((o) =>
      archiveCutoff === "feb01" ? o.order_date < cutoff : o.order_date <= cutoff,
    );
    const kept = orders.length - removed.length;
    return (
      <div className="space-y-3" data-testid="story-data-board" data-board="bookstore-t5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Compare DELETE cutoff">
            <button
              type="button"
              aria-pressed={archiveCutoff === "jan15"}
              onClick={() => setArchiveCutoff("jan15")}
              className={cn(
                TOGGLE_BASE,
                archiveCutoff === "jan15"
                  ? "border-coral-500 bg-coral-300/30 text-[#7d2c19]"
                  : "border-forest-900/15 bg-white text-forest-800",
              )}
            >
              &lt;= &apos;2025-01-15&apos; (misses Jan 21)
            </button>
            <button
              type="button"
              aria-pressed={archiveCutoff === "feb01"}
              onClick={() => setArchiveCutoff("feb01")}
              className={cn(
                TOGGLE_BASE,
                archiveCutoff === "feb01"
                  ? "border-forest-900 bg-forest-900 text-lime-300"
                  : "border-forest-900/15 bg-white text-forest-800",
              )}
            >
              &lt; &apos;2025-02-01&apos;
            </button>
          </div>
          <span className="rounded-full bg-forest-900/8 px-2.5 py-0.5 text-[11px] font-bold text-forest-800 tabular-nums">
            {removed.length} archived · {kept} kept
          </span>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-label="Orders archive preview"
          className="grid max-h-[195px] gap-1.5 overflow-y-auto pr-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 sm:grid-cols-2"
        >
          {orders.map((order) => {
            const isDeleted =
              archiveCutoff === "feb01" ? order.order_date < cutoff : order.order_date <= cutoff;
            const missedJan = archiveCutoff === "jan15" && order.order_date === "2025-01-21";
            return (
              <div
                key={order.order_id}
                className={cn(
                  "flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px]",
                  missedJan
                    ? "border-coral-500/60 bg-coral-300/20 font-bold text-[#7d2c19]"
                    : isDeleted
                      ? "border-dashed border-forest-900/25 bg-cream-100/90 text-forest-800 line-through"
                      : "border-lime-500/50 bg-lime-200/30 text-forest-950",
                )}
              >
                <span className="flex items-center gap-1.5 font-mono font-bold">
                  {missedJan ? <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                  #{order.order_id}
                </span>
                <span className="font-mono text-[10.5px] tabular-nums">
                  {order.order_date} · qty {order.quantity}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="story-data-board" data-board="bookstore-overview">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-extrabold text-forest-950">
          <BookOpen className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
          <span>Readwell catalog ({books.length} books · {orders.length} orders)</span>
        </p>
        <span className="text-[11px] font-semibold text-forest-700">Live SQLite rows</span>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Readwell catalog preview"
        className="grid max-h-[195px] gap-1.5 overflow-y-auto pr-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 sm:grid-cols-2"
      >
        {books.map((book) => (
          <div
            key={book.book_id}
            className="flex items-center justify-between gap-2 rounded-xl border border-forest-900/10 bg-white/90 px-2.5 py-1.5 text-[11px]"
          >
            <div className="min-w-0">
              <p className="truncate font-bold text-forest-950">{book.title}</p>
              <p className="text-[10px] text-forest-700">
                {book.genre} · {book.published_year ?? "year NULL"}
              </p>
            </div>
            <span className="flex shrink-0 items-center gap-1 font-mono text-[10.5px] font-bold text-forest-900 tabular-nums">
              {beatId === "t3" ? <Check className="h-3 w-3 text-[#1a6e56]" aria-hidden="true" /> : null}
              ${book.price.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
