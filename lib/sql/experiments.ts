import { parseQuery, removeClause, removeDistinct, addLimit } from "./query-plan";

export type QueryExperiment = {
  id: string;
  /** Button label, for example "Run without WHERE". */
  label: string;
  /** Short explanation of what the experiment shows. */
  description: string;
  sql: string;
};

/**
 * "What if?" experiments for a read-only SELECT query. Each experiment is a
 * full SQL string that can be run without changing the learner's editor text.
 */
export function buildExperiments(sql: string): QueryExperiment[] {
  const parsed = parseQuery(sql);
  if (
    parsed.statementCount !== 1 ||
    (parsed.kind !== "select" && parsed.kind !== "with-select")
  ) {
    return [];
  }

  const experiments: QueryExperiment[] = [];
  const has = (key: "where" | "limit" | "select") =>
    parsed.segments.some((segment) => segment.key === key);

  if (has("where")) {
    const next = removeClause(sql, "where");
    if (next && next.trim() !== sql.trim()) {
      experiments.push({
        id: "no-where",
        label: "Run without WHERE",
        description: "See how many rows the filter removes.",
        sql: next,
      });
    }
  }

  if (has("limit")) {
    const next = removeClause(sql, "limit");
    if (next && next.trim() !== sql.trim()) {
      experiments.push({
        id: "no-limit",
        label: "Run without LIMIT",
        description: "See every row the query produces.",
        sql: next,
      });
    }
  }

  if (has("select")) {
    const withoutDistinct = removeDistinct(sql);
    if (withoutDistinct && withoutDistinct.trim() !== sql.trim()) {
      experiments.push({
        id: "no-distinct",
        label: "Run without DISTINCT",
        description: "See the duplicates DISTINCT removes.",
        sql: withoutDistinct,
      });
    }
  }

  if (!has("limit")) {
    const next = addLimit(sql, 10);
    if (next && next.trim() !== sql.trim()) {
      experiments.push({
        id: "add-limit",
        label: "Add LIMIT 10",
        description: "Preview just the first 10 rows.",
        sql: next,
      });
    }
  }

  return experiments;
}
