import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_STATIC_PORT ?? 3220);
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "/querypath").replace(/\/+$/, "");

export default defineConfig({
  testDir: "./e2e",
  testMatch: ["static.spec.ts", "story.static.spec.ts", "validation.static.spec.ts"],
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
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
    // Builds the static export (basePath `/querypath`) and serves `out/` the
    // way GitHub Pages does, including `.html` resolution and `404.html`.
    command: `npm run build:static && npm run preview:static`,
    url: `http://127.0.0.1:${port}${basePath}/`,
    reuseExistingServer: false,
    timeout: 240_000,
    env: {
      PORT: String(port),
      NEXT_PUBLIC_BASE_PATH: basePath,
    },
  },
});
