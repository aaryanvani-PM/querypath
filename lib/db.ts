import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

type DbGlobal = typeof globalThis & {
  __querypathDb?: DatabaseSync;
  __querypathDbPath?: string;
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS step_progress (
  item_type TEXT NOT NULL,
  item_id TEXT NOT NULL,
  step_id TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  PRIMARY KEY (item_type, item_id, step_id)
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id TEXT NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  percent REAL NOT NULL,
  passed INTEGER NOT NULL,
  answers_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz ON quiz_attempts (quiz_id);

CREATE TABLE IF NOT EXISTS lesson_notes (
  lesson_id TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

function databasePath(): string {
  return process.env.QUERYPATH_DB || path.join(process.cwd(), "data", "querypath.db");
}

/** Open (or reuse) the single-user local SQLite database. */
export function getDb(): DatabaseSync {
  const g = globalThis as DbGlobal;
  const file = databasePath();

  if (g.__querypathDb && g.__querypathDbPath === file) {
    return g.__querypathDb;
  }

  if (file !== ":memory:") {
    mkdirSync(path.dirname(file), { recursive: true });
  }

  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);

  g.__querypathDb = db;
  g.__querypathDbPath = file;
  return db;
}

/** Test helper: close the cached connection so another database path can be used. */
export function closeDb(): void {
  const g = globalThis as DbGlobal;
  if (g.__querypathDb) {
    g.__querypathDb.close();
    g.__querypathDb = undefined;
    g.__querypathDbPath = undefined;
  }
}
