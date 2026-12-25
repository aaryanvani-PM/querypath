import type {
  CourseOutline,
  Lesson,
  Project,
  PublicQuiz,
  Quiz,
  Unit,
} from "@/lib/content/types";
import {
  unit1,
  unit1Lessons,
  unit1Project,
  unit1Quiz,
} from "./units/unit-1";
import {
  unit2,
  unit2Lessons,
  unit2Project,
  unit2Quiz,
} from "./units/unit-2";
import {
  unit3,
  unit3Lessons,
  unit3Project,
  unit3Quiz,
} from "./units/unit-3";
import {
  unit4,
  unit4Lessons,
  unit4Project,
  unit4Quiz,
} from "./units/unit-4";
import {
  unit5,
  unit5Lessons,
  unit5Project,
} from "./units/unit-5";
import {
  unit6,
  unit6Lessons,
  unit6Project,
} from "./units/unit-6";
import {
  unit7,
  unit7Lessons,
  unit7Project,
  unit7Quiz,
} from "./units/unit-7";
import {
  unit8,
  unit8Lessons,
  unit8Project,
} from "./units/unit-8";
import {
  unit9,
  unit9Lessons,
  unit9Project,
  unit9Quiz,
} from "./units/unit-9";

export const units: Unit[] = [
  unit1,
  unit2,
  unit3,
  unit4,
  unit5,
  unit6,
  unit7,
  unit8,
  unit9,
];

export const lessons: Lesson[] = [
  ...unit1Lessons,
  ...unit2Lessons,
  ...unit3Lessons,
  ...unit4Lessons,
  ...unit5Lessons,
  ...unit6Lessons,
  ...unit7Lessons,
  ...unit8Lessons,
  ...unit9Lessons,
];

export const projects: Project[] = [
  unit1Project,
  unit2Project,
  unit3Project,
  unit4Project,
  unit5Project,
  unit6Project,
  unit7Project,
  unit8Project,
  unit9Project,
];

export const quizzes: Quiz[] = [
  unit1Quiz,
  unit2Quiz,
  unit3Quiz,
  unit4Quiz,
  unit7Quiz,
  unit9Quiz,
];

const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
const lessonBySlug = new Map(lessons.map((lesson) => [lesson.slug, lesson]));
const projectById = new Map(projects.map((project) => [project.id, project]));
const projectBySlug = new Map(projects.map((project) => [project.slug, project]));
const quizById = new Map(quizzes.map((quiz) => [quiz.id, quiz]));
const quizBySlug = new Map(quizzes.map((quiz) => [quiz.slug, quiz]));
const unitById = new Map(units.map((unit) => [unit.id, unit]));
const unitBySlug = new Map(units.map((unit) => [unit.slug, unit]));

export function getLessonById(id: string): Lesson | undefined {
  return lessonById.get(id);
}

export function getLessonBySlug(slug: string): Lesson | undefined {
  return lessonBySlug.get(slug);
}

export function getProjectById(id: string): Project | undefined {
  return projectById.get(id);
}

export function getProjectBySlug(slug: string): Project | undefined {
  return projectBySlug.get(slug);
}

export function getQuizById(id: string): Quiz | undefined {
  return quizById.get(id);
}

export function getQuizBySlug(slug: string): Quiz | undefined {
  return quizBySlug.get(slug);
}

export function getUnitById(id: string): Unit | undefined {
  return unitById.get(id);
}

export function getUnitBySlug(slug: string): Unit | undefined {
  return unitBySlug.get(slug);
}

export function getUnitForLesson(lesson: Lesson): Unit | undefined {
  return unitById.get(lesson.unitId);
}

export function getPublicQuiz(quiz: Quiz): PublicQuiz {
  return {
    ...quiz,
    questions: quiz.questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      code: question.code,
      options: question.options,
    })),
  };
}

export function getNextLesson(lessonId: string): Lesson | undefined {
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  if (index === -1) return undefined;
  return lessons[index + 1];
}

export function getNextProject(projectId: string): Project | undefined {
  const index = projects.findIndex((project) => project.id === projectId);
  if (index === -1) return undefined;
  return projects[index + 1];
}

export function getQuizForUnit(unit: Unit): Quiz | undefined {
  return unit.quizId ? quizById.get(unit.quizId) : undefined;
}

export const outline: CourseOutline = {
  units: units.map((unit) => {
    const unitLessons = unit.lessonIds
      .map((id) => lessonById.get(id))
      .filter((lesson): lesson is Lesson => Boolean(lesson));
    const project = projectById.get(unit.projectId);
    if (!project) {
      throw new Error(`Unit ${unit.id} references missing project ${unit.projectId}.`);
    }
    const quiz = unit.quizId ? quizById.get(unit.quizId) : undefined;
    return {
      id: unit.id,
      number: unit.number,
      slug: unit.slug,
      title: unit.title,
      tagline: unit.tagline,
      description: unit.description,
      icon: unit.icon,
      accent: unit.accent,
      lessons: unitLessons.map((lesson) => ({
        id: lesson.id,
        slug: lesson.slug,
        number: lesson.number,
        title: lesson.title,
        summary: lesson.summary,
        minutes: lesson.minutes,
        stepCount: lesson.steps.length,
      })),
      project: {
        id: project.id,
        slug: project.slug,
        title: project.title,
        summary: project.summary,
        minutes: project.minutes,
        taskCount: project.tasks.length,
        isCapstone: Boolean(project.isCapstone),
        unitId: project.unitId,
      },
      quiz: quiz
        ? {
            id: quiz.id,
            slug: quiz.slug,
            title: quiz.title,
            questionCount: quiz.questions.length,
            minutes: quiz.minutes,
            passPercent: quiz.passPercent,
            unitId: quiz.unitId,
          }
        : undefined,
    };
  }),
  totals: {
    units: units.length,
    lessons: lessons.length,
    projects: projects.length,
    guidedProjects: projects.filter((project) => !project.isCapstone).length,
    quizzes: quizzes.length,
    capstone: projects.filter((project) => project.isCapstone).length,
  },
};

export const certificateRequirements = {
  lessonIds: lessons.map((lesson) => lesson.id),
  projectIds: projects.map((project) => project.id),
  quizIds: quizzes.map((quiz) => quiz.id),
};
