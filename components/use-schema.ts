"use client";

import { useEffect, useState } from "react";
import { loadSchema } from "@/lib/sql/client";
import type { SchemaInfo } from "@/lib/sql/types";

const schemaCache = new Map<string, Promise<SchemaInfo>>();

function loadCachedSchema(setupSql: string): Promise<SchemaInfo> {
  const existing = schemaCache.get(setupSql);
  if (existing) return existing;
  const promise = loadSchema(setupSql).catch((error: unknown) => {
    schemaCache.delete(setupSql);
    throw error;
  });
  schemaCache.set(setupSql, promise);
  return promise;
}

type SchemaState = {
  setupSql: string | null;
  schema: SchemaInfo | null;
  error: string | null;
};

/**
 * Loads (and caches) the schema for a dataset once per setup SQL. The schema
 * feeds editor autocomplete, error coaching, and the data explorer.
 */
export function useSchema(setupSql: string | null): {
  schema: SchemaInfo | null;
  error: string | null;
  loading: boolean;
} {
  const [state, setState] = useState<SchemaState>({
    setupSql: null,
    schema: null,
    error: null,
  });

  useEffect(() => {
    if (!setupSql) return;
    let active = true;
    loadCachedSchema(setupSql)
      .then((schema) => {
        if (!active) return;
        setState({ setupSql, schema, error: null });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setState({
          setupSql,
          schema: null,
          error: cause instanceof Error ? cause.message : String(cause),
        });
      });
    return () => {
      active = false;
    };
  }, [setupSql]);

  const current = setupSql !== null && state.setupSql === setupSql;
  return {
    schema: current ? state.schema : null,
    error: current ? state.error : null,
    loading: setupSql !== null && !current,
  };
}

/** Test helper: forgets cached schema promises. */
export function resetSchemaCache(): void {
  schemaCache.clear();
}
