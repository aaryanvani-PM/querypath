"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Database } from "lucide-react";
import { LIBRARY_SETUP } from "@/content/datasets";
import { runSql } from "@/lib/sql/client";
import { cn } from "@/lib/cn";
import type { DataBoardProps } from "./index";

type OverdueLoan = {
  loan_id: number;
  member: string;
  book: string;
  due_date: string;
  days_overdue: number;
};

const TABLES = [
  { name: "authors", cols: 3 },
  { name: "books", cols: 6 },
  { name: "loans", cols: 7 },
  { name: "members", cols: 6 },
];

export function LibraryDataBoard({ beatId }: DataBoardProps) {
  const [asOfDate, setAsOfDate] = useState<"2025-05-15" | "2025-06-10">("2025-06-10");
  const [loans, setLoans] = useState<OverdueLoan[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    runSql(
      LIBRARY_SETUP,
      `SELECT l.loan_id, m.full_name, b.title, l.due_date,
              CAST(julianday('${asOfDate}') - julianday(l.due_date) AS INTEGER) AS days_overdue
       FROM loans l
       JOIN members m ON m.member_id = l.member_id
       JOIN books b ON b.book_id = l.book_id
       WHERE l.returned_date IS NULL AND l.due_date < '${asOfDate}'
       ORDER BY days_overdue DESC, l.loan_id ASC;`,
      30,
    )
      .then((res) => {
        if (!active) return;
        setLoans(
          res.rows.map((r) => ({
            loan_id: Number(r[0]),
            member: String(r[1]),
            book: String(r[2]),
            due_date: String(r[3]),
            days_overdue: Number(r[4]),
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
  }, [asOfDate]);

  if (beatId === "t1" || beatId === "t2" || beatId === "t3" || beatId === "t4") {
    return (
      <div className="space-y-3" data-testid="story-data-board" data-board={`library-${beatId}`}>
        <p className="flex items-center gap-1.5 text-xs font-extrabold text-forest-950">
          <Database className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
          <span>Riverbend SQLite schema inventory</span>
        </p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {TABLES.map((t) => (
            <div
              key={t.name}
              className={cn(
                "rounded-xl border px-3 py-2 text-center text-[11px]",
                beatId === "t2" && t.name === "loans"
                  ? "border-lime-500/70 bg-lime-200/35 font-bold"
                  : "border-forest-900/12 bg-white/95",
              )}
            >
              <p className="font-mono font-bold text-forest-950">{t.name}</p>
              <p className="text-[10px] text-forest-700">{t.cols} cols</p>
            </div>
          ))}
        </div>
        {beatId === "t2" ? (
          <p className="text-[11.5px] text-forest-800">
            In <code className="rounded bg-forest-900/8 px-1 font-mono text-[10.5px]">loans</code>, only{" "}
            <code className="rounded bg-lime-200/80 px-1 font-mono text-[10.5px] font-bold">returned_date</code>{" "}
            allows NULL (an open loan hasn&apos;t come back yet).
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="story-data-board" data-board="library-overdue">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" role="group" aria-label="Change audit reference date">
          {(["2025-05-15", "2025-06-10"] as const).map((date) => (
            <button
              key={date}
              type="button"
              aria-pressed={asOfDate === date}
              onClick={() => setAsOfDate(date)}
              className={cn(
                "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold transition",
                asOfDate === date
                  ? "border-forest-900 bg-forest-900 text-lime-300"
                  : "border-forest-900/15 bg-white text-forest-800",
              )}
            >
              <CalendarClock className="h-3 w-3" aria-hidden="true" />
              As of {date}
            </button>
          ))}
        </div>
        <span className="rounded-full bg-forest-900/8 px-2.5 py-0.5 text-[11px] font-bold text-forest-800 tabular-nums">
          {loans ? `${loans.length} overdue` : "Loading…"}
        </span>
      </div>
      {error ? (
        <p className="text-xs font-semibold text-[#7d2c19]">{error}</p>
      ) : (
        <div className="space-y-1.5">
          {(loans ?? []).map((loan) => (
            <div
              key={loan.loan_id}
              className="flex items-center justify-between gap-2 rounded-xl border border-forest-900/10 bg-white/95 px-3 py-1.5 text-[11px]"
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-forest-950">{loan.member}</p>
                <p className="truncate text-[10px] text-forest-700">
                  {loan.book} · due {loan.due_date}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-coral-300/30 px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#7d2c19] tabular-nums">
                {loan.days_overdue}d late
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
