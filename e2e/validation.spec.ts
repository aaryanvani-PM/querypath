import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { getLessonBySlug } from "../content";
import {
  collectPageErrors,
  expectAxeClean,
  expectMobileLayoutClean,
  readStoredJson,
  readStoredRaw,
  setEditorSql,
} from "./validation-helpers";

/**
 * Phase 0 validation kit (server mode): landing page, free three-question SQL
 * readiness check, paywall prototype, and organizer funnel snapshot. These
 * tests never touch `/api/progress` writes or `querypath:data:v1`.
 */

type StoredFunnel = {
  version: 1;
  firstTouch: { source: string; landingPath: string } | null;
  events: Array<{
    name: string;
    path: string;
    props: Record<string, unknown>;
    attribution: { source: string } | null;
  }>;
};

type StoredLeads = {
  version: 1;
  leads: Array<{
    email: string;
    source: string;
    delivery: string;
    meta: Record<string, unknown>;
    createdAt: string;
  }>;
};

type StoredSampler = {
  version: 1;
  attempts: Array<{
    score: number;
    total: number;
    answers: Array<{ promptId: string; passed: boolean; sql: string; elapsedMs: number }>;
  }>;
};

const SOLUTION_REPEAT_BUYERS = [
  "SELECT b.title, SUM(o.quantity) AS copies_sold",
  "FROM books AS b",
  "JOIN orders AS o ON o.book_id = b.book_id",
  "GROUP BY b.book_id, b.title",
  "HAVING SUM(o.quantity) > 3",
  "ORDER BY copies_sold DESC, b.title ASC;",
].join("\n");

const SOLUTION_REVENUE = [
  "SELECT p.category, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue",
  "FROM order_items AS oi",
  "JOIN orders AS o ON o.order_id = oi.order_id",
  "JOIN products AS p ON p.product_id = oi.product_id",
  "WHERE o.status = 'completed'",
  "GROUP BY p.category",
  "HAVING SUM(oi.quantity * oi.unit_price) > 500",
  "ORDER BY revenue DESC, p.category ASC;",
].join("\n");

function lessonTitle(slug: string): string {
  const lesson = getLessonBySlug(slug);
  if (!lesson) throw new Error(`Missing lesson ${slug}`);
  return lesson.title;
}

