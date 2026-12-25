"use client";

import { useCallback, useSyncExternalStore } from "react";
import { clearDraft, getDraft, setDraft, subscribeDrafts } from "@/lib/draft-store";

/**
 * Controlled SQL editor value backed by the local draft store. On the server
 * and during hydration the starter (fallback) is used; once hydrated, a saved
 * draft replaces it without a hydration mismatch or a setState-in-effect.
 */
export function useSqlDraft(key: string, fallback: string) {
  const getSnapshot = useCallback(() => getDraft(key), [key]);
  const getServerSnapshot = useCallback(() => null, []);
  const stored = useSyncExternalStore(subscribeDrafts, getSnapshot, getServerSnapshot);

  const setCode = useCallback((value: string) => setDraft(key, value), [key]);
  const resetCode = useCallback(() => clearDraft(key), [key]);

  return {
    code: stored ?? fallback,
    hasDraft: stored !== null,
    setCode,
    resetCode,
  };
}
