"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  loadProgressSnapshot,
  resetProgressData,
  saveProgressStep,
} from "@/lib/client-data";
import { clearAllDrafts } from "@/lib/draft-store";
import type { ProgressSnapshot } from "@/lib/progress";

type CompleteStepResult = {
  snapshot: ProgressSnapshot | null;
  error?: string;
};

type ProgressContextValue = {
  snapshot: ProgressSnapshot | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<ProgressSnapshot | null>;
  applySnapshot: (snapshot: ProgressSnapshot) => void;
  completeStep: (itemType: "lesson" | "project", itemId: string, stepId: string) => Promise<CompleteStepResult>;
  resetProgress: () => Promise<{ snapshot: ProgressSnapshot | null; error?: string }>;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<ProgressSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const applySnapshot = useCallback((next: ProgressSnapshot) => {
    setSnapshot(next);
    setError(null);
  }, []);

  const refresh = useCallback(async (): Promise<ProgressSnapshot | null> => {
    try {
      const data = await loadProgressSnapshot();
      applySnapshot(data);
      return data;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your progress.");
      return null;
    } finally {
      setLoading(false);
    }
  }, [applySnapshot]);

  useEffect(() => {
    // Initial client-side fetch: progress is loaded from the local API route
    // (server mode) or browser storage (static GitHub Pages build).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const completeStep = useCallback(
    async (itemType: "lesson" | "project", itemId: string, stepId: string): Promise<CompleteStepResult> => {
      try {
        const data = await saveProgressStep({ itemType, itemId, stepId });
        applySnapshot(data);
        return { snapshot: data };
      } catch (cause) {
        return {
          snapshot: null,
          error: cause instanceof Error ? cause.message : "Progress could not be saved.",
        };
      }
    },
    [applySnapshot],
  );

  const resetProgress = useCallback(async (): Promise<{ snapshot: ProgressSnapshot | null; error?: string }> => {
    try {
      const data = await resetProgressData();
      clearAllDrafts();
      applySnapshot(data);
      return { snapshot: data };
    } catch (cause) {
      return {
        snapshot: null,
        error: cause instanceof Error ? cause.message : "Progress could not be reset.",
      };
    }
  }, [applySnapshot]);

  const value = useMemo<ProgressContextValue>(
    () => ({ snapshot, loading, error, refresh, applySnapshot, completeStep, resetProgress }),
    [snapshot, loading, error, refresh, applySnapshot, completeStep, resetProgress],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const context = useContext(ProgressContext);
  if (!context) {
    throw new Error("useProgress must be used inside a ProgressProvider.");
  }
  return context;
}
