export type SqlClauseKey =
  | "from"
  | "join"
  | "where"
  | "group"
  | "having"
  | "select"
  | "order"
  | "limit"
  | "setops";

export type SqlClause = {
  key: SqlClauseKey;
  label: string;
  /** Short plain-English job of the clause, shown when the learner inspects it. */
  role: string;
  present: boolean;
};

type ClauseDefinition = Omit<SqlClause, "present"> & { pattern: RegExp };

/**
 * Clauses in the order SQLite evaluates them (roughly), not the order they are
 * written. Keeping this order helps learners see why WHERE runs before GROUP BY
 * and why SELECT aliases are not available inside WHERE.
 */
const CLAUSE_DEFINITIONS: readonly ClauseDefinition[] = [
  { key: "from", label: "FROM", role: "Picks the tables that supply the rows.", pattern: /\bFROM\b/i },
  { key: "join", label: "JOIN", role: "Matches rows across tables using a relationship.", pattern: /\bJOIN\b/i },
  { key: "where", label: "WHERE", role: "Filters individual rows before grouping.", pattern: /\bWHERE\b/i },
  { key: "group", label: "GROUP BY", role: "Collapses rows into one row per group.", pattern: /\bGROUP\s+BY\b/i },
  { key: "having", label: "HAVING", role: "Filters groups after aggregation.", pattern: /\bHAVING\b/i },
  { key: "select", label: "SELECT", role: "Chooses the columns and expressions to return.", pattern: /\bSELECT\b/i },
  { key: "order", label: "ORDER BY", role: "Sorts the final result rows.", pattern: /\bORDER\s+BY\b/i },
  { key: "limit", label: "LIMIT", role: "Caps how many rows come back.", pattern: /\bLIMIT\b/i },
  {
    key: "setops",
    label: "UNION",
    role: "Stacks or compares the results of two queries.",
    pattern: /\b(?:UNION|INTERSECT|EXCEPT)\b/i,
  },
];

/**
 * Removes comments, string literals, and quoted identifiers so clause keywords
 * inside them are not mistaken for real clauses.
 */
export function stripSqlNoise(sql: string): string {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ")
    .replace(/'(?:''|[^'])*'/g, "''")
    .replace(/"(?:""|[^"])*"/g, '""');
}

/** Detects which SQL clauses appear in a query, ignoring strings and comments. */
export function analyzeClauses(sql: string): SqlClause[] {
  const cleaned = stripSqlNoise(sql);
  return CLAUSE_DEFINITIONS.map(({ pattern, ...clause }) => ({
    ...clause,
    present: pattern.test(cleaned),
  }));
}
