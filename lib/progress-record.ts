import type { RawProgress, QuizBest } from "./progress";

export type StepRecord = {
  itemType: "lesson" | "project";
  itemId: string;
  stepId: string;
  completedAt: string;
};

export type QuizAttemptRecord = {
  quizId: string;
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  answers: Record<string, number>;
  createdAt: string;
};

export type ProgressNoteRecord = {
  lessonId: string;
  body: string;
  updatedAt: string;
};

/**
 * Folds step completions and quiz attempts (in insertion order) into the raw
 * progress record used for snapshots and exports. Shared by the SQLite store
 * and the browser-storage store so both modes agree on best-attempt rules.
 */
export function rawProgressFromRecords(
  steps: readonly StepRecord[],
  attempts: readonly QuizAttemptRecord[],
): RawProgress {
  const raw: RawProgress = { lessons: {}, projects: {}, quizzes: {} };

  for (const step of steps) {
    const bucket = step.itemType === "project" ? raw.projects : raw.lessons;
    if (!bucket[step.itemId]) bucket[step.itemId] = [];
    if (!bucket[step.itemId].includes(step.stepId)) bucket[step.itemId].push(step.stepId);
  }

  for (const attempt of attempts) {
    const passed = Boolean(attempt.passed);
    const existing: QuizBest | undefined = raw.quizzes[attempt.quizId];
    if (!existing) {
      raw.quizzes[attempt.quizId] = {
        bestScore: attempt.score,
        total: attempt.total,
        percent: attempt.percent,
        passed,
        attempts: 1,
      };
      continue;
    }
    existing.attempts += 1;
    existing.passed = existing.passed || passed;
    if (attempt.percent > existing.percent) {
      existing.bestScore = attempt.score;
      existing.total = attempt.total;
      existing.percent = attempt.percent;
      existing.passed = existing.passed || passed;
    }
  }

  return raw;
}

/** Payload returned by `GET /api/progress/export` and the browser download. */
export function buildProgressExportPayload(
  raw: RawProgress,
  notes: readonly ProgressNoteRecord[],
  now: Date = new Date(),
): Record<string, unknown> {
  return {
    exportedAt: now.toISOString(),
    app: "QueryPath",
    version: 1,
    progress: raw,
    notes: [...notes],
  };
}
