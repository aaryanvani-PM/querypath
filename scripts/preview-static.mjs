import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Minimal static file server that mimics GitHub Pages for the exported `out/`
 * directory: it mounts the site under the configured base path (default
 * `/querypath`), resolves extension-less routes to `.html` files, and serves
 * `404.html` for unknown paths.
 */
const root = resolve(fileURLToPath(new URL("../out", import.meta.url)));
const port = Number(process.env.PORT ?? 3220);
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "/querypath").replace(/\/+$/, "");

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".sql": "text/plain; charset=utf-8",
};

function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function resolveFile(relativePath) {
  const safe = normalize(relativePath).replace(/^(\.\.[/\\])+/, "");
  const target = resolve(join(root, safe));
  if (target !== root && !target.startsWith(`${root}/`)) return null;
  const candidates = [target, `${target}.html`, join(target, "index.html")];
  return candidates.find(isFile) ?? null;
}

function sendFile(request, response, file, status = 200) {
  const type = CONTENT_TYPES[extname(file).toLowerCase()] ?? "application/octet-stream";
  response.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": file.endsWith(".html") ? "no-store" : "public, max-age=60",
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  createReadStream(file).pipe(response);
}

const server = createServer((request, response) => {
  try {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      response.writeHead(400).end("Bad request");
      return;
    }

    if (basePath) {
      if (pathname === basePath) {
        response.writeHead(302, { Location: `${basePath}/${url.search}` });
        response.end();
        return;
      }
      if (!pathname.startsWith(`${basePath}/`)) {
        const notFound = resolve(join(root, "404.html"));
        if (isFile(notFound)) {
          sendFile(request, response, notFound, 404);
        } else {
          response.writeHead(404).end("Not found");
        }
        return;
      }
    }

    const relative = basePath ? pathname.slice(basePath.length) : pathname;
    const file = resolveFile(relative);
    if (file) {
      sendFile(request, response, file);
      return;
    }

    const notFound = resolve(join(root, "404.html"));
    if (isFile(notFound)) {
      sendFile(request, response, notFound, 404);
    } else {
      response.writeHead(404).end("Not found");
    }
  } catch (error) {
    response.writeHead(500).end(error instanceof Error ? error.message : "Server error");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(
    `Serving out/ at http://127.0.0.1:${port}${basePath}/ (press Ctrl+C to stop).`,
  );
});
