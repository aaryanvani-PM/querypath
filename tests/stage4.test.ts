import { describe, expect, it } from "vitest";
import { compareResults } from "../lib/sql/grade-core";
import { parseProgressImportPayload } from "../lib/progress-import";
import { rehypeSafeHtml } from "../lib/markdown-sanitize";

describe("row-diff grader and pairwise tolerance", () => {
  it("reports the first mismatching row, column, actual, and expected value", () => {
    const learner = {
      columns: ["name", "total"],
      rows: [
        ["Alice", 100],
        ["Bob", 250],
      ],
    };
    const expected = {
      columns: ["name", "total"],
      rows: [
        ["Alice", 100],
        ["Bob", 200],
      ],
    };
    const res = compareResults(learner, expected, { orderMatters: true });
    expect(res.passed).toBe(false);
    expect(res.firstMismatch).toEqual({
      rowIndex: 2,
      columnName: "total",
      actual: 250,
      expected: 200,
    });
  });

  it("matches floats across rounding boundaries using pairwise tolerance", () => {
    // Under rounding quantization, 1.0000004 -> 1.000000 while 1.0000006 -> 1.000001 (false fail).
    // Pairwise |a - b| <= 1e-6 passes cleanly (diff = 2e-7).
    const learner = { columns: ["v"], rows: [[1.0000004]] };
    const expected = { columns: ["v"], rows: [[1.0000006]] };
    expect(compareResults(learner, expected, { orderMatters: false, numericTolerance: 1e-6 }).passed).toBe(true);
    expect(compareResults(learner, expected, { orderMatters: true, numericTolerance: 1e-6 }).passed).toBe(true);
    expect(compareResults(learner, { columns: ["v"], rows: [[1.000005]] }, { orderMatters: false, numericTolerance: 1e-6 }).passed).toBe(false);
  });
});

describe("progress JSON import validator", () => {
  it("keeps valid steps/quizzes/notes and skips unknown IDs", () => {
    const result = parseProgressImportPayload({
      version: 1,
      app: "QueryPath",
      progress: {
        lessons: {
          "u1-l1": ["r1", "missing-step"],
          "unknown-lesson": ["r1"],
        },
        projects: {
          p1: ["t1", "t99"],
        },
        quizzes: {
          "q1": { bestScore: 4, total: 5, percent: 80, passed: true, attempts: 1 },
          "q-fake": { bestScore: 5, total: 5, percent: 100, passed: true, attempts: 1 },
        },
      },
      notes: [
        { lessonId: "u1-l1", body: "My note", updatedAt: "2026-01-01T00:00:00.000Z" },
        { lessonId: "nope", body: "Ignored", updatedAt: "2026-01-01T00:00:00.000Z" },
      ],
    });
    expect(result.steps.map((s) => `${s.itemType}:${s.itemId}:${s.stepId}`)).toEqual([
      "lesson:u1-l1:r1",
      "project:p1:t1",
    ]);
    expect(result.quizAttempts).toHaveLength(1);
    expect(result.notes).toHaveLength(1);
    expect(result.skippedCount).toBe(5);
  });

  it("rejects non-v1 backups", () => {
    expect(() => parseProgressImportPayload({ version: 2, progress: {} })).toThrow();
  });
});

describe("rehypeSafeHtml sanitizer", () => {
  it("strips script tags, event handlers, and javascript: links while keeping code/b", () => {
    const tree = {
      type: "root",
      children: [
        { type: "element", tagName: "script", properties: {}, children: [] },
        {
          type: "element",
          tagName: "a",
          properties: { href: "javascript:alert(1)", onclick: "evil()" },
          children: [],
        },
        {
          type: "element",
          tagName: "code",
          properties: { onmouseover: "bad()" },
          children: [],
        },
      ],
    };
    rehypeSafeHtml()(tree);
    expect(tree.children).toHaveLength(2);
    expect(tree.children[0].tagName).toBe("a");
    expect(tree.children[0].properties).toEqual({});
    expect(tree.children[1].tagName).toBe("code");
    expect(tree.children[1].properties).toEqual({});
  });
});
