import initSqlJs, { type SqlJsStatic } from "sql.js";
import { getSchema, gradeExercise, runQuery } from "../lib/sql/grade-core";
import type { WorkerRequest, WorkerResponse } from "../lib/sql/types";

type WorkerScope = {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage(message: WorkerResponse): void;
};

const ctx = globalThis as unknown as WorkerScope;

let sqlPromise: Promise<SqlJsStatic> | null = null;

// The worker can be hosted at `/` or under a base path such as `/querypath/`.
// Resolve the SQLite WASM assets relative to the worker script itself so both
// the Node-hosted app and the GitHub Pages export find them.
function assetBase(): string {
  try {
    return new URL(".", self.location.href).pathname;
  } catch {
    return "/";
  }
}

function getSql(): Promise<SqlJsStatic> {
  if (!sqlPromise) {
    const base = assetBase();
    sqlPromise = initSqlJs({
      locateFile: (file: string) => `${base}sqljs/${file}`,
    });
  }
  return sqlPromise;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

ctx.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  try {
    const SQL = await getSql();

    if (request.type === "schema") {
      const schema = getSchema(SQL, request.setupSql);
      ctx.postMessage({ id: request.id, ok: true, kind: "schema", schema });
      return;
    }

    if (request.type === "run") {
      const result = runQuery(SQL, request.setupSql, request.sql, request.maxRows ?? 200);
      ctx.postMessage({ id: request.id, ok: true, kind: "run", result });
      return;
    }

    if (request.type === "grade") {
      const outcome = gradeExercise(SQL, request.spec);
      ctx.postMessage({ id: request.id, ok: true, kind: "grade", outcome });
      return;
    }

    ctx.postMessage({
      id: (request as { id: number }).id,
      ok: false,
      error: "Unknown SQL worker request.",
    });
  } catch (error) {
    ctx.postMessage({ id: request.id, ok: false, error: messageOf(error) });
  }
};
