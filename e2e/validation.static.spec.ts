import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import {
  collectPageErrors,
  expectAxeClean,
  expectMobileLayoutClean,
  readStoredJson,
  readStoredRaw,
  setEditorSql,
} from "./validation-helpers";

/**
 * Phase 0 validation kit on the static GitHub Pages export (served under
 * `/querypath/`): all validation pages must work with browser storage only,
 * make zero `/api/*` requests, and keep the axe/mobile bar.
 */
const BASE = "/querypath";

const SOLUTION_REPEAT_BUYERS = [
  "SELECT b.title, SUM(o.quantity) AS copies_sold",
  "FROM books AS b",
  "JOIN orders AS o ON o.book_id = b.book_id",
  "GROUP BY b.book_id, b.title",
  "HAVING SUM(o.quantity) > 3",
  "ORDER BY copies_sold DESC, b.title ASC;",
].join("\n");

type StoredFunnel = {
  firstTouch: { source: string } | null;
  events: Array<{ name: string; props: Record<string, unknown> }>;
};

type StoredLeads = {
  leads: Array<{ email: string; source: string; delivery: string; meta: Record<string, unknown> }>;
};

function trackApiRequests(page: import("@playwright/test").Page): string[] {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.includes("/api/")) requests.push(request.url());
  });
  return requests;
}

