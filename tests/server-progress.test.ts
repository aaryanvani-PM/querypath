import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb } from "../lib/db";
import { getLessonById, getProjectById, outline } from "../content";
import {
  exportProgress,
  getNote,
  getProgressExport,
  getProgressSnapshot,
  getRawProgress,
  markStepComplete,
  resetLearnerProgress,
  saveNote,
  saveQuizAttempt,
} from "../lib/server/progress";

let tempDir: string;
let previousDbPath: string | undefined;

beforeAll(() => {
  previousDbPath = process.env.QUERYPATH_DB;
  tempDir = mkdtempSync(path.join(os.tmpdir(), "querypath-test-"));
  process.env.QUERYPATH_DB = path.join(tempDir, "querypath.test.db");
  closeDb();
});

beforeEach(() => {
  resetLearnerProgress();
});

afterAll(() => {
  closeDb();
  if (previousDbPath === undefined) {
    delete process.env.QUERYPATH_DB;
  } else {
    process.env.QUERYPATH_DB = previousDbPath;
  }
  rmSync(tempDir, { recursive: true, force: true });
});

const firstUnit = outline.units[0];
const firstLessonId = firstUnit.lessons[0].id;
const firstProjectId = firstUnit.project.id;
const firstQuizId = firstUnit.quiz?.id ?? "";

describe("step progress persistence", () => {
  it("starts from an empty snapshot", () => {
    const snapshot = getProgressSnapshot();
    expect(snapshot.overall).toEqual({ completed: 0, total: 42, percent: 0 });
    expect(snapshot.completedLessonIds).toEqual([]);
    expect(snapshot.completedProjectIds).toEqual([]);
    expect(snapshot.passedQuizIds).toEqual([]);
    expect(snapshot.lessons).toEqual({});
    expect(snapshot.projects).toEqual({});
    expect(snapshot.quizzes).toEqual({});
  });

  it("records lesson steps once even if marked repeatedly", () => {
    const lesson = getLessonById(firstLessonId);
    if (!lesson) throw new Error("missing lesson");
    const [firstStep, ...rest] = lesson.steps;
    markStepComplete("lesson", firstLessonId, firstStep.id);
    markStepComplete("lesson", firstLessonId, firstStep.id);
    expect(getRawProgress().lessons[firstLessonId]).toEqual([firstStep.id]);

    for (const step of rest) {
      markStepComplete("lesson", firstLessonId, step.id);
    }
    const snapshot = getProgressSnapshot();
    expect(snapshot.completedLessonIds).toEqual([firstLessonId]);
    expect(snapshot.lessons[firstLessonId]).toHaveLength(lesson.steps.length);
    expect(snapshot.units[firstUnit.id].lessonsDone).toEqual([firstLessonId]);
    expect(snapshot.units[firstUnit.id].completed).toBe(1);
    expect(snapshot.overall.completed).toBe(1);
  });

  it("tracks project tasks separately from lesson steps", () => {
    const project = getProjectById(firstProjectId);
    if (!project) throw new Error("missing project");
    markStepComplete("lesson", firstLessonId, "not-a-real-step");
    markStepComplete("project", firstProjectId, project.tasks[0].id);
    markStepComplete("project", firstProjectId, project.tasks[0].id);

    expect(getRawProgress().projects[firstProjectId]).toEqual([project.tasks[0].id]);
    expect(getRawProgress().lessons[firstLessonId]).toEqual(["not-a-real-step"]);
    expect(getProgressSnapshot().completedProjectIds).toEqual([]);

    for (const task of project.tasks.slice(1)) {
      markStepComplete("project", firstProjectId, task.id);
    }
    const snapshot = getProgressSnapshot();
    expect(snapshot.completedProjectIds).toEqual([firstProjectId]);
    expect(snapshot.units[firstUnit.id].projectDone).toBe(true);
    expect(snapshot.units[firstUnit.id].completed).toBe(1);
  });
});

