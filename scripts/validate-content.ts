/**
 * Validates curriculum structure and proves that every reference SQL solution
 * passes while every starter fails. Run with: npm run validate:content
 * Use --partial while authoring to skip the final course-size checks.
 */
import { getSchema, gradeExercise, runQuery } from "../lib/sql/grade-core";
import { getNodeSql } from "../lib/sql/node";
import {
  FALLBACK_PRACTICE_SQL,
  buildTablePreviewSql,
  getPracticeExample,
  getPracticeSetups,
} from "../lib/practice";
import {
  getLessonBySlug,
  lessons,
  outline,
  projects,
  quizzes,
  units,
} from "../content";
import { ALL_DATASETS } from "../content/datasets";
import { readinessCheck } from "../content/interview/readiness-check";
import type { ChoiceStep, Lesson, ReadStep, SqlStep } from "../lib/content/types";

const partial = process.argv.includes("--partial");
const errors: string[] = [];
const warnings: string[] = [];

function fail(message: string) {
  errors.push(message);
}

function checkUnique(label: string, values: string[]) {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) fail(`Duplicate ${label}: ${value}`);
    seen.add(value);
  }
}

function validateChoice(owner: string, step: ChoiceStep) {
  if (step.options.length < 2) fail(`${owner}/${step.id}: choice needs at least 2 options`);
  if (step.correctIndex < 0 || step.correctIndex >= step.options.length) {
    fail(`${owner}/${step.id}: correctIndex ${step.correctIndex} is out of range`);
  }
  const normalized = step.options.map((option) => option.trim().toLowerCase());
  if (new Set(normalized).size !== normalized.length) {
    fail(`${owner}/${step.id}: duplicate answer options`);
  }
  if (!step.explanation.trim()) fail(`${owner}/${step.id}: missing explanation`);
}

/**
 * Mirrors the practice playground: use the first lesson setup that actually
 * has tables, falling back to the first setup that prepares cleanly.
 */
function resolvePracticeSetup(
  SQL: Awaited<ReturnType<typeof getNodeSql>>,
  lesson: Lesson,
  stepIndex: number,
): string {
  const candidates = getPracticeSetups(lesson, stepIndex);
  let firstReady: string | null = null;
  for (const setup of candidates) {
    try {
      const schema = getSchema(SQL, setup);
      if (firstReady === null) firstReady = setup;
      if (schema.tables.length > 0) return setup;
    } catch {
      // A setup that cannot be prepared is skipped, just like in the browser.
    }
  }
  return firstReady ?? candidates[0] ?? FALLBACK_PRACTICE_SQL;
}

function validatePracticeExample(
  SQL: Awaited<ReturnType<typeof getNodeSql>>,
  owner: string,
  lesson: Lesson,
  stepIndex: number,
  step: ReadStep,
) {
  if (!step.example) return;
  const setup = resolvePracticeSetup(SQL, lesson, stepIndex);
  const exampleSql = getPracticeExample(step);
  try {
    if (exampleSql) {
      runQuery(SQL, setup, exampleSql);
      return;
    }
    // Illustrative examples are skipped; the practice starter must still run.
    const schema = getSchema(SQL, setup);
    const starter = schema.tables[0]
      ? buildTablePreviewSql(schema.tables[0].name)
      : FALLBACK_PRACTICE_SQL;
    runQuery(SQL, setup, starter);
  } catch (error) {
    fail(
      `${owner}/${step.id}: practice example failed — ${error instanceof Error ? error.message : String(error)}. Mark it practice: false if it is illustrative.`,
    );
  }
}

