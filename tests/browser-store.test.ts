import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  BROWSER_STORAGE_KEY,
  getBrowserNote,
  getBrowserProgress,
  getBrowserProgressExport,
  markBrowserStepComplete,
  resetBrowserProgress,
  saveBrowserNote,
  submitBrowserQuizAttempt,
} from "../lib/browser-store";
import { getQuizBySlug, lessons, projects, quizzes } from "../content";
import { buildProgressExportPayload, rawProgressFromRecords } from "../lib/progress-record";
import { gradeQuizAnswers } from "../lib/quiz";

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => (map.has(key) ? (map.get(key) ?? null) : null),
    key: (index) => Array.from(map.keys())[index] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, value) => {
      map.set(key, String(value));
    },
  };
}

const globalScope = globalThis as unknown as { window?: unknown };
const originalWindow = globalScope.window;

describe("browser store (static mode)", () => {
  beforeEach(() => {
    globalScope.window = { localStorage: memoryStorage() };
  });

  afterEach(() => {
    globalScope.window = originalWindow;
  });

  it("starts with an empty snapshot across all 42 milestones", () => {
    const snapshot = getBrowserProgress();
    expect(snapshot.overall).toEqual({ completed: 0, total: 42, percent: 0 });
    expect(snapshot.completedLessonIds).toEqual([]);
  });

  it("records steps, deduplicates them, and validates content ids", () => {
    const lesson = lessons[0];
    for (const step of lesson.steps) {
      markBrowserStepComplete("lesson", lesson.id, step.id);
    }
    const snapshot = markBrowserStepComplete("lesson", lesson.id, lesson.steps[0].id);
    expect(snapshot.completedLessonIds).toEqual([lesson.id]);
    expect(snapshot.lessons[lesson.id]).toEqual(lesson.steps.map((step) => step.id));
    expect(snapshot.overall.completed).toBe(1);

    const raw = JSON.parse(globalScope.window ? (globalScope.window as { localStorage: Storage }).localStorage.getItem(BROWSER_STORAGE_KEY)! : "");
    expect(raw.version).toBe(1);
    expect(raw.steps).toHaveLength(lesson.steps.length);

    expect(() => markBrowserStepComplete("lesson", "missing-lesson", "x")).toThrow(
      "Unknown lesson, project, or step.",
    );
    expect(() => markBrowserStepComplete("project", projects[0].id, "missing-task")).toThrow(
      "Unknown lesson, project, or step.",
    );
  });

  it("persists notes, clears empty ones, and enforces the length cap", () => {
    expect(getBrowserNote(lessons[0].id)).toBeNull();
    const saved = saveBrowserNote(lessons[0].id, "  WHERE filters rows.  ");
    expect(saved?.body).toBe("  WHERE filters rows.  ");
    expect(getBrowserNote(lessons[0].id)?.body).toBe("  WHERE filters rows.  ");
    expect(saveBrowserNote(lessons[0].id, "   ")).toBeNull();
    expect(getBrowserNote(lessons[0].id)).toBeNull();
    expect(() => saveBrowserNote(lessons[0].id, "x".repeat(10_001))).toThrow(
      "Notes are limited to 10,000 characters.",
    );
    expect(() => getBrowserNote("missing-lesson")).toThrow("Unknown lesson.");
  });

  it("grades quiz attempts in the browser and keeps the best result", () => {
    const quiz = getQuizBySlug("unit-1-fundamentals");
    if (!quiz) throw new Error("missing quiz");
    const total = quiz.questions.length;

    const perfect: Record<string, number> = {};
    for (const question of quiz.questions) perfect[question.id] = question.correctIndex;
    const first = submitBrowserQuizAttempt(quiz.slug, perfect);
    expect(first.passed).toBe(true);
    expect(first.score).toBe(total);
    expect(first.percent).toBe(100);
    expect(first.review.every((item) => item.isCorrect)).toBe(true);

    const wrong: Record<string, number> = {};
    for (const question of quiz.questions) {
      wrong[question.id] = (question.correctIndex + 1) % question.options.length;
    }
    const second = submitBrowserQuizAttempt(quiz.slug, wrong);
    expect(second.passed).toBe(false);
    expect(second.score).toBe(0);

    const snapshot = getBrowserProgress();
    expect(snapshot.quizzes[quiz.id]).toEqual({
      bestScore: total,
      total,
      percent: 100,
      passed: true,
      attempts: 2,
    });
    // A failed first attempt followed by a pass still unlocks the milestone.
    expect(snapshot.passedQuizIds).toContain(quiz.id);

    expect(() => submitBrowserQuizAttempt("missing-quiz", {})).toThrow("Quiz not found.");
  });

  it("clears steps, attempts, and notes on reset", () => {
    markBrowserStepComplete("project", projects[0].id, projects[0].tasks[0].id);
    saveBrowserNote(lessons[0].id, "Remember this.");
    submitBrowserQuizAttempt(quizzes[0].slug, {});
    resetBrowserProgress();
    const snapshot = getBrowserProgress();
    expect(snapshot.overall).toEqual({ completed: 0, total: 42, percent: 0 });
    expect(getBrowserNote(lessons[0].id)).toBeNull();
    expect(getBrowserProgressExport().notes).toEqual([]);
  });

  it("exports the same payload shape as the server endpoint", () => {
    markBrowserStepComplete("project", projects[0].id, projects[0].tasks[0].id);
    saveBrowserNote(lessons[0].id, "Export me.");
    const payload = getBrowserProgressExport();
    expect(payload.app).toBe("QueryPath");
    expect(payload.version).toBe(1);
    expect(typeof payload.exportedAt).toBe("string");
    expect(payload.progress).toMatchObject({ projects: { [projects[0].id]: [projects[0].tasks[0].id] } });
    expect(payload.notes).toEqual([
      expect.objectContaining({ lessonId: lessons[0].id, body: "Export me." }),
    ]);
  });

  it("falls back to empty data when stored JSON is corrupt", () => {
    const storage = (globalScope.window as { localStorage: Storage }).localStorage;
    storage.setItem(BROWSER_STORAGE_KEY, "{not json");
    expect(getBrowserProgress().overall.completed).toBe(0);
    storage.setItem(BROWSER_STORAGE_KEY, JSON.stringify({ version: 2 }));
    expect(getBrowserProgress().overall.completed).toBe(0);
  });
});

