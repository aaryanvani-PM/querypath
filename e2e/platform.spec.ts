import { expect, test, type Page } from "@playwright/test";
import {
  certificateRequirements,
  getLessonBySlug,
  getUnitForLesson,
  lessons,
  outline,
  projects,
  quizzes,
  units,
} from "../content";
import type { Step } from "../lib/content/types";

const STEP_API = "/api/progress/steps";

async function setEditorSql(page: Page, sql: string) {
  const editor = page.locator(".cm-content").first();
  await expect(editor).toBeVisible();
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(sql);
}

function waitForStepSaved(page: Page) {
  return page.waitForResponse(
    (response) => response.url().includes(STEP_API) && response.request().method() === "POST",
  );
}

async function expectStepHeading(page: Page, step: Step) {
  await expect(
    page.locator("article").getByRole("heading", { name: step.title, level: 2, exact: true }),
  ).toBeVisible();
}

async function solveSqlStepInWorkbench(page: Page, step: Extract<Step, { kind: "sql" }>) {
  await setEditorSql(page, step.solutionSql);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByText(/Ran in \d+ ms/).first()).toBeVisible();

  const saved = waitForStepSaved(page);
  await page.getByRole("button", { name: "Check", exact: true }).click();
  expect((await saved).ok()).toBeTruthy();
  await expect(page.getByText("Correct — well done!", { exact: true })).toBeVisible();
}

