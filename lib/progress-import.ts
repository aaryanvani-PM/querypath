import { z } from "zod";
import { getLessonById, getProjectById, outline } from "@/content";
import type { ProgressNoteRecord, QuizAttemptRecord, StepRecord } from "./progress-record";

const quizBestSchema = z.object({
  bestScore: z.number().int().min(0),
  total: z.number().int().min(1),
  percent: z.number().min(0).max(100),
  passed: z.boolean(),
  attempts: z.number().int().min(1),
});

const noteSchema = z.object({
  lessonId: z.string().min(1),
  body: z.string().max(10_000),
  updatedAt: z.string().min(1),
});

export const progressImportSchema = z.object({
  version: z.literal(1),
  app: z.literal("QueryPath").optional(),
  exportedAt: z.string().optional(),
  progress: z.object({
    lessons: z.record(z.string(), z.array(z.string().min(1))).default({}),
    projects: z.record(z.string(), z.array(z.string().min(1))).default({}),
    quizzes: z.record(z.string(), quizBestSchema).default({}),
  }),
  notes: z.array(noteSchema).default([]),
});

export type ValidatedProgressImport = {
  steps: StepRecord[];
  quizAttempts: QuizAttemptRecord[];
  notes: ProgressNoteRecord[];
  skippedCount: number;
};

/**
 * Validates and normalizes an exported QueryPath progress JSON payload.
 * Unknown lesson, project, step, or quiz IDs are safely skipped so stale
 * backups never corrupt the active curriculum state.
 */
export function parseProgressImportPayload(input: unknown): ValidatedProgressImport {
  const parsed = progressImportSchema.parse(input);
  const now = new Date().toISOString();
  const validQuizIds = new Set(
    outline.units.map((u) => u.quiz?.id).filter((id): id is string => Boolean(id)),
  );

  const steps: StepRecord[] = [];
  let skippedCount = 0;

  for (const [lessonId, stepIds] of Object.entries(parsed.progress.lessons)) {
    const lesson = getLessonById(lessonId);
    if (!lesson) {
      skippedCount += stepIds.length;
      continue;
    }
    const allowed = new Set(lesson.steps.map((s) => s.id));
    for (const stepId of stepIds) {
      if (!allowed.has(stepId)) {
        skippedCount += 1;
        continue;
      }
      steps.push({ itemType: "lesson", itemId: lessonId, stepId, completedAt: now });
    }
  }

  for (const [projectId, taskIds] of Object.entries(parsed.progress.projects)) {
    const project = getProjectById(projectId);
    if (!project) {
      skippedCount += taskIds.length;
      continue;
    }
    const allowed = new Set(project.tasks.map((t) => t.id));
    for (const taskId of taskIds) {
      if (!allowed.has(taskId)) {
        skippedCount += 1;
        continue;
      }
      steps.push({ itemType: "project", itemId: projectId, stepId: taskId, completedAt: now });
    }
  }

  const quizAttempts: QuizAttemptRecord[] = [];
  for (const [quizId, best] of Object.entries(parsed.progress.quizzes)) {
    if (!validQuizIds.has(quizId)) {
      skippedCount += 1;
      continue;
    }
    quizAttempts.push({
      quizId,
      score: Math.min(best.bestScore, best.total),
      total: best.total,
      percent: best.percent,
      passed: best.passed,
      answers: {},
      createdAt: now,
    });
  }

  const notes: ProgressNoteRecord[] = [];
  for (const note of parsed.notes) {
    if (!getLessonById(note.lessonId)) {
      skippedCount += 1;
      continue;
    }
    if (!note.body.trim()) continue;
    notes.push({
      lessonId: note.lessonId,
      body: note.body,
      updatedAt: note.updatedAt,
    });
  }

  return { steps, quizAttempts, notes, skippedCount };
}
