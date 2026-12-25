import type { SQLNamespace } from "@codemirror/lang-sql";
import type { SchemaInfo } from "./types";

/**
 * Converts a QueryPath schema into the namespace shape expected by
 * `@codemirror/lang-sql`, so autocomplete offers real table and column names.
 */
export function buildSqlNamespace(schema: SchemaInfo | null | undefined): SQLNamespace | undefined {
  if (!schema || schema.tables.length === 0) return undefined;
  const namespace: Record<string, string[]> = {};
  for (const table of schema.tables) {
    namespace[table.name] = table.columns.map((column) => column.name);
  }
  return namespace;
}

/** Case-insensitive table lookup. */
export function findTable(schema: SchemaInfo | null | undefined, name: string) {
  if (!schema) return null;
  const needle = name.toLowerCase();
  return schema.tables.find((table) => table.name.toLowerCase() === needle) ?? null;
}
