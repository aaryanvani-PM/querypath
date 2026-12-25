"use client";

import { useCallback, useState } from "react";

const MAX_UNDO = 20;

type HistoryState = {
  past: string[];
  future: string[];
};

/**
 * Small undo/redo stack for editor-replacing actions (data explorer queries,
 * experiment previews, error fixes). Plain typing is saved as drafts, so Undo
 * only needs to step back through actions that replaced the editor contents.
 */
export function useSqlHistory(limit = MAX_UNDO) {
  const [history, setHistory] = useState<HistoryState>({ past: [], future: [] });

  /** Record the SQL that is about to be replaced. */
  const record = useCallback(
    (previousSql: string) => {
      setHistory((current) => ({
        past: [...current.past.slice(-(limit - 1)), previousSql],
        future: [],
      }));
    },
    [limit],
  );

  /** Returns the SQL to restore, or null when nothing is left to undo. */
  const undo = useCallback((): string | null => {
    if (history.past.length === 0) return null;
    const previous = history.past[history.past.length - 1];
    setHistory((current) => {
      if (current.past.length === 0) return current;
      const last = current.past[current.past.length - 1];
      return {
        past: current.past.slice(0, -1),
        future: [last, ...current.future].slice(0, limit),
      };
    });
    return previous;
  }, [history.past, limit]);

  /** Returns the SQL to redo, or null when there is nothing to redo. */
  const redo = useCallback((): string | null => {
    if (history.future.length === 0) return null;
    const next = history.future[0];
    setHistory((current) => {
      if (current.future.length === 0) return current;
      const first = current.future[0];
      return {
        past: [...current.past.slice(-(limit - 1)), first],
        future: current.future.slice(1),
      };
    });
    return next;
  }, [history.future, limit]);

  const clear = useCallback(() => setHistory({ past: [], future: [] }), []);

  return {
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undoCount: history.past.length,
    record,
    undo,
    redo,
    clear,
  };
}
