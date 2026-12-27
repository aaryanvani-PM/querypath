/**
 * Lightweight local spaced weak-area tracker (isolated from course progress).
 * Records exercises where the learner missed a Check or opened a Hint/Solution
 * so the home dashboard can surface a focused 5-minute review queue.
 */

export const WEAK_AREAS_STORAGE_KEY = "querypath:weak-areas:v1";
const MAX_ITEMS = 25;

export type WeakAreaItem = {
  key: string;
  itemType: "lesson" | "project";
  itemId: string;
  stepId: string;
  title: string;
  href: string;
  reason: "failed-check" | "used-hint";
  attempts: number;
  lastSeenAt: string;
};

export type WeakAreaStore = {
  version: 1;
  items: WeakAreaItem[];
};

function emptyStore(): WeakAreaStore {
  return { version: 1, items: [] };
}

export function weakAreaKey(itemType: "lesson" | "project", itemId: string, stepId: string): string {
  return `${itemType}:${itemId}:${stepId}`;
}

export function upsertWeakArea(
  store: WeakAreaStore,
  entry: Omit<WeakAreaItem, "key" | "attempts" | "lastSeenAt">,
  now: Date = new Date(),
): WeakAreaStore {
  const key = weakAreaKey(entry.itemType, entry.itemId, entry.stepId);
  const existing = store.items.find((item) => item.key === key);
  const next: WeakAreaItem = existing
    ? {
        ...existing,
        title: entry.title,
        href: entry.href,
        reason: entry.reason === "failed-check" ? "failed-check" : existing.reason,
        attempts: existing.attempts + 1,
        lastSeenAt: now.toISOString(),
      }
    : {
        ...entry,
        key,
        attempts: 1,
        lastSeenAt: now.toISOString(),
      };
  const others = store.items.filter((item) => item.key !== key);
  const sorted = [next, ...others].sort((a, b) => b.attempts - a.attempts || b.lastSeenAt.localeCompare(a.lastSeenAt));
  return { version: 1, items: sorted.slice(0, MAX_ITEMS) };
}

export function removeWeakArea(
  store: WeakAreaStore,
  itemType: "lesson" | "project",
  itemId: string,
  stepId: string,
): WeakAreaStore {
  const key = weakAreaKey(itemType, itemId, stepId);
  return { version: 1, items: store.items.filter((item) => item.key !== key) };
}

export function readWeakAreas(): WeakAreaStore {
  if (typeof window === "undefined") return emptyStore();
  try {
    const raw = window.localStorage.getItem(WEAK_AREAS_STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<WeakAreaStore>;
    if (parsed.version === 1 && Array.isArray(parsed.items)) {
      return { version: 1, items: parsed.items };
    }
  } catch {
    // Ignore storage read errors.
  }
  return emptyStore();
}

function writeWeakAreas(store: WeakAreaStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WEAK_AREAS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors.
  }
}

export function recordWeakArea(entry: Omit<WeakAreaItem, "key" | "attempts" | "lastSeenAt">): void {
  const current = readWeakAreas();
  writeWeakAreas(upsertWeakArea(current, entry));
}

export function dismissWeakArea(itemType: "lesson" | "project", itemId: string, stepId: string): WeakAreaStore {
  const next = removeWeakArea(readWeakAreas(), itemType, itemId, stepId);
  writeWeakAreas(next);
  return next;
}
