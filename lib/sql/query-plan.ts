import type { SqlClauseKey } from "./clauses";

/**
 * Query-plan parsing for the learning cockpit.
 *
 * A single scanner masks strings, quoted identifiers, and comments while
 * preserving character offsets, then collects top-level words and parentheses.
 * Everything here is pure and runs on both the server and the client, so the
 * same model can power highlighting, summaries, stage counts, and rewrites.
 */

export type QueryKind =
  | "empty"
  | "select"
  | "with-select"
  | "set-operation"
  | "dml"
  | "ddl"
  | "other"
  | "multi";

export type ClauseSegment = {
  key: SqlClauseKey;
  /** Uppercase keyword label, for example "LEFT JOIN" is reported as "JOIN". */
  keyword: string;
  /** Offset of the first keyword character (including LEFT/NATURAL modifiers). */
  start: number;
  /** Exclusive end of the trimmed clause (keyword + body). */
  end: number;
  /** Offset just after the clause keyword (or GROUP BY / ORDER BY pair). */
  keywordEnd: number;
  /** Offset where the trimmed clause body starts. */
  bodyStart: number;
  /** Trimmed body without the leading keyword. */
  body: string;
  /** Full trimmed clause text, including its keyword. */
  text: string;
};

export type WithPrefix = {
  start: number;
  end: number;
  text: string;
};

export type ParsedQuery = {
  sql: string;
  /** Statement kind, or "multi" when several statements are present. */
  kind: QueryKind;
  /** Kind of the first statement ignoring extra statements. */
  mainKind: Exclude<QueryKind, "multi">;
  statementCount: number;
  segments: ClauseSegment[];
  withPrefix: WithPrefix | null;
  setOperator: string | null;
  /** True for a single SELECT / WITH-SELECT without set operations. */
  canInspect: boolean;
  /** True for a single read-only SELECT-like statement (safe for live preview). */
  isReadOnlySelect: boolean;
  /** Offset just past the last non-whitespace character of the first statement. */
  contentEnd: number;
  /** Offset of the semicolon ending the first statement, when present. */
  semicolonPos: number | null;
  unsupportedReason?: string;
};

type FlatToken = {
  upper: string;
  raw: string;
  start: number;
  end: number;
};

const JOIN_MODIFIERS = new Set(["LEFT", "RIGHT", "FULL", "INNER", "CROSS", "NATURAL"]);
const DML_WORDS = new Set(["INSERT", "UPDATE", "DELETE", "REPLACE"]);
const DDL_WORDS = new Set(["CREATE", "DROP", "ALTER"]);
const SET_OPERATORS = new Set(["UNION", "INTERSECT", "EXCEPT"]);
const STATEMENT_KEYWORDS = new Set([
  "SELECT",
  "VALUES",
  ...DML_WORDS,
  ...DDL_WORDS,
  "PRAGMA",
  "EXPLAIN",
  "ATTACH",
  "DETACH",
  "VACUUM",
  "ANALYZE",
  "REINDEX",
  "BEGIN",
  "COMMIT",
  "ROLLBACK",
  "SAVEPOINT",
  "RELEASE",
]);

/**
 * Replaces comments, string literals, and quoted identifiers with spaces while
 * keeping the exact length and line breaks of the input, so offsets taken from
 * the masked text can be used to slice the original SQL.
 */
