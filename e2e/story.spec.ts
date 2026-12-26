import { expect, test, type Page } from "@playwright/test";
import { projects } from "../content";
import {
  collectPageErrors,
  expectAxeClean,
  expectMobileLayoutClean,
  setEditorSql,
} from "./validation-helpers";

const PROJECT_SLUG = "neighborhood-cafes-field-guide";

const project = projects.find((item) => item.id === "p2");
if (!project) throw new Error("Missing Neighborhood Cafés project");

function taskById(id: string) {
  const task = project?.tasks.find((item) => item.id === id);
  if (!task) throw new Error(`Missing project task ${id}`);
  return task;
}

async function solveProjectTask(page: Page, task: { solutionSql: string }) {
  await setEditorSql(page, task.solutionSql);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByText(/Ran in \d+ ms/).first()).toBeVisible();
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByText("Correct — well done!", { exact: true })).toBeVisible();
}

/**
 * Manga story pilot for Unit 2 — Neighborhood Cafés Field Guide:
 * bespoke illustrated panels, close-up cuts, on-image speech bubbles,
 * neural voice audio controls, clarifying questions, and live SQLite boards.
 */
test.describe.serial("Story pilot: Neighborhood Cafés (platform)", () => {
  test("overview intro scene: manga panel cuts, audio CTA, transcript, and hide/show", async ({
    page,
    request,
  }) => {
    const errors = collectPageErrors(page);
    const reset = await request.post("/api/progress/reset");
    expect(reset.ok()).toBeTruthy();

    await page.goto(`/projects/${PROJECT_SLUG}`);
    await expect(page.getByRole("heading", { name: project.title, level: 1 })).toBeVisible();

    const stage = page.getByTestId("story-stage");
    await expect(stage).toBeVisible();
    await expect(stage).toHaveAttribute("data-beat", "intro");
    await expect(
      stage.getByRole("heading", { level: 2, name: "The pocket field guide" }),
    ).toBeVisible();
    await expect(stage.getByText("Scene 1/7", { exact: true })).toBeVisible();
    await expect(
      stage.getByText("You · Owner-strategist, Harbor Café Circle", { exact: true }),
    ).toBeVisible();

    // Painted scene image + Listen CTA are visible immediately.
    const sceneImg = stage.getByTestId("story-scene-image");
    await expect(sceneImg).toBeVisible();
    await expect(sceneImg).toHaveAttribute("src", /scene-intro\.jpg$/);
    await expect(stage.getByTestId("story-listen-cta")).toBeVisible();

    const lineCount = stage.getByTestId("story-line-count");
    const speaker = stage.getByTestId("story-speaker");
    const line = stage.getByTestId("story-line");
    const back = stage.getByRole("button", { name: "Back", exact: true });
    const next = stage.getByRole("button", { name: "Next", exact: true });

    await expect(lineCount).toHaveText("Line 1 of 5");
    await expect(line).toHaveAttribute("data-speaker", "narrator");
    await expect(speaker).toHaveText("Narrator");
    await expect(back).toBeDisabled();
    await expect(next).toBeEnabled();

    // Line 2 cuts directly to Maren's close-up manga panel.
    await next.click();
    await expect(lineCount).toHaveText("Line 2 of 5");
    await expect(line).toHaveAttribute("data-speaker", "maren");
    await expect(speaker).toHaveText("Maren Ortiz");
    await expect(stage.getByTestId("story-scene-image")).toHaveAttribute(
      "src",
      /panel-intro-maren\.jpg$/,
    );

    // Line 4 cuts to Ivy's close-up laughing panel.
    await next.click();
    await next.click();
    await expect(lineCount).toHaveText("Line 4 of 5");
    await expect(speaker).toHaveText("Ivy Laurent");
    await expect(stage.getByTestId("story-scene-image")).toHaveAttribute(
      "src",
      /panel-intro-ivy\.jpg$/,
    );

    // Transcript drawer lets learners jump to any line.
    await stage.getByRole("button", { name: "Script", exact: true }).click();
    await expect(stage.getByTestId("story-transcript")).toBeVisible();
    await stage.getByTestId("story-transcript").getByRole("button").first().click();
    await expect(lineCount).toHaveText("Line 1 of 5");
    await expect(back).toBeDisabled();

    // Data cue pills stay visible and accurate.
    await expect(stage.getByTestId("story-cue").locator("code")).toHaveText([
      "cafes",
      "name",
      "neighborhood",
      "rating",
      "seats",
      "has_wifi",
      "signature_drink",
    ]);

    await expectAxeClean(page);

    // Hide story collapses to a slim bar; overview content stays usable.
    await stage.getByRole("button", { name: "Hide story", exact: true }).click();
    await expect(page.getByTestId("story-stage")).toHaveCount(0);
    const collapsed = page.getByTestId("story-stage-collapsed");
    await expect(collapsed).toBeVisible();
    await expect(collapsed).toContainText("Story hidden · Scene 1 of 7: The pocket field guide");
    await expect(page.getByRole("button", { name: "Start Task 1", exact: true })).toBeVisible();
    await expectAxeClean(page);

    await collapsed.getByRole("button", { name: "Show story", exact: true }).click();
    await expect(page.getByTestId("story-stage")).toHaveAttribute("data-beat", "intro");
    expect(errors).toEqual([]);
  });

  test("task scenes: clarify, live data board, cue highlight, solve stamp, and task switch", async ({
    page,
    request,
  }) => {
    const errors = collectPageErrors(page);
    const reset = await request.post("/api/progress/reset");
    expect(reset.ok()).toBeTruthy();

    await page.goto(`/projects/${PROJECT_SLUG}`);
    await page.getByRole("button", { name: /Top-rated Wi-Fi spots/ }).click();
    await expect(page).toHaveURL(/task=t1$/);

    const stage = page.getByTestId("story-stage");
    await expect(stage).toHaveAttribute("data-beat", "t1");
    await expect(stage.getByTestId("story-scene-image")).toHaveAttribute("src", /scene-t1\.jpg$/);
    await expect(stage.getByTestId("story-after")).toHaveCount(0);

    // Ask first clarifying question answers in character.
    await stage.getByTestId("story-clarify-toggle").click();
    const clarify = stage.getByTestId("story-clarify-panel");
    await expect(clarify).toBeVisible();
    await clarify.getByRole("button", { name: /Bluebird at 4\.8/ }).click();
    await expect(clarify).toContainText("Definitely NOT");
    await expect(stage.getByTestId("story-clarify-toggle")).toHaveText("Clarified");

    // Try the data live board flips OR (12 pass) → AND (7 pass).
    await stage.getByTestId("story-data-toggle").click();
    const board = stage.getByTestId("story-data-board");
    await expect(board).toBeVisible();
    await expect(board).toContainText("12 / 14 pass");
    await board.getByRole("button", { name: "Try AND (both true)" }).click();
    await expect(board).toContainText("7 / 14 pass");

    // Clicking a Data cue column pill opens Data (schema) explorer highlighted on rating.
    await stage.getByTestId("story-cue").getByRole("button", { name: "rating" }).click();
    await expect(page.getByRole("tab", { name: "Data", selected: true })).toBeVisible();
    await expect(page.locator('th[data-highlighted="true"]')).toContainText("rating");

    // Solving reveals the Verified stamp and after-beats.
    await solveProjectTask(page, taskById("t1"));
    await expect(stage).toHaveAttribute("data-solved", "true");
    await expect(stage.getByTestId("story-after")).toContainText("Seven spots made the cut");

    // Switching to task 2 resets cleanly to Dev & Maren's waterfront scene.
    await page.getByRole("button", { name: "Next task", exact: true }).first().click();
    await expect(page).toHaveURL(/task=t2$/);
    const t2Stage = page.getByTestId("story-stage");
    await expect(t2Stage).toHaveAttribute("data-beat", "t2");
    await expect(t2Stage.getByTestId("story-scene-image")).toHaveAttribute("src", /scene-t2\.jpg$/);
    await expect(t2Stage.getByTestId("story-after")).toHaveCount(0);

    await expectAxeClean(page);
    expect(errors).toEqual([]);
  });

  test("reduced motion disables manga camera and bubble animations", async ({ page, request }) => {
    const errors = collectPageErrors(page);
    await request.post("/api/progress/reset");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/projects/${PROJECT_SLUG}`);

    const stage = page.getByTestId("story-stage");
    await expect(stage).toBeVisible();
    const styles = await stage.evaluate((element) => {
      const cam = element.querySelector(".manga-cam");
      const bubble = element.querySelector(".manga-bubble-pop");
      return {
        camAnim: cam ? window.getComputedStyle(cam).animationName : null,
        camTransition: cam ? window.getComputedStyle(cam).transitionDuration : null,
        bubbleAnim: bubble ? window.getComputedStyle(bubble).animationName : null,
      };
    });
    expect(styles.camAnim).toBe("none");
    expect(styles.camTransition).toBe("0s");
    expect(styles.bubbleAnim).toBe("none");

    await expectAxeClean(page);
    expect(errors).toEqual([]);
  });
});

test.describe("Story pilot mobile layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("manga scenes stay within viewport with tappable controls and pass axe", async ({
    page,
    request,
  }) => {
    const errors = collectPageErrors(page);
    await request.post("/api/progress/reset");
    await page.goto(`/projects/${PROJECT_SLUG}?task=t1`);

    const stage = page.getByTestId("story-stage");
    await expect(stage).toHaveAttribute("data-beat", "t1");
    await expect(stage.getByTestId("story-scene-image")).toBeVisible();
    await expectMobileLayoutClean(page);
    await expectAxeClean(page);

    await stage.getByTestId("story-data-toggle").click();
    await expect(stage.getByTestId("story-data-board")).toBeVisible();
    await expectMobileLayoutClean(page);
    await expectAxeClean(page);

    expect(errors).toEqual([]);
    await request.post("/api/progress/reset");
  });
});