describe("quiz attempt persistence", () => {
  it("keeps the best percent, counts attempts, and remembers a pass", () => {
    saveQuizAttempt({
      quizId: firstQuizId,
      score: 2,
      total: 6,
      percent: 33,
      passed: false,
      answers: { q1: 0 },
    });
    let snapshot = getProgressSnapshot();
    expect(snapshot.quizzes[firstQuizId]).toEqual({
      bestScore: 2,
      total: 6,
      percent: 33,
      passed: false,
      attempts: 1,
    });
    expect(snapshot.passedQuizIds).toEqual([]);

    saveQuizAttempt({
      quizId: firstQuizId,
      score: 5,
      total: 6,
      percent: 83,
      passed: true,
      answers: { q1: 2 },
    });
    snapshot = getProgressSnapshot();
    expect(snapshot.quizzes[firstQuizId]).toEqual({
      bestScore: 5,
      total: 6,
      percent: 83,
      passed: true,
      attempts: 2,
    });
    expect(snapshot.passedQuizIds).toEqual([firstQuizId]);
    expect(snapshot.units[firstUnit.id].quizPassed).toBe(true);

    // A later, worse attempt is recorded in the attempt count but does not replace the best.
    saveQuizAttempt({
      quizId: firstQuizId,
      score: 3,
      total: 6,
      percent: 50,
      passed: false,
      answers: { q1: 1 },
    });
    snapshot = getProgressSnapshot();
    expect(snapshot.quizzes[firstQuizId]).toEqual({
      bestScore: 5,
      total: 6,
      percent: 83,
      passed: true,
      attempts: 3,
    });

    // A perfect retake becomes the new best.
    saveQuizAttempt({
      quizId: firstQuizId,
      score: 6,
      total: 6,
      percent: 100,
      passed: true,
      answers: { q1: 2, q2: 2 },
    });
    snapshot = getProgressSnapshot();
    expect(snapshot.quizzes[firstQuizId]).toEqual({
      bestScore: 6,
      total: 6,
      percent: 100,
      passed: true,
      attempts: 4,
    });
  });

  it("keeps quiz records separated by quiz id", () => {
    const secondQuizId = outline.units[1].quiz?.id ?? "";
    expect(secondQuizId).not.toBe(firstQuizId);
    saveQuizAttempt({
      quizId: firstQuizId,
      score: 6,
      total: 6,
      percent: 100,
      passed: true,
      answers: {},
    });
    saveQuizAttempt({
      quizId: secondQuizId,
      score: 1,
      total: 6,
      percent: 17,
      passed: false,
      answers: {},
    });
    const snapshot = getProgressSnapshot();
    expect(snapshot.quizzes[firstQuizId].passed).toBe(true);
    expect(snapshot.quizzes[secondQuizId].passed).toBe(false);
    expect(snapshot.passedQuizIds).toEqual([firstQuizId]);
  });
});

describe("lesson notes", () => {
  it("saves, updates, lists, and clears notes", () => {
    expect(getNote(firstLessonId)).toBeNull();

    const saved = saveNote(firstLessonId, "Remember: SELECT reads columns.");
    expect(saved).not.toBeNull();
    expect(saved?.lessonId).toBe(firstLessonId);
    expect(saved?.body).toBe("Remember: SELECT reads columns.");
    expect(getNote(firstLessonId)).toEqual(saved);

    const updated = saveNote(firstLessonId, "Filter rows with WHERE.");
    expect(updated?.body).toBe("Filter rows with WHERE.");
    expect(getNote(firstLessonId)?.body).toBe("Filter rows with WHERE.");

    const otherLessonId = firstUnit.lessons[1].id;
    saveNote(otherLessonId, "Notes for the second lesson.");
    expect(exportProgress().notes).toHaveLength(2);

    const cleared = saveNote(firstLessonId, "   \n  ");
    expect(cleared).toBeNull();
    expect(getNote(firstLessonId)).toBeNull();
    expect(exportProgress().notes).toHaveLength(1);
  });
});

describe("export and reset", () => {
  it("exports a versioned snapshot with progress, notes, and metadata", () => {
    const lesson = getLessonById(firstLessonId);
    if (!lesson) throw new Error("missing lesson");
    markStepComplete("lesson", firstLessonId, lesson.steps[0].id);
    saveNote(firstLessonId, "Export me.");
    saveQuizAttempt({
      quizId: firstQuizId,
      score: 6,
      total: 6,
      percent: 100,
      passed: true,
      answers: { [firstQuizId]: 2 },
    });

    const payload = getProgressExport();
    expect(payload.app).toBe("QueryPath");
    expect(payload.version).toBe(1);
    expect(typeof payload.exportedAt).toBe("string");
    expect(Number.isNaN(Date.parse(String(payload.exportedAt)))).toBe(false);

    const progress = payload.progress as ReturnType<typeof getRawProgress>;
    expect(progress.lessons[firstLessonId]).toEqual([lesson.steps[0].id]);
    expect(progress.quizzes[firstQuizId]).toMatchObject({ bestScore: 6, passed: true });
    expect(payload.notes).toEqual([
      expect.objectContaining({ lessonId: firstLessonId, body: "Export me." }),
    ]);
  });

  it("reset clears steps, quiz attempts, and notes", () => {
    const lesson = getLessonById(firstLessonId);
    if (!lesson) throw new Error("missing lesson");
    for (const step of lesson.steps) {
      markStepComplete("lesson", firstLessonId, step.id);
    }
    saveNote(firstLessonId, "Will be removed.");
    saveQuizAttempt({
      quizId: firstQuizId,
      score: 6,
      total: 6,
      percent: 100,
      passed: true,
      answers: {},
    });
    expect(getProgressSnapshot().overall.completed).toBeGreaterThan(0);

    resetLearnerProgress();
    const snapshot = getProgressSnapshot();
    expect(snapshot.overall).toEqual({ completed: 0, total: 42, percent: 0 });
    expect(snapshot.lessons).toEqual({});
    expect(snapshot.projects).toEqual({});
    expect(snapshot.quizzes).toEqual({});
    expect(getNote(firstLessonId)).toBeNull();
    expect(exportProgress().notes).toEqual([]);
  });
});
