import { z } from "zod";
import { getLessonById, getProjectById, getQuizBySlug, outline } from "@/content";
import { buildProgressSnapshot, type ProgressSnapshot } from "./progress";
import { parseProgressImportPayload } from "./progress-import";
import {
  buildProgressExportPayload,
  rawProgressFromRecords,
  type ProgressNoteRecord,
  type QuizAttemptRecord,
  type StepRecord,
} from "./progress-record";
import { gradeQuizAnswers, type QuizAttemptOutcome } from "./quiz";

/**
 * Browser-storage persistence used by the static GitHub Pages build. It mirrors
 * the server's SQLite tables and export payload so the same snapshot and export
 * logic applies in both hosting modes.
 */
export const BROWSER_STORAGE_KEY = "querypath:data:v1";
export const BROWSER_CORRUPT_BACKUP_KEY = "querypath:data:v1:corrupt-backup";
export const NOTE_MAX_LENGTH = 10_000;

const stepSchema = z.object({
  itemType: z.enum(["lesson", "project"]),
  itemId: z.string().min(1),
  stepId: z.string().min(1),
  completedAt: z.string(),
});

const attemptSchema = z.object({
  quizId: z.string().min(1),
  score: z.number(),
  total: z.number(),
  percent: z.number(),
  passed: z.boolean(),
  answers: z.record(z.string(), z.number()),
  createdAt: z.string(),
});

const noteSchema = z.object({
  lessonId: z.string().min(1),
  body: z.string(),
  updatedAt: z.string(),
});

const dataSchema = z.object({
  version: z.literal(1),
  steps: z.array(stepSchema),
  quizAttempts: z.array(attemptSchema),
  notes: z.array(noteSchema),
});

type BrowserData = z.infer<typeof dataSchema>;

function emptyData(): BrowserData {
  return { version: 1, steps: [], quizAttempts: [], notes: [] };
}

function storage(): Storage {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is only available in the browser.");
  }
  return window.localStorage;
}

function readData(): BrowserData {
  const raw = storage().getItem(BROWSER_STORAGE_KEY);
  if (!raw) return emptyData();
  try {
    const parsed = dataSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Fall through and preserve a backup copy before starting fresh.
  }
  try {
    storage().setItem(BROWSER_CORRUPT_BACKUP_KEY, raw);
  } catch {
    // Ignore quota errors while saving backup.
  }
  return emptyData();
}

function writeData(data: BrowserData): void {
  try {
    storage().setItem(BROWSER_STORAGE_KEY, JSON.stringify(data));
  } catch {
    throw new Error("Your browser storage is unavailable or full, so progress could not be saved.");
  }
}

function snapshotOf(data: BrowserData): ProgressSnapshot {
  return buildProgressSnapshot(
    outline,
    rawProgressFromRecords(data.steps, data.quizAttempts),
  );
}

export function getBrowserProgress(): ProgressSnapshot {
  return snapshotOf(readData());
}

export function markBrowserStepComplete(
  itemType: "lesson" | "project",
  itemId: string,
  stepId: string,
): ProgressSnapshot {
  const validStep =
    itemType === "lesson"
      ? Boolean(getLessonById(itemId)?.steps.some((step) => step.id === stepId))
      : Boolean(getProjectById(itemId)?.tasks.some((task) => task.id === stepId));
  if (!validStep) {
    throw new Error("Unknown lesson, project, or step.");
  }

  const data = readData();
  const exists = data.steps.some(
    (step) =>
      step.itemType === itemType && step.itemId === itemId && step.stepId === stepId,
  );
  if (!exists) {
    const record: StepRecord = {
      itemType,
      itemId,
      stepId,
      completedAt: new Date().toISOString(),
    };
    data.steps.push(record);
    writeData(data);
  }
  return snapshotOf(data);
}

export function resetBrowserProgress(): ProgressSnapshot {
  const data = emptyData();
  writeData(data);
  return snapshotOf(data);
}

export function getBrowserNote(lessonId: string): ProgressNoteRecord | null {
  if (!getLessonById(lessonId)) throw new Error("Unknown lesson.");
  return readData().notes.find((note) => note.lessonId === lessonId) ?? null;
}

export function saveBrowserNote(lessonId: string, body: string): ProgressNoteRecord | null {
  if (!getLessonById(lessonId)) throw new Error("Unknown lesson.");
  if (body.length > NOTE_MAX_LENGTH) {
    throw new Error("Notes are limited to 10,000 characters.");
  }

  const data = readData();
  const index = data.notes.findIndex((note) => note.lessonId === lessonId);

  if (!body.trim()) {
    if (index >= 0) {
      data.notes.splice(index, 1);
      writeData(data);
    }
    return null;
  }

  const note: ProgressNoteRecord = {
    lessonId,
    body,
    updatedAt: new Date().toISOString(),
  };
  if (index >= 0) {
    data.notes[index] = note;
  } else {
    data.notes.push(note);
  }
  writeData(data);
  return note;
}

export function submitBrowserQuizAttempt(
  slug: string,
  answers: Record<string, number>,
): QuizAttemptOutcome {
  const quiz = getQuizBySlug(slug);
  if (!quiz) throw new Error("Quiz not found.");

  const outcome = gradeQuizAnswers(quiz, answers);
  const data = readData();
  const record: QuizAttemptRecord = {
    quizId: quiz.id,
    score: outcome.score,
    total: outcome.total,
    percent: outcome.percent,
    passed: outcome.passed,
    answers: { ...answers },
    createdAt: new Date().toISOString(),
  };
  data.quizAttempts.push(record);
  writeData(data);
  return outcome;
}

export function getBrowserProgressExport(): Record<string, unknown> {
  const data = readData();
  const raw = rawProgressFromRecords(data.steps, data.quizAttempts);
  return buildProgressExportPayload(raw, data.notes);
}

export function importBrowserProgress(payload: unknown): {
  snapshot: ProgressSnapshot;
  skippedCount: number;
} {
  const validated = parseProgressImportPayload(payload);
  const current = readData();
  const existingKeys = new Set(current.steps.map((s) => `${s.itemType}:${s.itemId}:${s.stepId}`));
  for (const step of validated.steps) {
    const key = `${step.itemType}:${step.itemId}:${step.stepId}`;
    if (!existingKeys.has(key)) {
      current.steps.push(step);
      existingKeys.add(key);
    }
  }
  for (const attempt of validated.quizAttempts) {
    current.quizAttempts.push(attempt);
  }
  for (const note of validated.notes) {
    const idx = current.notes.findIndex((n) => n.lessonId === note.lessonId);
    if (idx >= 0) current.notes[idx] = note;
    else current.notes.push(note);
  }
  writeData(current);
  return { snapshot: snapshotOf(current), skippedCount: validated.skippedCount };
}
