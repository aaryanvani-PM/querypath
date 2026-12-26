/**
 * Validates curriculum structure and proves that every reference SQL solution
 * passes while every starter fails. Run with: npm run validate:content
 * Use --partial while authoring to skip the final course-size checks.
 */
import { existsSync } from "node:fs";
import path from "node:path";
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
import { storyWorlds } from "../content/stories";
import { STORY_MOODS } from "../lib/story/player";
import type { StoryLine } from "../lib/story/types";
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

const STORY_SPECIAL_SPEAKERS = new Set(["you", "narrator"]);
const STORY_MAX_LINE_LENGTH = 180;

function validateStoryLines(
  label: string,
  lines: StoryLine[],
  kind: "lines" | "after",
  castIds: Set<string>,
  onStage: Set<string>,
) {
  if (kind === "lines") {
    if (lines.length < 1 || lines.length > 6) {
      fail(`${label}: needs 1–6 ${kind} (found ${lines.length})`);
    }
  } else if (lines.length > 3) {
    fail(`${label}: at most 3 after-question lines (found ${lines.length})`);
  }
  for (const [index, line] of lines.entries()) {
    const lineLabel = `${label} ${kind}[${index}]`;
    if (!line.text.trim()) fail(`${lineLabel}: empty text`);
    if (line.text.length > STORY_MAX_LINE_LENGTH) {
      fail(
        `${lineLabel}: text is ${line.text.length} characters (max ${STORY_MAX_LINE_LENGTH})`,
      );
    }
    if (line.mood && !STORY_MOODS.includes(line.mood)) {
      fail(`${lineLabel}: unknown mood ${line.mood}`);
    }
    if (line.image) {
      const imagePath = path.join(process.cwd(), "public", line.image.replace(/^\/+/, ""));
      if (!existsSync(imagePath)) fail(`${lineLabel}: missing image asset ${line.image}`);
    }
    if (line.audio) {
      const audioPath = path.join(process.cwd(), "public", line.audio.replace(/^\/+/, ""));
      if (!existsSync(audioPath)) fail(`${lineLabel}: missing audio asset ${line.audio}`);
    }
    if (!STORY_SPECIAL_SPEAKERS.has(line.speaker)) {
      if (!castIds.has(line.speaker)) {
        fail(`${lineLabel}: unknown speaker ${line.speaker}`);
      } else if (!onStage.has(line.speaker)) {
        fail(`${lineLabel}: speaker ${line.speaker} is not in the scene cast`);
      }
    }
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

  // Story layer: every world must cover its project (intro + each task id +
  // optional outro), keep beats in order, use its own cast/backdrops, and keep
  // lines short enough to fit the inline stage.
  const storyProjectIds = new Set<string>();
  let storyBeatCount = 0;
  let storyLineCount = 0;
  for (const world of storyWorlds) {
    const label = `story ${world.id}`;
    if (storyProjectIds.has(world.projectId)) {
      fail(`${label}: duplicate story for project ${world.projectId}`);
    }
    storyProjectIds.add(world.projectId);
    const project = projects.find((item) => item.id === world.projectId);
    if (!project) {
      fail(`${label}: unknown project ${world.projectId}`);
      continue;
    }
    if (!world.title.trim()) fail(`${label}: missing title`);
    if (!world.roleLabel.trim()) fail(`${label}: missing roleLabel`);
    if (!world.premise.trim()) fail(`${label}: missing premise`);

    checkUnique(`${label} cast id`, world.cast.map((character) => character.id));
    const castIds = new Set(world.cast.map((character) => character.id));
    for (const character of world.cast) {
      const cLabel = `${label}/cast ${character.id}`;
      if (!character.name.trim()) fail(`${cLabel}: missing name`);
      if (!character.role.trim()) fail(`${cLabel}: missing role`);
      if (!character.tone.strong.trim()) fail(`${cLabel}: missing tone.strong`);
      if (!character.tone.soft.trim()) fail(`${cLabel}: missing tone.soft`);
      if (!character.tone.ink.trim()) fail(`${cLabel}: missing tone.ink`);
      if (character.avatar) {
        const assetPath = path.join(process.cwd(), "public", character.avatar.replace(/^\/+/, ""));
        if (!existsSync(assetPath)) fail(`${cLabel}: missing avatar asset ${character.avatar}`);
      }
    }

    checkUnique(`${label} backdrop id`, world.backdrops.map((backdrop) => backdrop.id));
    const backdropIds = new Set(world.backdrops.map((backdrop) => backdrop.id));
    for (const backdrop of world.backdrops) {
      if (!backdrop.alt.trim()) fail(`${label}/backdrop ${backdrop.id}: missing alt text`);
    }

    const expectedOrder = [
      "intro",
      ...project.tasks.map((task) => task.id),
      ...(world.beats.outro ? ["outro"] : []),
    ];
    if (JSON.stringify(world.order) !== JSON.stringify(expectedOrder)) {
      fail(
        `${label}: order must be intro, every task id, then optional outro (expected ${expectedOrder.join(", ")}; got ${world.order.join(", ")})`,
      );
    }
    for (const beatId of Object.keys(world.beats)) {
      if (!world.order.includes(beatId)) fail(`${label}: beat ${beatId} is not listed in order`);
    }

    for (const beatId of world.order) {
      const beat = world.beats[beatId];
      const bLabel = `${label}/${beatId}`;
      if (!beat) {
        fail(`${bLabel}: missing beat`);
        continue;
      }
      storyBeatCount += 1;
      if (beat.id !== beatId) fail(`${bLabel}: beat.id ${beat.id} does not match its key`);
      if (!beat.title.trim()) fail(`${bLabel}: missing title`);
      if (!backdropIds.has(beat.backdrop)) {
        fail(`${bLabel}: backdrop ${beat.backdrop} is not declared by the world`);
      }
      if (beat.sceneImage) {
        const assetPath = path.join(process.cwd(), "public", beat.sceneImage.replace(/^\/+/, ""));
        if (!existsSync(assetPath)) fail(`${bLabel}: missing sceneImage asset ${beat.sceneImage}`);
        if (!beat.sceneAlt?.trim()) fail(`${bLabel}: sceneImage requires sceneAlt text`);
      }
      if (beat.cast.length < 1 || beat.cast.length > 2) {
        fail(`${bLabel}: cast must list 1–2 characters (found ${beat.cast.length})`);
      }
      checkUnique(`${bLabel} cast`, beat.cast);
      const onStage = new Set(beat.cast);
      for (const characterId of beat.cast) {
        if (!castIds.has(characterId)) fail(`${bLabel}: unknown cast member ${characterId}`);
      }
      if (beat.cue) {
        if (!beat.cue.table.trim()) fail(`${bLabel}: cue is missing a table`);
        if (beat.cue.columns.length === 0) fail(`${bLabel}: cue needs at least one column`);
        checkUnique(`${bLabel} cue column`, beat.cue.columns);
        if (beat.cue.columns.some((column) => !column.trim())) {
          fail(`${bLabel}: cue has an empty column`);
        }
        const cueTask = project.tasks.find((task) => task.id === beatId) ?? project.tasks[0];
        if (cueTask) {
          try {
            const schema = getSchema(SQL, cueTask.setupSql);
            const tableInfo = schema.tables.find((table) => table.name === beat.cue?.table);
            if (!tableInfo) {
              fail(`${bLabel}: cue table ${beat.cue.table} does not exist in ${project.id} schema`);
            } else {
              const tableCols = new Set(tableInfo.columns.map((column) => column.name));
              for (const column of beat.cue.columns) {
                if (!tableCols.has(column)) {
                  fail(`${bLabel}: cue column ${beat.cue.table}.${column} does not exist in schema`);
                }
              }
            }
          } catch (error) {
            fail(`${bLabel}: cue schema check failed — ${error instanceof Error ? error.message : String(error)}`);
          }
        }
      }
      if (beat.expect) {
        const task = project.tasks.find((item) => item.id === beatId);
        if (!task) {
          fail(`${bLabel}: expect is only valid on task beats`);
        } else {
          try {
            const result = runQuery(SQL, task.setupSql, task.solutionSql, 500);
            if (beat.expect.rowCount !== undefined && result.rowCount !== beat.expect.rowCount) {
              fail(
                `${bLabel}: expect.rowCount is ${beat.expect.rowCount}, but solution returned ${result.rowCount} rows`,
              );
            }
            if (beat.expect.includes && beat.expect.includes.length > 0) {
              const flat = new Set(result.rows.flat().map((cell) => String(cell)));
              for (const expectedValue of beat.expect.includes) {
                if (!flat.has(expectedValue)) {
                  fail(
                    `${bLabel}: expect.includes value "${expectedValue}" is missing from solution output`,
                  );
                }
              }
            }
          } catch (error) {
            fail(`${bLabel}: expect check failed — ${error instanceof Error ? error.message : String(error)}`);
          }
        }
      }
      if (beat.clarify) {
        if (!beat.clarify.prompt.trim()) fail(`${bLabel}: clarify prompt is empty`);
        if (!castIds.has(beat.clarify.speaker)) {
          fail(`${bLabel}: clarify speaker ${beat.clarify.speaker} is not in world cast`);
        }
        if (beat.clarify.options.length < 2) {
          fail(`${bLabel}: clarify needs at least 2 options`);
        }
        if (!beat.clarify.options.some((option) => option.correct)) {
          fail(`${bLabel}: clarify needs at least one option marked correct`);
        }
        for (const [optIdx, option] of beat.clarify.options.entries()) {
          if (!option.label.trim()) fail(`${bLabel}: clarify option[${optIdx}] label is empty`);
          if (!option.reply.trim()) fail(`${bLabel}: clarify option[${optIdx}] reply is empty`);
        }
      }
      validateStoryLines(bLabel, beat.lines, "lines", castIds, onStage);
      if (beat.after) {
        validateStoryLines(bLabel, beat.after, "after", castIds, onStage);
      }
      storyLineCount += beat.lines.length + (beat.after?.length ?? 0);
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
  if (storyWorlds.length > 0) {
    console.log(
      `Story scenes: ${storyWorlds.length} world${storyWorlds.length === 1 ? "" : "s"} · ${storyBeatCount} scenes · ${storyLineCount} lines (${storyWorlds
        .map((world) => `${world.id} → ${world.projectId}`)
        .join(", ")})`,
    );
  }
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