describe("shared progress records and quiz grading", () => {
  it("folds duplicate steps and preserves the best attempt on ties", () => {
    const raw = rawProgressFromRecords(
      [
        { itemType: "lesson", itemId: "l1", stepId: "s1", completedAt: "2026-01-01T00:00:00.000Z" },
        { itemType: "lesson", itemId: "l1", stepId: "s1", completedAt: "2026-01-01T00:00:01.000Z" },
        { itemType: "lesson", itemId: "l1", stepId: "s2", completedAt: "2026-01-01T00:00:02.000Z" },
      ],
      [
        { quizId: "q1", score: 2, total: 4, percent: 50, passed: false, answers: {}, createdAt: "a" },
        { quizId: "q1", score: 2, total: 4, percent: 50, passed: false, answers: {}, createdAt: "b" },
        { quizId: "q1", score: 3, total: 4, percent: 75, passed: true, answers: {}, createdAt: "c" },
      ],
    );
    expect(raw.lessons.l1).toEqual(["s1", "s2"]);
    expect(raw.quizzes.q1).toEqual({
      bestScore: 3,
      total: 4,
      percent: 75,
      passed: true,
      attempts: 3,
    });
  });

  it("treats out-of-range selections as unanswered in quiz grading", () => {
    const quiz = quizzes[0];
    const firstQuestion = quiz.questions[0];
    const outcome = gradeQuizAnswers(quiz, {
      [firstQuestion.id]: firstQuestion.options.length + 3,
    });
    expect(outcome.review[0]).toMatchObject({
      questionId: firstQuestion.id,
      selectedIndex: null,
      isCorrect: false,
    });
    expect(outcome.score).toBe(0);
    expect(outcome.passed).toBe(false);
  });

  it("builds export payloads with a supplied timestamp", () => {
    const payload = buildProgressExportPayload(
      { lessons: {}, projects: {}, quizzes: {} },
      [],
      new Date("2026-06-01T12:00:00.000Z"),
    );
    expect(payload.exportedAt).toBe("2026-06-01T12:00:00.000Z");
    expect(payload).toMatchObject({ app: "QueryPath", version: 1, notes: [] });
  });
});