test.describe.serial("Phase 0 validation kit (platform)", () => {
  test("landing page: offer, pricing toggle, waitlist, attribution, and tracking", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await page.goto("/start?utm_source=e2e&utm_campaign=phase0");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Learn SQL for analysts",
    );
    await expect(
      page.getByRole("heading", {
        name: "All of Unit 1 is free. Interview Pro unlocks the rest.",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "SQL interview readiness check" }),
    ).toBeVisible();
    await expect(page.getByText("Unit 1 · Free", { exact: true })).toBeVisible();
    await expect(page.getByText(/Nothing is on sale yet and no payment/)).toBeVisible();

    // Pricing hypothesis: monthly default, annual toggle, keyboard arrow switching.
    const landingPrice = page.getByTestId("landing-price");
    await expect(landingPrice).toContainText("$14.99");
    await expect(landingPrice).toContainText("/month");
    await expect(page.getByText("Billed monthly. Cancel anytime.")).toBeVisible();

    const billing = page.getByRole("radiogroup", { name: "Billing period" });
    const monthly = billing.getByRole("radio", { name: "Monthly", exact: true });
    const annual = billing.getByRole("radio", { name: "Annual", exact: true });
    await expect(monthly).toHaveAttribute("aria-checked", "true");
    await annual.click();
    await expect(annual).toHaveAttribute("aria-checked", "true");
    await expect(landingPrice).toContainText("$99");
    await expect(landingPrice).toContainText("/year");
    await expect(page.getByText("That's $8.25/month — save 45% vs monthly.")).toBeVisible();
    await expect(page.getByText("$79/year for the first 50 subscribers", { exact: false })).toBeVisible();

    await annual.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(monthly).toBeFocused();
    await expect(monthly).toHaveAttribute("aria-checked", "true");
    await expect(annual).toHaveAttribute("tabindex", "-1");
    await expect(landingPrice).toContainText("$14.99");
    await page.keyboard.press("ArrowRight");
    await expect(annual).toBeFocused();
    await expect(annual).toHaveAttribute("aria-checked", "true");
    await expect(landingPrice).toContainText("$99");

    // Founding CTA brings the waitlist input into focus.
    await page.getByRole("button", { name: "Join the founding waitlist", exact: true }).click();
    const emailInput = page.locator("#landing-waitlist-email");
    await expect(emailInput).toBeFocused();

    // Invalid email is rejected inline.
    await emailInput.fill("not-an-email");
    await page.getByRole("button", { name: "Send me the guide & invite" }).click();
    await expect(page.locator("#landing-waitlist-error")).toContainText(
      "Enter a valid email address",
    );
    await expect(page.getByTestId("landing-waitlist-success")).toHaveCount(0);

    // Valid email saves locally and says so honestly.
    await emailInput.fill("Reader@Example.com");
    await page.getByRole("button", { name: "Send me the guide & invite" }).click();
    const success = page.getByTestId("landing-waitlist-success");
    await expect(success).toBeVisible();
    await expect(success).toContainText(
      "Saved in this browser. Email delivery isn't connected in this build yet.",
    );
    await expect(page.getByRole("status").filter({ hasText: "Saved in this browser" })).toBeVisible();

    const leads = await readStoredJson<StoredLeads>(page, "querypath:waitlist:v1");
    expect(leads?.leads).toHaveLength(1);
    expect(leads?.leads[0]).toMatchObject({
      email: "reader@example.com",
      source: "landing",
      delivery: "local",
      meta: { page: "landing", pricing: "annual", interest: "founding" },
    });

    const funnel = await readStoredJson<StoredFunnel>(page, "querypath:funnel:v1");
    expect(funnel?.firstTouch).toMatchObject({ source: "e2e", landingPath: "/start" });
    const names = (funnel?.events ?? []).map((event) => event.name);
    expect(names.filter((name) => name === "landing_view")).toHaveLength(1);
    expect(names.filter((name) => name === "plan_toggle").length).toBeGreaterThanOrEqual(3);
    expect(names.filter((name) => name === "founding_cta_click")).toHaveLength(1);
    expect(names.filter((name) => name === "waitlist_submit")).toHaveLength(1);
    const waitlistEvent = funnel?.events.find((event) => event.name === "waitlist_submit");
    expect(waitlistEvent?.props).toMatchObject({
      source: "landing",
      pricing: "annual",
      delivery: "local",
    });
    expect(waitlistEvent?.attribution?.source).toBe("e2e");
    const toggleEvent = funnel?.events.find((event) => event.name === "plan_toggle");
    expect(toggleEvent?.props).toMatchObject({ page: "landing", billing: "annual" });

    const dataLayerHasLanding = await page.evaluate(() => {
      const layer = (window as unknown as { dataLayer?: Array<{ event?: string }> }).dataLayer;
      return Array.isArray(layer) && layer.some((entry) => entry?.event === "landing_view");
    });
    expect(dataLayerHasLanding).toBe(true);
    // Validation pages never write course progress storage.
    expect(await readStoredRaw(page, "querypath:data:v1")).toBeNull();

    // Previews are linked from the organizer-only footer strip.
    await expect(
      page.getByRole("link", { name: "Start the readiness check", exact: true }),
    ).toHaveAttribute("href", "/interview/check");
    await expect(
      page.getByRole("link", { name: "Preview the end-of-Unit-1 paywall" }),
    ).toHaveAttribute("href", "/preview/paywall");
    await expect(page.getByRole("link", { name: "Open the funnel snapshot" })).toHaveAttribute(
      "href",
      "/preview/funnel",
    );

    await expectAxeClean(page);

    // Home page now points at the check and landing page without changing the
    // nine unit-card links.
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Take the free 3-question SQL check" })).toHaveAttribute(
      "href",
      "/interview/check",
    );
    await expect(page.getByRole("link", { name: "What's free vs Interview Pro" })).toHaveAttribute(
      "href",
      "/start",
    );
    await expect(page.locator('main a[href^="/units/"]')).toHaveCount(9);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Free SQL check", exact: true })).toHaveAttribute(
      "href",
      "/interview/check",
    );
    await expect(footer.getByRole("link", { name: "Free vs Pro", exact: true })).toHaveAttribute(
      "href",
      "/start",
    );

    expect(errors).toEqual([]);
  });

  test("readiness check: grading, hints, data explorer, skip, report, and persistence", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await page.goto("/interview/check");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "SQL interview readiness check",
    );
    await expect(page.getByRole("heading", { name: "Three original interview-style prompts" })).toBeVisible();
    await expect(page.getByRole("link", { name: "What's free vs Pro" })).toHaveAttribute(
      "href",
      "/start",
    );
    await page.getByRole("button", { name: "Start the check", exact: true }).click();
    await expect(page.getByTestId("sampler-prompt")).toBeVisible();

    // Prompt 1: Run previews rows, hints reveal inline code, starter fails Check.
    await expect(page.getByRole("heading", { name: "Repeat buyers", level: 2 })).toBeVisible();
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByText(/Ran in \d+ ms/)).toBeVisible();
    await expect(page.getByRole("group", { name: "Result view" })).toBeVisible();

    await page.getByRole("button", { name: "Hint", exact: true }).click();
    await expect(page.getByText("group by the book's id and title.", { exact: false })).toBeVisible();
    await expect(page.getByText("`HAVING`", { exact: false })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Hint 1/2", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Hint 1/2", exact: true }).click();
    await expect(page.getByText("after", { exact: false }).first()).toBeVisible();
    await expect(page.locator("ol code", { hasText: "HAVING" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Hints shown", exact: true })).toBeDisabled();

    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("Not quite yet", { exact: true })).toBeVisible();

    await setEditorSql(page, SOLUTION_REPEAT_BUYERS);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("Correct — well done!", { exact: true })).toBeVisible();
    await expect(page.getByText(/Interview follow-up:/)).toBeVisible();
    await page.getByRole("button", { name: "Next prompt", exact: true }).click();

    // Prompt 2: Data tab exposes the schema browser; tabs support arrow keys.
    await expect(
      page.getByRole("heading", { name: "Completed revenue by category", level: 2 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Data", exact: true }).click();
    await expect(page.getByRole("region", { name: "Data explorer" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Data", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await page.getByRole("tab", { name: "Data", exact: true }).focus();
    await page.keyboard.press("ArrowLeft");
    const outputTab = page.getByRole("tab", { name: "Output", exact: true });
    await expect(outputTab).toBeFocused();
    await expect(outputTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Data", exact: true })).toHaveAttribute(
      "tabindex",
      "-1",
    );

    await setEditorSql(page, SOLUTION_REVENUE);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("Correct — well done!", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Next prompt", exact: true }).click();

    // Prompt 3: revealing the answer counts as a miss and moves on.
    await expect(
      page.getByRole("heading", { name: "Top café in each neighborhood", level: 2 }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Show answer & skip this prompt", exact: true }).click();
    await expect(
      page.getByText("Answer revealed — this prompt counts as not passed."),
    ).toBeVisible();
    await expect(page.getByText(/ROW_NUMBER\(\)/).first()).toBeVisible();
    await page.getByRole("button", { name: "See my report", exact: true }).click();

    // Report: score, verdict, weak areas, review-lesson links, next step.
    const report = page.getByTestId("sampler-report");
    await expect(report).toBeVisible();
    await expect(page.getByTestId("sampler-score")).toHaveText("2 / 3");
    await expect(page.getByTestId("sampler-verdict")).toHaveText("Almost there");
    await expect(page.getByTestId("sampler-weak-areas")).toContainText(
      "Window functions & Top-N per group",
    );
    await expect(page.getByTestId("sampler-breakdown").locator("li")).toHaveCount(3);
    for (const slug of [
      "having-and-conditional-aggregates",
      "multi-table-joins-and-aggregation",
      "interview-sql-patterns",
    ]) {
      const link = report.getByRole("link", { name: `Review: ${lessonTitle(slug)}` });
      await expect(link).toHaveAttribute("href", `/lessons/${slug}`);
    }
    await expect(report.getByRole("link", { name: "Start SQL Foundations — free" })).toHaveAttribute(
      "href",
      "/units/getting-started-with-sql",
    );
    await expect(report.getByRole("link", { name: "See what Interview Pro adds" })).toHaveAttribute(
      "href",
      "/start#pricing",
    );

    const sampler = await readStoredJson<StoredSampler>(page, "querypath:sampler:v1");
    expect(sampler?.attempts).toHaveLength(1);
    expect(sampler?.attempts[0]).toMatchObject({ score: 2, total: 3 });
    expect(
      sampler?.attempts[0].answers.map((answer) => [answer.promptId, answer.passed]),
    ).toEqual([
      ["repeat-buyers", true],
      ["completed-revenue-by-category", true],
      ["top-cafe-per-neighborhood", false],
    ]);

    const funnelAfterCheck = await readStoredJson<StoredFunnel>(page, "querypath:funnel:v1");
    const namesAfterCheck = (funnelAfterCheck?.events ?? []).map((event) => event.name);
    expect(namesAfterCheck.filter((name) => name === "sampler_start")).toHaveLength(1);
    expect(namesAfterCheck.filter((name) => name === "sampler_complete")).toHaveLength(1);
    // Prompt 1 Check twice (miss + pass) and prompt 2 Check once (pass).
    expect(namesAfterCheck.filter((name) => name === "sampler_question_graded")).toHaveLength(3);
    const completeEvent = funnelAfterCheck?.events.find(
      (event) => event.name === "sampler_complete",
    );
    expect(completeEvent?.props).toMatchObject({
      score: 2,
      total: 3,
      weakAreas: "Window functions & Top-N per group",
    });
    expect(await readStoredRaw(page, "querypath:data:v1")).toBeNull();

    await expectAxeClean(page);

    // Report persists across a full reload (hydration through useSyncExternalStore).
    await page.reload();
    await expect(page.getByTestId("sampler-report")).toBeVisible();
    await expect(page.getByTestId("sampler-score")).toHaveText("2 / 3");
    await expect(page.getByTestId("sampler-verdict")).toHaveText("Almost there");

    // Email capture on the report saves the lead with score context.
    await page.getByLabel("Email address").fill("checker@example.com");
    await page.getByRole("button", { name: "Email me my report & invite" }).click();
    await expect(page.getByTestId("sampler-waitlist-success")).toContainText(
      "Saved in this browser.",
    );
    const leads = await readStoredJson<StoredLeads>(page, "querypath:waitlist:v1");
    expect(leads?.leads[0]).toMatchObject({
      email: "checker@example.com",
      source: "readiness-check",
      meta: {
        page: "interview-check",
        score: 2,
        total: 3,
        weakAreas: "Window functions & Top-N per group",
      },
    });
    const funnelAfterLead = await readStoredJson<StoredFunnel>(page, "querypath:funnel:v1");
    expect(
      funnelAfterLead?.events.filter((event) => event.name === "waitlist_submit"),
    ).toHaveLength(1);

    // Retake starts a fresh run and tracks another sampler_start.
    await page.getByRole("button", { name: "Retake the check", exact: true }).click();
    await expect(page.getByTestId("sampler-prompt")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Repeat buyers", level: 2 })).toBeVisible();
    const funnelAfterRetake = await readStoredJson<StoredFunnel>(page, "querypath:funnel:v1");
    expect(
      funnelAfterRetake?.events.filter((event) => event.name === "sampler_start"),
    ).toHaveLength(2);

    expect(errors).toEqual([]);
  });

  test("paywall prototype: pricing, locked cards, mock license, reset, and waitlist", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    const progressWrites: string[] = [];
    page.on("request", (request) => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith("/api/") && request.method() !== "GET") {
        progressWrites.push(`${request.method()} ${path}`);
      }
    });

    await page.goto("/preview/paywall");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "You finished SQL Foundations.",
    );
    await expect(page.getByText("Prototype preview.", { exact: false })).toBeVisible();
    await expect(page.getByText("No payment is collected in this prototype.", { exact: false })).toBeVisible();
    await expect(
      page.getByRole("complementary", { name: "Mock Unit 1 completion summary" }),
    ).toBeVisible();
    await expect(page.getByTestId("license-state-chip")).toHaveText("Preview locked");

    // Eight locked unit cards for Units 2–9.
    const cards = page.getByTestId("unit-cards").locator('[data-testid^="unit-card-"]');
    await expect(cards).toHaveCount(8);
    for (const number of [2, 3, 4, 5, 6, 7, 8, 9]) {
      await expect(page.getByTestId(`unit-card-${number}`)).toHaveJSProperty("tagName", "BUTTON");
    }
    await expect(page.getByTestId("unit-card-2")).toContainText("Unit 2");
    await expect(page.getByTestId("unit-card-2")).toContainText("Writing Basic Queries");
    await expect(page.getByTestId("unit-card-2")).toContainText("Pro · Locked");

    // Selecting a locked card explains it, tracks the click, and focuses the waitlist.
    await page.getByTestId("unit-card-2").click();
    await expect(page.getByTestId("locked-unit-notice")).toContainText(
      "Unit 2 — Writing Basic Queries is part of Interview Pro.",
    );
    await expect(page.getByTestId("paywall-notice")).toContainText(
      "Unit 2 — Writing Basic Queries is part of Interview Pro.",
    );
    await expect(page.locator("#paywall-waitlist-email")).toBeFocused();

    // Pricing toggle with keyboard arrows.
    const billing = page.getByRole("radiogroup", { name: "Billing period" });
    const monthly = billing.getByRole("radio", { name: "Monthly", exact: true });
    const annual = billing.getByRole("radio", { name: "Annual", exact: true });
    const paywallPrice = page.getByTestId("paywall-price");
    await expect(paywallPrice).toContainText("$14.99");
    await expect(paywallPrice).toContainText("/month");
    await monthly.focus();
    await page.keyboard.press("ArrowRight");
    await expect(annual).toBeFocused();
    await expect(annual).toHaveAttribute("aria-checked", "true");
    await expect(paywallPrice).toContainText("$99");
    await expect(paywallPrice).toContainText("/year");
    await expect(
      page.getByText("That's $8.25/month — save 45% vs monthly."),
    ).toBeVisible();

    // Checkout and founding CTAs are prototype-only and route to the waitlist.
    await page.getByTestId("checkout-cta").click();
    await expect(page.getByTestId("paywall-notice")).toContainText(
      "Checkout isn't connected in this preview.",
    );
    await expect(page.getByTestId("paywall-notice")).toContainText("Annual plan noted");
    await expect(page.locator("#paywall-waitlist-email")).toBeFocused();

    await page.getByRole("button", { name: "Reserve founding access", exact: true }).click();
    await expect(page.getByTestId("paywall-notice")).toContainText("$79/year");
    await expect(page.locator("#paywall-waitlist-email")).toBeFocused();

    // Mock license: invalid key errors, preview key unlocks the cards.
    await page.getByRole("button", { name: "Activate license", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Enter a license key" })).toContainText(
      "Enter a license key (for example, QP-DEMO-2026).",
    );
    await expect(page.getByTestId("license-state-chip")).toHaveText("Preview locked");

    await page.locator("#paywall-license-key").fill("qp-demo-2026");
    await page.getByRole("button", { name: "Activate license", exact: true }).click();
    await expect(page.getByTestId("license-status")).toContainText(
      "Interview Pro preview unlocked",
    );
    await expect(page.getByTestId("license-status")).toContainText("QP-DEMO-2026");
    await expect(page.getByTestId("license-state-chip")).toHaveText("Preview unlocked");
    const unlockedUnit2 = page.getByTestId("unit-card-2");
    await expect(unlockedUnit2).toHaveJSProperty("tagName", "A");
    await expect(unlockedUnit2).toHaveAttribute("href", "/units/writing-basic-queries");
    await expect(unlockedUnit2).toContainText("Unlocked");
    await expect(unlockedUnit2).toContainText("Open unit");
    for (const number of [3, 4, 5, 6, 7, 8, 9]) {
      await expect(page.getByTestId(`unit-card-${number}`)).toHaveJSProperty("tagName", "A");
    }
    const storedLicense = await readStoredRaw(page, "querypath:paywall-preview:v1");
    expect(JSON.parse(storedLicense ?? "{}")).toMatchObject({
      version: 1,
      license: { key: "QP-DEMO-2026" },
    });

    // Unlocked state persists across reload.
    await page.reload();
    await expect(page.getByTestId("license-status")).toContainText("QP-DEMO-2026");
    await expect(page.getByTestId("license-state-chip")).toHaveText("Preview unlocked");
    await expect(page.getByTestId("unit-card-2")).toHaveJSProperty("tagName", "A");

    await expectAxeClean(page);

    // Reset returns the cards to the locked state.
    await page.getByRole("button", { name: "Reset preview license", exact: true }).click();
    await expect(page.getByTestId("license-state-chip")).toHaveText("Preview locked");
    await expect(page.getByTestId("unit-card-2")).toHaveJSProperty("tagName", "BUTTON");
    await expect(page.getByRole("button", { name: "Activate license", exact: true })).toBeVisible();
    expect(await readStoredRaw(page, "querypath:paywall-preview:v1")).toBeNull();
    await expect(page.getByTestId("unit-card-2")).toContainText("Pro · Locked");

    // Waitlist form captures the lead with paywall context.
    await page.locator("#paywall-waitlist-email").fill("paywall@example.com");
    await page.getByRole("button", { name: "Join the waitlist", exact: true }).click();
    await expect(page.getByTestId("paywall-waitlist-success")).toContainText(
      "Saved in this browser.",
    );
    const leads = await readStoredJson<StoredLeads>(page, "querypath:waitlist:v1");
    // After a full reload the pricing toggle and locked-card selection reset to
    // their defaults (monthly, none); only the activated preview license persists.
    expect(leads?.leads[0]).toMatchObject({
      email: "paywall@example.com",
      source: "paywall",
      meta: {
        page: "paywall",
        plan: "monthly",
        price: 14.99,
        lockedUnit: "none",
        licenseState: "locked",
      },
    });

    const funnel = await readStoredJson<StoredFunnel>(page, "querypath:funnel:v1");
    const names = (funnel?.events ?? []).map((event) => event.name);
    expect(names.filter((name) => name === "paywall_view")).toHaveLength(2);
    expect(names.filter((name) => name === "locked_card_click")).toHaveLength(1);
    expect(names.filter((name) => name === "plan_toggle")).toHaveLength(1);
    expect(names.filter((name) => name === "checkout_click")).toHaveLength(1);
    expect(names.filter((name) => name === "founding_cta_click")).toHaveLength(1);
    expect(names.filter((name) => name === "mock_license_activate")).toHaveLength(1);
    expect(names.filter((name) => name === "mock_license_reset")).toHaveLength(1);
    expect(names.filter((name) => name === "waitlist_submit")).toHaveLength(1);
    expect(await readStoredRaw(page, "querypath:data:v1")).toBeNull();

    await expect(
      page.getByRole("link", { name: "Open funnel snapshot", exact: true }),
    ).toHaveAttribute("href", "/preview/funnel");
    await expect(
      page.getByRole("link", { name: "Explore the offer on the landing page" }),
    ).toHaveAttribute("href", "/start");

    expect(progressWrites).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("funnel snapshot: gates, stage counts, sources, weekly rows, export, and clear", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);

    // Walk the funnel once: landing → sampler (skip all three) → waitlist → paywall.
    await page.goto("/start?utm_source=e2e-weekly&utm_campaign=validation");
    await page.getByRole("link", { name: "Start the readiness check", exact: true }).click();
    await expect(page).toHaveURL(/\/interview\/check$/);
    await page.getByRole("button", { name: "Start the check", exact: true }).click();

    for (let index = 0; index < 3; index += 1) {
      await expect(page.getByTestId("sampler-prompt")).toBeVisible();
      await page.getByRole("button", { name: "Show answer & skip this prompt", exact: true }).click();
      const advance =
        index < 2
          ? page.getByRole("button", { name: "Next prompt", exact: true })
          : page.getByRole("button", { name: "See my report", exact: true });
      await advance.click();
    }

    await expect(page.getByTestId("sampler-score")).toHaveText("0 / 3");
    await expect(page.getByTestId("sampler-verdict")).toHaveText("Build the foundations first");
    await page.getByLabel("Email address").fill("funnel@example.com");
    await page.getByRole("button", { name: "Email me my report & invite" }).click();
    await expect(page.getByTestId("sampler-waitlist-success")).toBeVisible();

    await page.goto("/preview/paywall");
    await expect(page.getByTestId("license-state-chip")).toHaveText("Preview locked");

    await page.goto("/preview/funnel");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Funnel snapshot");
    await expect(page.getByTestId("funnel-empty")).toHaveCount(0);
    await expect(page.getByTestId("funnel-total-events")).toHaveText("6");
    await expect(page.getByTestId("funnel-total-leads")).toHaveText("1");

    // Stage counts and conversion rates.
    const stage = (key: string) =>
      page.getByTestId(`funnel-stage-${key}`).locator("[data-count]");
    await expect(stage("landingViews")).toHaveAttribute("data-count", "1");
    await expect(stage("startClicks")).toHaveAttribute("data-count", "1");
    await expect(stage("samplerStarts")).toHaveAttribute("data-count", "1");
    await expect(stage("samplerCompletes")).toHaveAttribute("data-count", "1");
    await expect(stage("waitlistSubmits")).toHaveAttribute("data-count", "1");
    await expect(stage("foundingClicks")).toHaveAttribute("data-count", "0");
    await expect(stage("paywallViews")).toHaveAttribute("data-count", "1");
    await expect(stage("checkoutClicks")).toHaveAttribute("data-count", "0");
    await expect(page.getByTestId("funnel-rate-startRate")).toHaveText(
      "100% of landing views",
    );
    await expect(page.getByTestId("funnel-rate-completionRate")).toHaveText("100% of starts");
    await expect(page.getByTestId("funnel-rate-waitlistRate")).toHaveText(
      "100% of landing views",
    );
    await expect(page.getByTestId("funnel-rate-foundingClickRate")).toHaveText(
      "0% of landing views",
    );

    // Go/no-go gates evaluated from local events.
    await expect(page.getByTestId("gate-starts")).toHaveAttribute("data-passed", "false");
    await expect(page.getByTestId("gate-starts")).toContainText("1 / 50");
    await expect(page.getByTestId("gate-completion")).toHaveAttribute("data-passed", "true");
    await expect(page.getByTestId("gate-completion")).toContainText("100% (1 / 1)");
    await expect(page.getByTestId("gate-emails")).toHaveAttribute("data-passed", "false");
    await expect(page.getByTestId("gate-emails")).toContainText("1 / 25");
    await expect(page.getByTestId("gate-research")).toHaveAttribute("data-passed", "manual");

    // Attribution and weekly tables.
    const sourceRows = page.getByTestId("funnel-source-row");
    await expect(sourceRows).toHaveCount(1);
    await expect(sourceRows.first()).toContainText("e2e-weekly");
    await expect(page.getByTestId("funnel-week-row")).toHaveCount(1);
    await expect(page.getByTestId("funnel-week-row")).toContainText(/\d{4}-\d{2}-\d{2}/);

    // Raw stream (latest first) and saved leads.
    const eventRows = page.getByTestId("funnel-event-row");
    await expect(eventRows).toHaveCount(6);
    await expect(eventRows.first()).toContainText("paywall_view");
    await expect(eventRows.nth(1)).toContainText("waitlist_submit");
    const leadRows = page.getByTestId("funnel-lead-row");
    await expect(leadRows).toHaveCount(1);
    await expect(leadRows.first()).toContainText("funnel@example.com");
    await expect(leadRows.first()).toContainText("Source: readiness-check");
    await expect(leadRows.first()).toContainText("Local");
    await expect(leadRows.first()).toContainText("score=0");

    await expectAxeClean(page);

    // JSON export contains the summary, raw events, and leads.
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("funnel-export").click(),
    ]);
    expect(download.suggestedFilename()).toMatch(
      /^querypath-validation-\d{4}-\d{2}-\d{2}\.json$/,
    );
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    const payload = JSON.parse(await readFile(downloadPath ?? "", "utf8"));
    expect(payload).toMatchObject({
      app: "QueryPath",
      version: 1,
      kind: "phase0-validation",
    });
    expect(payload.summary.totalEvents).toBe(6);
    expect(payload.summary.funnel).toMatchObject({
      landingViews: 1,
      samplerStarts: 1,
      samplerCompletes: 1,
      waitlistSubmits: 1,
      paywallViews: 1,
    });
    expect(payload.summary.sources[0]).toMatchObject({ source: "e2e-weekly", events: 6 });
    expect(payload.waitlistLeads).toHaveLength(1);
    expect(payload.waitlistLeads[0]).toMatchObject({
      email: "funnel@example.com",
      source: "readiness-check",
    });
    expect(payload.events.map((event: { name: string }) => event.name)).toEqual([
      "landing_view",
      "start_cta_click",
      "sampler_start",
      "sampler_complete",
      "waitlist_submit",
      "paywall_view",
    ]);
    await expect(page.getByTestId("funnel-export-status")).toContainText(
      "Downloaded querypath-validation-",
    );

    // Clear asks for confirmation; cancel keeps the data.
    await page.getByTestId("funnel-clear").click();
    await expect(page.getByTestId("funnel-clear-confirm")).toBeVisible();
    await page.getByTestId("funnel-clear-cancel").click();
    await expect(page.getByTestId("funnel-clear-confirm")).toHaveCount(0);
    await expect(page.getByTestId("funnel-total-events")).toHaveText("6");

    // Confirming clears events and leads but leaves sampler attempts alone.
    await page.getByTestId("funnel-clear").click();
    await page.getByTestId("funnel-clear-confirm").click();
    await expect(page.getByTestId("funnel-cleared-status")).toBeVisible();
    await expect(page.getByTestId("funnel-empty")).toBeVisible();
    await expect(page.getByTestId("funnel-total-events")).toHaveText("0");
    await expect(page.getByTestId("funnel-total-leads")).toHaveText("0");
    expect(await readStoredRaw(page, "querypath:funnel:v1")).toBeNull();
    expect(await readStoredRaw(page, "querypath:waitlist:v1")).toBeNull();
    expect(await readStoredRaw(page, "querypath:sampler:v1")).not.toBeNull();
    await expect(page.getByTestId("gate-starts")).toHaveAttribute("data-passed", "false");
    await expect(page.getByTestId("gate-emails")).toHaveAttribute("data-passed", "false");
    await expect(page.getByTestId("gate-completion")).toHaveAttribute("data-passed", "false");

    await expectAxeClean(page);
    await expect(page.getByRole("link", { name: "Open landing", exact: true })).toHaveAttribute(
      "href",
      "/start",
    );
    await page.getByTestId("funnel-refresh").click();
    await expect(page.getByTestId("funnel-total-events")).toHaveText("0");

    expect(errors).toEqual([]);
  });

  test.describe("mobile audits", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("landing, sampler, report, paywall, and funnel are mobile-clean and axe-clean", async ({
      page,
    }) => {
      const errors = collectPageErrors(page);

      // Landing
      await page.goto("/start?utm_source=mobile-e2e");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);
      await page.getByRole("radio", { name: "Annual", exact: true }).click();
      await expect(page.getByTestId("landing-price")).toContainText("$99");
      await expectMobileLayoutClean(page);

      // Sampler intro → prompt → Data tab → revealed answer → report → waitlist success
      await page.getByRole("link", { name: "Start the readiness check", exact: true }).click();
      await expect(page.getByRole("button", { name: "Start the check", exact: true })).toBeVisible();
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      await page.getByRole("button", { name: "Start the check", exact: true }).click();
      await expect(page.getByTestId("sampler-prompt")).toBeVisible();
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      await page.getByRole("tab", { name: "Data", exact: true }).click();
      await expect(page.getByRole("region", { name: "Data explorer" })).toBeVisible();
      await expectMobileLayoutClean(page);
      await page.getByRole("tab", { name: "Output", exact: true }).click();

      for (let index = 0; index < 3; index += 1) {
        await page.getByRole("button", { name: "Show answer & skip this prompt", exact: true }).click();
        await expect(
          page.getByText("Answer revealed — this prompt counts as not passed."),
        ).toBeVisible();
        if (index === 0) {
          await expectMobileLayoutClean(page);
          await expectAxeClean(page);
        }
        const advance =
          index < 2
            ? page.getByRole("button", { name: "Next prompt", exact: true })
            : page.getByRole("button", { name: "See my report", exact: true });
        await advance.click();
      }

      await expect(page.getByTestId("sampler-report")).toBeVisible();
      await expect(page.getByTestId("sampler-score")).toHaveText("0 / 3");
      await expect(page.getByTestId("sampler-verdict")).toHaveText("Build the foundations first");
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      await page.getByLabel("Email address").fill("mobile@example.com");
      await page.getByRole("button", { name: "Email me my report & invite" }).click();
      await expect(page.getByTestId("sampler-waitlist-success")).toBeVisible();
      await expectMobileLayoutClean(page);

      // Paywall: locked state, notice, unlocked state
      await page.goto("/preview/paywall");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      await page.getByTestId("unit-card-2").click();
      await expect(page.getByTestId("locked-unit-notice")).toBeVisible();
      await expectMobileLayoutClean(page);

      await page.locator("#paywall-license-key").fill("QP-DEMO-2026");
      await page.getByRole("button", { name: "Activate license", exact: true }).click();
      await expect(page.getByTestId("license-status")).toBeVisible();
      await expect(page.getByTestId("unit-card-2")).toHaveJSProperty("tagName", "A");
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      // Funnel snapshot with data (events and lead from this session)
      await page.goto("/preview/funnel");
      await expect(page.getByTestId("funnel-total-events")).not.toHaveText("0");
      await expect(page.getByTestId("funnel-source-row")).toHaveCount(1);
      await expect(page.getByTestId("funnel-lead-row")).toHaveCount(1);
      await expectMobileLayoutClean(page);
      await expectAxeClean(page);

      expect(errors).toEqual([]);
    });
  });
});
