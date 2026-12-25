import type { QueryResult, SqlValue } from "@/lib/sql/types";
import { cn } from "@/lib/cn";

export function formatCell(value: SqlValue): string {
  if (value === null) return "NULL";
  if (typeof value === "number") {
    if (Number.isInteger(value)) return String(value);
    return String(Number(value.toFixed(6)));
  }
  if (typeof value === "string") return value;
  return "<blob>";
}

function isNumericColumn(rows: SqlValue[][], columnIndex: number): boolean {
  let sawNumber = false;
  for (const row of rows) {
    const cell = row[columnIndex];
    if (cell === null) continue;
    if (typeof cell !== "number") return false;
    sawNumber = true;
  }
  return sawNumber;
}

type ResultTableProps = {
  result: QueryResult;
  className?: string;
};

/** Read-only result grid for a QueryResult returned by the SQL worker. */
export function ResultTable({ result, className }: ResultTableProps) {
  if (result.columns.length === 0) return null;

  const numeric = result.columns.map((_, index) => isNumericColumn(result.rows, index));

  return (
    <div
      className={cn(
        "scroll-slim max-h-[340px] overflow-auto rounded-xl border border-forest-900/12 bg-white/80",
        className,
      )}
    >
      <table className="w-full border-collapse text-left text-[13px]">
        <thead className="sticky top-0 z-10 bg-cream-100/95 backdrop-blur">
          <tr>
            {result.columns.map((column, index) => (
              <th
                key={`${column}-${index}`}
                scope="col"
                className={cn(
                  "whitespace-nowrap border-b border-forest-900/12 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-forest-800",
                  numeric[index] && "text-right",
                )}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className={cn(
                "border-b border-forest-900/8 last:border-b-0",
                rowIndex % 2 === 1 && "bg-cream-100/35",
              )}
            >
              {result.columns.map((_, columnIndex) => {
                const cell = row[columnIndex] ?? null;
                return (
                  <td
                    key={columnIndex}
                    className={cn(
                      "max-w-[340px] truncate whitespace-nowrap px-3 py-1.5 font-mono text-[12.5px] text-forest-950",
                      numeric[columnIndex] && "text-right tabular-nums",
                    )}
                    title={cell === null ? "NULL" : formatCell(cell)}
                  >
                    {cell === null ? (
                      <span className="font-sans text-[11px] font-bold uppercase tracking-wide text-forest-900/40">
                        NULL
                      </span>
                    ) : (
                      formatCell(cell)
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {result.rows.length === 0 ? (
        <p className="px-3 py-4 text-sm text-forest-800/70">The result set has 0 rows.</p>
      ) : null}
    </div>
  );
}
