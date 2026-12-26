import { getDb } from "../db";
import { outline } from "@/content";
import {
  buildProgressSnapshot,
  type ProgressSnapshot,
  type QuizBest,
  type RawProgress,
} from "../progress";
import { parseProgressImportPayload } from "../progress-import";
import {
  buildProgressExportPayload,
  rawProgressFromRecords,
  type ProgressNoteRecord,
  type QuizAttemptRecord,
  type StepRecord,
} from "../progress-record";

export type StoredNote = ProgressNoteRecord;

type StepRow = {
  item_type: string;
  item_id: string;
  step_id: string;
  completed_at: string;
};
type QuizRow = {
  quiz_id: string;
  score: number;
  total: number;
  percent: number;
  passed: number;
  answers_json: string;
  created_at: string;
};
type NoteRow = { lesson_id: string; body: string; updated_at: string };

export function getRawProgress(): RawProgress {
  const db = getDb();

  const stepRows = db
    .prepare(
      "SELECT item_type, item_id, step_id, completed_at FROM step_progress ORDER BY completed_at ASC, rowid ASC",
    )
    .all() as unknown as StepRow[];
  const steps: StepRecord[] = stepRows.map((row) => ({
    itemType: row.item_type === "project" ? "project" : "lesson",
    itemId: row.item_id,
    stepId: row.step_id,
    completedAt: row.completed_at,
  }));

  const quizRows = db
    .prepare(
      `SELECT quiz_id, score, total, percent, passed, answers_json, created_at
       FROM quiz_attempts
       ORDER BY id ASC`,
    )
    .all() as unknown as QuizRow[];
  const attempts: QuizAttemptRecord[] = quizRows.map((row) => {
    let answers: Record<string, number> = {};
    try {
      const parsed = JSON.parse(row.answers_json) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        answers = parsed as Record<string, number>;
      }
    } catch {
      // Corrupt stored answers do not affect the recorded score.
    }
    return {
      quizId: row.quiz_id,
      score: row.score,
      total: row.total,
      percent: row.percent,
      passed: row.passed === 1,
      answers,
      createdAt: row.created_at,
    };
  });

  return rawProgressFromRecords(steps, attempts);
}

export function getProgressSnapshot(): ProgressSnapshot {
  return buildProgressSnapshot(outline, getRawProgress());
}

export function markStepComplete(itemType: "lesson" | "project", itemId: string, stepId: string): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO step_progress (item_type, item_id, step_id, completed_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(item_type, item_id, step_id) DO NOTHING`,
  ).run(itemType, itemId, stepId, new Date().toISOString());
}

export function resetProgress(): void {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    db.exec("DELETE FROM step_progress; DELETE FROM quiz_attempts; DELETE FROM lesson_notes;");
    db.exec("COMMIT;");
  } catch (error) {
    db.exec("ROLLBACK;");
    throw error;
  }
}

export function resetLearnerProgress(): void {
  resetProgress();
}

export function exportProgress(): Record<string, unknown> {
  return buildProgressExportPayload(getRawProgress(), getAllNotes());
}

export function getNote(lessonId: string): StoredNote | null {
  const db = getDb();
  const row = db
    .prepare("SELECT lesson_id, body, updated_at FROM lesson_notes WHERE lesson_id = ?")
    .get(lessonId) as unknown as NoteRow | undefined;
  if (!row) return null;
  return { lessonId: row.lesson_id, body: row.body, updatedAt: row.updated_at };
}

export function getAllNotes(): StoredNote[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT lesson_id, body, updated_at FROM lesson_notes ORDER BY updated_at DESC")
    .all() as unknown as NoteRow[];
  return rows.map((row) => ({
    lessonId: row.lesson_id,
    body: row.body,
    updatedAt: row.updated_at,
  }));
}

export function saveNote(lessonId: string, body: string): StoredNote | null {
  const db = getDb();
  const trimmed = body.trim();
  if (!trimmed) {
    db.prepare("DELETE FROM lesson_notes WHERE lesson_id = ?").run(lessonId);
    return null;
  }
  const updatedAt = new Date().toISOString();
  db.prepare(
    `INSERT INTO lesson_notes (lesson_id, body, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(lesson_id) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at`,
  ).run(lessonId, body, updatedAt);
  return { lessonId, body, updatedAt };
}

export function saveQuizAttempt(input: {
  quizId: string;
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  answers: Record<string, number>;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO quiz_attempts (quiz_id, score, total, percent, passed, answers_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    input.quizId,
    input.score,
    input.total,
    input.percent,
    input.passed ? 1 : 0,
    JSON.stringify(input.answers),
    new Date().toISOString(),
  );
}

export function getProgressExport(): ReturnType<typeof exportProgress> {
  return exportProgress();
}

export function importProgress(payload: unknown): {
  snapshot: ProgressSnapshot;
  skippedCount: number;
} {
  const validated = parseProgressImportPayload(payload);
  const db = getDb();
  const insertStep = db.prepare(
    `INSERT INTO step_progress (item_type, item_id, step_id, completed_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(item_type, item_id, step_id) DO NOTHING`,
  );
  const insertAttempt = db.prepare(
    `INSERT INTO quiz_attempts (quiz_id, score, total, percent, passed, answers_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const upsertNote = db.prepare(
    `INSERT INTO lesson_notes (lesson_id, body, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(lesson_id) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at`,
  );

  db.exec("BEGIN IMMEDIATE;");
  try {
    for (const step of validated.steps) {
      insertStep.run(step.itemType, step.itemId, step.stepId, step.completedAt);
    }
    for (const attempt of validated.quizAttempts) {
      insertAttempt.run(
        attempt.quizId,
        attempt.score,
        attempt.total,
        attempt.percent,
        attempt.passed ? 1 : 0,
        JSON.stringify(attempt.answers),
        attempt.createdAt,
      );
    }
    for (const note of validated.notes) {
      upsertNote.run(note.lessonId, note.body, note.updatedAt);
    }
    db.exec("COMMIT;");
  } catch (error) {
    db.exec("ROLLBACK;");
    throw error;
  }

  return { snapshot: getProgressSnapshot(), skippedCount: validated.skippedCount };
}

export type { QuizBest };