async function validateSqlStep(
  SQL: Awaited<ReturnType<typeof getNodeSql>>,
  owner: string,
  step: SqlStep,
) {
  const label = `${owner}/${step.id}`;

  if (!step.setupSql.trim()) fail(`${label}: missing setup SQL`);
  if (!step.solutionSql.trim()) fail(`${label}: missing solution SQL`);
  if (!step.starterSql.trim()) fail(`${label}: missing starter SQL`);
  if (step.hints.length === 0) fail(`${label}: needs at least one hint`);
  if (!step.explanation.trim()) fail(`${label}: missing explanation`);

  const rules = {
    setupSql: step.setupSql,
    solutionSql: step.solutionSql,
    checkSql: step.checkSql,
    orderMatters: step.orderMatters,
    compareColumns: step.compareColumns,
    numericTolerance: step.numericTolerance,
  };

  try {
    const solutionOutcome = gradeExercise(SQL, {
      ...rules,
      learnerSql: step.solutionSql,
    });
    if (!solutionOutcome.passed) {
      fail(`${label}: reference solution does not pass — ${solutionOutcome.feedback} ${solutionOutcome.error ?? ""}`);
    }
  } catch (error) {
    fail(`${label}: reference solution crashed — ${error instanceof Error ? error.message : String(error)}`);
  }

  try {
    const starterOutcome = gradeExercise(SQL, {
      ...rules,
      learnerSql: step.starterSql,
    });
    if (starterOutcome.passed) {
      fail(`${label}: starter SQL already passes; replace it with an unsolved attempt`);
    }
  } catch (error) {
    // A crashing invalid reference/starter is worth reporting.
    fail(`${label}: starter validation crashed — ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function main() {
  const SQL = await getNodeSql();

  checkUnique("unit id", units.map((unit) => unit.id));
  checkUnique("unit slug", units.map((unit) => unit.slug));
  checkUnique("lesson id", lessons.map((lesson) => lesson.id));
  checkUnique("lesson slug", lessons.map((lesson) => lesson.slug));
  checkUnique("project id", projects.map((project) => project.id));
  checkUnique("project slug", projects.map((project) => project.slug));
  checkUnique("quiz id", quizzes.map((quiz) => quiz.id));
  checkUnique("quiz slug", quizzes.map((quiz) => quiz.slug));

  let sqlCount = 0;
  let readCount = 0;
  let choiceCount = 0;
  let questionCount = 0;

  const unitIds = new Set(units.map((unit) => unit.id));
  const lessonIds = new Set(lessons.map((lesson) => lesson.id));
  const projectIds = new Set(projects.map((project) => project.id));
  const quizIds = new Set(quizzes.map((quiz) => quiz.id));

  for (const unit of units) {
    if (!unit.lessonIds.length) fail(`Unit ${unit.id}: has no lessons`);
    for (const lessonId of unit.lessonIds) {
      if (!lessonIds.has(lessonId)) fail(`Unit ${unit.id}: missing lesson ${lessonId}`);
    }
    if (!projectIds.has(unit.projectId)) fail(`Unit ${unit.id}: missing project ${unit.projectId}`);
    if (unit.quizId && !quizIds.has(unit.quizId)) fail(`Unit ${unit.id}: missing quiz ${unit.quizId}`);

    const quiz = quizzes.find((item) => item.id === unit.quizId);
    if (quiz && quiz.unitId && quiz.unitId !== unit.id) {
      fail(`Quiz ${quiz.id}: unitId ${quiz.unitId} does not match unit ${unit.id}`);
    }
    const project = projects.find((item) => item.id === unit.projectId);
    if (project && project.unitId !== unit.id) {
      fail(`Project ${project.id}: unitId ${project.unitId} does not match unit ${unit.id}`);
    }
  }

  for (const lesson of lessons) {
    if (!unitIds.has(lesson.unitId)) fail(`Lesson ${lesson.id}: unknown unit ${lesson.unitId}`);
    const owner = `lesson ${lesson.id}`;
    if (!lesson.steps.length) fail(`${owner}: no steps`);
    checkUnique(`${owner} step id`, lesson.steps.map((step) => step.id));
    if (!lesson.steps.some((step) => step.kind === "sql")) {
      fail(`${owner}: must contain at least one SQL exercise`);
    }
    for (const [stepIndex, step] of lesson.steps.entries()) {
      if (step.kind === "read") {
        readCount += 1;
        if (!step.body.trim()) fail(`${owner}/${step.id}: empty reading body`);
        validatePracticeExample(SQL, owner, lesson, stepIndex, step);
      } else if (step.kind === "choice") {
        choiceCount += 1;
        validateChoice(owner, step);
      } else {
        sqlCount += 1;
        await validateSqlStep(SQL, owner, step);
      }
    }
  }

  for (const project of projects) {
    if (!unitIds.has(project.unitId)) fail(`Project ${project.id}: unknown unit ${project.unitId}`);
    const owner = `project ${project.id}`;
    if (!project.tasks.length) fail(`${owner}: no tasks`);
    checkUnique(`${owner} task id`, project.tasks.map((task) => task.id));
    if (!project.overview.trim()) fail(`${owner}: empty overview`);
    for (const task of project.tasks) {
      sqlCount += 1;
      await validateSqlStep(SQL, owner, task);
    }
  }

  for (const quiz of quizzes) {
    const owner = `quiz ${quiz.id}`;
    if (quiz.questions.length < 5) fail(`${owner}: needs at least 5 questions`);
    if (quiz.passPercent <= 0 || quiz.passPercent > 100) fail(`${owner}: invalid passPercent`);
    checkUnique(`${owner} question id`, quiz.questions.map((question) => question.id));
    for (const question of quiz.questions) {
      questionCount += 1;
      if (question.options.length < 2) fail(`${owner}/${question.id}: needs at least 2 options`);
      if (question.correctIndex < 0 || question.correctIndex >= question.options.length) {
        fail(`${owner}/${question.id}: correctIndex out of range`);
      }
      const normalized = question.options.map((option) => option.trim().toLowerCase());
      if (new Set(normalized).size !== normalized.length) {
        fail(`${owner}/${question.id}: duplicate options`);
      }
    }
  }

  // Phase 0 readiness-check prompts: every starter must run and fail, every
  // solution must pass, and every review lesson must exist.
  checkUnique("readiness prompt id", readinessCheck.map((prompt) => prompt.id));
  if (readinessCheck.length !== 3) {
    fail(`Readiness check: expected 3 prompts, found ${readinessCheck.length}`);
  }
  const skills = new Set(["aggregation", "joins", "window"]);
  for (const prompt of readinessCheck) {
    const label = `readiness prompt ${prompt.id}`;
    if (!prompt.title.trim()) fail(`${label}: missing title`);
    if (!prompt.scenario.trim()) fail(`${label}: missing scenario`);
    if (!prompt.prompt.trim()) fail(`${label}: missing prompt`);
    if (!prompt.explanation.trim()) fail(`${label}: missing explanation`);
    if (!prompt.followUp.trim()) fail(`${label}: missing followUp`);
    if (!prompt.skillLabel.trim()) fail(`${label}: missing skillLabel`);
    if (!prompt.datasetLabel.trim()) fail(`${label}: missing datasetLabel`);
    if (!skills.has(prompt.skill)) fail(`${label}: unknown skill ${prompt.skill}`);
    if (!Number.isFinite(prompt.minutes) || prompt.minutes <= 0) {
      fail(`${label}: minutes must be positive`);
    }
    if (prompt.hints.length === 0) fail(`${label}: needs at least one hint`);
    if (prompt.hints.some((hint) => !hint.trim())) fail(`${label}: empty hint`);
    if (!(prompt.datasetId in ALL_DATASETS)) {
      fail(`${label}: unknown datasetId ${prompt.datasetId}`);
      continue;
    }
    if (!getLessonBySlug(prompt.reviewLessonSlug)) {
      fail(`${label}: unknown review lesson ${prompt.reviewLessonSlug}`);
    }
    if (!prompt.starterSql.trim()) fail(`${label}: missing starterSql`);
    if (!prompt.solutionSql.trim()) fail(`${label}: missing solutionSql`);

    const rules = {
      setupSql: ALL_DATASETS[prompt.datasetId].sql,
      solutionSql: prompt.solutionSql,
      orderMatters: prompt.orderMatters,
      compareColumns: prompt.compareColumns,
      numericTolerance: prompt.numericTolerance,
    };
    try {
      const solutionOutcome = gradeExercise(SQL, {
        ...rules,
        learnerSql: prompt.solutionSql,
      });
      if (!solutionOutcome.passed) {
        fail(
          `${label}: reference solution does not pass — ${solutionOutcome.feedback} ${solutionOutcome.error ?? ""}`,
        );
      }
    } catch (error) {
      fail(`${label}: reference solution crashed — ${error instanceof Error ? error.message : String(error)}`);
    }
    try {
      const starterOutcome = gradeExercise(SQL, {
        ...rules,
        learnerSql: prompt.starterSql,
      });
      if (starterOutcome.passed) {
        fail(`${label}: starter SQL already passes; replace it with an unsolved attempt`);
      }
      if (starterOutcome.error) {
        fail(`${label}: starter SQL errors instead of running — ${starterOutcome.error}`);
      }
    } catch (error) {
      fail(`${label}: starter validation crashed — ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (!partial) {
    const expected = {
      units: 9,
      lessons: 27,
      projects: 9,
      guidedProjects: 8,
      quizzes: 6,
      capstone: 1,
    };
    for (const [key, target] of Object.entries(expected)) {
      const actual = outline.totals[key as keyof typeof outline.totals];
      if (actual !== target) fail(`Course total ${key}: expected ${target}, found ${actual}`);
    }
    for (const unit of outline.units) {
      for (const lesson of unit.lessons) {
        if (lesson.stepCount < 3) warnings.push(`Lesson ${lesson.id} has only ${lesson.stepCount} steps`);
      }
      if (unit.quiz && unit.quiz.questionCount < 5) {
        warnings.push(`Quiz ${unit.quiz.id} has fewer than 5 questions`);
      }
    }
  }

  console.log("\nQueryPath content validation");
  console.log("────────────────────────────");
  console.log(
    `Units ${outline.totals.units} · Lessons ${outline.totals.lessons} · Projects ${outline.totals.projects} (${outline.totals.guidedProjects} guided + ${outline.totals.capstone} capstone) · Quizzes ${outline.totals.quizzes}`,
  );
  console.log(
    `Steps checked: ${sqlCount} SQL exercises, ${readCount} readings, ${choiceCount} lesson checks, ${questionCount} quiz questions`,
  );
  console.log(
    `Readiness check: ${readinessCheck.length} interview prompts (${readinessCheck.map((prompt) => prompt.skill).join(", ")})`,
  );
  for (const unit of outline.units) {
    console.log(
      `  Unit ${unit.number}: ${unit.lessons.length} lessons, ${unit.lessons.reduce((total, lesson) => total + lesson.stepCount, 0)} steps, project "${unit.project.title}" (${unit.project.taskCount} tasks)${unit.quiz ? `, quiz (${unit.quiz.questionCount} questions)` : ""}`,
    );
  }

  if (warnings.length) {
    console.log("\nWarnings:");
    for (const warning of warnings) console.log(`  ! ${warning}`);
  }

  if (errors.length) {
    console.error(`\n✗ ${errors.length} validation error${errors.length === 1 ? "" : "s"}:`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }

  console.log(`\n✓ All ${sqlCount} SQL starters fail and all ${sqlCount} reference solutions pass.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