export function maskSqlNoise(sql: string): string {
  const out = sql.split("");
  const n = sql.length;
  const blank = (from: number, to: number) => {
    for (let k = from; k < to && k < n; k += 1) {
      if (out[k] !== "\n" && out[k] !== "\r") out[k] = " ";
    }
  };

  let i = 0;
  while (i < n) {
    const ch = sql[i];
    const next = sql[i + 1];
    if (ch === "-" && next === "-") {
      const start = i;
      i += 2;
      while (i < n && sql[i] !== "\n") i += 1;
      blank(start, i);
      continue;
    }
    if (ch === "/" && next === "*") {
      const start = i;
      i += 2;
      while (i < n && !(sql[i] === "*" && sql[i + 1] === "/")) i += 1;
      i = Math.min(n, i + 2);
      blank(start, i);
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      const start = i;
      i += 1;
      while (i < n) {
        if (sql[i] === quote) {
          if (sql[i + 1] === quote) {
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        i += 1;
      }
      blank(start, i);
      continue;
    }
    if (ch === "[") {
      const start = i;
      i += 1;
      while (i < n && sql[i] !== "]") i += 1;
      i = Math.min(n, i + 1);
      blank(start, i);
      continue;
    }
    i += 1;
  }

  return out.join("");
}

function isWordStart(ch: string): boolean {
  return (ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z") || ch === "_";
}

function isWordPart(ch: string): boolean {
  return isWordStart(ch) || (ch >= "0" && ch <= "9") || ch === "$";
}

/** Collects top-level identifier/keyword tokens and top-level semicolons. */
function tokenizeTopLevel(masked: string): { tokens: FlatToken[]; semicolons: number[] } {
  const tokens: FlatToken[] = [];
  const semicolons: number[] = [];
  const n = masked.length;
  let depth = 0;
  let i = 0;

  while (i < n) {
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
    if (ch === ";") {
      if (depth === 0) semicolons.push(i);
      i += 1;
      continue;
    }
    if (isWordStart(ch)) {
      const start = i;
      i += 1;
      while (i < n && isWordPart(masked[i])) i += 1;
      if (depth === 0) {
        const raw = masked.slice(start, i);
        tokens.push({ upper: raw.toUpperCase(), raw, start, end: i });
      }
      continue;
    }
    i += 1;
  }

  return { tokens, semicolons };
}

type Boundary = {
  key: SqlClauseKey;
  keyword: string;
  start: number;
  keywordEnd: number;
};

function isKeywordStart(upper: string): boolean {
  return STATEMENT_KEYWORDS.has(upper);
}

function parseFirstStatement(
  sql: string,
  tokens: FlatToken[],
  semicolons: number[],
): {
  kind: Exclude<QueryKind, "multi">;
  statementCount: number;
  segments: ClauseSegment[];
  withPrefix: WithPrefix | null;
  setOperator: string | null;
  contentEnd: number;
  semicolonPos: number | null;
} {
  // Split top-level tokens into statements at top-level semicolons.
  const groups: FlatToken[][] = [];
  let current: FlatToken[] = [];
  let semiIdx = 0;
  for (const token of tokens) {
    while (semiIdx < semicolons.length && semicolons[semiIdx] < token.start) {
      if (current.length) {
        groups.push(current);
        current = [];
      }
      semiIdx += 1;
    }
    current.push(token);
  }
  if (current.length) groups.push(current);

  const firstTokens = groups[0] ?? [];
  const statementCount = groups.length;

  if (firstTokens.length === 0) {
    return {
      kind: "empty",
      statementCount: 0,
      segments: [],
      withPrefix: null,
      setOperator: null,
      contentEnd: 0,
      semicolonPos: null,
    };
  }

  // The first statement ends at the first top-level semicolon after it, or at
  // the end of the input. `contentEnd` ignores trailing whitespace.
  const lastToken = firstTokens[firstTokens.length - 1];
  const semicolonPos =
    semicolons.find((position) => position >= lastToken.end) ?? null;
  let contentEnd = semicolonPos ?? sql.length;
  while (contentEnd > firstTokens[0].start && /\s/.test(sql[contentEnd - 1])) {
    contentEnd -= 1;
  }

  // WITH [RECURSIVE] cte AS (...), ... <main statement>
  let mainTokens = firstTokens;
  let withPrefix: WithPrefix | null = null;
  if (firstTokens[0].upper === "WITH") {
    const mainIdx = firstTokens.findIndex((token, index) => index > 0 && isKeywordStart(token.upper));
    if (mainIdx > 0) {
      withPrefix = {
        start: firstTokens[0].start,
        end: firstTokens[mainIdx].start,
        text: sql.slice(firstTokens[0].start, firstTokens[mainIdx].start).trimEnd(),
      };
      mainTokens = firstTokens.slice(mainIdx);
    }
  }

  const mainKeyword = mainTokens[0].upper;

  if (mainKeyword !== "SELECT") {
    const kind = DML_WORDS.has(mainKeyword)
      ? "dml"
      : DDL_WORDS.has(mainKeyword)
        ? "ddl"
        : "other";
    return {
      kind,
      statementCount,
      segments: [],
      withPrefix,
      setOperator: null,
      contentEnd,
      semicolonPos,
    };
  }

  // Scan top-level clause keywords of the first SELECT arm.
  const boundaries: Boundary[] = [];
  let setOperator: string | null = null;
  let sawSelect = false;

  for (let i = 0; i < mainTokens.length; i += 1) {
    const token = mainTokens[i];
    const upper = token.upper;
    const next = mainTokens[i + 1];

    if (upper === "SELECT" && !sawSelect) {
      sawSelect = true;
      boundaries.push({ key: "select", keyword: "SELECT", start: token.start, keywordEnd: token.end });
      continue;
    }
    if (upper === "FROM" || upper === "WHERE" || upper === "HAVING" || upper === "LIMIT") {
      boundaries.push({
        key: upper.toLowerCase() as SqlClauseKey,
        keyword: upper,
        start: token.start,
        keywordEnd: token.end,
      });
      continue;
    }
    if (upper === "GROUP" && next?.upper === "BY") {
      boundaries.push({
        key: "group",
        keyword: "GROUP BY",
        start: token.start,
        keywordEnd: next.end,
      });
      i += 1;
      continue;
    }
    if (upper === "ORDER" && next?.upper === "BY") {
      boundaries.push({
        key: "order",
        keyword: "ORDER BY",
        start: token.start,
        keywordEnd: next.end,
      });
      i += 1;
      continue;
    }
    if (upper === "JOIN") {
      const prev = mainTokens[i - 1];
      const beforePrev = mainTokens[i - 2];
      let start = token.start;
      if (prev && JOIN_MODIFIERS.has(prev.upper)) {
        start = prev.start;
      } else if (prev && prev.upper === "OUTER" && beforePrev && JOIN_MODIFIERS.has(beforePrev.upper)) {
        start = beforePrev.start;
      }
      boundaries.push({ key: "join", keyword: "JOIN", start, keywordEnd: token.end });
      continue;
    }
    if (SET_OPERATORS.has(upper)) {
      setOperator = upper;
      boundaries.push({
        key: "setops",
        keyword: upper,
        start: token.start,
        keywordEnd: token.end,
      });
      break;
    }
  }

  const segments: ClauseSegment[] = boundaries.map((boundary, index) => {
    const regionEnd =
      index + 1 < boundaries.length ? boundaries[index + 1].start : contentEnd;
    const region = sql.slice(boundary.keywordEnd, Math.max(boundary.keywordEnd, regionEnd));
    const leading = region.length - region.replace(/^\s+/, "").length;
    const body = region.slice(leading).trimEnd();
    const bodyStart = body.length ? boundary.keywordEnd + leading : boundary.keywordEnd;
    const end = body.length ? bodyStart + body.length : boundary.keywordEnd;
    return {
      key: boundary.key,
      keyword: boundary.keyword,
      start: boundary.start,
      end,
      keywordEnd: boundary.keywordEnd,
      bodyStart,
      body,
      text: sql.slice(boundary.start, end),
    };
  });

  const kind: Exclude<QueryKind, "multi"> = setOperator
    ? "set-operation"
    : withPrefix
      ? "with-select"
      : "select";

  return {
    kind,
    statementCount,
    segments,
    withPrefix,
    setOperator,
    contentEnd,
    semicolonPos,
  };
}

function unsupportedReasonFor(kind: QueryKind, hasSegments: boolean): string | undefined {
  if (kind === "multi") {
    return "Stage row counts work on one SELECT statement at a time. Showing the clause flow for the first statement.";
  }
  if (kind === "empty") return undefined;
  if (kind === "set-operation") {
    return "Stage row counts aren’t available for UNION / INTERSECT / EXCEPT queries yet. Here is the clause flow for the first SELECT.";
  }
  if (kind === "dml") {
    return "This statement changes data. Clause flow and stage row counts apply to SELECT queries.";
  }
  if (kind === "ddl") {
    return "This statement changes the schema. Clause flow and stage row counts apply to SELECT queries.";
  }
  if (kind === "other") {
    return "Clause flow and stage row counts apply to SELECT queries.";
  }
  if ((kind === "select" || kind === "with-select") && !hasSegments) {
    return "Add a complete SELECT statement to map its clauses and count rows.";
  }
  return undefined;
}

/** Parses a SQL string into top-level clause segments plus metadata. */
export function parseQuery(sql: string): ParsedQuery {
  const masked = maskSqlNoise(sql);
  const { tokens, semicolons } = tokenizeTopLevel(masked);
  const parsed = parseFirstStatement(sql, tokens, semicolons);

  const kind: QueryKind = parsed.statementCount > 1 ? "multi" : parsed.kind;
  const canInspect =
    parsed.statementCount === 1 && (parsed.kind === "select" || parsed.kind === "with-select");
  const isReadOnlySelect =
    parsed.statementCount === 1 &&
    (parsed.kind === "select" ||
      parsed.kind === "with-select" ||
      parsed.kind === "set-operation");

  return {
    sql,
    kind,
    mainKind: parsed.kind,
    statementCount: parsed.statementCount,
    segments: parsed.segments,
    withPrefix: parsed.withPrefix,
    setOperator: parsed.setOperator,
    canInspect,
    isReadOnlySelect,
    contentEnd: parsed.contentEnd,
    semicolonPos: parsed.semicolonPos,
    unsupportedReason: unsupportedReasonFor(kind, parsed.segments.length > 0),
  };
}

export type StageKey = "with" | SqlClauseKey;

export const STAGE_ORDER: readonly StageKey[] = [
  "with",
  "from",
  "join",
  "where",
  "group",
  "having",
  "select",
  "order",
  "limit",
  "setops",
];

export const STAGE_META: Record<StageKey, { label: string; role: string }> = {
  with: {
    label: "WITH",
    role: "Defines a named temporary result set (a CTE) that the main query can use like a table.",
  },
  from: { label: "FROM", role: "Picks the tables that supply the rows." },
  join: { label: "JOIN", role: "Matches rows across tables using a relationship." },
  where: { label: "WHERE", role: "Filters individual rows before grouping." },
  group: { label: "GROUP BY", role: "Collapses rows into one row per group." },
  having: { label: "HAVING", role: "Filters groups after aggregation." },
  select: { label: "SELECT", role: "Chooses the columns and expressions to return." },
  order: { label: "ORDER BY", role: "Sorts the final result rows." },
  limit: { label: "LIMIT", role: "Caps how many rows come back." },
  setops: { label: "UNION", role: "Stacks or compares the results of two queries." },
};

export type StageGroup = {
  key: StageKey;
  label: string;
  role: string;
  /** Present clause segments merged into this stage (empty for the WITH stage). */
  segments: ClauseSegment[];
  /** Start of the range to highlight in the editor. */
  start: number;
  /** Exclusive end of the range to highlight in the editor. */
  end: number;
  /** Full stage text, trimmed. */
  text: string;
  /** Clause bodies combined for summaries and explanations. */
  body: string;
  /** Number of JOIN segments merged into this stage. */
  occurrences: number;
};

/**
 * Groups present clauses into evaluation-order stages. Stages without a clause
 * are omitted, and multiple JOINs collapse into one stage.
 */
export function getStageGroups(parsed: ParsedQuery): StageGroup[] {
  const groups: StageGroup[] = [];

  for (const key of STAGE_ORDER) {
    if (key === "with") {
      if (!parsed.withPrefix) continue;
      groups.push({
        key: "with",
        label: STAGE_META.with.label,
        role: STAGE_META.with.role,
        segments: [],
        start: parsed.withPrefix.start,
        end: parsed.withPrefix.end,
        text: parsed.withPrefix.text,
        body: parsed.withPrefix.text.replace(/^WITH\s+(?:RECURSIVE\s+)?/i, ""),
        occurrences: 1,
      });
      continue;
    }

    const matches = parsed.segments.filter((segment) => segment.key === key);
    if (matches.length === 0) continue;

    const meta = STAGE_META[key];
    groups.push({
      key,
      label: meta.label,
      role: meta.role,
      segments: matches,
      start: matches[0].start,
      end: matches[matches.length - 1].end,
      text: matches.map((segment) => segment.text).join(" "),
      body: matches.map((segment) => segment.body).join(" ").trim(),
      occurrences: matches.length,
    });
  }

  return groups;
}

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function snippet(text: string, maxLength = 64): string {
  const collapsed = collapseWhitespace(text);
  if (collapsed.length <= maxLength) return collapsed;
  return `${collapsed.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`;
}

function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text[0].toUpperCase() + text.slice(1);
}

/**
 * Plain-English one-line description of what a query does, assembled from its
 * clauses in evaluation order.
 */
export function summarizeQuery(parsed: ParsedQuery): string {
  if (parsed.kind === "empty") return "Write a SELECT query to see what it does.";

  if (parsed.mainKind === "dml") {
    return "Changes rows in the data. Clause flow and stage counts apply to SELECT queries.";
  }
  if (parsed.mainKind === "ddl") {
    return "Changes the database schema. Clause flow and stage counts apply to SELECT queries.";
  }
  if (parsed.mainKind === "other") {
    return "This statement isn’t a SELECT query, so there are no clauses to map.";
  }

  const groups = getStageGroups(parsed);
  if (groups.length === 0) return "Write a complete SELECT query to see what it does.";

  const parts: string[] = [];
  for (const group of groups) {
    switch (group.key) {
      case "with":
        parts.push("builds a temporary WITH result");
        break;
      case "from":
        parts.push(`starts from ${snippet(group.body, 48)}`);
        break;
      case "join":
        parts.push(
          group.occurrences > 1
            ? `joins ${group.occurrences} tables`
            : `joins ${snippet(group.body, 64)}`,
        );
        break;
      case "where":
        parts.push(`keeps rows where ${snippet(group.body, 56)}`);
        break;
      case "group":
        parts.push(`groups by ${snippet(group.body, 48)}`);
        break;
      case "having":
        parts.push(`keeps groups where ${snippet(group.body, 56)}`);
        break;
      case "select":
        parts.push(`returns ${snippet(group.body, 88)}`);
        break;
      case "order":
        parts.push(`sorts by ${snippet(group.body, 48)}`);
        break;
      case "limit":
        parts.push(`limits to ${snippet(group.body, 32)}`);
        break;
      case "setops":
        parts.push(`combines results with ${snippet(group.text, 40)}`);
        break;
    }
  }

  const sentence = capitalizeFirst(parts.join(" → "));
  return parsed.statementCount > 1
    ? `${sentence}. (Only the first statement is described.)`
    : `${sentence}.`;
}

function joinAfterCut(before: string, after: string, hadNewline: boolean): string {
  const left = before.replace(/[ \t]+$/, "");
  let right = after.replace(/^[ \t]+/, "");
  if (!right.trim()) return left.trimEnd();
  if (left.endsWith("\n") || left.endsWith("\r")) {
    right = right.replace(/^\r?\n/, "");
    return left + right;
  }
  const separator = hadNewline || /\n/.test(left) ? "\n" : " ";
  return `${left.trimEnd()}${separator}${right.trimStart()}`;
}

/**
 * Removes one clause from the first statement of a query, cleaning up the
 * whitespace at the cut without touching strings or other clauses.
 * Returns null when the clause is not present.
 */
export function removeClause(sql: string, key: SqlClauseKey): string | null {
  const parsed = parseQuery(sql);
  const matches = parsed.segments.filter((segment) => segment.key === key);
  if (matches.length === 0) return null;
  const first = matches[0];
  const last = matches[matches.length - 1];

  let cutEnd = parsed.contentEnd;
  for (const segment of parsed.segments) {
    if (segment.start > last.start) {
      cutEnd = Math.min(cutEnd, segment.start);
      break;
    }
  }

  const before = sql.slice(0, first.start);
  const after = sql.slice(cutEnd);

  if (cutEnd >= parsed.contentEnd) {
    // Removing the final clause of the statement. Keep the semicolon and any
    // following statements intact.
    const cleanedTail = after
      .replace(/^[ \t]*/, "")
      .replace(/^\r?\n[ \t]*/, "")
      .replace(/\r?\n;/g, ";");
    return `${before.trimEnd()}${cleanedTail}`.trimEnd();
  }

  const betweenStart = sql.slice(first.start, cutEnd);
  return joinAfterCut(before, after, /\n/.test(betweenStart));
}

/** Removes DISTINCT from the SELECT clause of a query, if present. */
export function removeDistinct(sql: string): string | null {
  const parsed = parseQuery(sql);
  const select = parsed.segments.find((segment) => segment.key === "select");
  if (!select) return null;
  const rest = sql.slice(select.keywordEnd);
  const match = /^\s*DISTINCT\s+/i.exec(rest);
  if (!match) return null;
  const before = sql.slice(0, select.keywordEnd);
  const after = sql.slice(select.keywordEnd + match[0].length);
  return `${before} ${after}`;
}

/** Appends a LIMIT clause before the trailing semicolon of a read-only SELECT. */
export function addLimit(sql: string, limit: number): string | null {
  const parsed = parseQuery(sql);
  if (!parsed.isReadOnlySelect) return null;
  if (parsed.segments.some((segment) => segment.key === "limit")) return null;
  const content = sql.slice(0, parsed.contentEnd).trimEnd();
  const tail = sql.slice(parsed.contentEnd);
  const semicolonAt = tail.indexOf(";");
  const suffix = semicolonAt >= 0 ? tail.slice(semicolonAt) : "";
  return `${content}\nLIMIT ${limit}${suffix}`;
}

/** Replaces the first unquoted identifier token matching `wrong` (case-insensitive). */
export function replaceSqlIdentifier(sql: string, wrong: string, right: string): string {
  const masked = maskSqlNoise(sql);
  const target = wrong.trim().toLowerCase();
  if (!target) return sql;
  let i = 0;
  while (i < masked.length) {
    const ch = masked[i];
    if (!isWordStart(ch)) {
      i += 1;
      continue;
    }
    const start = i;
    i += 1;
    while (i < masked.length && isWordPart(masked[i])) i += 1;
    if (masked.slice(start, i).toLowerCase() === target) {
      return sql.slice(0, start) + right + sql.slice(i);
    }
  }
  return sql;
}

/** Identifier-like SQL names that could be confused with a misspelled token. */
export function levenshteinDistance(a: string, b: string): number {
  const left = a.toLowerCase();
  const right = b.toLowerCase();
  if (left === right) return 0;
  if (!left.length) return right.length;
  if (!right.length) return left.length;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= right.length; j += 1) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + cost,
      );
    }
    previous = current;
  }
  return previous[right.length];
}
