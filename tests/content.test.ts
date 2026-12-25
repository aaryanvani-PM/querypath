import { describe, expect, it } from "vitest";
import {
  certificateRequirements,
  lessons,
  outline,
  projects,
  quizzes,
  units,
} from "../content";
import { ALL_DATASETS } from "../content/datasets";
import type { SqlStep } from "../lib/content/types";

function isSqlStep(step: { kind: string }): step is SqlStep {
  return step.kind === "sql";
}

describe("lesson content", () => {
  it("numbers lessons sequentially within each unit (1.1 … 9.2)", () => {
    const expected = units.flatMap((unit) =>
      unit.lessonIds.map((_, index) => `${unit.number}.${index + 1}`),
    );
    expect(lessons.map((lesson) => lesson.number)).toEqual(expected);
    expect(expected[0]).toBe("1.1");
    expect(expected[expected.length - 1]).toBe("9.2");
  });

  it("gives every lesson readings, graded SQL exercises, and a lesson check", () => {
    for (const lesson of lessons) {
      const kinds = lesson.steps.map((step) => step.kind);
      expect(kinds.filter((kind) => kind === "read").length, lesson.slug).toBeGreaterThanOrEqual(1);
      expect(kinds.filter((kind) => kind === "sql").length, lesson.slug).toBeGreaterThanOrEqual(1);
      expect(kinds.filter((kind) => kind === "choice").length, lesson.slug).toBeGreaterThanOrEqual(1);
      expect(lesson.objectives.length, lesson.slug).toBeGreaterThan(0);
      expect(lesson.summary.trim().length, lesson.slug).toBeGreaterThan(0);
    }
  });

  it("uses unique step ids inside each lesson and unique step ids across a lesson", () => {
    for (const lesson of lessons) {
      const ids = lesson.steps.map((step) => step.id);
      expect(new Set(ids).size, lesson.slug).toBe(ids.length);
    }
  });

  it("gives every SQL exercise starter code, a reference solution, hints, and an explanation", () => {
    let sqlSteps = 0;
    for (const lesson of lessons) {
      for (const step of lesson.steps.filter(isSqlStep)) {
        sqlSteps += 1;
        expect(step.starterSql.trim(), `${lesson.slug}/${step.id}`).not.toBe("");
        expect(step.solutionSql.trim(), `${lesson.slug}/${step.id}`).not.toBe("");
        expect(step.starterSql.trim(), `${lesson.slug}/${step.id}`).not.toBe(
          step.solutionSql.trim(),
        );
        expect(step.setupSql.trim(), `${lesson.slug}/${step.id}`).not.toBe("");
        expect(step.hints.length, `${lesson.slug}/${step.id}`).toBeGreaterThanOrEqual(1);
        expect(step.explanation.trim(), `${lesson.slug}/${step.id}`).not.toBe("");
      }
    }
    expect(sqlSteps).toBeGreaterThan(50);
  });

  it("keeps every choice step's answer index inside its option list", () => {
    for (const lesson of lessons) {
      for (const step of lesson.steps) {
        if (step.kind !== "choice") continue;
        expect(step.options.length, `${lesson.slug}/${step.id}`).toBeGreaterThanOrEqual(2);
        expect(step.correctIndex, `${lesson.slug}/${step.id}`).toBeGreaterThanOrEqual(0);
        expect(step.correctIndex, `${lesson.slug}/${step.id}`).toBeLessThan(step.options.length);
        expect(step.explanation.trim(), `${lesson.slug}/${step.id}`).not.toBe("");
      }
    }
  });
});

describe("projects", () => {
  it("builds eight guided projects plus one capstone", () => {
    expect(projects).toHaveLength(9);
    expect(projects.filter((project) => !project.isCapstone)).toHaveLength(8);
    const capstones = projects.filter((project) => project.isCapstone);
    expect(capstones).toHaveLength(1);
    expect(capstones[0].id).toBe("p9");
    expect(capstones[0].unitId).toBe("unit-9");
    expect(capstones[0].tasks).toHaveLength(6);
  });

  it("gives every project at least four unique SQL tasks with hints", () => {
    for (const project of projects) {
      expect(project.tasks.length, project.slug).toBeGreaterThanOrEqual(4);
      const ids = project.tasks.map((task) => task.id);
      expect(new Set(ids).size, project.slug).toBe(ids.length);
      for (const task of project.tasks) {
        expect(task.kind).toBe("sql");
        expect(task.starterSql.trim(), `${project.slug}/${task.id}`).not.toBe("");
        expect(task.solutionSql.trim(), `${project.slug}/${task.id}`).not.toBe("");
        expect(task.setupSql.trim(), `${project.slug}/${task.id}`).not.toBe("");
        expect(task.hints.length, `${project.slug}/${task.id}`).toBeGreaterThanOrEqual(1);
        expect(task.explanation.trim(), `${project.slug}/${task.id}`).not.toBe("");
      }
      expect(project.skills.length, project.slug).toBeGreaterThan(0);
      expect(project.overview.trim(), project.slug).not.toBe("");
    }
  });

  it("maps each project to its unit", () => {
    for (const unit of outline.units) {
      const project = projects.find((item) => item.id === unit.project.id);
      expect(project?.unitId).toBe(unit.id);
    }
  });
});

