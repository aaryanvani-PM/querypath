import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

mkdirSync(join(root, "public", "sqljs"), { recursive: true });

await build({
  entryPoints: [join(root, "workers", "sql-worker.ts")],
  bundle: true,
  outfile: join(root, "public", "sql-worker.js"),
  platform: "browser",
  format: "iife",
  target: ["es2020"],
  minify: process.env.NODE_ENV === "production",
  logLevel: "warning",
});

// The browser export of sql.js 1.17 requests `sql-wasm-browser.wasm`, while older
// versions and the Node build use `sql-wasm.wasm`. Copy whichever ships in the package
// so both entry points resolve from /sqljs/.
for (const file of ["sql-wasm-browser.wasm", "sql-wasm.wasm"]) {
  const source = join(root, "node_modules", "sql.js", "dist", file);
  if (existsSync(source)) {
    copyFileSync(source, join(root, "public", "sqljs", file));
  }
}

console.log("Built public/sql-worker.js and copied SQLite WASM.");
