import type { CourseOutline, OutlineUnit } from "@/lib/content/types";
import type { ProgressSnapshot } from "@/lib/progress";

export type NextStep = {
  kind: "lesson" | "project" | "quiz" | "certificate";
  href: string;
  label: string;
  title: string;
  unitNumber: number;
  unitTitle: string;
};

export function isLessonDone(snapshot: ProgressSnapshot | null, lessonId: string): boolean {
  return Boolean(snapshot?.completedLessonIds.includes(lessonId));
}

export function isProjectDone(snapshot: ProgressSnapshot | null, projectId: string): boolean {
  return Boolean(snapshot?.completedProjectIds.includes(projectId));
}

export function isQuizPassed(snapshot: ProgressSnapshot | null, quizId: string): boolean {
  return Boolean(snapshot?.passedQuizIds.includes(quizId));
}

/** The first unfinished milestone in curriculum order, or the certificate if everything is done. */
export function getNextStep(outline: CourseOutline, snapshot: ProgressSnapshot | null): NextStep {
  for (const unit of outline.units) {
    for (const lesson of unit.lessons) {
      if (!isLessonDone(snapshot, lesson.id)) {
        return {
          kind: "lesson",
          href: `/lessons/${lesson.slug}`,
          label: `Lesson ${lesson.number}`,
          title: lesson.title,
          unitNumber: unit.number,
          unitTitle: unit.title,
        };
      }
    }
    if (!isProjectDone(snapshot, unit.project.id)) {
      return {
        kind: "project",
        href: `/projects/${unit.project.slug}`,
        label: unit.project.isCapstone ? "Capstone project" : "Guided project",
        title: unit.project.title,
        unitNumber: unit.number,
        unitTitle: unit.title,
      };
    }
    if (unit.quiz && !isQuizPassed(snapshot, unit.quiz.id)) {
      return {
        kind: "quiz",
        href: `/quizzes/${unit.quiz.slug}`,
        label: "Unit quiz",
        title: unit.quiz.title,
        unitNumber: unit.number,
        unitTitle: unit.title,
      };
    }
  }
  return {
    kind: "certificate",
    href: "/certificate",
    label: "Certificate",
    title: "Your QueryPath certificate",
    unitNumber: outline.units.length,
    unitTitle: "Capstone: Harbor Goods Growth Strategy",
  };
}

/** The first unfinished item inside one unit, falling back to the unit page. */
export function getNextInUnit(unit: OutlineUnit, snapshot: ProgressSnapshot | null): { href: string; label: string } {
  for (const lesson of unit.lessons) {
    if (!isLessonDone(snapshot, lesson.id)) {
      return { href: `/lessons/${lesson.slug}`, label: `Start lesson ${lesson.number}` };
    }
  }
  if (!isProjectDone(snapshot, unit.project.id)) {
    return { href: `/projects/${unit.project.slug}`, label: `Open project: ${unit.project.title}` };
  }
  if (unit.quiz && !isQuizPassed(snapshot, unit.quiz.id)) {
    return { href: `/quizzes/${unit.quiz.slug}`, label: "Take the unit quiz" };
  }
  return { href: `/units/${unit.slug}`, label: "Review this unit" };
}
