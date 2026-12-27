import { maskSqlNoise, type ParsedQuery } from "./query-plan";

export type CteInsight = {
  name: string;
  recursive: boolean;
};

export type WindowInsight = {
  fn: string;
  hasPartitionBy: boolean;
  hasOrderBy: boolean;
  hasFrame: boolean;
};

export type QueryWarning = {
  id: string;
  severity: "amber" | "info";
  title: string;
  detail: string;
};

export type AdvancedQueryInsights = {
  ctes: CteInsight[];
  windows: WindowInsight[];
  setOperator: string | null;
  warnings: QueryWarning[];
};

const WINDOW_FN_RE =
  /\b(ROW_NUMBER|DENSE_RANK|RANK|NTILE|LAG|LEAD|FIRST_VALUE|LAST_VALUE|NTH_VALUE|CUME_DIST|PERCENT_RANK|SUM|AVG|COUNT|MIN|MAX)\s*\([^()]*\)\s+OVER\s*\(([^()]*)\)/gi;

const CTE_RE = /(?:WITH\s+(?:RECURSIVE\s+)?|,\s*)([A-Za-z_][A-Za-z0-9_$]*)\s+AS\s*\(/gi;

export function extractCtes(parsed: ParsedQuery): CteInsight[] {
  if (!parsed.withPrefix) return [];
  const prefix = parsed.withPrefix.text;
  const recursive = /^WITH\s+RECURSIVE\b/i.test(prefix);
  const masked = maskSqlNoise(prefix);
  const found: CteInsight[] = [];
  const seen = new Set<string>();

  // Scan top-level `<name> AS (` inside the WITH header only.
  let depth = 0;
  let i = 0;
  while (i < masked.length) {
    const ch = masked[i];
    if (ch === "(") {
      depth += 1;
      i += 1;
      continue;
    }
    if (ch === ")") {
      depth = Math.max(0, depth - 1);
      i += 1;
      continue;
    }
    if (depth === 0) {
      CTE_RE.lastIndex = i;
      const match = CTE_RE.exec(masked);
      if (match && match.index === i) {
        const name = match[1];
        if (!seen.has(name.toLowerCase())) {
          seen.add(name.toLowerCase());
          found.push({ name, recursive: recursive && found.length === 0 });
        }
        i = match.index + match[0].length - 1;
        continue;
      }
    }
    i += 1;
  }

  return found;
}

export function extractWindows(sql: string): WindowInsight[] {
  const masked = maskSqlNoise(sql);
  const results: WindowInsight[] = [];
  WINDOW_FN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = WINDOW_FN_RE.exec(masked)) !== null) {
    const fn = match[1].toUpperCase();
    const spec = match[2];
    results.push({
      fn,
      hasPartitionBy: /\bPARTITION\s+BY\b/i.test(spec),
      hasOrderBy: /\bORDER\s+BY\b/i.test(spec),
      hasFrame: /\b(?:ROWS|RANGE|GROUPS)\s+BETWEEN\b|\b(?:ROWS|RANGE|GROUPS)\s+\d+/i.test(spec),
    });
  }
  return results;
}

export function detectSetOperator(parsed: ParsedQuery): string | null {
  if (!parsed.setOperator) return null;
  const masked = maskSqlNoise(parsed.sql);
  if (/\bUNION\s+ALL\b/i.test(masked)) return "UNION ALL";
  return parsed.setOperator.toUpperCase();
}

export function detectQueryWarnings(parsed: ParsedQuery, windows: WindowInsight[]): QueryWarning[] {
  const warnings: QueryWarning[] = [];
  if (parsed.kind === "empty" || parsed.mainKind === "dml" || parsed.mainKind === "ddl") {
    return warnings;
  }
  const masked = maskSqlNoise(parsed.sql);
  const whereBody = parsed.segments.find((s) => s.key === "where")?.body ?? "";
  const whereMasked = maskSqlNoise(whereBody);
  const selectBody = parsed.segments.find((s) => s.key === "select")?.body ?? "";

  if (/\bNOT\s+IN\s*\(\s*SELECT\b/i.test(masked)) {
    warnings.push({
      id: "not-in-null",
      severity: "amber",
      title: "NOT IN + NULL trap",
      detail: "If the subquery returns even one NULL, NOT IN produces zero rows. Prefer NOT EXISTS or EXCEPT.",
    });
  }

  if (/\bLEFT\s+(?:OUTER\s+)?JOIN\b/i.test(masked) && whereMasked.trim().length > 0) {
    if (!/\bIS\s+NULL\b/i.test(whereMasked)) {
      warnings.push({
        id: "left-join-where",
        severity: "info",
        title: "LEFT JOIN + WHERE check",
        detail: "Filtering columns from the right table inside WHERE removes unmatched NULL rows. Put optional filters in ON.",
      });
    }
  }

  if (/\bOR\b/i.test(whereMasked) && /\bAND\b/i.test(whereMasked) && !whereMasked.includes("(")) {
    warnings.push({
      id: "or-and-precedence",
      severity: "amber",
      title: "Unparenthesized OR + AND",
      detail: "AND binds tighter than OR in SQL. Wrap your OR branch in parentheses to match your intent.",
    });
  }

  if (/^\s*SELECT\s+(?:DISTINCT\s+)?\*(?:\s|$|,)/i.test(maskSqlNoise(parsed.segments.find((s) => s.key === "select")?.text ?? ""))) {
    warnings.push({
      id: "select-star",
      severity: "info",
      title: "SELECT * detected",
      detail: "Listing explicit columns keeps analyst queries readable and resilient to schema changes.",
    });
  }

  if (windows.some((w) => w.fn === "LAST_VALUE" && !w.hasFrame)) {
    warnings.push({
      id: "last-value-frame",
      severity: "amber",
      title: "LAST_VALUE default frame trap",
      detail: "Without a frame clause, LAST_VALUE stops at the current row. Add ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING.",
    });
  }

  if (
    parsed.segments.some((s) => s.key === "join") &&
    /\b(?:SUM|AVG)\s*\(/i.test(maskSqlNoise(selectBody))
  ) {
    warnings.push({
      id: "join-agg-check",
      severity: "info",
      title: "Check JOIN grain before aggregating",
      detail: "One-to-many joins multiply rows before SUM/AVG runs. Confirm the FROM → JOIN row counts above.",
    });
  }

  return warnings;
}

export function analyzeQueryInsights(parsed: ParsedQuery): AdvancedQueryInsights {
  const ctes = extractCtes(parsed);
  const windows = extractWindows(parsed.sql);
  const setOperator = detectSetOperator(parsed);
  const warnings = detectQueryWarnings(parsed, windows);
  return { ctes, windows, setOperator, warnings };
}

/**
 * Compares FROM vs JOIN row counts from live inspection to spot row fan-out.
 */
export function computeJoinFanOut(
  fromCount: number | null | undefined,
  joinCount: number | null | undefined,
): { ratio: number; fromCount: number; joinCount: number } | null {
  if (fromCount == null || joinCount == null || fromCount <= 0) return null;
  if (joinCount <= fromCount) return null;
  const ratio = joinCount / fromCount;
  if (ratio < 1.05) return null;
  return { ratio, fromCount, joinCount };
}
