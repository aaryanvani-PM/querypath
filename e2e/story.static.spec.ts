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
};

test.describe.serial("Story pilot (static GitHub Pages export)", () => {
  test("manga panels, audio assets, live data board, and grading run with zero API calls", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    const apiRequests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.includes("/api/")) apiRequests.push(request.url());
    });

    await page.goto(`${BASE}/projects/${PROJECT_SLUG}`);
    const stage = page.getByTestId("story-stage");
    await expect(stage).toHaveAttribute("data-beat", "intro");
    await expect(stage.getByTestId("story-scene-image")).toHaveAttribute(
      "src",
      new RegExp(`${BASE}/stories/harbor-cafes/scene-intro\\.jpg$`),
    );

    // Jump to task 1 under /querypath.
    await page.getByRole("button", { name: /Top-rated Wi-Fi spots/ }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/projects/${PROJECT_SLUG}\\?task=t1$`));
    await expect(stage.getByTestId("story-scene-image")).toHaveAttribute(
      "src",
      new RegExp(`${BASE}/stories/harbor-cafes/scene-t1\\.jpg$`),
    );

    // Live OR/AND board runs purely in the browser worker.
    await stage.getByTestId("story-data-toggle").click();
    const board = stage.getByTestId("story-data-board");
    await expect(board).toContainText("12 / 14 pass");
    await board.getByRole("button", { name: "Try AND (both true)" }).click();
    await expect(board).toContainText("7 / 14 pass");

    // Solve task 1 via browser SQL worker.
    await setEditorSql(page, taskById("t1").solutionSql);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("Correct — well done!", { exact: true })).toBeVisible();
    await expect(stage).toHaveAttribute("data-solved", "true");
    await expect(stage.getByTestId("story-after")).toContainText("Seven spots made the cut");

    const stored = await readStoredJson<StoredData>(page, STORAGE_KEY);
    expect(stored?.steps).toEqual([
      expect.objectContaining({ itemType: "project", itemId: "p2", stepId: "t1" }),
    ]);

    await expectAxeClean(page);
    expect(apiRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test.describe("Story pilot mobile (static)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("t5 manga panel fits on mobile and passes axe with zero API calls", async ({ page }) => {
    const errors = collectPageErrors(page);
    const apiRequests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.includes("/api/")) apiRequests.push(request.url());
    });

    await page.goto(`${BASE}/projects/${PROJECT_SLUG}?task=t5`);
    const stage = page.getByTestId("story-stage");
    await expect(stage).toHaveAttribute("data-beat", "t5");
    await expect(stage.getByTestId("story-scene-image")).toBeVisible();
    await expectMobileLayoutClean(page);
    await expectAxeClean(page);

    expect(apiRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
});
