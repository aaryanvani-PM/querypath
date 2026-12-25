import { describe, expect, it } from "vitest";
import {
  buildTablePreviewSql,
  getPracticeExample,
  getPracticeSetups,
} from "../lib/practice";
import type { Lesson, ReadStep, SqlStep } from "../lib/content/types";

function readStep(id: string, example?: ReadStep["example"]): ReadStep {
  return { kind: "read", id, title: id, body: "Body", example };
}

function sqlStep(id: string, setupSql: string): SqlStep {
  return {
    kind: "sql",
    id,
    title: id,
    instructions: "Do it",
    setupSql,
    starterSql: "SELECT 1;",
    solutionSql: "SELECT 1;",
    hints: ["Try"],
    explanation: "Because",
  };
}

function lessonWith(steps: Lesson["steps"]): Lesson {
  return {
    id: "test-lesson",
    unitId: "test-unit",
    slug: "test-lesson",
    number: "0.0",
    title: "Test",
    summary: "",
    minutes: 5,
    objectives: [],
    steps,
  };
}

describe("practice helpers", () => {
  const lesson = lessonWith([
    readStep("r1"),
    sqlStep("s1", "SETUP_A"),
    sqlStep("s2", "SETUP_B"),
    readStep("r2"),
    sqlStep("s3", "SETUP_A"),
  ]);

  it("orders practice setups nearest-first with earlier steps winning ties", () => {
    expect(getPracticeSetups(lesson, 0)).toEqual(["SETUP_A", "SETUP_B"]);
    expect(getPracticeSetups(lesson, 3)).toEqual(["SETUP_B", "SETUP_A"]);
    expect(getPracticeSetups(lesson, 4)).toEqual(["SETUP_A", "SETUP_B"]);
  });

  it("removes duplicate setups while keeping the closest one", () => {
    const setups = getPracticeSetups(lesson, 3);
    expect(new Set(setups).size).toBe(setups.length);
  });

  it("uses runnable examples as starters and skips illustrative ones", () => {
    const runnable = readStep("r1", { sql: "SELECT * FROM t;" });
    const illustrative = readStep("r2", { sql: "$ sqlite3 demo.db", practice: false });
    expect(getPracticeExample(runnable)).toBe("SELECT * FROM t;");
    expect(getPracticeExample(illustrative)).toBeNull();
    expect(getPracticeExample(readStep("r3"))).toBeNull();
    expect(getPracticeExample(null)).toBeNull();
  });

  it("quotes table names safely in generated preview queries", () => {
    expect(buildTablePreviewSql("books")).toBe('SELECT *\nFROM "books"\nLIMIT 10;');
    expect(buildTablePreviewSql('my "table"')).toBe(
      'SELECT *\nFROM "my ""table"""\nLIMIT 10;',
    );
  });
});
