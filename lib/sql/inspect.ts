import type { SqlValue } from "./types";
import { parseQuery, type ParsedQuery, type StageKey } from "./query-plan";

export type StageUnit = "rows" | "groups";

export type QueryInspection = {
  supported: boolean;
  stages: StageCount[];
  /** Rows returned by the final query (after LIMIT), when known. */
  finalRowCount: number | null;
  reason?: string;
};

export type StagePlan = {
  key: StageKey;
  unit: StageUnit | null;
  /** Count query returning one row with one numeric column, when needed. */
  query: string | null;
  /** ORDER BY does not change the count; reuse the previous stage's count. */
  copiesPrevious?: boolean;
  note?: string;
};

export type StageCount = {
  key: StageKey;
  count: number | null;
  unit: StageUnit | null;
  /** Count query used to compute this stage, when one was run. */
  query?: string;
  note?: string;
};

export type AsyncSqlExecutor = (sql: string) => Promise<{ rows: SqlValue[][] }>;

const DISTINCT_PREFIX = /^DISTINCT\s+/i;

function wrapCount(inner: string): string {
  return `SELECT COUNT(*) FROM (\n${inner}\n);`;
}

function withKeyword(prefix: string, query: string): string {
  return prefix ? `${prefix}\n${query}` : query;
}

function stripLeadingDistinct(selectBody: string): string {
  return selectBody.replace(DISTINCT_PREFIX, "").trim() || "1";
}

/** Extracts the first table reference from a FROM clause body, if it is simple. */
export function extractFirstTableRef(fromBody: string): string | null {
  const trimmed = fromBody.trim();
  if (!trimmed || trimmed.startsWith("(")) return null;
  const identifier = `(?:"(?:[^"]|"")*"|[A-Za-z_][A-Za-z0-9_$]*)`;
  const match = new RegExp(`^(${identifier})(?:\\s*\\.\\s*(${identifier}))?`).exec(trimmed);
  if (!match) return null;
  return match[2] ? `${match[1]}.${match[2]}` : match[1];
}

/**
 * Builds the ordered list of count queries for a SELECT's evaluation pipeline.
 * Pure: callers decide how to execute each query.
 */