describe("quizzes", () => {
  it("ships six unit quizzes with multiple valid options each", () => {
    expect(quizzes).toHaveLength(6);
    for (const quiz of quizzes) {
      expect(quiz.passPercent, quiz.slug).toBeGreaterThan(0);
      expect(quiz.passPercent, quiz.slug).toBeLessThanOrEqual(100);
      expect(quiz.questions.length, quiz.slug).toBeGreaterThanOrEqual(5);
      const ids = quiz.questions.map((question) => question.id);
      expect(new Set(ids).size, quiz.slug).toBe(ids.length);
      for (const question of quiz.questions) {
        expect(question.prompt.trim(), `${quiz.slug}/${question.id}`).not.toBe("");
        expect(question.options.length, `${quiz.slug}/${question.id}`).toBeGreaterThanOrEqual(3);
        expect(question.correctIndex, `${quiz.slug}/${question.id}`).toBeGreaterThanOrEqual(0);
        expect(question.correctIndex, `${quiz.slug}/${question.id}`).toBeLessThan(
          question.options.length,
        );
        expect(question.explanation.trim(), `${quiz.slug}/${question.id}`).not.toBe("");
        const normalized = question.options.map((option) => option.trim().toLowerCase());
        expect(new Set(normalized).size, `${quiz.slug}/${question.id}`).toBe(normalized.length);
      }
    }
  });

  it("attaches quizzes only to units 1, 2, 3, 4, 7, and 9", () => {
    expect(units.filter((unit) => unit.quizId).map((unit) => unit.number)).toEqual([1, 2, 3, 4, 7, 9]);
    const finalQuiz = quizzes.find((quiz) => quiz.id === "q9");
    expect(finalQuiz?.slug).toBe("quiz-final");
    expect(finalQuiz?.questions).toHaveLength(10);
    expect(finalQuiz?.unitId).toBe("unit-9");
  });
});

describe("curriculum wiring", () => {
  it("exposes all 42 certificate requirements", () => {
    const total =
      certificateRequirements.lessonIds.length +
      certificateRequirements.projectIds.length +
      certificateRequirements.quizIds.length;
    expect(total).toBe(42);
    expect(outline.totals.lessons + outline.totals.projects + outline.totals.quizzes).toBe(total);
  });

  it("matches every outline entry to a real lesson, project, or quiz", () => {
    for (const unit of outline.units) {
      expect(unit.lessons.length).toBeGreaterThan(0);
      for (const lesson of unit.lessons) {
        const source = lessons.find((item) => item.id === lesson.id);
        expect(source, lesson.id).toBeDefined();
        expect(lesson.stepCount).toBe(source?.steps.length);
        expect(lesson.slug).toBe(source?.slug);
      }
      const project = projects.find((item) => item.id === unit.project.id);
      expect(project, unit.project.id).toBeDefined();
      expect(unit.project.taskCount).toBe(project?.tasks.length);
      if (unit.quiz) {
        const quiz = quizzes.find((item) => item.id === unit.quiz?.id);
        expect(quiz, unit.quiz.id).toBeDefined();
        expect(unit.quiz.questionCount).toBe(quiz?.questions.length);
        expect(unit.quiz.passPercent).toBe(quiz?.passPercent);
      }
    }
  });

  it("exposes the expected playground datasets", () => {
    expect(Object.keys(ALL_DATASETS)).toEqual([
      "bookstore",
      "cafes",
      "shop",
      "growth",
      "library",
      "capstone",
    ]);
    for (const dataset of Object.values(ALL_DATASETS)) {
      expect(dataset.label.length).toBeGreaterThan(0);
      expect(dataset.sql).toContain("CREATE TABLE");
    }
  });
});
