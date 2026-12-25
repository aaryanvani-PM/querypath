/**
 * Client-side SQL draft storage backed by localStorage.
 *
 * Drafts are intentionally local to the browser: no API calls are made, so
 * they behave identically in the Node-hosted app and the static GitHub Pages
 * build. `useSyncExternalStore` (see components/use-sql-draft.ts) reads this
 * store with a server snapshot of `null`, which keeps hydration deterministic.
 */

export const DRAFT_PREFIX = "querypath:draft:v1:";

type Listener = () => void;

const listeners = new Set<Listener>();
/** In-memory cache: string = draft, null = known to have no draft. */
const cache = new Map<string, string | null>();

function storage(): Storage | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  } catch {
    // Accessing localStorage can throw in sandboxed frames or private modes.
  }
  return null;
}

function emit(): void {
  for (const listener of Array.from(listeners)) listener();
}

export function subscribeDrafts(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Returns the stored draft for `key`, or null when none exists. */
export function getDraft(key: string): string | null {
  if (cache.has(key)) return cache.get(key) ?? null;
  const store = storage();
  let value: string | null = null;
  if (store) {
    try {
      value = store.getItem(DRAFT_PREFIX + key);
    } catch {
      value = null;
    }
  }
  cache.set(key, value);
  return value;
}

/** Saves a draft for `key` and notifies subscribers. */
export function setDraft(key: string, value: string): void {
  const previous = cache.has(key) ? (cache.get(key) ?? null) : getDraft(key);
  if (previous === value) return;
  cache.set(key, value);
  const store = storage();
  if (store) {
    try {
      store.setItem(DRAFT_PREFIX + key, value);
    } catch {
      // Storage may be full or unavailable; the in-memory copy still works.
    }
  }
  emit();
}

/** Removes the draft for `key`, restoring the caller's fallback starter. */
export function clearDraft(key: string): void {
  const previous = cache.has(key) ? (cache.get(key) ?? null) : getDraft(key);
  cache.set(key, null);
  const store = storage();
  if (store) {
    try {
      store.removeItem(DRAFT_PREFIX + key);
    } catch {
      // Ignore storage failures.
    }
  }
  if (previous !== null) emit();
}

/** Removes every QueryPath SQL draft in this browser. */
export function clearAllDrafts(): void {
  const store = storage();
  if (store) {
    try {
      const keys: string[] = [];
      for (let index = 0; index < store.length; index += 1) {
        const key = store.key(index);
        if (key && key.startsWith(DRAFT_PREFIX)) keys.push(key);
      }
      for (const key of keys) store.removeItem(key);
    } catch {
      // Ignore storage failures.
    }
  }
  let changed = false;
  for (const [key, value] of cache.entries()) {
    if (value !== null) changed = true;
    cache.set(key, null);
  }
  if (changed) emit();
}

/** Test helper: forgets cached reads so a fresh storage stub is honored. */
export function resetDraftCache(): void {
  cache.clear();
}

export function lessonDraftKey(lessonId: string, stepId: string): string {
  return `lesson:${lessonId}:${stepId}`;
}

export function projectDraftKey(projectId: string, taskId: string): string {
  return `project:${projectId}:${taskId}`;
}

export function practiceDraftKey(lessonId: string, stepId: string): string {
  return `practice:${lessonId}:${stepId}`;
}

export function playgroundDraftKey(datasetId: string): string {
  return `playground:${datasetId}`;
}
