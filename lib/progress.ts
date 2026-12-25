import type { CourseOutline } from "./content/types";

export type QuizBest = {
  bestScore: number;
  total: number;
  percent: number;
  passed: boolean;
  attempts: number;
};

export type RawProgress = {
  lessons: Record<string, string[]>;
  projects: Record<string, string[]>;
  quizzes: Record<string, QuizBest>;
};

export type UnitProgress = {
  completed: number;
  total: number;
  percent: number;
  lessonsDone: string[];
  projectDone: boolean;
  quizPassed: boolean;
};

export type ProgressSnapshot = {
  lessons: Record<string, string[]>;
  projects: Record<string, string[]>;
  quizzes: Record<string, QuizBest>;
  completedLessonIds: string[];
  completedProjectIds: string[];
  passedQuizIds: string[];
  units: Record<string, UnitProgress>;
  overall: {
    completed: number;
    total: number;
    percent: number;
  };
};

export function emptyRawProgress(): RawProgress {
  return { lessons: {}, projects: {}, quizzes: {} };
}

function isComplete(stepIds: string[] | undefined, needed: number): boolean {
  if (!stepIds) return false;
  return new Set(stepIds).size >= needed;
}

export function buildProgressSnapshot(
  outline: CourseOutline,
  raw: RawProgress,
): ProgressSnapshot {
  const completedLessonIds: string[] = [];
  const completedProjectIds: string[] = [];
  const passedQuizIds: string[] = [];
  const units: Record<string, UnitProgress> = {};

  let overallCompleted = 0;
  let overallTotal = 0;

  for (const unit of outline.units) {
    const lessonsDone: string[] = [];
    for (const lesson of unit.lessons) {
      if (isComplete(raw.lessons[lesson.id], lesson.stepCount)) {
        lessonsDone.push(lesson.id);
        completedLessonIds.push(lesson.id);
      }
    }

    const projectDone = isComplete(raw.projects[unit.project.id], unit.project.taskCount);
    if (projectDone) completedProjectIds.push(unit.project.id);

    const quizPassed = Boolean(unit.quiz && raw.quizzes[unit.quiz.id]?.passed);
    if (unit.quiz && quizPassed) passedQuizIds.push(unit.quiz.id);

    const completed = lessonsDone.length + (projectDone ? 1 : 0) + (quizPassed ? 1 : 0);
    const total = unit.lessons.length + 1 + (unit.quiz ? 1 : 0);
    overallCompleted += completed;
    overallTotal += total;

    units[unit.id] = {
      completed,
      total,
      percent: total ? Math.round((completed / total) * 100) : 0,
      lessonsDone,
      projectDone,
      quizPassed,
    };
  }

  return {
    lessons: raw.lessons,
    projects: raw.projects,
    quizzes: raw.quizzes,
    completedLessonIds,
    completedProjectIds,
    passedQuizIds,
    units,
    overall: {
      completed: overallCompleted,
      total: overallTotal,
      percent: overallTotal ? Math.round((overallCompleted / overallTotal) * 100) : 0,
    },
  };
}

export function lessonProgressCount(
  snapshot: ProgressSnapshot,
  lessonId: string,
  stepCount: number,
): { completed: number; total: number; done: boolean } {
  const unique = new Set(snapshot.lessons[lessonId] ?? []).size;
  const completed = Math.min(unique, stepCount);
  return { completed, total: stepCount, done: stepCount > 0 && completed >= stepCount };
}

export function projectProgressCount(
  snapshot: ProgressSnapshot,
  projectId: string,
  taskCount: number,
): { completed: number; total: number; done: boolean } {
  const unique = new Set(snapshot.projects[projectId] ?? []).size;
  const completed = Math.min(unique, taskCount);
  return { completed, total: taskCount, done: taskCount > 0 && completed >= taskCount };
}