export function buildInspectionPlan(sql: string): StagePlan[] {
  const parsed: ParsedQuery = parseQuery(sql);
  if (!parsed.canInspect || parsed.segments.length === 0) return [];

  const prefix = parsed.withPrefix ? parsed.withPrefix.text : "";
  const segments = parsed.segments;
  const selectSegment = segments.find((segment) => segment.key === "select");
  if (!selectSegment) return [];

  const fromSegment = segments.find((segment) => segment.key === "from");
  const joins = segments.filter((segment) => segment.key === "join");
  const whereSegment = segments.find((segment) => segment.key === "where");
  const groupSegment = segments.find((segment) => segment.key === "group");
  const havingSegment = segments.find((segment) => segment.key === "having");
  const orderSegment = segments.find((segment) => segment.key === "order");
  const limitSegment = segments.find((segment) => segment.key === "limit");

  // Source slice: FROM through all JOINs, stopping before the next clause.
  let sourceSql = "";
  if (fromSegment) {
    const lastSource = joins.length > 0 ? joins[joins.length - 1] : fromSegment;
    let sourceEnd = parsed.contentEnd;
    for (const segment of segments) {
      if (
        segment.start > lastSource.start &&
        segment.key !== "from" &&
        segment.key !== "join"
      ) {
        sourceEnd = segment.start;
        break;
      }
    }
    sourceSql = sql.slice(fromSegment.start, sourceEnd).trim();
  }

  const whereSql = whereSegment ? `\nWHERE ${whereSegment.body}` : "";
  const groupSql = groupSegment ? `\nGROUP BY ${groupSegment.body}` : "";
  const havingSql = havingSegment ? `\nHAVING ${havingSegment.body}` : "";

  const selectBodyNoDistinct = stripLeadingDistinct(selectSegment.body);

  // SELECT-stage slice: the original main statement without ORDER BY / LIMIT.
  const firstTail = segments.find(
    (segment) =>
      (segment.key === "order" || segment.key === "limit") &&
      segment.start > selectSegment.start,
  );
  const selectStageBody = sql
    .slice(selectSegment.start, firstTail ? firstTail.start : parsed.contentEnd)
    .trim();

  const plan: StagePlan[] = [];

  if (fromSegment) {
    if (joins.length === 0) {
      plan.push({
        key: "from",
        unit: "rows",
        query: withKeyword(prefix, wrapCount(`SELECT 1\n${sourceSql}`)),
      });
    } else {
      const firstRef = extractFirstTableRef(fromSegment.body);
      plan.push({
        key: "from",
        unit: "rows",
        query: firstRef ? withKeyword(prefix, `SELECT COUNT(*) FROM ${firstRef};`) : null,
        note: firstRef ? undefined : "first source is a subquery",
      });
      plan.push({
        key: "join",
        unit: "rows",
        query: withKeyword(prefix, wrapCount(`SELECT 1\n${sourceSql}`)),
        note: joins.length > 1 ? `after ${joins.length} joins` : undefined,
      });
    }
  }

  if (whereSegment) {
    const inner = `SELECT 1\n${sourceSql}${whereSql}`;
    plan.push({
      key: "where",
      unit: "rows",
      query: withKeyword(prefix, wrapCount(inner)),
    });
  }

  if (groupSegment) {
    const inner = `SELECT ${selectBodyNoDistinct}\n${sourceSql}${whereSql}${groupSql}`;
    plan.push({
      key: "group",
      unit: "groups",
      query: withKeyword(prefix, wrapCount(inner)),
    });
  }

  if (havingSegment) {
    const inner = `SELECT ${selectBodyNoDistinct}\n${sourceSql}${whereSql}${groupSql}${havingSql}`;
    plan.push({
      key: "having",
      unit: groupSegment ? "groups" : "rows",
      query: withKeyword(prefix, wrapCount(inner)),
    });
  }

  plan.push({
    key: "select",
    unit: "rows",
    query: withKeyword(prefix, wrapCount(selectStageBody)),
  });

  if (orderSegment) {
    plan.push({
      key: "order",
      unit: "rows",
      query: null,
      copiesPrevious: true,
    });
  }

  if (limitSegment) {
    const fullBody = sql.slice(selectSegment.start, parsed.contentEnd).trim();
    plan.push({
      key: "limit",
      unit: "rows",
      query: withKeyword(prefix, wrapCount(fullBody)),
    });
  }

  return plan;
}

function numberFromCount(result: { rows: SqlValue[][] }): number | null {
  const raw = result.rows[0]?.[0];
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string" || typeof raw === "bigint") {
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }
  return null;
}

/**
 * Runs the stage-count queries in evaluation order. Any stage whose count query
 * fails is reported with `count: null` instead of failing the whole inspection.
 */
export async function inspectQuery(
  sql: string,
  exec: AsyncSqlExecutor,
): Promise<QueryInspection> {
  const parsed = parseQuery(sql);
  if (!parsed.canInspect || parsed.segments.length === 0) {
    return {
      supported: false,
      stages: [],
      finalRowCount: null,
      reason:
        parsed.unsupportedReason ??
        "Stage row counts are available for single SELECT queries.",
    };
  }

  const plan = buildInspectionPlan(sql);
  const stages: StageCount[] = [];
  let previous: number | null = null;

  for (const step of plan) {
    let count: number | null = null;
    if (step.copiesPrevious) {
      count = previous;
    } else if (step.query) {
      try {
        count = numberFromCount(await exec(step.query));
      } catch {
        count = null;
      }
    }
    if (count !== null) previous = count;
    stages.push({
      key: step.key,
      count,
      unit: step.unit,
      query: step.query ?? undefined,
      note: step.note,
    });
  }

  const finalStage =
    stages.find((stage) => stage.key === "limit") ??
    [...stages].reverse().find((stage) => stage.key === "select");

  return {
    supported: true,
    stages,
    finalRowCount: finalStage?.count ?? null,
  };
}

/** Formats a stage count for a chip badge, or null when the stage has no count. */
export function formatStageBadge(stage: Pick<StageCount, "count" | "unit">): string | null {
  if (stage.count === null) return null;
  if (stage.unit === "groups") {
    return `${stage.count} ${stage.count === 1 ? "group" : "groups"}`;
  }
  if (stage.unit === "rows") {
    return `${stage.count} ${stage.count === 1 ? "row" : "rows"}`;
  }
  return null;
}
