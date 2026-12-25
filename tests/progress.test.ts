import { describe, expect, it } from "vitest";
import {
  certificateRequirements,
  getLessonById,
  getProjectById,
  getPublicQuiz,
  getQuizById,
  getQuizForUnit,
  lessons,
  outline,
  projects,
  quizzes,
  units,
} from "../content";
import {
  buildProgressSnapshot,
  emptyRawProgress,
  lessonProgressCount,
  projectProgressCount,
  type RawProgress,
} from "../lib/progress";
import { getNextInUnit, getNextStep } from "../lib/next-step";

function stepIdsForLesson(lessonId: string): string[] {
  const lesson = getLessonById(lessonId);
  if (!lesson) throw new Error(`Missing lesson ${lessonId}`);
  return lesson.steps.map((step) => step.id);
}

function taskIdsForProject(projectId: string): string[] {
  const project = getProjectById(projectId);
  if (!project) throw new Error(`Missing project ${projectId}`);
  return project.tasks.map((task) => task.id);
}

function completeEverything(): RawProgress {
  const raw = emptyRawProgress();
  for (const unit of outline.units) {
    for (const lesson of unit.lessons) {
      raw.lessons[lesson.id] = stepIdsForLesson(lesson.id);
    }
    raw.projects[unit.project.id] = taskIdsForProject(unit.project.id);
    if (unit.quiz) {
      const quiz = getQuizById(unit.quiz.id);
      if (!quiz) throw new Error(`Missing quiz ${unit.quiz.id}`);
      raw.quizzes[unit.quiz.id] = {
        bestScore: quiz.questions.length,
        total: quiz.questions.length,
        percent: 100,
        passed: true,
        attempts: 1,
      };
    }
  }
  return raw;
}

function completeUnit(raw: RawProgress, unitIndex: number): void {
  const unit = outline.units[unitIndex];
  for (const lesson of unit.lessons) {
    raw.lessons[lesson.id] = stepIdsForLesson(lesson.id);
  }
  raw.projects[unit.project.id] = taskIdsForProject(unit.project.id);
  if (unit.quiz) {
    const quiz = getQuizById(unit.quiz.id);
    if (!quiz) throw new Error(`Missing quiz ${unit.quiz.id}`);
    raw.quizzes[unit.quiz.id] = {
      bestScore: quiz.questions.length,
      total: quiz.questions.length,
      percent: 100,
      passed: true,
      attempts: 1,
    };
  }
}

