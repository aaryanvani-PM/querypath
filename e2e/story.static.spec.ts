import { expect, test } from "@playwright/test";
import { projects } from "../content";
import {
  collectPageErrors,
  expectAxeClean,
  expectMobileLayoutClean,
  readStoredJson,
  setEditorSql,
} from "./validation-helpers";

const BASE = "/querypath";
const STORAGE_KEY = "querypath:data:v1";
const PROJECT_SLUG = "neighborhood-cafes-field-guide";

const project = projects.find((item) => item.id === "p2");
if (!project) throw new Error("Missing Neighborhood Cafés project");

function taskById(id: string) {
  const task = project?.tasks.find((item) => item.id === id);
  if (!task) throw new Error(`Missing project task ${id}`);
  return task;
}

type StoredData = {
  version: number;
  steps: Array<{ itemType: string; itemId: string; stepId: string; completedAt: string }>;
  quizAttempts: unknown[];
  notes: unknown[];
};

/**
 * Story pilot in static GitHub Pages mode: scenes render under the
 * `/querypath/` base path, solve tasks with the in-browser SQL worker, and
 * store progress in `querypath:data:v1` with zero `/api/*` requests.
 */
test.describe.serial("Story pilot (static GitHub Pages export)", () => {
  test("scenes, task switching, auto-play, and post-solve reactions run with zero API calls", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    const apiRequests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.includes("/api/")) apiRequests.push(request.url());
    });

    await page.goto(`${BASE}/projects/${PROJECT_SLUG}`);
    await expect(page.getByRole("heading", { name: project.title, level: 1 })).toBeVisible();

    // Overview: intro scene with local SVG backdrop and cast.
    const stage = page.getByTestId("story-stage");
    await expect(stage).toHaveAttribute("data-beat", "intro");
    await expect(
      stage.getByRole("heading", { level: 2, name: "The pocket field guide" }),
    ).toBeVisible();
    await expect(stage.getByText("Story scene 1 of 7", { exact: true })).toBeVisible();
    await expect(
      stage.getByText("You · Owner-strategist, Harbor Café Circle", { exact: true }),
    ).toBeVisible();
    const backdrop = stage.getByTestId("story-backdrop");
    await expect(backdrop).toHaveAttribute("data-backdrop", "cafe-street");
    await expect(backdrop).toHaveAttribute("aria-label", /corner café with a striped golden awning/);
    await expect(stage.getByTestId("story-character-maren")).toBeVisible();
    await expect(stage.getByTestId("story-character-ivy")).toBeVisible();
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 1 of 5");
    await expect(stage.getByTestId("story-speaker")).toHaveText("Narrator");

    await stage.getByRole("button", { name: "Next", exact: true }).click();
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 2 of 5");
    await expect(stage.getByTestId("story-speaker")).toHaveText("Maren Ortiz");
    await expect(stage.getByTestId("story-character-maren")).toHaveAttribute(
      "data-speaking",
      "true",
    );
    await expect(stage.getByTestId("story-cue").locator("code")).toHaveText([
      "cafes",
      "name",
      "neighborhood",
      "rating",
      "seats",
      "has_wifi",
      "signature_drink",
    ]);

    // Hide/show keeps working without a server.
    await stage.getByRole("button", { name: "Hide story", exact: true }).click();
    const collapsed = page.getByTestId("story-stage-collapsed");
    await expect(collapsed).toContainText("Story hidden · Scene 1 of 7: The pocket field guide");
    await collapsed.getByRole("button", { name: "Show story", exact: true }).click();
    await expect(page.getByTestId("story-stage")).toHaveAttribute("data-beat", "intro");

    // Task 1: scene switches and resets to line 1; base path stays in the URL.
    await page.getByRole("button", { name: /Top-rated Wi-Fi spots/ }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/projects/${PROJECT_SLUG}\\?task=t1$`));
    await expect(
      page.getByRole("heading", { name: taskById("t1").title, level: 2, exact: true }),
    ).toBeVisible();
    const t1Stage = page.getByTestId("story-stage");
    await expect(t1Stage).toHaveAttribute("data-beat", "t1");
    await expect(
      t1Stage.getByRole("heading", { level: 2, name: "The remote-work shortlist" }),
    ).toBeVisible();
    await expect(t1Stage.getByText("Story scene 2 of 7", { exact: true })).toBeVisible();
    await expect(t1Stage.getByTestId("story-backdrop")).toHaveAttribute(
      "data-backdrop",
      "cafe-counter",
    );
    await expect(t1Stage.getByTestId("story-character-maren")).toBeVisible();
    await expect(t1Stage.getByTestId("story-character-ivy")).toBeVisible();
    await expect(t1Stage.getByTestId("story-line-count")).toHaveText("Line 1 of 4");
    await expect(t1Stage.getByTestId("story-after")).toHaveCount(0);

    // Auto-play advances in static mode too.
    await t1Stage.getByRole("button", { name: "Play", exact: true }).click();
    await expect(t1Stage.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await expect(t1Stage.getByTestId("story-line-count")).toHaveText("Line 2 of 4", {
      timeout: 12_000,
    });
    await expect(t1Stage.getByTestId("story-speaker")).toHaveText("Ivy Laurent");
    await t1Stage.getByRole("button", { name: "Pause", exact: true }).click();

    // Starter fails; the reference solution passes through the browser worker.
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("Not quite yet")).toBeVisible();
    await setEditorSql(page, taskById("t1").solutionSql);
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByText(/Ran in \d+ ms/).first()).toBeVisible();
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("Correct — well done!", { exact: true })).toBeVisible();

    // The reaction beat appears with the verified data count.
    const after = t1Stage.getByTestId("story-after");
    await expect(after).toBeVisible();
    await expect(after).toContainText("Seven spots made the cut");
    await expect(after).toContainText("Ivy Laurent:");

    // Progress uses the existing browser storage shape and nothing else.
    const stored = await readStoredJson<StoredData>(page, STORAGE_KEY);
    expect(stored?.version).toBe(1);
    expect(stored?.steps).toEqual([
      expect.objectContaining({ itemType: "project", itemId: "p2", stepId: "t1" }),
    ]);
    expect(stored?.quizAttempts).toEqual([]);
    expect(stored?.notes).toEqual([]);

    // Next task swaps in the waterfront scene with Dev and Maren.
    await page.getByRole("button", { name: "Next task", exact: true }).first().click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/projects/${PROJECT_SLUG}\\?task=t2$`));
    const t2Stage = page.getByTestId("story-stage");
    await expect(t2Stage).toHaveAttribute("data-beat", "t2");
    await expect(t2Stage.getByRole("heading", { level: 2, name: "New in town" })).toBeVisible();
    await expect(t2Stage.getByTestId("story-backdrop")).toHaveAttribute(
      "data-backdrop",
      "cafe-waterfront",
    );
    await expect(t2Stage.getByTestId("story-character-dev")).toBeVisible();
    await expect(t2Stage.getByTestId("story-character-maren")).toBeVisible();
    await expect(t2Stage.getByTestId("story-character-ivy")).toHaveCount(0);
    await expect(t2Stage.getByTestId("story-line-count")).toHaveText("Line 1 of 4");
    await t2Stage.getByRole("button", { name: "Next", exact: true }).click();
    await expect(t2Stage.getByTestId("story-speaker")).toHaveText("Dev Kapoor");
    await expect(t2Stage.getByTestId("story-character-dev")).toHaveAttribute(
      "data-speaking",
      "true",
    );

    // Reloading the deep link restores task 2's scene and keeps progress.
    await page.reload();
    await expect(page.getByRole("heading", { name: taskById("t2").title, level: 2 })).toBeVisible();
    await expect(page.getByTestId("story-stage")).toHaveAttribute("data-beat", "t2");
    await expect(page.getByText("1/5 tasks · 20%")).toBeVisible();

    await expectAxeClean(page);
    expect(apiRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test.describe("Story pilot mobile (static)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("scenes fit on a phone, keep tap targets large, and pass axe with zero API calls", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    const apiRequests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.includes("/api/")) apiRequests.push(request.url());
    });

    await page.goto(`${BASE}/projects/${PROJECT_SLUG}?task=t5`);
    const stage = page.getByTestId("story-stage");
    await expect(stage).toHaveAttribute("data-beat", "t5");
    await expect(
      page.getByRole("heading", { name: taskById("t5").title, level: 2, exact: true }),
    ).toBeVisible();
    await expect(stage.getByText("Story scene 6 of 7", { exact: true })).toBeVisible();
    await expect(stage.getByTestId("story-backdrop")).toHaveAttribute(
      "data-backdrop",
      "cafe-terrace",
    );
    await expect(stage.getByTestId("story-character-maren")).toBeVisible();
    await expect(stage.getByTestId("story-character-dev")).toBeVisible();
    await expect(stage.getByTestId("story-cue").locator("code")).toHaveText([
      "cafes",
      "name",
      "neighborhood",
      "seats",
      "price_tier",
      "rating",
      "has_wifi",
    ]);
    await expectMobileLayoutClean(page);
    await expectAxeClean(page);

    await stage.getByRole("button", { name: "Next", exact: true }).click();
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 2 of 5");
    await expect(stage.getByTestId("story-speaker")).toHaveText("Maren Ortiz");
    await expect(stage.getByTestId("story-character-maren")).toHaveAttribute(
      "data-speaking",
      "true",
    );
    await expectMobileLayoutClean(page);
    await expectAxeClean(page);

    // The fourth backdrop (street) is reachable through the rail on mobile.
    await page.getByRole("button", { name: /Price labels for Old Town and Midtown/ }).click();
    const t3Stage = page.getByTestId("story-stage");
    await expect(t3Stage).toHaveAttribute("data-beat", "t3");
    await expect(t3Stage.getByTestId("story-backdrop")).toHaveAttribute(
      "data-backdrop",
      "cafe-street",
    );
    await expect(t3Stage.getByTestId("story-character-ivy")).toBeVisible();
    await expect(t3Stage.getByTestId("story-character-maren")).toBeVisible();
    await expectMobileLayoutClean(page);
    await expectAxeClean(page);

    expect(apiRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
});
