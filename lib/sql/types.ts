export type SqlValue = string | number | null | Uint8Array;

export type QueryResult = {
  columns: string[];
  rows: SqlValue[][];
};

export type RunResult = QueryResult & {
  rowCount: number;
  truncated: boolean;
  executionMs: number;
};

export type ColumnInfo = {
  name: string;
  type: string;
  notnull: boolean;
  pk: boolean;
};

export type TableInfo = {
  name: string;
  columns: ColumnInfo[];
  rowCount: number;
};

export type SchemaInfo = {
  tables: TableInfo[];
};

export type GradeSpec = {
  setupSql: string;
  learnerSql: string;
  solutionSql: string;
  /** Optional query run after the learner's SQL to verify DDL/DML or business rules. */
  checkSql?: string;
  orderMatters?: boolean;
  compareColumns?: boolean;
  numericTolerance?: number;
};

export type FirstMismatch = {
  /** 1-based row index where the first value mismatch occurred. */
  rowIndex: number;
  columnName: string;
  actual: SqlValue;
  expected: SqlValue;
};

export type GradeOutcome = {
  passed: boolean;
  error?: string;
  errorStage?: "learner" | "solution";
  feedback: string;
  firstMismatch?: FirstMismatch;
  learnerResult?: QueryResult;
  learnerRowCount?: number;
  expectedRowCount?: number;
};

export type WorkerRequest =
  | { id: number; type: "schema"; setupSql: string }
  | { id: number; type: "run"; setupSql: string; sql: string; maxRows?: number }
  | { id: number; type: "grade"; spec: GradeSpec };

export type WorkerSuccess =
  | { id: number; ok: true; kind: "schema"; schema: SchemaInfo }
  | { id: number; ok: true; kind: "run"; result: RunResult }
  | { id: number; ok: true; kind: "grade"; outcome: GradeOutcome };

export type WorkerFailure = {
  id: number;
  ok: false;
  error: string;
};

export type WorkerResponse = WorkerSuccess | WorkerFailure;
