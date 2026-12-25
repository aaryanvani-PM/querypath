import { spawnSync } from "node:child_process";
import { existsSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Builds the static GitHub Pages export.
 *
 * The server-only API routes under `app/api` are temporarily parked in the
 * private App Router folder `app/_api` (folders starting with `_` are ignored by
 * routing), then restored even if the build fails. Client code switches to
 * browser storage because NEXT_PUBLIC_STATIC=1 is inlined at build time.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = join(root, "app", "api");
const parkedApiDir = join(root, "app", "_api");
const outDir = join(root, "out");
const nextBin = join(root, "node_modules", "next", "dist", "bin", "next");

if (existsSync(parkedApiDir)) {
  console.error("Refusing to build: app/_api already exists. Remove it and retry.");
  process.exit(1);
}

const env = {
  ...process.env,
  NEXT_PUBLIC_STATIC: "1",
  NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? "/querypath",
};

rmSync(outDir, { recursive: true, force: true });

let parked = false;
let status = 1;
try {
  if (existsSync(apiDir)) {
    renameSync(apiDir, parkedApiDir);
    parked = true;
  }
  const result = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: root,
    env,
    stdio: "inherit",
  });
  status = result.status ?? 1;
} finally {
  if (parked && existsSync(parkedApiDir)) {
    renameSync(parkedApiDir, apiDir);
  }
}

if (status === 0) {
  console.log(`Static export ready in out/ (basePath: ${env.NEXT_PUBLIC_BASE_PATH}).`);
}
process.exit(status);