test.describe.serial("Phase 0 validation kit (static GitHub Pages export)", () => {
  test("landing, check, report, paywall preview, and funnel export run with zero API calls", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    const apiRequests = trackApiRequests(page);

    const landingResponse = await page.goto(`${BASE}/start?utm_source=static-e2e`);
    expect(landingResponse?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Learn SQL for analysts",
    );
    const checkLink = page.getByRole("link", { name: "Start the readiness check", exact: true });
    await expect(checkLink).toHaveAttribute("href", `${BASE}/interview/check`);
    await expect(page.getByTestId("landing-price")).toContainText("$14.99");
    await page.getByRole("radio", { name: "Annual", exact: true }).click();
    await expect(page.getByTestId("landing-price")).toContainText("$99");
    await expect(
      page.getByRole("link", { name: "Preview the end-of-Unit-1 paywall" }),
    ).toHaveAttribute("href", `${BASE}/preview/paywall`);

    await checkLink.click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/interview/check/?$`));
    await page.getByRole("button", { name: "Start the check", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Repeat buyers", level: 2 })).toBeVisible();

    // Starter fails; solution passes — real grading through the browser SQL worker.
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("Not quite yet", { exact: true })).toBeVisible();
    await setEditorSql(page, SOLUTION_REPEAT_BUYERS);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("Correct — well done!", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Next prompt", exact: true }).click();

    // Reveal-and-skip the remaining two prompts.
    for (let index = 0; index < 2; index += 1) {
      await page.getByRole("button", { name: "Show answer & skip this prompt", exact: true }).click();
      await expect(
        page.getByText("Answer revealed — this prompt counts as not passed."),
      ).toBeVisible();
      const advance =
        index === 0
          ? page.getByRole("button", { name: "Next prompt", exact: true })
          : page.getByRole("button", { name: "See my report", exact: true });
      await advance.click();
    }

    await expect(page.getByTestId("sampler-report")).toBeVisible();
    await expect(page.getByTestId("sampler-score")).toHaveText("1 / 3");
    await expect(page.getByTestId("sampler-verdict")).toHaveText("Build the foundations first");
    await expect(page.getByTestId("sampler-weak-areas")).toContainText(
      "Multi-table JOINs & filters",
    );
    await expect(page.getByTestId("sampler-weak-areas")).toContainText(
      "Window functions & Top-N per group",
    );

    // Report survives a full static reload.
    await page.reload();
    await expect(page.getByTestId("sampler-report")).toBeVisible();
    await expect(page.getByTestId("sampler-score")).toHaveText("1 / 3");

    // Waitlist email is saved locally in static mode.
    await page.getByLabel("Email address").fill("static-checker@example.com");
    await page.getByRole("button", { name: "Email me my report & invite" }).click();
    await expect(page.getByTestId("sampler-waitlist-success")).toContainText(
      "Saved in this browser.",
    );

    const sampler = await readStoredJson<{ attempts: Array<{ score: number; total: number }> }>(
      page,
      "querypath:sampler:v1",
    );
    expect(sampler?.attempts).toHaveLength(1);
    expect(sampler?.attempts[0]).toMatchObject({ score: 1, total: 3 });

    const leads = await readStoredJson<StoredLeads>(page, "querypath:waitlist:v1");
    expect(leads?.leads[0]).toMatchObject({
      email: "static-checker@example.com",
      source: "readiness-check",
      delivery: "local",
    });

    const funnel = await readStoredJson<StoredFunnel>(page, "querypath:funnel:v1");
    expect(funnel?.firstTouch).toMatchObject({ source: "static-e2e" });
    const names = (funnel?.events ?? []).map((event) => event.name);
    expect(names.filter((name) => name === "landing_view")).toHaveLength(1);
    expect(names.filter((name) => name === "start_cta_click")).toHaveLength(1);
    expect(names.filter((name) => name === "sampler_start")).toHaveLength(1);
    expect(names.filter((name) => name === "sampler_question_graded")).toHaveLength(2);
    expect(names.filter((name) => name === "sampler_complete")).toHaveLength(1);
    expect(names.filter((name) => name === "waitlist_submit")).toHaveLength(1);

    // Paywall preview unlocks and links units under the base path.
    const paywallResponse = await page.goto(`${BASE}/preview/paywall`);
    expect(paywallResponse?.status()).toBe(200);
    await expect(page.getByTestId("license-state-chip")).toHaveText("Preview locked");
    await expect(page.getByTestId("unit-card-2")).toHaveJSProperty("tagName", "BUTTON");
    await page.locator("#paywall-license-key").fill("QP-DEMO-2026");
    await page.getByRole("button", { name: "Activate license", exact: true }).click();
    await expect(page.getByTestId("license-state-chip")).toHaveText("Preview unlocked");
    await expect(page.getByTestId("unit-card-2")).toHaveJSProperty("tagName", "A");
    await expect(page.getByTestId("unit-card-2")).toHaveAttribute(
      "href",
      `${BASE}/units/writing-basic-queries`,
    );

    // Funnel snapshot + JSON export work on the static export too.
    const funnelResponse = await page.goto(`${BASE}/preview/funnel`);
    expect(funnelResponse?.status()).toBe(200);
    await expect(page.getByTestId("funnel-total-leads")).toHaveText("1");
    await expect(page.getByTestId("gate-completion")).toHaveAttribute("data-passed", "true");
    await expect(page.getByTestId("funnel-source-row")).toHaveCount(1);
    await expect(page.getByTestId("funnel-source-row")).toContainText("static-e2e");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("funnel-export").click(),
    ]);
    const downloadPath = await download.path();
    const payload = JSON.parse(await readFile(downloadPath ?? "", "utf8"));
    expect(payload.kind).toBe("phase0-validation");
    expect(payload.summary.funnel).toMatchObject({
      landingViews: 1,
      samplerStarts: 1,
      samplerCompletes: 1,
      waitlistSubmits: 1,
      paywallViews: 1,
    });
    expect(payload.events.some((event: { name: string }) => event.name === "mock_license_activate")).toBe(true);
    expect(payload.events.some((event: { name: string }) => event.name === "paywall_view")).toBe(true);
    expect(payload.waitlistLeads[0].email).toBe("static-checker@example.com");

    // The static validation flow never writes course progress data or calls /api/*.
    expect(await readStoredRaw(page, "querypath:data:v1")).toBeNull();
    expect(apiRequests).toEqual([]);
    expect(errors).toEqual([]);
  });

  test.describe("static mobile audits", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("validation pages fit mobile, keep tap targets, pass axe, and avoid API calls", async ({
      page,
    }) => {
      const errors = collectPageErrors(page);
      const apiRequests = trackApiRequests(page);

      // Landing
      await page.goto(`${BASE}/start?utm_source=static-mobile`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      // Sampler intro → prompt → report
      await page.getByRole("link", { name: "Start the readiness check", exact: true }).click();
      await expect(page.getByRole("button", { name: "Start the check", exact: true })).toBeVisible();
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      await page.getByRole("button", { name: "Start the check", exact: true }).click();
      await expect(page.getByTestId("sampler-prompt")).toBeVisible();
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      for (let index = 0; index < 3; index += 1) {
        await page.getByRole("button", { name: "Show answer & skip this prompt", exact: true }).click();
        const advance =
          index < 2
            ? page.getByRole("button", { name: "Next prompt", exact: true })
            : page.getByRole("button", { name: "See my report", exact: true });
        await advance.click();
      }
      await expect(page.getByTestId("sampler-report")).toBeVisible();
      await expect(page.getByTestId("sampler-score")).toHaveText("0 / 3");
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      // Paywall locked → unlocked
      await page.goto(`${BASE}/preview/paywall`);
      await expect(page.getByTestId("license-state-chip")).toHaveText("Preview locked");
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      await page.getByTestId("unit-card-2").click();
      await expect(page.getByTestId("locked-unit-notice")).toBeVisible();
      await page.locator("#paywall-license-key").fill("QP-DEMO-2026");
      await page.getByRole("button", { name: "Activate license", exact: true }).click();
      await expect(page.getByTestId("unit-card-2")).toHaveJSProperty("tagName", "A");
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      // Funnel snapshot with events from this session (no leads yet)
      await page.goto(`${BASE}/preview/funnel`);
      await expect(page.getByTestId("funnel-total-events")).not.toHaveText("0");
      await expect(page.getByTestId("funnel-source-row")).toHaveCount(1);
      await expect(page.getByTestId("funnel-lead-row")).toHaveCount(0);
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      // Footer links are prefixed and present on the static export.
      const footer = page.getByRole("contentinfo");
      await expect(footer.getByRole("link", { name: "Free SQL check", exact: true })).toHaveAttribute(
        "href",
        `${BASE}/interview/check`,
      );
      await expect(footer.getByRole("link", { name: "Free vs Pro", exact: true })).toHaveAttribute(
        "href",
        `${BASE}/start`,
      );

      expect(apiRequests).toEqual([]);
      expect(errors).toEqual([]);
    });
  });
});
