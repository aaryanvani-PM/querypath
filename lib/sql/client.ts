"use client";

import type {
  GradeOutcome,
  GradeSpec,
  RunResult,
  SchemaInfo,
  WorkerRequest,
  WorkerResponse,
} from "./types";
import { withBasePath } from "../site";

type Pending = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

function settleAllWithError(error: Error) {
  for (const [id, item] of pending.entries()) {
    clearTimeout(item.timer);
    item.reject(error);
    pending.delete(id);
  }
}

function getWorker(): Worker {
  if (typeof window === "undefined") {
    throw new Error("SQL queries can only run in the browser.");
  }
  if (!worker) {
    worker = new Worker(withBasePath("/sql-worker.js"));
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const response = event.data;
      const item = pending.get(response.id);
      if (!item) return;
      clearTimeout(item.timer);
      pending.delete(response.id);
      if (response.ok) {
        item.resolve(response);
      } else {
        item.reject(new Error(response.error));
      }
    };
    worker.onerror = (event) => {
      const message = event.message || "The local SQL engine crashed.";
      worker?.terminate();
      worker = null;
      settleAllWithError(new Error(message));
    };
  }
  return worker;
}

function resetWorker(reason: string) {
  worker?.terminate();
  worker = null;
  settleAllWithError(new Error(reason));
}

type WorkerRequestPayload = WorkerRequest extends infer U
  ? U extends WorkerRequest
    ? Omit<U, "id">
    : never
  : never;

function request<T>(
  payload: WorkerRequestPayload,
  timeoutMs = 8000,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let w: Worker;
    try {
      w = getWorker();
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
      return;
    }

    const id = nextId;
    nextId += 1;
    const timer = setTimeout(() => {
      // A runaway query (for example, an unbounded recursive CTE) blocks the
      // worker. Terminate it and start a fresh one for the next request.
      resetWorker("The query took too long and was stopped. Check for runaway recursion or a missing join condition.");
    }, timeoutMs);

    pending.set(id, {
      resolve: resolve as (value: unknown) => void,
      reject,
      timer,
    });

    try {
      w.postMessage({ ...payload, id } as WorkerRequest);
    } catch (error) {
      clearTimeout(timer);
      pending.delete(id);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

type Envelope<T> = { ok: true; id: number; kind: string } & T;

export async function runSql(
  setupSql: string,
  sql: string,
  maxRows = 200,
): Promise<RunResult> {
  const response = await request<Envelope<{ result: RunResult }>>({
    type: "run",
    setupSql,
    sql,
    maxRows,
  });
  return response.result;
}

export async function loadSchema(setupSql: string): Promise<SchemaInfo> {
  const response = await request<Envelope<{ schema: SchemaInfo }>>({
    type: "schema",
    setupSql,
  });
  return response.schema;
}

export async function gradeSql(spec: GradeSpec): Promise<GradeOutcome> {
  const response = await request<Envelope<{ outcome: GradeOutcome }>>({
    type: "grade",
    spec,
  });
  return response.outcome;
}
