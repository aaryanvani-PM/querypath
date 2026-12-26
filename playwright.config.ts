import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3210);
const dbPath = process.env.E2E_DB_PATH ?? "data/e2e-test.db";

export default defineConfig({
  testDir: "./e2e",
  testMatch: ["platform.spec.ts", "story.spec.ts", "validation.spec.ts"],
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 960 } },
    },
  ],
  webServer: {
    // Start every run from a clean local database against a fresh production build.
    command: `rm -f "${dbPath}" "${dbPath}-wal" "${dbPath}-shm" && npm run build && npm run start -- -p ${port} -H 127.0.0.1`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      QUERYPATH_DB: dbPath,
    },
  },
});
