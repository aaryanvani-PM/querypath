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
 * Story pilot for Unit 2 — Neighborhood Cafés Field Guide: illustrated scenes
 * with an animated SVG cast, dialogue, data cues, and post-solve reactions,
 * rendered inline above the project brief and workbench.
 */
test.describe.serial("Story pilot: Neighborhood Cafés (platform)", () => {
  test("overview intro scene: illustrated backdrop, cast, dialogue, data cue, and hide/show", async ({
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
    await expect(stage.getByText("Story scene 1 of 7", { exact: true })).toBeVisible();
    await expect(
      stage.getByText("You · Owner-strategist, Harbor Café Circle", { exact: true }),
    ).toBeVisible();
    await expect(stage).toContainText("You run strategy for a circle of independent café owners.");

    // The illustrated backdrop is an accessible image, not decorative noise.
    const backdrop = stage.getByTestId("story-backdrop");
    await expect(backdrop).toHaveAttribute("data-backdrop", "cafe-street");
    await expect(backdrop).toHaveAttribute("role", "img");
    await expect(backdrop).toHaveAttribute(
      "aria-label",
      /corner café with a striped golden awning/,
    );

    // Cast on stage: Maren and Ivy; the narrator opens, so nobody is speaking yet.
    const maren = stage.getByTestId("story-character-maren");
    const ivy = stage.getByTestId("story-character-ivy");
    await expect(maren).toBeVisible();
    await expect(ivy).toBeVisible();
    await expect(maren).toHaveAttribute("aria-hidden", "true");
    await expect(maren).toHaveAttribute("data-speaking", "false");
    await expect(ivy).toHaveAttribute("data-speaking", "false");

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

    const cue = stage.getByTestId("story-cue");
    await expect(cue).toContainText("Data cue");
    await expect(cue.locator("code")).toHaveText([
      "cafes",
      "name",
      "neighborhood",
      "rating",
      "seats",
      "has_wifi",
      "signature_drink",
    ]);

    // Next highlights the speaking character and swaps their expression.
    await next.click();
    await expect(lineCount).toHaveText("Line 2 of 5");
    await expect(line).toHaveAttribute("data-speaker", "maren");
    await expect(speaker).toHaveText("Maren Ortiz");
    await expect(stage.getByText("Narrator", { exact: true })).toHaveCount(0);
    await expect(maren).toHaveAttribute("data-speaking", "true");
    await expect(maren).toHaveAttribute("data-mood", "happy");
    await expect(ivy).toHaveAttribute("data-speaking", "false");
    await expect(back).toBeEnabled();
    await expect(stage.getByTestId("story-backdrop")).toHaveAttribute("data-backdrop", "cafe-street");

    // The learner's own line uses the role nameplate and dims both characters.
    await next.click();
    await expect(lineCount).toHaveText("Line 3 of 5");
    await expect(line).toHaveAttribute("data-speaker", "you");
    await expect(speaker).toHaveText("You");
    await expect(stage.getByText("Owner-strategist, Harbor Café Circle", {
      exact: true,
    })).toBeVisible();
    await expect(maren).toHaveAttribute("data-speaking", "false");
    await expect(ivy).toHaveAttribute("data-speaking", "false");

    // Back re-highlights Maren; the scene does not loop past its first line.
    await back.click();
    await expect(lineCount).toHaveText("Line 2 of 5");
    await expect(maren).toHaveAttribute("data-speaking", "true");
    await back.click();
    await expect(lineCount).toHaveText("Line 1 of 5");
    await expect(back).toBeDisabled();
    await expect(maren).toHaveAttribute("data-speaking", "false");

    await expectAxeClean(page);

    // Hide story collapses it to a slim bar; overview content stays usable.
    await stage.getByRole("button", { name: "Hide story", exact: true }).click();
    await expect(page.getByTestId("story-stage")).toHaveCount(0);
    const collapsed = page.getByTestId("story-stage-collapsed");
    await expect(collapsed).toBeVisible();
    await expect(collapsed).toContainText(
      "Story hidden · Scene 1 of 7: The pocket field guide",
    );
    await expect(page.getByRole("button", { name: "Start Task 1", exact: true })).toBeVisible();
    await expectAxeClean(page);

    // Show story brings the same scene back as a fresh view.
    await collapsed.getByRole("button", { name: "Show story", exact: true }).click();
    const restored = page.getByTestId("story-stage");
    await expect(restored).toBeVisible();
    await expect(restored).toHaveAttribute("data-beat", "intro");
    await expect(restored.getByTestId("story-line-count")).toHaveText("Line 1 of 5");
    await expect(page.getByTestId("story-stage-collapsed")).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test("task scenes: auto-play, reset per task, solving reveals after-beats, and hidden state persists", async ({
    page,
    request,
  }) => {
    const errors = collectPageErrors(page);
    const reset = await request.post("/api/progress/reset");
    expect(reset.ok()).toBeTruthy();

    await page.goto(`/projects/${PROJECT_SLUG}`);
    // Open task 1 straight from the task rail.
    await page.getByRole("button", { name: /Top-rated Wi-Fi spots/ }).click();
    await expect(page).toHaveURL(/task=t1$/);
    await expect(
      page.getByRole("heading", { name: taskById("t1").title, level: 2, exact: true }),
    ).toBeVisible();

    const stage = page.getByTestId("story-stage");
    await expect(stage).toHaveAttribute("data-beat", "t1");
    await expect(
      stage.getByRole("heading", { level: 2, name: "The remote-work shortlist" }),
    ).toBeVisible();
    await expect(stage.getByText("Story scene 2 of 7", { exact: true })).toBeVisible();
    await expect(stage.getByTestId("story-backdrop")).toHaveAttribute(
      "data-backdrop",
      "cafe-counter",
    );
    await expect(stage.getByTestId("story-character-maren")).toBeVisible();
    await expect(stage.getByTestId("story-character-ivy")).toBeVisible();
    await expect(stage.getByTestId("story-character-dev")).toHaveCount(0);
    await expect(stage.getByTestId("story-character-theo")).toHaveCount(0);
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 1 of 4");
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
      "has_wifi",
    ]);
    await expect(stage.getByTestId("story-after")).toHaveCount(0);
    await expect(stage.getByRole("button", { name: "Back", exact: true })).toBeDisabled();

    // Auto-play advances after the reading delay, shows Pause, and stops on Pause.
    await stage.getByRole("button", { name: "Play", exact: true }).click();
    await expect(stage.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 2 of 4", {
      timeout: 12_000,
    });
    await expect(stage.getByTestId("story-speaker")).toHaveText("Ivy Laurent");
    await expect(stage.getByTestId("story-character-ivy")).toHaveAttribute(
      "data-speaking",
      "true",
    );
    await expect(stage.getByTestId("story-character-maren")).toHaveAttribute(
      "data-speaking",
      "false",
    );
    await stage.getByRole("button", { name: "Pause", exact: true }).click();
    await expect(stage.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await page.waitForTimeout(700);
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 2 of 4");

    // Manual Next/Back step through the scene; the final line stops at End of scene.
    await stage.getByRole("button", { name: "Next", exact: true }).click();
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 3 of 4");
    await expect(stage.getByTestId("story-speaker")).toHaveText("Maren Ortiz");
    await stage.getByRole("button", { name: "Next", exact: true }).click();
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 4 of 4");
    await expect(stage.getByTestId("story-line")).toHaveAttribute("data-speaker", "you");
    await expect(stage.getByTestId("story-speaker")).toHaveText("You");
    await expect(stage.getByTestId("story-character-maren")).toHaveAttribute(
      "data-speaking",
      "false",
    );
    const end = stage.getByRole("button", { name: "End of scene", exact: true });
    await expect(end).toBeDisabled();
    await expect(stage.getByRole("button", { name: "Next", exact: true })).toHaveCount(0);

    // Play from the last line restarts the scene instead of sticking at the end.
    await stage.getByRole("button", { name: "Play", exact: true }).click();
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 1 of 4");
    await stage.getByRole("button", { name: "Pause", exact: true }).click();

    // Clicking a Data cue column pill opens the Schema explorer with that column highlighted.
    await stage.getByTestId("story-cue").getByRole("button", { name: "rating" }).click();
    await expect(page.getByRole("tab", { name: "Schema", selected: true })).toBeVisible();
    await expect(page.locator('th[data-highlighted="true"]')).toContainText("rating");

    // Grading the task reveals the characters' "after" reactions in place and switches mood to happy.
    await solveProjectTask(page, taskById("t1"));
    const after = stage.getByTestId("story-after");
    await expect(after).toBeVisible();
    await expect(after).toContainText("After your query");
    await expect(after).toContainText("Maren Ortiz:");
    await expect(after).toContainText("Seven spots made the cut");
    await expect(after).toContainText("Ivy Laurent:");
    await expect(stage).toHaveAttribute("data-beat", "t1");
    await expect(stage).toHaveAttribute("data-solved", "true");
    await expect(stage.getByTestId("story-character-maren")).toHaveAttribute("data-mood", "happy");
    await expect(stage.getByTestId("story-character-ivy")).toHaveAttribute("data-mood", "happy");

    // Hidden state survives switching tasks from the success banner.
    await stage.getByRole("button", { name: "Hide story", exact: true }).click();
    const collapsed = page.getByTestId("story-stage-collapsed");
    await expect(collapsed).toContainText("Scene 2 of 7: The remote-work shortlist");

    await page.getByRole("button", { name: "Next task", exact: true }).first().click();
    await expect(page).toHaveURL(/task=t2$/);
    await expect(
      page.getByRole("heading", { name: taskById("t2").title, level: 2, exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("story-stage")).toHaveCount(0);
    await expect(collapsed).toContainText("Story hidden · Scene 3 of 7: New in town");

    // Showing the story again lands on task 2's scene at line 1: Dev, Maren, waterfront.
    await collapsed.getByRole("button", { name: "Show story", exact: true }).click();
    const t2Stage = page.getByTestId("story-stage");
    await expect(t2Stage).toHaveAttribute("data-beat", "t2");
    await expect(
      t2Stage.getByRole("heading", { level: 2, name: "New in town" }),
    ).toBeVisible();
    await expect(t2Stage.getByText("Story scene 3 of 7", { exact: true })).toBeVisible();
    await expect(t2Stage.getByTestId("story-backdrop")).toHaveAttribute(
      "data-backdrop",
      "cafe-waterfront",
    );
    await expect(t2Stage.getByTestId("story-line-count")).toHaveText("Line 1 of 4");
    await expect(t2Stage.getByTestId("story-line")).toHaveAttribute("data-speaker", "narrator");
    await expect(t2Stage.getByTestId("story-character-dev")).toBeVisible();
    await expect(t2Stage.getByTestId("story-character-maren")).toBeVisible();
    await expect(t2Stage.getByTestId("story-character-ivy")).toHaveCount(0);
    await expect(t2Stage.getByTestId("story-character-theo")).toHaveCount(0);
    await expect(t2Stage.getByTestId("story-character-dev")).toHaveAttribute(
      "data-speaking",
      "false",
    );
    await expect(t2Stage.getByTestId("story-after")).toHaveCount(0);
    await expect(t2Stage.getByTestId("story-cue").locator("code")).toHaveText([
      "cafes",
      "name",
      "neighborhood",
      "opened_year",
    ]);

    await t2Stage.getByRole("button", { name: "Next", exact: true }).click();
    await expect(t2Stage.getByTestId("story-line-count")).toHaveText("Line 2 of 4");
    await expect(t2Stage.getByTestId("story-speaker")).toHaveText("Dev Kapoor");
    await expect(t2Stage.getByTestId("story-character-dev")).toHaveAttribute(
      "data-speaking",
      "true",
    );
    await expect(t2Stage.getByTestId("story-character-maren")).toHaveAttribute(
      "data-speaking",
      "false",
    );

    // The earlier task's completion is still recorded server-side.
    const snapshot = await (await request.get("/api/progress")).json();
    expect(snapshot.projects[project.id]).toEqual(["t1"]);

    await expectAxeClean(page);
    expect(errors).toEqual([]);
  });

  test("reduced motion turns off story animations", async ({ page, request }) => {
    test.setTimeout(150_000);
    const errors = collectPageErrors(page);
    await request.post("/api/progress/reset");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/projects/${PROJECT_SLUG}`);

    const stage = page.getByTestId("story-stage");
    await expect(stage).toBeVisible();
    const animations = await stage.evaluate((element) => {
      const figure = element.querySelector(".story-figure");
      const character = element.querySelector(".story-character");
      const line = element.querySelector(".story-line-enter");
      const animationName = (node: Element | null) =>
        node ? window.getComputedStyle(node).animationName : null;
      const transitionDuration = (node: Element | null) =>
        node ? window.getComputedStyle(node).transitionDuration : null;
      return {
        figure: animationName(figure),
        character: animationName(character),
        line: animationName(line),
        characterTransition: transitionDuration(character),
        figureTransition: transitionDuration(figure),
      };
    });
    expect(animations.figure).toBe("none");
    expect(animations.character).toBe("none");
    expect(animations.line).toBe("none");
    expect(animations.characterTransition).toBe("0s");
    expect(animations.figureTransition).toBe("0s");

    // Even with reduced motion, dialogue stays readable and controllable.
    await stage.getByRole("button", { name: "Next", exact: true }).click();
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 2 of 5");
    await expect(stage.getByTestId("story-speaker")).toHaveText("Maren Ortiz");
    await expectAxeClean(page);
    expect(errors).toEqual([]);

    // Restore a clean progress record for any later spec files.
    const reset = await request.post("/api/progress/reset");
    expect(reset.ok()).toBeTruthy();
  });
});

test.describe("Story pilot mobile layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("story scenes stay within the viewport with tappable controls and are axe-clean", async ({
    page,
    request,
  }) => {
    const errors = collectPageErrors(page);
    await request.post("/api/progress/reset");
    await page.goto(`/projects/${PROJECT_SLUG}`);

    const stage = page.getByTestId("story-stage");
    await expect(stage).toHaveAttribute("data-beat", "intro");
    await expect(stage.getByTestId("story-backdrop")).toBeVisible();
    await expect(stage.getByTestId("story-character-maren")).toBeVisible();
    await expect(stage.getByTestId("story-character-ivy")).toBeVisible();
    await expectMobileLayoutClean(page);
    await expectAxeClean(page);

    // Advance a line and hide/show on a phone.
    await stage.getByRole("button", { name: "Next", exact: true }).click();
    await expect(stage.getByTestId("story-line-count")).toHaveText("Line 2 of 5");
    await expect(stage.getByTestId("story-character-maren")).toHaveAttribute(
      "data-speaking",
      "true",
    );
    await expectMobileLayoutClean(page);
    await expectAxeClean(page);

    await stage.getByRole("button", { name: "Hide story", exact: true }).click();
    const collapsed = page.getByTestId("story-stage-collapsed");
    await expect(collapsed).toBeVisible();
    await expect(collapsed.getByRole("button", { name: "Show story", exact: true })).toBeVisible();
    await expectMobileLayoutClean(page);
    await collapsed.getByRole("button", { name: "Show story", exact: true }).click();

    // Task scene on mobile: the workbench and scene both fit.
    await page.getByRole("button", { name: /Harbor & Riverside newcomers/ }).click();
    await expect(page).toHaveURL(/task=t2$/);
    const t2Stage = page.getByTestId("story-stage");
    await expect(t2Stage).toHaveAttribute("data-beat", "t2");
    await expect(t2Stage.getByTestId("story-character-dev")).toBeVisible();
    await expect(t2Stage.getByTestId("story-character-maren")).toBeVisible();
    await expect(t2Stage.getByTestId("story-backdrop")).toHaveAttribute(
      "data-backdrop",
      "cafe-waterfront",
    );
    await expectMobileLayoutClean(page);
    await expectAxeClean(page);

    expect(errors).toEqual([]);

    // Leave the shared test database clean for adjacent specs.
    const reset = await request.post("/api/progress/reset");
    expect(reset.ok()).toBeTruthy();
  });
});