describe("curriculum shape used by progress", () => {
  it("has 9 units, 27 lessons, 9 projects (1 capstone), and 6 quizzes", () => {
    expect(outline.totals).toEqual({
      units: 9,
      lessons: 27,
      projects: 9,
      guidedProjects: 8,
      quizzes: 6,
      capstone: 1,
    });
    expect(outline.units).toHaveLength(9);
    expect(lessons).toHaveLength(27);
    expect(projects).toHaveLength(9);
    expect(quizzes).toHaveLength(6);
    expect(units.map((unit) => unit.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(units.filter((unit) => unit.quizId).map((unit) => unit.number)).toEqual([1, 2, 3, 4, 7, 9]);
    expect(projects.filter((project) => project.isCapstone)).toHaveLength(1);
  });

  it("derives a total of 42 milestones", () => {
    const snapshot = buildProgressSnapshot(outline, emptyRawProgress());
    expect(snapshot.overall.total).toBe(42);
    expect(snapshot.overall.completed).toBe(0);
    expect(snapshot.overall.percent).toBe(0);
  });

  it("keeps ids and slugs unique and linked across content collections", () => {
    const unique = (values: string[]) => new Set(values).size === values.length;
    expect(unique(units.map((unit) => unit.id))).toBe(true);
    expect(unique(units.map((unit) => unit.slug))).toBe(true);
    expect(unique(lessons.map((lesson) => lesson.id))).toBe(true);
    expect(unique(lessons.map((lesson) => lesson.slug))).toBe(true);
    expect(unique(projects.map((project) => project.id))).toBe(true);
    expect(unique(projects.map((project) => project.slug))).toBe(true);
    expect(unique(quizzes.map((quiz) => quiz.id))).toBe(true);
    expect(unique(quizzes.map((quiz) => quiz.slug))).toBe(true);

    for (const unit of units) {
      expect(unit.lessonIds.length).toBeGreaterThan(0);
      for (const lessonId of unit.lessonIds) {
        expect(getLessonById(lessonId)?.unitId).toBe(unit.id);
      }
      expect(getProjectById(unit.projectId)?.unitId).toBe(unit.id);
      if (unit.quizId) {
        expect(getQuizById(unit.quizId)?.unitId).toBe(unit.id);
      }
    }
  });
});

describe("buildProgressSnapshot", () => {
  it("counts a lesson only when every step is complete", () => {
    const firstUnit = outline.units[0];
    const lesson = getLessonById(firstUnit.lessons[0].id);
    if (!lesson) throw new Error("missing lesson");
    const allSteps = lesson.steps.map((step) => step.id);
    expect(allSteps.length).toBeGreaterThan(1);

    const raw = emptyRawProgress();
    raw.lessons[lesson.id] = allSteps.slice(0, -1);
    let snapshot = buildProgressSnapshot(outline, raw);
    expect(snapshot.completedLessonIds).toEqual([]);
    expect(snapshot.units[firstUnit.id].lessonsDone).toEqual([]);
    expect(snapshot.units[firstUnit.id].completed).toBe(0);
    expect(lessonProgressCount(snapshot, lesson.id, allSteps.length)).toEqual({
      completed: allSteps.length - 1,
      total: allSteps.length,
      done: false,
    });

    raw.lessons[lesson.id] = allSteps;
    snapshot = buildProgressSnapshot(outline, raw);
    expect(snapshot.completedLessonIds).toEqual([lesson.id]);
    expect(snapshot.units[firstUnit.id].lessonsDone).toEqual([lesson.id]);
    expect(snapshot.units[firstUnit.id].completed).toBe(1);
    expect(lessonProgressCount(snapshot, lesson.id, allSteps.length)).toEqual({
      completed: allSteps.length,
      total: allSteps.length,
      done: true,
    });
  });

  it("does not double-count repeated step ids", () => {
    const lesson = outline.units[0].lessons[0];
    const allSteps = stepIdsForLesson(lesson.id);
    const raw = emptyRawProgress();
    raw.lessons[lesson.id] = [...allSteps, ...allSteps];

    let snapshot = buildProgressSnapshot(outline, raw);
    expect(snapshot.completedLessonIds).toEqual([lesson.id]);
    expect(snapshot.units[outline.units[0].id].completed).toBe(1);
    expect(lessonProgressCount(snapshot, lesson.id, allSteps.length)).toEqual({
      completed: allSteps.length,
      total: allSteps.length,
      done: true,
    });

    const duplicateOnly = [...allSteps.slice(0, -1), allSteps[0]];
    raw.lessons[lesson.id] = duplicateOnly;
    snapshot = buildProgressSnapshot(outline, raw);
    expect(snapshot.completedLessonIds).toEqual([]);
  });

  it("requires every task for a project and ignores unknown projects", () => {
    const unit = outline.units[0];
    const taskIds = taskIdsForProject(unit.project.id);
    const raw = emptyRawProgress();
    raw.projects[unit.project.id] = taskIds.slice(0, -1);
    raw.projects["ghost-project"] = ["x"];
    raw.projects["ghost-project"] = ["x"];

    let snapshot = buildProgressSnapshot(outline, raw);
    expect(snapshot.completedProjectIds).toEqual([]);
    expect(snapshot.units[unit.id].projectDone).toBe(false);
    expect(projectProgressCount(snapshot, unit.project.id, taskIds.length)).toEqual({
      completed: taskIds.length - 1,
      total: taskIds.length,
      done: false,
    });

    raw.projects[unit.project.id] = taskIds;
    snapshot = buildProgressSnapshot(outline, raw);
    expect(snapshot.completedProjectIds).toEqual([unit.project.id]);
    expect(snapshot.units[unit.id].projectDone).toBe(true);
    expect(snapshot.units[unit.id].completed).toBe(1);
  });

  it("counts a quiz milestone only when the best attempt passed", () => {
    const unit = outline.units[0];
    const quiz = getQuizForUnit(units[0]);
    if (!quiz) throw new Error("missing quiz");
    expect(quiz.id).toBe(unit.quiz?.id);
    const raw = emptyRawProgress();
    raw.quizzes[quiz.id] = { bestScore: 2, total: 6, percent: 33, passed: false, attempts: 2 };

    let snapshot = buildProgressSnapshot(outline, raw);
    expect(snapshot.passedQuizIds).toEqual([]);
    expect(snapshot.units[unit.id].quizPassed).toBe(false);
    expect(snapshot.units[unit.id].completed).toBe(0);

    raw.quizzes[quiz.id] = { bestScore: 5, total: 6, percent: 83, passed: true, attempts: 3 };
    snapshot = buildProgressSnapshot(outline, raw);
    expect(snapshot.passedQuizIds).toEqual([quiz.id]);
    expect(snapshot.units[unit.id].quizPassed).toBe(true);
    expect(snapshot.units[unit.id].completed).toBe(1);
  });

  it("computes unit percentages from lessons + project + optional quiz", () => {
    const raw = emptyRawProgress();
    completeUnit(raw, 0);

    const snapshot = buildProgressSnapshot(outline, raw);
    const first = outline.units[0];
    expect(snapshot.units[first.id]).toMatchObject({
      completed: first.lessons.length + 2,
      total: first.lessons.length + 2,
      percent: 100,
      projectDone: true,
      quizPassed: true,
    });
    for (const unit of outline.units.slice(1)) {
      expect(snapshot.units[unit.id].completed).toBe(0);
      expect(snapshot.units[unit.id].percent).toBe(0);
    }
    // Unit 5 has no quiz, so its total is lessons + 1 project.
    const unitFive = outline.units[4];
    expect(snapshot.units[unitFive.id].total).toBe(unitFive.lessons.length + 1);
    expect(snapshot.units[unitFive.id].total).toBe(3);
    expect(snapshot.overall.completed).toBe(first.lessons.length + 2);
    expect(snapshot.overall.percent).toBe(
      Math.round(((first.lessons.length + 2) / 42) * 100),
    );
  });

  it("reaches 100% when every milestone is complete", () => {
    const snapshot = buildProgressSnapshot(outline, completeEverything());
    expect(snapshot.completedLessonIds).toHaveLength(27);
    expect(snapshot.completedProjectIds).toHaveLength(9);
    expect(snapshot.passedQuizIds).toHaveLength(6);
    expect(snapshot.overall).toEqual({ completed: 42, total: 42, percent: 100 });
    for (const unit of outline.units) {
      expect(snapshot.units[unit.id].percent).toBe(100);
      expect(snapshot.units[unit.id].completed).toBe(snapshot.units[unit.id].total);
    }
  });
});

describe("getNextStep", () => {
  it("starts at the very first lesson before any progress exists", () => {
    const firstUnit = outline.units[0];
    const firstLesson = firstUnit.lessons[0];
    const next = getNextStep(outline, null);
    expect(next).toEqual({
      kind: "lesson",
      href: `/lessons/${firstLesson.slug}`,
      label: `Lesson ${firstLesson.number}`,
      title: firstLesson.title,
      unitNumber: 1,
      unitTitle: firstUnit.title,
    });
  });

  it("moves lesson → project → quiz within a unit, then to the next unit", () => {
    const unit = outline.units[0];
    const raw = emptyRawProgress();

    // Complete all lessons except the last one.
    for (const lesson of unit.lessons.slice(0, -1)) {
      raw.lessons[lesson.id] = stepIdsForLesson(lesson.id);
    }
    let next = getNextStep(outline, buildProgressSnapshot(outline, raw));
    expect(next.kind).toBe("lesson");
    expect(next.href).toBe(`/lessons/${unit.lessons[unit.lessons.length - 1].slug}`);

    // Finish all lessons: project is next.
    raw.lessons[unit.lessons[unit.lessons.length - 1].id] = stepIdsForLesson(
      unit.lessons[unit.lessons.length - 1].id,
    );
    next = getNextStep(outline, buildProgressSnapshot(outline, raw));
    expect(next.kind).toBe("project");
    expect(next.href).toBe(`/projects/${unit.project.slug}`);

    // Finish the project: unit quiz is next.
    raw.projects[unit.project.id] = taskIdsForProject(unit.project.id);
    next = getNextStep(outline, buildProgressSnapshot(outline, raw));
    expect(next.kind).toBe("quiz");
    expect(next.href).toBe(`/quizzes/${unit.quiz?.slug}`);

    // Pass the quiz: move on to unit 2's first lesson.
    if (unit.quiz) {
      raw.quizzes[unit.quiz.id] = {
        bestScore: 6,
        total: 6,
        percent: 100,
        passed: true,
        attempts: 1,
      };
    }
    const unitTwo = outline.units[1];
    next = getNextStep(outline, buildProgressSnapshot(outline, raw));
    expect(next.kind).toBe("lesson");
    expect(next.href).toBe(`/lessons/${unitTwo.lessons[0].slug}`);
    expect(next.unitNumber).toBe(2);
  });

  it("skips the quiz milestone for units without a quiz", () => {
    const raw = emptyRawProgress();
    for (let index = 0; index < 5; index += 1) {
      completeUnit(raw, index);
    }
    // Units 1–4 have quizzes; unit 5 (index 4) has a project but no quiz.
    expect(outline.units[4].quiz).toBeUndefined();
    const next = getNextStep(outline, buildProgressSnapshot(outline, raw));
    expect(next.kind).toBe("lesson");
    expect(next.unitNumber).toBe(6);
    expect(next.href).toBe(`/lessons/${outline.units[5].lessons[0].slug}`);
  });

  it("points to the certificate once everything is complete", () => {
    const next = getNextStep(outline, buildProgressSnapshot(outline, completeEverything()));
    expect(next.kind).toBe("certificate");
    expect(next.href).toBe("/certificate");
  });
});

describe("getNextInUnit", () => {
  it("walks through lessons, project, quiz, then the unit review", () => {
    const unit = outline.units[0];
    const raw = emptyRawProgress();

    let next = getNextInUnit(unit, buildProgressSnapshot(outline, raw));
    expect(next).toEqual({
      href: `/lessons/${unit.lessons[0].slug}`,
      label: `Start lesson ${unit.lessons[0].number}`,
    });
    expect(next.label).toBe("Start lesson 1.1");

    raw.lessons[unit.lessons[0].id] = stepIdsForLesson(unit.lessons[0].id);
    next = getNextInUnit(unit, buildProgressSnapshot(outline, raw));
    expect(next).toEqual({
      href: `/lessons/${unit.lessons[1].slug}`,
      label: `Start lesson ${unit.lessons[1].number}`,
    });
    expect(next.label).toBe("Start lesson 1.2");

    for (const lesson of unit.lessons) {
      raw.lessons[lesson.id] = stepIdsForLesson(lesson.id);
    }
    next = getNextInUnit(unit, buildProgressSnapshot(outline, raw));
    expect(next).toEqual({
      href: `/projects/${unit.project.slug}`,
      label: `Open project: ${unit.project.title}`,
    });

    raw.projects[unit.project.id] = taskIdsForProject(unit.project.id);
    next = getNextInUnit(unit, buildProgressSnapshot(outline, raw));
    expect(next).toEqual({ href: `/quizzes/${unit.quiz?.slug}`, label: "Take the unit quiz" });

    if (unit.quiz) {
      raw.quizzes[unit.quiz.id] = {
        bestScore: 6,
        total: 6,
        percent: 100,
        passed: true,
        attempts: 1,
      };
    }
    next = getNextInUnit(unit, buildProgressSnapshot(outline, raw));
    expect(next).toEqual({ href: `/units/${unit.slug}`, label: "Review this unit" });
  });

  it("returns the unit page for a fully complete unit without a quiz", () => {
    const unit = outline.units[4];
    const raw = emptyRawProgress();
    for (const lesson of unit.lessons) {
      raw.lessons[lesson.id] = stepIdsForLesson(lesson.id);
    }
    raw.projects[unit.project.id] = taskIdsForProject(unit.project.id);
    expect(unit.quiz).toBeUndefined();
    expect(getNextInUnit(unit, buildProgressSnapshot(outline, raw))).toEqual({
      href: `/units/${unit.slug}`,
      label: "Review this unit",
    });
  });
});

describe("getPublicQuiz", () => {
  it("strips correct answers and explanations from every question", () => {
    for (const quiz of quizzes) {
      const publicQuiz = getPublicQuiz(quiz);
      expect(publicQuiz.id).toBe(quiz.id);
      expect(publicQuiz.questions).toHaveLength(quiz.questions.length);

      const serialized = JSON.stringify(publicQuiz);
      expect(serialized).not.toContain("correctIndex");
      expect(serialized).not.toContain("explanation");

      publicQuiz.questions.forEach((question, index) => {
        const source = quiz.questions[index];
        expect(Object.keys(question).sort()).toEqual(["code", "id", "options", "prompt"].sort());
        expect(question.options).toEqual(source.options);
        expect(question.prompt).toBe(source.prompt);
        expect("correctIndex" in question).toBe(false);
        expect("explanation" in question).toBe(false);
      });
    }
  });

  it("keeps a valid answer key for every question", () => {
    for (const quiz of quizzes) {
      expect(quiz.questions.length).toBeGreaterThanOrEqual(4);
      for (const question of quiz.questions) {
        expect(question.options.length).toBeGreaterThanOrEqual(2);
        expect(question.correctIndex).toBeGreaterThanOrEqual(0);
        expect(question.correctIndex).toBeLessThan(question.options.length);
        expect(question.explanation.trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe("certificateRequirements", () => {
  it("lists every lesson, project, and quiz exactly once", () => {
    expect(certificateRequirements.lessonIds).toHaveLength(27);
    expect(certificateRequirements.projectIds).toHaveLength(9);
    expect(certificateRequirements.quizIds).toHaveLength(6);
    expect(new Set(certificateRequirements.lessonIds).size).toBe(27);
    expect(new Set(certificateRequirements.projectIds).size).toBe(9);
    expect(new Set(certificateRequirements.quizIds).size).toBe(6);
  });
});
