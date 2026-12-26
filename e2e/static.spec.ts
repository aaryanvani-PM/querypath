import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import {
  getLessonBySlug,
  lessons,
  projects,
  quizzes,
} from "../content";
import type { Step } from "../lib/content/types";

/**
 * Static GitHub Pages mode: the site is exported to `out/` and served under
 * `/querypath/`, all SQL runs in the browser worker, and progress, quiz
 * attempts, notes, export, and reset use `localStorage` instead of `/api/*`.
 */
const BASE = "/querypath";
const STORAGE_KEY = "querypath:data:v1";

type StoredData = {
  version: number;
  steps: Array<{ itemType: string; itemId: string; stepId: string; completedAt: string }>;
  quizAttempts: Array<{
    quizId: string;
    score: number;
    total: number;
    percent: number;
    passed: boolean;
    answers: Record<string, number>;
    createdAt: string;
  }>;
  notes: Array<{ lessonId: string; body: string; updatedAt: string }>;
};

function readStored(page: Page): Promise<StoredData | null> {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as StoredData) : null;
  }, STORAGE_KEY);
}

async function setEditorSql(page: Page, sql: string) {
  const editor = page.locator(".cm-content").first();
  await expect(editor).toBeVisible();
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(sql);
}

async function expectStepHeading(page: Page, step: Step) {
  await expect(
    page.getByRole("heading", { name: step.title, level: 2, exact: true }),
  ).toBeVisible();
}