test.describe.serial("QueryPath platform", () => {
  test("home page → first lesson: reading, lesson check, and SQL exercise save progress", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Learn SQL by querying real data",
    );
    await expect(
      page.locator("p", { hasText: "9 units, 27 lessons, 8 guided projects, and a capstone" }),
    ).toBeVisible();

    const unitCards = page.locator('main a[href^="/units/"]');
    await expect(unitCards).toHaveCount(9);
    await expect(unitCards.first()).toContainText("Getting Started with SQL");
    await expect(page.locator("main a[href^='/units/']")).toHaveCount(9);

    await page.getByRole("link", { name: "Start the path" }).first().click();

    const firstLesson = getLessonBySlug("databases-tables-and-keys");
    if (!firstLesson) throw new Error("Missing first lesson");
    const firstUnit = getUnitForLesson(firstLesson);
    await expect(page).toHaveURL(new RegExp(`/lessons/${firstLesson.slug}$`));
    await expect(
      page.getByRole("heading", { name: firstLesson.title, level: 1 }),
    ).toBeVisible();

    const total = firstLesson.steps.length;
    for (let index = 0; index < total; index += 1) {
      const step = firstLesson.steps[index];
      const isLast = index === total - 1;
      await expectStepHeading(page, step);

      if (step.kind === "read") {
        const saved = waitForStepSaved(page);
        await page
          .getByRole("button", { name: "Complete & continue", exact: true })
          .click();
        expect((await saved).ok()).toBeTruthy();
        continue;
      }

      if (step.kind === "choice") {
        const option = page.getByRole("radio").nth(step.correctIndex);
        await option.click();
        await expect(option).toHaveAttribute("aria-checked", "true");

        // A wrong submission first proves the lesson check gives corrective feedback.
        const wrongIndex = (step.correctIndex + 1) % step.options.length;
        await page.getByRole("radio").nth(wrongIndex).click();
        await page.getByRole("button", { name: "Submit answer", exact: true }).click();
        await expect(page.getByText("Not quite — give it another go.")).toBeVisible();
        await expect(option).toHaveAttribute("aria-checked", "false");

        await option.click();
        const saved = waitForStepSaved(page);
        await page.getByRole("button", { name: "Submit answer", exact: true }).click();
        expect((await saved).ok()).toBeTruthy();
        await expect(page.getByText("Correct!", { exact: true })).toBeVisible();

        const nextLabel = isLast ? "Next lesson" : "Next step";
        await page.getByRole("button", { name: nextLabel, exact: true }).last().click();
        continue;
      }

      // The starter is graded and rejected before we write a working query.
      await page.getByRole("button", { name: "Check", exact: true }).click();
      await expect(page.getByText("Not quite yet")).toBeVisible();

      await solveSqlStepInWorkbench(page, step);

      const nextLabel = isLast ? "Next lesson" : "Next step";
      await page.getByRole("button", { name: nextLabel, exact: true }).last().click();
    }

    // The final step of lesson 1.1 moves on to lesson 1.2.
    const secondLesson = getLessonBySlug("creating-tables");
    if (!secondLesson) throw new Error("Missing second lesson");
    await expect(page).toHaveURL(new RegExp(`/lessons/${secondLesson.slug}$`));

    // Progress is persisted in the local database and exposed by the API.
    const snapshot = await (await request.get("/api/progress")).json();
    expect(snapshot.completedLessonIds).toContain(firstLesson.id);
    expect(snapshot.lessons[firstLesson.id]).toHaveLength(total);
    expect(snapshot.overall).toEqual({ completed: 1, total: 42, percent: 2 });
    expect(firstUnit?.slug).toBe("getting-started-with-sql");

    // The home page reflects the saved progress on reload.
    await page.goto("/");
    await expect(page.getByText("1 of 42 milestones complete")).toBeVisible();
    await expect(page.locator('main a[href^="/lessons/"]').first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Continue learning" }).first()).toHaveAttribute(
      "href",
      "/lessons/creating-tables",
    );
  });

  test("guided project: a SQL task is checked, saved, and the next task opens", async ({
    page,
    request,
  }) => {
    const project = projects.find((item) => item.id === "p1");
    if (!project) throw new Error("Missing guided project");
    const [firstTask, secondTask] = project.tasks;

    await page.goto(`/projects/${project.slug}`);
    await expect(page.getByRole("heading", { name: project.title, level: 1 })).toBeVisible();
    await expect(page.getByText("Project brief", { exact: true })).toBeVisible();

    // Open task 1 straight from the task rail.
    await page.getByRole("button", { name: new RegExp(firstTask.title.slice(0, 24)) }).click();
    await expect(page).toHaveURL(new RegExp(`task=${firstTask.id}$`));
    await expectStepHeading(page, firstTask);

    // The starter query fails grading before we solve it.
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("Not quite yet")).toBeVisible();

    await solveSqlStepInWorkbench(page, firstTask);
    const snapshot = await (await request.get("/api/progress")).json();
    expect(snapshot.projects[project.id]).toEqual([firstTask.id]);

    // Move on with the success banner's next action.
    await page.getByRole("button", { name: "Next task", exact: true }).first().click();
    await expect(page).toHaveURL(new RegExp(`task=${secondTask.id}$`));
    await expectStepHeading(page, secondTask);

    // Reloading keeps the saved task state in the rail.
    await page.reload();
    await expectStepHeading(page, secondTask);
    await expect(page.getByText("1/5 tasks · 20%")).toBeVisible();
  });

  test("quiz: a failed attempt is reviewed, then a retake passes and unlocks the next unit", async ({
    page,
    request,
  }) => {
    const quiz = quizzes.find((item) => item.id === "q1");
    if (!quiz) throw new Error("Missing quiz");
    const total = quiz.questions.length;
    const unit = units.find((item) => item.id === quiz.unitId);
    const nextUnit = unit ? outline.units[outline.units.findIndex((u) => u.id === unit.id) + 1] : null;

    await page.goto(`/quizzes/${quiz.slug}`);
    await expect(page.getByRole("heading", { name: quiz.title, level: 1 })).toBeVisible();
    await expect(page.getByText("multiple-choice questions")).toBeVisible();
    await page.getByRole("button", { name: "Start quiz", exact: true }).click();

    // First attempt: answer every question incorrectly on purpose.
    for (let index = 0; index < total; index += 1) {
      const question = quiz.questions[index];
      const wrongIndex = (question.correctIndex + 1) % question.options.length;
      await expect(
        page.getByText(`Question ${index + 1} of ${total}`, { exact: true }),
      ).toBeVisible();
      await page.getByRole("radio").nth(wrongIndex).click();

      if (index < total - 1) {
        await page.getByRole("button", { name: "Next question", exact: true }).click();
      }
    }
    await expect(page.getByText(`${total}/${total} answered`)).toBeVisible();

    const firstAttempt = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/quizzes/${quiz.slug}/attempts`) &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Submit quiz", exact: true }).last().click();
    const failedResponse = await firstAttempt;
    expect(failedResponse.ok()).toBeTruthy();
    const failedBody = await failedResponse.json();
    expect(failedBody.passed).toBe(false);
    expect(failedBody.score).toBe(0);
    expect(failedBody.review).toHaveLength(total);

    await expect(
      page.getByRole("heading", { name: "Close — review and retake." }),
    ).toBeVisible();
    await expect(page.getByText("Not passed yet").first()).toBeVisible();
    await expect(page.getByText("What each answer tests")).toBeVisible();
    // Review shows the correct answer alongside the selected wrong one.
    await expect(page.getByText("Your answer", { exact: true })).toHaveCount(total);
    await expect(page.locator("section article")).toHaveCount(total);

    // Retake: answer everything correctly.
    await page.getByRole("button", { name: "Retake quiz", exact: true }).click();
    for (let index = 0; index < total; index += 1) {
      const question = quiz.questions[index];
      await page.getByRole("radio").nth(question.correctIndex).click();
      if (index < total - 1) {
        await page.getByRole("button", { name: "Next question", exact: true }).click();
      }
    }

    const secondAttempt = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/quizzes/${quiz.slug}/attempts`) &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Submit quiz", exact: true }).last().click();
    const passedResponse = await secondAttempt;
    expect(passedResponse.ok()).toBeTruthy();
    const passedBody = await passedResponse.json();
    expect(passedBody.passed).toBe(true);
    expect(passedBody.score).toBe(total);
    expect(passedBody.percent).toBe(100);

    await expect(
      page.getByRole("heading", { name: "Quiz passed — nicely done." }),
    ).toBeVisible();
    await expect(page.getByText(new RegExp(`You scored ${total} of ${total}`))).toBeVisible();
    await expect(page.getByText("Incorrect", { exact: true })).toHaveCount(0);

    if (nextUnit) {
      await expect(
        page.getByRole("link", { name: `Continue to Unit ${nextUnit.number}` }),
      ).toHaveAttribute("href", `/units/${nextUnit.slug}`);
    }

    const snapshot = await (await request.get("/api/progress")).json();
    expect(snapshot.passedQuizIds).toContain(quiz.id);
    expect(snapshot.quizzes[quiz.id]).toMatchObject({
      bestScore: total,
      total,
      percent: 100,
      passed: true,
      attempts: 2,
    });

    // The unit page reflects the passed quiz and the completed first lesson.
    if (unit) {
      await page.goto(`/units/${unit.slug}`);
      await expect(page.getByRole("heading", { name: unit.title, level: 1 })).toBeVisible();
      await expect(page.getByText("Passed", { exact: true }).first()).toBeVisible();
    }
  });

  test("SQL playground: run queries, inspect schema, switch datasets, and handle errors", async ({
    page,
  }) => {
    await page.goto("/playground");
    await expect(page.getByRole("heading", { name: "SQL Playground", level: 1 })).toBeVisible();

    const results = page.getByRole("region", { name: "Query results" });
    const schema = page.getByRole("region", { name: "Dataset schema" });

    // Default dataset (bookstore) with the default catalog query.
    await page.getByRole("button", { name: "Run query", exact: true }).click();
    for (const table of ["authors", "books", "orders"]) {
      await expect(results.getByRole("cell", { name: table, exact: true })).toBeVisible();
    }
    await expect(results.getByText(/3 rows · \d+ ms/)).toBeVisible();

    // Schema browser loads tables and shows columns for the open table.
    await expect(schema.getByRole("button", { name: /authors\s+5 rows/ })).toBeVisible();
    await expect(schema.getByText("author_id", { exact: true })).toBeVisible();
    await schema.getByRole("button", { name: /books\s+10 rows/ }).click();
    await expect(schema.getByText("published_year", { exact: true })).toBeVisible();

    // Write a custom analytical query against the bookstore data.
    const query = [
      "SELECT b.title, SUM(o.quantity) AS copies_sold",
      "FROM books AS b",
      "JOIN orders AS o ON o.book_id = b.book_id",
      "GROUP BY b.book_id, b.title",
      "ORDER BY copies_sold DESC, b.title ASC",
      "LIMIT 3;",
    ].join("\n");
    await setEditorSql(page, query);
    await page.getByRole("button", { name: "Run query", exact: true }).click();
    await expect(results.getByRole("columnheader", { name: "title", exact: true })).toBeVisible();
    await expect(
      results.getByRole("columnheader", { name: "copies_sold", exact: true }),
    ).toBeVisible();
    await expect(results.getByText(/3 rows · \d+ ms/)).toBeVisible();
    await expect(results.getByRole("cell", { name: "Salt & Circuit", exact: true })).toBeVisible();
    await expect(results.getByRole("cell", { name: "Tiny Habitats", exact: true })).toBeVisible();
    await expect(
      results.getByRole("cell", { name: "A Garden of Signals", exact: true }),
    ).toBeVisible();
    await expect(results.locator("tbody tr")).toHaveCount(3);

    // SQL errors are reported cleanly instead of crashing the page.
    await setEditorSql(page, "SELECT * FROM missing_table;");
    await page.getByRole("button", { name: "Run query", exact: true }).click();
    await expect(results.getByText("SQLite reported an error")).toBeVisible();
    await expect(results.locator("pre")).toContainText("missing_table");

    // Switching datasets resets the editor and loads the new schema.
    await page.getByRole("button", { name: "Neighborhood Cafés", exact: true }).click();
    await expect(page.locator(".cm-content").first()).toContainText("sqlite_master");
    await page.getByRole("button", { name: "Run query", exact: true }).click();
    await expect(results.getByRole("cell", { name: "cafes", exact: true })).toBeVisible();
    await expect(schema.getByRole("button", { name: /cafes\s+14 rows/ })).toBeVisible();
    await expect(schema.getByText("signature_drink", { exact: true })).toBeVisible();

    // Reset restores the default catalog query.
    await setEditorSql(page, "SELECT 1;");
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(page.locator(".cm-content").first()).toContainText("sqlite_master");
  });

  test("learning cockpit: query lens, experiments, error coach, live preview, selection runs, and drafts", async ({
    page,
  }) => {
    const lesson = getLessonBySlug("filtering-with-where-and-null");
    if (!lesson) throw new Error("Missing filtering lesson");
    const sqlIndex = lesson.steps.findIndex((item) => item.kind === "sql");
    const step = lesson.steps[sqlIndex];
    if (!step || step.kind !== "sql") throw new Error("Missing SQL step");

    await page.goto(`/lessons/${lesson.slug}`);
    await page.locator('nav[aria-label="Lesson steps"] button').nth(sqlIndex).click();
    await expectStepHeading(page, step);

    const lens = page.getByRole("region", { name: "Query Lens" });
    await expect(lens).toBeVisible();
    await expect(lens.getByTestId("stage-count-from")).toHaveText("14 rows");

    // Query Lens reads the written query, counts each stage, and highlights clauses.
    await setEditorSql(page, step.solutionSql);
    await expect(page.getByTestId("query-summary")).toContainText("keeps rows where");
    await expect(lens.getByTestId("stage-count-from")).toHaveText("14 rows");
    await expect(lens.getByTestId("stage-count-where")).toHaveText("5 rows");
    await expect(lens.getByTestId("stage-count-select")).toHaveText("5 rows");
    await lens.locator('[data-stage="where"]').click();
    await expect(page.locator(".cm-clause-highlight").first()).toBeVisible();
    await expect(lens).toContainText("filters individual rows before grouping");

    // Experiments preview an alternative without touching the editor, and Undo restores it.
    await lens.getByRole("button", { name: "Run without WHERE" }).click();
    await expect(page.getByText(/Experiment preview · Run without WHERE · 14 rows/)).toBeVisible();
    await lens.getByRole("button", { name: "Use this query" }).click();
    await expect(page.locator(".cm-content").first()).not.toContainText("WHERE");
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.locator(".cm-content").first()).toContainText("WHERE");

    // The error coach explains common SQLite errors and offers a one-click fix.
    await setEditorSql(page, "SELECT nam FROM cafes;");
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByTestId("sql-error")).toBeVisible();
    await expect(page.getByTestId("error-coach-title")).toHaveText("No column named nam");
    await page.getByTestId("sql-error").getByRole("button", { name: "Use name" }).click();
    await expect(page.locator(".cm-content").first()).toContainText("SELECT name FROM cafes;");
    await expect(page.getByText(/Ran in \d+ ms/).first()).toBeVisible();

    // Live preview runs SELECTs as you type and keeps the last good result on errors.
    await page.getByRole("button", { name: "Live preview" }).click();
    await setEditorSql(page, "SELECT COUNT(*) AS total FROM cafes;");
    await expect(page.getByRole("cell", { name: "14", exact: true })).toBeVisible();
    await setEditorSql(page, "SELECT nope FROM cafes;");
    await expect(page.getByText(/Live preview paused/)).toBeVisible();
    await expect(page.getByRole("cell", { name: "14", exact: true })).toBeVisible();
    await setEditorSql(page, "SELECT COUNT(*) AS total FROM cafes WHERE rating >= 4.5;");
    await expect(page.getByText(/Live preview paused/)).toHaveCount(0);
    await page.getByRole("button", { name: "Live preview" }).click();

    // Highlighting part of the editor makes Run execute only that selection.
    await setEditorSql(page, "SELECT name\nFROM cafes;\nSELECT 1 AS answer;");
    const editor = page.locator(".cm-content").first();
    await editor.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Shift+Home");
    await expect(page.getByTestId("selection-pill")).toBeVisible();
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByRole("columnheader", { name: "answer", exact: true })).toBeVisible();
    await expect(page.getByRole("cell", { name: "1", exact: true })).toBeVisible();

    // Drafts survive a reload, and Reset clears both the query and the draft.
    await setEditorSql(page, "SELECT 42 AS draft_answer;");
    await page.reload();
    await page.locator('nav[aria-label="Lesson steps"] button').nth(sqlIndex).click();
    await expect(page.locator(".cm-content").first()).toContainText("draft_answer");
    await expect(page.getByTestId("draft-indicator")).toBeVisible();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(page.getByTestId("draft-indicator")).toHaveCount(0);
    await expect(page.locator(".cm-content").first()).not.toContainText("draft_answer");
  });

  test("learning cockpit: data explorer actions and custom SVG charts", async ({ page }) => {
    const lesson = getLessonBySlug("group-by");
    if (!lesson) throw new Error("Missing grouping lesson");
    const sqlIndex = lesson.steps.findIndex((item) => item.kind === "sql");
    const step = lesson.steps[sqlIndex];
    if (!step || step.kind !== "sql") throw new Error("Missing SQL step");

    await page.goto(`/lessons/${lesson.slug}`);
    await page.locator('nav[aria-label="Lesson steps"] button').nth(sqlIndex).click();
    await expectStepHeading(page, step);
    await setEditorSql(page, step.solutionSql);
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByText(/Ran in \d+ ms/).first()).toBeVisible();

    // Chart builder: bar chart by default, hover/focus tooltips, then scatter.
    await page.getByRole("button", { name: "Chart", exact: true }).click();
    const chart = page.getByRole("figure", { name: "Result chart" });
    await expect(chart).toBeVisible();
    await expect(chart.locator("svg")).toHaveAttribute("aria-label", /Bar chart of product_count by category/);
    const bars = chart.locator('rect[role="img"]');
    await expect(bars).toHaveCount(4);
    await bars.first().hover();
    await expect(page.getByTestId("chart-readout")).toContainText("product_count");
    await bars.first().focus();
    await expect(page.getByTestId("chart-readout")).toContainText("Accessories");
    await page
      .getByRole("group", { name: "Chart type" })
      .getByRole("button", { name: "Scatter", exact: true })
      .click();
    await expect(chart.locator("svg")).toHaveAttribute("aria-label", /Scatter plot/);
    await expect(chart.locator('circle[role="img"]')).toHaveCount(4);
    await page.getByRole("button", { name: "Table", exact: true }).click();

    // Data explorer: stats, paging, sorting, cell actions, column selection, distribution.
    await page.getByRole("tab", { name: "Data" }).click();
    await expect(page.getByRole("region", { name: "Data explorer" })).toContainText(
      "Showing 1–5 of 11 rows",
    );
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByRole("region", { name: "Data explorer" })).toContainText(
      "Showing 6–10 of 11 rows",
    );
    await page.getByRole("button", { name: /Sort by customer_id/ }).click();
    await expect(page.getByRole("region", { name: "Data explorer" })).toContainText(
      "sorted by customer_id ↑",
    );

    const explorer = page.getByRole("region", { name: "Data explorer" });
    await explorer.locator("table tbody td").first().click();
    await explorer.getByRole("button", { name: "Filter by this value" }).click();
    await expect(page.locator(".cm-content").first()).toContainText('WHERE "customer_id" = 1');
    await expect(page.getByRole("tab", { name: "Output" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("cell", { name: "1", exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.locator(".cm-content").first()).toContainText("SELECT category,");

    await page.getByRole("tab", { name: "Data" }).click();
    await page.getByRole("button", { name: "Chart distribution of city" }).click();
    const distribution = page.getByRole("figure", { name: "Result chart" });
    await expect(distribution).toBeVisible();
    await expect(distribution.locator("svg")).toHaveAttribute("aria-label", /Bar chart of count by value/);
    await page.getByRole("button", { name: "Undo", exact: true }).click();

    await page.getByRole("tab", { name: "Data" }).click();
    await page.getByRole("checkbox", { name: "Select first_name column" }).check();
    await page.getByRole("checkbox", { name: "Select city column" }).check();
    await page.getByRole("button", { name: /Query selected columns/ }).click();
    await expect(page.locator(".cm-content").first()).toContainText(
      'SELECT "first_name", "city"',
    );
    await expect(page.getByRole("columnheader", { name: "first_name", exact: true })).toBeVisible();
  });

  test("certificate: locked view, completion requirements, print layout, and progress export", async ({
    page,
    request,
  }) => {
    test.setTimeout(180_000);

    // Stub window.print so we can assert the print button without opening a dialog.
    await page.addInitScript(() => {
      const scope = window as unknown as { __printCalls?: number };
      scope.__printCalls = 0;
      window.print = () => {
        scope.__printCalls = (scope.__printCalls ?? 0) + 1;
      };
    });

    // 1. Before completion the certificate stays locked behind the requirements checklist.
    const before = await (await request.get("/api/progress")).json();
    const lessonsBefore = before.completedLessonIds.filter((id: string) =>
      certificateRequirements.lessonIds.includes(id),
    ).length;
    const projectsBefore = before.completedProjectIds.filter((id: string) =>
      certificateRequirements.projectIds.includes(id),
    ).length;
    const quizzesBefore = before.passedQuizIds.filter((id: string) =>
      certificateRequirements.quizIds.includes(id),
    ).length;
    const milestonesTotal =
      certificateRequirements.lessonIds.length +
      certificateRequirements.projectIds.length +
      certificateRequirements.quizIds.length;
    expect(milestonesTotal).toBe(42);

    await page.goto("/certificate");
    await expect(
      page.getByRole("heading", { name: "Your certificate is waiting." }),
    ).toBeVisible();
    await expect(page.locator(".print-area")).toHaveCount(0);
    await expect(page.getByText("Certificate of Completion", { exact: true })).toHaveCount(0);
    await expect(
      page.getByText(
        `${lessonsBefore + projectsBefore + quizzesBefore} of ${milestonesTotal} milestones complete`,
      ).first(),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Continue learning" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Requirements" })).toBeVisible();
    // Milestones by unit lists all nine units.
    const unitRows = page.locator('section[aria-label="Progress by unit"] li');
    await expect(unitRows).toHaveCount(9);

    // 2. Complete every lesson, project task, and quiz through the public API.
    for (const lesson of lessons) {
      for (const step of lesson.steps) {
        const response = await request.post(STEP_API, {
          data: { itemType: "lesson", itemId: lesson.id, stepId: step.id },
        });
        expect(response.ok(), `lesson ${lesson.id}/${step.id}`).toBeTruthy();
      }
    }
    for (const project of projects) {
      for (const task of project.tasks) {
        const response = await request.post(STEP_API, {
          data: { itemType: "project", itemId: project.id, stepId: task.id },
        });
        expect(response.ok(), `project ${project.id}/${task.id}`).toBeTruthy();
      }
    }
    for (const quiz of quizzes) {
      const answers: Record<string, number> = {};
      for (const question of quiz.questions) answers[question.id] = question.correctIndex;
      const response = await request.post(`/api/quizzes/${quiz.slug}/attempts`, {
        data: { answers },
      });
      expect(response.ok(), `quiz ${quiz.id}`).toBeTruthy();
      const body = await response.json();
      expect(body.passed, `quiz ${quiz.id} passed`).toBe(true);
      expect(body.score).toBe(quiz.questions.length);
    }

    const after = await (await request.get("/api/progress")).json();
    expect(after.overall).toEqual({ completed: 42, total: 42, percent: 100 });
    expect(after.completedLessonIds).toHaveLength(27);
    expect(after.completedProjectIds).toHaveLength(9);
    expect(after.passedQuizIds).toHaveLength(6);

    // 3. The certificate is now unlocked and printable.
    await page.goto("/certificate");
    await expect(page.getByRole("heading", { name: "SQL for Analysts", level: 1 })).toBeVisible();
    await expect(page.getByText("Certificate of Completion", { exact: true })).toBeVisible();
    await expect(page.locator(".print-area")).toBeVisible();
    await expect(page.getByText(`All ${milestonesTotal} milestones complete`)).toBeVisible();
    await expect(page.locator(".print-area")).toContainText("27 lessons, 9 projects, and 6 quizzes");

    const name = "Avery Quinn";
    await page.locator("#certificate-name").fill(name);
    await expect(page.locator(".print-area")).toContainText(name);

    // The name is remembered across reloads (localStorage).
    await page.reload();
    await expect(page.getByRole("heading", { name: "SQL for Analysts", level: 1 })).toBeVisible();
    await expect(page.locator(".print-area")).toContainText(name);
    await expect(page.locator("#certificate-name")).toHaveValue(name);

    // The print button invokes window.print.
    await page.getByRole("button", { name: "Print / Save as PDF", exact: true }).click();
    const printCalls = await page.evaluate(
      () => (window as unknown as { __printCalls?: number }).__printCalls ?? 0,
    );
    expect(printCalls).toBe(1);

    // Print media hides the site chrome/actions and keeps only the certificate.
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".print-area")).toBeVisible();
    await expect(page.getByRole("banner")).toBeHidden();
    await expect(page.locator("#certificate-name")).toBeHidden();
    await expect(page.getByRole("button", { name: "Print / Save as PDF" })).toBeHidden();
    await expect(page.getByRole("contentinfo")).toBeHidden();
    await page.emulateMedia({ media: null });
    await expect(page.getByRole("banner")).toBeVisible();

    // 4. Export downloads the full progress record as JSON.
    const exported = await request.get("/api/progress/export?download=1");
    expect(exported.ok()).toBeTruthy();
    expect(exported.headers()["content-disposition"]).toContain('attachment; filename="querypath-progress-');
    const payload = await exported.json();
    expect(payload.app).toBe("QueryPath");
    expect(payload.version).toBe(1);
    expect(Object.keys(payload.progress.lessons)).toHaveLength(27);
    expect(Object.keys(payload.progress.projects)).toHaveLength(9);
    expect(Object.keys(payload.progress.quizzes)).toHaveLength(6);
    expect(payload.progress.quizzes["q9"]).toMatchObject({ passed: true, percent: 100 });

    // An unknown certificate path still resolves to the 404 page.
    await page.goto("/units/not-a-real-unit");
    await expect(page.getByRole("heading", { name: "This page isn't in the database." })).toBeVisible();
  });

  test("home data controls: export, confirm, and reset all local progress", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    const dataPanel = page.getByRole("region", { name: "Local progress data" });
    await expect(dataPanel).toBeVisible();
    await expect(dataPanel.getByText("42 of 42 milestones complete")).toHaveCount(0);
    await expect(page.getByText(/milestones complete/).first()).toBeVisible();

    // Export link is a real download endpoint.
    const exportLink = dataPanel.getByRole("link", { name: "Export JSON", exact: true });
    await expect(exportLink).toHaveAttribute("href", "/api/progress/export?download=1");

    // Reset asks for confirmation and can be cancelled without losing anything.
    await dataPanel.getByRole("button", { name: "Reset progress", exact: true }).click();
    await expect(dataPanel.getByText("Clear all progress?")).toBeVisible();
    await dataPanel.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dataPanel.getByRole("button", { name: "Reset progress", exact: true })).toBeVisible();
    const untouched = await (await request.get("/api/progress")).json();
    expect(untouched.overall).toMatchObject({ completed: 42, total: 42 });

    // Confirming clears lessons, projects, quizzes, and notes server-side.
    await dataPanel.getByRole("button", { name: "Reset progress", exact: true }).click();
    const resetResponse = page.waitForResponse(
      (response) =>
        response.url().includes("/api/progress/reset") && response.request().method() === "POST",
    );
    await dataPanel.getByRole("button", { name: "Yes, reset", exact: true }).click();
    expect((await resetResponse).ok()).toBeTruthy();

    await expect(dataPanel.getByRole("button", { name: "Reset progress", exact: true })).toBeVisible();
    await expect(page.getByText("0 of 42 milestones complete")).toBeVisible();
    await expect(
      page.getByRole("progressbar", { name: "Overall course progress" }).first(),
    ).toHaveAttribute("aria-valuenow", "0");
    const cleared = await (await request.get("/api/progress")).json();
    expect(cleared.overall).toEqual({ completed: 0, total: 42, percent: 0 });
    expect(cleared.completedLessonIds).toEqual([]);
    expect(cleared.completedProjectIds).toEqual([]);
    expect(cleared.passedQuizIds).toEqual([]);

    // The certificate locks again once progress is cleared.
    await page.goto("/certificate");
    await expect(
      page.getByRole("heading", { name: "Your certificate is waiting." }),
    ).toBeVisible();
    await expect(page.locator(".print-area")).toHaveCount(0);
  });
});

