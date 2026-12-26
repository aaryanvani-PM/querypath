import path from "node:path";
import { expect, type Page } from "@playwright/test";

// Playwright transpiles specs to CommonJS, so resolve axe-core via __dirname.
const AXE_PATH = path.resolve(__dirname, "../node_modules/axe-core/axe.min.js");

type AxeViolation = {
  id: string;
  impact: string | null;
  help: string;
  nodes: Array<{ target: unknown[]; html: string; failureSummary?: string }>;
};

/** Collects browser console errors and uncaught page errors for later assertions. */
export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => {
    errors.push(`pageerror: ${error.message}`);
  });
  return errors;
}

/** Injects axe-core and returns serious/critical WCAG A/AA violations. */
export async function seriousAxeViolations(page: Page): Promise<AxeViolation[]> {
  // Wait for finite CSS animations (for example the 220ms fade-in on answer
  // panels) to settle so color-contrast is measured on the final colors.
  await page.evaluate(async () => {
    const finite = document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return timing !== undefined && timing.endTime !== Infinity;
    });
    await Promise.all(finite.map((animation) => animation.finished.catch(() => undefined)));
  });
  await page.addScriptTag({ path: AXE_PATH });
  const violations = await page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: {
          run: (
            context: Document,
            options: unknown,
          ) => Promise<{ violations: AxeViolation[] }>;
        };
      }
    ).axe;
    const result = await axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return result.violations;
  });
  return violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
}

/** Asserts the page has no serious/critical axe violations. */
export async function expectAxeClean(page: Page): Promise<void> {
  const violations = await seriousAxeViolations(page);
  expect(
    violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
      details: violation.nodes
        .slice(0, 2)
        .map((node) => node.failureSummary?.split("\n").slice(0, 4).join(" | ")),
    })),
  ).toEqual([]);
}

/** Visible interactive elements smaller than the 24×24 CSS px target minimum. */
export async function smallTapTargets(page: Page): Promise<
  Array<{ tag: string; text: string; width: number; height: number }>
> {
  return page.evaluate(() => {
    const selector =
      'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="radio"]';
    const offenders: Array<{ tag: string; text: string; width: number; height: number }> = [];
    for (const element of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
      const className = typeof element.className === "string" ? element.className : "";
      if (className.includes("sr-only")) continue;
      if (element.closest('[aria-hidden="true"]')) continue;
      const style = window.getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
        continue;
      }
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (rect.width < 24 || rect.height < 24) {
        offenders.push({
          tag: element.tagName,
          text: (element.getAttribute("aria-label") || element.textContent || "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 48),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    }
    return offenders;
  });
}

/** Horizontal document overflow in CSS pixels (must be ≤ 0). */
export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
}

/** Mobile layout audit: no horizontal overflow, every tap target ≥ 24px. */
export async function expectMobileLayoutClean(page: Page): Promise<void> {
  const overflow = await horizontalOverflow(page);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(await smallTapTargets(page)).toEqual([]);
}

/** Replaces the single mounted CodeMirror editor's contents. */
export async function setEditorSql(page: Page, sql: string): Promise<void> {
  const editor = page.locator(".cm-content").first();
  await expect(editor).toBeVisible();
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(sql);
}

/** Reads and parses a localStorage key (null when absent). */
export function readStoredJson<T>(page: Page, key: string): Promise<T | null> {
  return page.evaluate((storageKey) => {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as T) : null;
  }, key);
}

export function readStoredRaw(page: Page, key: string): Promise<string | null> {
  return page.evaluate((storageKey) => window.localStorage.getItem(storageKey), key);
}