test.describe.serial("QueryPath static export (GitHub Pages mode)", () => {
  test("first lesson runs entirely in the browser and saves to localStorage", async ({ page }) => {
    const apiRequests: string[] = [];
    const consoleErrors: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.includes("/api/")) apiRequests.push(request.url());
    });
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    await page.goto(`${BASE}/`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Learn SQL by querying real data",
    );
    // Links are prefixed with the deployment base path.
    const unitCards = page.locator('main a[href^="/querypath/units/"]');
    await expect(unitCards).toHaveCount(9);
    await expect(
      page.locator("p", { hasText: "9 units, 27 lessons, 8 guided projects, and a capstone" }),
    ).toBeVisible();
    // The home page reflects static mode copy.
    await expect(page.getByText("saved in this browser on this device")).toBeVisible();

    await page.getByRole("link", { name: "Start the path" }).first().click();

    const firstLesson = getLessonBySlug("databases-tables-and-keys");
    if (!firstLesson) throw new Error("Missing first lesson");
    await expect(page).toHaveURL(new RegExp(`/querypath/lessons/${firstLesson.slug}$`));
    await expect(
      page.getByRole("heading", { name: firstLesson.title, level: 1 }),
    ).toBeVisible();

    const total = firstLesson.steps.length;
    for (let index = 0; index < total; index += 1) {
      const step = firstLesson.steps[index];
      const isLast = index === total - 1;
      await expectStepHeading(page, step);

      if (step.kind === "read") {
        await page.getByRole("button", { name: "Complete & continue", exact: true }).click();
        continue;
      }

      if (step.kind === "choice") {
        const wrongIndex = (step.correctIndex + 1) % step.options.length;
        await page.getByRole("radio").nth(wrongIndex).click();
        await page.getByRole("button", { name: "Submit answer", exact: true }).click();
        await expect(page.getByText("Not quite — give it another go.")).toBeVisible();
        await page.getByRole("radio").nth(step.correctIndex).click();
        await page.getByRole("button", { name: "Submit answer", exact: true }).click();
        await expect(page.getByText("Correct!", { exact: true })).toBeVisible();
        await page.getByRole("button", { name: isLast ? "Next lesson" : "Next step", exact: true }).last().click();
        continue;
      }

      // sql.js runs in the worker; starter SQL is rejected, the solution passes.
      await page.getByRole("button", { name: "Check", exact: true }).click();
      await expect(page.getByText("Not quite yet")).toBeVisible();
      await setEditorSql(page, step.solutionSql);
      await page.getByRole("button", { name: "Run", exact: true }).click();
      await expect(page.getByText(/Ran in \d+ ms/).first()).toBeVisible();
      await page.getByRole("button", { name: "Check", exact: true }).click();
      await expect(page.getByText("Correct — well done!", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: isLast ? "Next lesson" : "Next step", exact: true }).last().click();
    }

    const secondLesson = getLessonBySlug("creating-tables");
    if (!secondLesson) throw new Error("Missing second lesson");
    await expect(page).toHaveURL(new RegExp(`/querypath/lessons/${secondLesson.slug}$`));

    // Progress was written straight to browser storage — never to API routes.
    const stored = await readStored(page);
    expect(stored?.version).toBe(1);
    expect(stored?.steps.filter((step) => step.itemType === "lesson" && step.itemId === firstLesson.id)).toHaveLength(total);
    expect(apiRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);

    // Reloading the home page shows the stored progress.
    await page.goto(`${BASE}/`);
    await expect(page.getByText("1 of 42 milestones complete")).toBeVisible();
    await expect(page.getByRole("link", { name: "Continue learning" }).first()).toHaveAttribute(
      "href",
      "/querypath/lessons/creating-tables",
    );
  });

  test("quiz attempts are graded and reviewed in the browser", async ({ page }) => {
    const quiz = quizzes.find((item) => item.id === "q1");
    if (!quiz) throw new Error("Missing quiz");
    const total = quiz.questions.length;

    await page.goto(`${BASE}/quizzes/${quiz.slug}`);
    await expect(page.getByRole("heading", { name: quiz.title, level: 1 })).toBeVisible();
    await page.getByRole("button", { name: "Start quiz", exact: true }).click();

    for (let index = 0; index < total; index += 1) {
      const question = quiz.questions[index];
      const wrongIndex = (question.correctIndex + 1) % question.options.length;
      await page.getByRole("radio").nth(wrongIndex).click();
      if (index < total - 1) {
        await page.getByRole("button", { name: "Next question", exact: true }).click();
      }
    }
    await page.getByRole("button", { name: "Submit quiz", exact: true }).last().click();
    await expect(
      page.getByRole("heading", { name: "Close — review and retake." }),
    ).toBeVisible();
    await expect(page.getByText("Your answer", { exact: true })).toHaveCount(total);

    let stored = await readStored(page);
    expect(stored?.quizAttempts).toHaveLength(1);
    expect(stored?.quizAttempts[0]).toMatchObject({ quizId: quiz.id, score: 0, passed: false });

    await page.getByRole("button", { name: "Retake quiz", exact: true }).click();
    for (let index = 0; index < total; index += 1) {
      const question = quiz.questions[index];
      await page.getByRole("radio").nth(question.correctIndex).click();
      if (index < total - 1) {
        await page.getByRole("button", { name: "Next question", exact: true }).click();
      }
    }
    await page.getByRole("button", { name: "Submit quiz", exact: true }).last().click();
    await expect(
      page.getByRole("heading", { name: "Quiz passed — nicely done." }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Continue to Unit 2" }),
    ).toHaveAttribute("href", "/querypath/units/writing-basic-queries");

    stored = await readStored(page);
    expect(stored?.quizAttempts).toHaveLength(2);
    expect(stored?.quizAttempts[1]).toMatchObject({
      quizId: quiz.id,
      score: total,
      percent: 100,
      passed: true,
    });

    // The unit page shows the passed quiz after a reload.
    await page.goto(`${BASE}/units/getting-started-with-sql`);
    await expect(page.getByText("Passed", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /^Next unit: / })).toHaveAttribute(
      "href",
      "/querypath/units/writing-basic-queries",
    );
    await expect(page.getByRole("link", { name: "Review quiz" })).toBeVisible();
  });

  test("SQL playground loads worker and WASM assets from the base path", async ({ page }) => {
    const failed: string[] = [];
    page.on("response", (response) => {
      if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
    });

    await page.goto(`${BASE}/playground`);
    await expect(page.getByRole("heading", { name: "SQL Playground", level: 1 })).toBeVisible();

    const results = page.getByRole("region", { name: "Query results" });
    const schema = page.getByRole("region", { name: "Dataset schema" });

    await page.getByRole("button", { name: "Run query", exact: true }).click();
    await expect(results.getByRole("cell", { name: "books", exact: true })).toBeVisible();
    await expect(results.getByText(/3 rows · \d+ ms/)).toBeVisible();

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
    await expect(results.getByRole("cell", { name: "Salt & Circuit", exact: true })).toBeVisible();
    await expect(results.locator("tbody tr")).toHaveCount(3);

    await setEditorSql(page, "SELECT * FROM missing_table;");
    await page.getByRole("button", { name: "Run query", exact: true }).click();
    await expect(results.getByText("SQLite reported an error")).toBeVisible();

    await page.getByRole("button", { name: "Neighborhood Cafés", exact: true }).click();
    await page.getByRole("button", { name: "Run query", exact: true }).click();
    await expect(results.getByRole("cell", { name: "cafes", exact: true })).toBeVisible();
    await expect(schema.getByRole("button", { name: /cafes\s+14 rows/ })).toBeVisible();
    expect(failed).toEqual([]);
  });

  test("learning cockpit runs entirely in the browser with no API requests", async ({ page }) => {
    const apiRequests: string[] = [];
    const consoleErrors: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.includes("/api/")) apiRequests.push(request.url());
    });
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    const lesson = getLessonBySlug("filtering-with-where-and-null");
    if (!lesson) throw new Error("Missing filtering lesson");
    const sqlIndex = lesson.steps.findIndex((item) => item.kind === "sql");
    const step = lesson.steps[sqlIndex];
    if (!step || step.kind !== "sql") throw new Error("Missing SQL step");

    await page.goto(`${BASE}/lessons/${lesson.slug}`);
    await page.locator('nav[aria-label="Lesson steps"] button').nth(sqlIndex).click();
    await expectStepHeading(page, step);

    const lens = page.getByRole("region", { name: "Query Lens" });
    await expect(lens.getByTestId("stage-count-from")).toHaveText("14 rows");
    await setEditorSql(page, step.solutionSql);
    await expect(lens.getByTestId("stage-count-where")).toHaveText("5 rows");
    await lens.locator('[data-stage="where"]').click();
    await expect(page.locator(".cm-clause-highlight").first()).toBeVisible();

    await lens.getByRole("button", { name: "Run without WHERE" }).click();
    await expect(page.getByText(/Experiment preview · Run without WHERE · 14 rows/)).toBeVisible();
    await lens.getByRole("button", { name: "Use this query" }).click();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.locator(".cm-content").first()).toContainText("WHERE");

    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByText(/Ran in \d+ ms/).first()).toBeVisible();
    await page.getByRole("button", { name: "Chart", exact: true }).click();
    const bars = page.getByRole("figure", { name: "Result chart" }).locator('rect[role="img"]');
    await expect(bars.first()).toBeVisible();
    await bars.first().hover();
    await expect(page.getByTestId("chart-readout")).toContainText("rating");

    await page.getByRole("tab", { name: "Data" }).click();
    const explorer = page.getByRole("region", { name: "Data explorer" });
    await expect(explorer).toContainText("Showing 1–5 of 14 rows");
    await explorer.locator("table tbody td").first().click();
    await explorer.getByRole("button", { name: "Filter by this value" }).click();
    await expect(page.locator(".cm-content").first()).toContainText("WHERE");

    // Drafts are local to the browser and survive reloads.
    await setEditorSql(page, "SELECT 7 AS lucky;");
    await page.reload();
    await page.locator('nav[aria-label="Lesson steps"] button').nth(sqlIndex).click();
    await expect(page.locator(".cm-content").first()).toContainText("lucky");
    await expect(page.getByTestId("draft-indicator")).toBeVisible();

    // Live preview runs SELECT statements automatically in static mode.
    await page.getByRole("button", { name: "Live preview" }).click();
    await setEditorSql(page, "SELECT COUNT(*) AS total FROM cafes;");
    await expect(page.getByRole("cell", { name: "14", exact: true })).toBeVisible();

    expect(apiRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("lesson notes persist in the browser", async ({ page }) => {
    const firstLesson = lessons[0];
    await page.goto(`${BASE}/lessons/${firstLesson.slug}`);

    await page.getByRole("button", { name: /Lesson notes/ }).click();
    const textarea = page.locator(`#note-${firstLesson.id}`);
    await expect(textarea).toBeVisible();
    await expect(page.getByText("Stored in this browser.")).toBeVisible();
    await textarea.fill("WHERE filters rows before grouping.");
    await page.getByRole("button", { name: "Save note", exact: true }).click();
    await expect(page.getByText(/^Saved /).first()).toBeVisible();

    const stored = await readStored(page);
    expect(stored?.notes).toEqual([
      expect.objectContaining({
        lessonId: firstLesson.id,
        body: "WHERE filters rows before grouping.",
      }),
    ]);

    await page.reload();
    await page.getByRole("button", { name: /Lesson notes/ }).click();
    await expect(page.locator(`#note-${firstLesson.id}`)).toHaveValue(
      "WHERE filters rows before grouping.",
    );
  });

  test("certificate unlock, print, export, and reset work without a server", async ({ page }) => {
    test.setTimeout(120_000);

    await page.addInitScript(() => {
      const scope = window as unknown as { __printCalls?: number };
      scope.__printCalls = 0;
      window.print = () => {
        scope.__printCalls = (scope.__printCalls ?? 0) + 1;
      };
    });

    // Five milestones (from the earlier tests) are not enough for the certificate.
    await page.goto(`${BASE}/certificate`);
    await expect(
      page.getByRole("heading", { name: "Your certificate is waiting." }),
    ).toBeVisible();
    await expect(page.locator(".print-area")).toHaveCount(0);

    // Seed a fully completed browser record (all steps and perfect quiz attempts).
    const now = "2026-01-01T00:00:00.000Z";
    const fullData: StoredData = {
      version: 1,
      steps: [
        ...lessons.flatMap((lesson) =>
          lesson.steps.map((step) => ({
            itemType: "lesson",
            itemId: lesson.id,
            stepId: step.id,
            completedAt: now,
          })),
        ),
        ...projects.flatMap((project) =>
          project.tasks.map((task) => ({
            itemType: "project",
            itemId: project.id,
            stepId: task.id,
            completedAt: now,
          })),
        ),
      ],
      quizAttempts: quizzes.map((quiz) => ({
        quizId: quiz.id,
        score: quiz.questions.length,
        total: quiz.questions.length,
        percent: 100,
        passed: true,
        answers: Object.fromEntries(
          quiz.questions.map((question) => [question.id, question.correctIndex]),
        ),
        createdAt: now,
      })),
      notes: [],
    };
    await page.evaluate(
      ([key, data]) => window.localStorage.setItem(key, JSON.stringify(data)),
      [STORAGE_KEY, fullData] as const,
    );

    await page.reload();
    await expect(page.getByRole("heading", { name: "SQL for Analysts", level: 1 })).toBeVisible();
    await expect(page.getByText("Certificate of Completion", { exact: true })).toBeVisible();
    await expect(page.locator(".print-area")).toContainText("27 lessons, 9 projects, and 6 quizzes");

    const name = "Avery Quinn";
    await page.locator("#certificate-name").fill(name);
    await expect(page.locator(".print-area")).toContainText(name);

    await page.getByRole("button", { name: "Print / Save as PDF", exact: true }).click();
    expect(
      await page.evaluate(
        () => (window as unknown as { __printCalls?: number }).__printCalls ?? 0,
      ),
    ).toBe(1);

    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".print-area")).toBeVisible();
    await expect(page.getByRole("banner")).toBeHidden();
    await page.emulateMedia({ media: null });

    // Export is generated in the browser and downloaded as a JSON file.
    await page.goto(`${BASE}/`);
    await expect(page.getByText("42 of 42 milestones complete")).toBeVisible();
    const dataPanel = page.getByRole("region", { name: "Local progress data" });
    await expect(dataPanel).toBeVisible();
    const downloadPromise = page.waitForEvent("download");
    await dataPanel.getByRole("button", { name: "Export JSON", exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^querypath-progress-\d{4}-\d{2}-\d{2}\.json$/);
    const exportedPath = await download.path();
    if (!exportedPath) throw new Error("Download did not produce a file");
    const payload = JSON.parse(await readFile(exportedPath, "utf8")) as {
      exportedAt: string;
      app: string;
      version: number;
      progress: {
        lessons: Record<string, string[]>;
        projects: Record<string, string[]>;
        quizzes: Record<string, { passed: boolean; percent: number }>;
      };
      notes: unknown[];
    };
    expect(payload.app).toBe("QueryPath");
    expect(payload.version).toBe(1);
    expect(typeof payload.exportedAt).toBe("string");
    expect(Object.keys(payload.progress.lessons)).toHaveLength(27);
    expect(Object.keys(payload.progress.projects)).toHaveLength(9);
    expect(Object.keys(payload.progress.quizzes)).toHaveLength(6);
    expect(payload.progress.quizzes.q9).toMatchObject({ passed: true, percent: 100 });
    expect(Array.isArray(payload.notes)).toBe(true);

    // Reset asks for confirmation; cancelling keeps progress, confirming clears it.
    await dataPanel.getByRole("button", { name: "Reset progress", exact: true }).click();
    await expect(dataPanel.getByText("Clear all progress?")).toBeVisible();
    await dataPanel.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByText("42 of 42 milestones complete")).toBeVisible();

    await dataPanel.getByRole("button", { name: "Reset progress", exact: true }).click();
    await dataPanel.getByRole("button", { name: "Yes, reset", exact: true }).click();
    await expect(page.getByText("0 of 42 milestones complete")).toBeVisible();
    await expect(
      page.getByRole("progressbar", { name: "Overall course progress" }).first(),
    ).toHaveAttribute("aria-valuenow", "0");

    const afterReset = await readStored(page);
    expect(afterReset).toEqual({ version: 1, steps: [], quizAttempts: [], notes: [] });

    await page.goto(`${BASE}/certificate`);
    await expect(
      page.getByRole("heading", { name: "Your certificate is waiting." }),
    ).toBeVisible();
  });

  test("unknown routes render the exported 404 page", async ({ page }) => {
    const response = await page.goto(`${BASE}/units/not-a-real-unit`);
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "This page isn't in the database." }),
    ).toBeVisible();
  });
});