test.describe("UAT mobile and accessibility regressions", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("mobile layout, accessible names, hints, zero-row results, and keyboard patterns", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    // Header and footer links are named and comfortably tappable on a phone.
    await page.goto("/");
    const banner = page.getByRole("banner");
    for (const name of ["QueryPath home", "Path", "Playground", "Certificate"]) {
      const link = banner.getByRole("link", { name, exact: true });
      await expect(link).toHaveCount(1);
      const box = await link.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    }
    const footerLink = page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Playground", exact: true });
    const footerBox = await footerLink.boundingBox();
    expect(footerBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    // Reset confirmation is an alertdialog: focuses confirm, cancels on Escape, restores focus.
    const resetTrigger = page.getByRole("button", { name: "Reset progress", exact: true });
    await resetTrigger.click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await expect(page.getByRole("button", { name: "Yes, reset", exact: true })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(resetTrigger).toBeFocused();

    // Playground no longer overflows horizontally at 390px.
    await page.goto("/playground");
    await page.waitForTimeout(1200);
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(widths.scroll).toBeLessThanOrEqual(widths.inner);

    // Zero-row SELECT statements keep their columns and render an empty result grid.
    await setEditorSql(page, "SELECT title, price FROM books WHERE 1 = 0;");
    await page.getByRole("button", { name: "Run query", exact: true }).click();
    const results = page.getByRole("region", { name: "Query results" });
    await expect(results.getByRole("columnheader", { name: "title", exact: true })).toBeVisible();
    await expect(results.getByRole("columnheader", { name: "price", exact: true })).toBeVisible();
    await expect(results.getByText("The result set has 0 rows.")).toBeVisible();
    await expect(results.getByText(/0 rows · \d+ ms/)).toBeVisible();
    await expect(page.locator(".cm-content").first()).toHaveAccessibleName(/SQL editor/i);

    // Lesson SQL step: hints render inline code, solution can be applied, tabs and radios use arrows.
    const lesson = getLessonBySlug("databases-tables-and-keys");
    if (!lesson) throw new Error("Missing lesson");
    const sqlIndex = lesson.steps.findIndex((item) => item.kind === "sql");
    await page.goto(`/lessons/${lesson.slug}`);
    await page.locator('nav[aria-label="Lesson steps"] button').nth(sqlIndex).click();
    await page.getByRole("button", { name: "Hint", exact: true }).click();
    await expect(page.getByText("The starter uses", { exact: false })).toBeVisible();
    await expect(page.getByText("<code>", { exact: false })).toHaveCount(0);
    await expect(page.locator("ol code", { hasText: "*" }).first()).toBeVisible();

    const panelTabs = page.getByRole("tablist", { name: "Workbench panel" }).getByRole("tab");
    await panelTabs.first().focus();
    await page.keyboard.press("ArrowRight");
    const dataTab = page.getByRole("tab", { name: "Data", exact: true });
    await expect(dataTab).toBeFocused();
    await expect(dataTab).toHaveAttribute("aria-selected", "true");
    await expect(dataTab).toHaveAttribute("aria-controls", "workbench-panel");
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("tab", { name: "Output", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await page.getByRole("button", { name: /Solution/ }).first().click();
    await page.getByRole("button", { name: "Use solution", exact: true }).click();
    await expect(page.locator(".cm-content").first()).toContainText("SELECT title, genre, price");
    await expect(page.getByText(/Ran in \d+ ms/).first()).toBeVisible();

    const choiceIndex = lesson.steps.findIndex((item) => item.kind === "choice");
    await page.locator('nav[aria-label="Lesson steps"] button').nth(choiceIndex).click();
    const radios = page.getByRole("radiogroup", { name: "Answer options" }).getByRole("radio");
    await radios.first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(radios.nth(1)).toBeFocused();
    await expect(radios.nth(1)).toHaveAttribute("aria-checked", "true");
    await expect(radios.first()).toHaveAttribute("tabindex", "-1");

    expect(consoleErrors).toEqual([]);

    // Unknown routes return 404 with their own document title.
    const notFound = await page.goto("/definitely-not-a-page");
    expect(notFound?.status()).toBe(404);
    await expect(page).toHaveTitle(/Page not found/);
  });
});
