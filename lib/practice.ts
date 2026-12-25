import type { Lesson, ReadStep, SqlStep } from "./content/types";
import { quoteSqlIdentifier } from "./sql/quote";

/** Used when a lesson has no runnable example and no tables to preview. */
export const FALLBACK_PRACTICE_SQL = "SELECT 1 AS ready;";

/**
 * Candidate practice datasets for a non-SQL step: every SQL setup in the
 * lesson, ordered by closeness to the current step (nearest first, earlier
 * steps winning ties) with duplicate setups removed. The practice playground
 * resolves the first candidate that actually contains tables, so learners get
 * real data to explore even on early reading steps.
 */
export function getPracticeSetups(lesson: Lesson, stepIndex: number): string[] {
  const sqlSteps = lesson.steps
    .map((step, index) => ({ step, index }))
    .filter((entry): entry is { step: SqlStep; index: number } => entry.step.kind === "sql")
    .sort(
      (a, b) =>
        Math.abs(a.index - stepIndex) - Math.abs(b.index - stepIndex) || a.index - b.index,
    );

  const seen = new Set<string>();
  const setups: string[] = [];
  for (const entry of sqlSteps) {
    if (seen.has(entry.step.setupSql)) continue;
    seen.add(entry.step.setupSql);
    setups.push(entry.step.setupSql);
  }
  return setups;
}

/**
 * A reading step's example SQL is used as the practice starter only when it is
 * marked runnable against the lesson practice dataset (`practice !== false`).
 * Illustrative examples (CLI sessions, prompts, other schemas) are skipped.
 */
export function getPracticeExample(step: ReadStep | null): string | null {
  if (!step) return null;
  const example = step.example;
  if (!example || example.practice === false) return null;
  return example.sql;
}

/** Sample query that previews the first rows of a table in the practice editor. */
export function buildTablePreviewSql(tableName: string): string {
  return `SELECT *\nFROM ${quoteSqlIdentifier(tableName)}\nLIMIT 10;`;
}