test.describe("static mobile and accessibility regressions", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("mobile navigation is named, playground fits, hints render, and empty results keep columns", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    await page.goto(`${BASE}/`);
    const banner = page.getByRole("banner");
    for (const name of ["Path", "Playground", "Certificate"]) {
      const link = banner.getByRole("link", { name, exact: true });
      await expect(link).toHaveCount(1);
      const box = await link.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }

    await page.goto(`${BASE}/playground`);
    await page.waitForTimeout(1200);
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(widths.scroll).toBeLessThanOrEqual(widths.inner);

    await setEditorSql(page, "SELECT title, price FROM books WHERE 1 = 0;");
    await page.getByRole("button", { name: "Run query", exact: true }).click();
    const results = page.getByRole("region", { name: "Query results" });
    await expect(results.getByRole("columnheader", { name: "title", exact: true })).toBeVisible();
    await expect(results.getByRole("columnheader", { name: "price", exact: true })).toBeVisible();
    await expect(results.getByText("The result set has 0 rows.")).toBeVisible();

    const lesson = getLessonBySlug("databases-tables-and-keys");
    if (!lesson) throw new Error("Missing lesson");
    const sqlIndex = lesson.steps.findIndex((item) => item.kind === "sql");
    await page.goto(`${BASE}/lessons/${lesson.slug}`);
    await page.locator('nav[aria-label="Lesson steps"] button').nth(sqlIndex).click();
    await page.getByRole("button", { name: "Hint", exact: true }).click();
    await expect(page.getByText("<code>", { exact: false })).toHaveCount(0);
    await expect(page.locator("ol code", { hasText: "*" }).first()).toBeVisible();

    expect(consoleErrors).toEqual([]);

    const notFound = await page.goto(`${BASE}/definitely-not-a-page`);
    expect(notFound?.status()).toBe(404);
    await expect(page).toHaveTitle(/Page not found/);
  });
});
