import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DRAFT_PREFIX,
  clearAllDrafts,
  clearDraft,
  getDraft,
  lessonDraftKey,
  playgroundDraftKey,
  practiceDraftKey,
  projectDraftKey,
  resetDraftCache,
  setDraft,
  subscribeDrafts,
} from "../lib/draft-store";

class MemoryStorage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

const originalWindow = (globalThis as { window?: unknown }).window;

function installStorage(storage: MemoryStorage): void {
  (globalThis as { window?: unknown }).window = { localStorage: storage };
}

beforeEach(() => {
  resetDraftCache();
  installStorage(new MemoryStorage());
});

afterEach(() => {
  resetDraftCache();
  if (originalWindow === undefined) {
    delete (globalThis as { window?: unknown }).window;
  } else {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

describe("draft-store", () => {
  it("saves, reads, and clears drafts via localStorage", () => {
    const key = lessonDraftKey("u1-l1", "s1");
    expect(getDraft(key)).toBeNull();
    setDraft(key, "SELECT * FROM books;");
    expect(getDraft(key)).toBe("SELECT * FROM books;");
    expect(window.localStorage.getItem(DRAFT_PREFIX + key)).toBe("SELECT * FROM books;");

    clearDraft(key);
    expect(getDraft(key)).toBeNull();
    expect(window.localStorage.getItem(DRAFT_PREFIX + key)).toBeNull();
  });

  it("notifies subscribers only when the stored value changes", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeDrafts(listener);
    const key = practiceDraftKey("u1-l1", "r1");

    setDraft(key, "SELECT 1;");
    setDraft(key, "SELECT 1;");
    setDraft(key, "SELECT 2;");
    clearDraft(key);
    clearDraft(key);
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    setDraft(key, "SELECT 3;");
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("hydrates from pre-existing localStorage values and keeps empty drafts distinct from none", () => {
    const key = playgroundDraftKey("books");
    window.localStorage.setItem(DRAFT_PREFIX + key, "");
    expect(getDraft(key)).toBe("");

    window.localStorage.setItem(DRAFT_PREFIX + "lesson:u1-l1:s1", "SELECT 42;");
    expect(getDraft("lesson:u1-l1:s1")).toBe("SELECT 42;");
  });

  it("clears every draft but leaves unrelated storage alone", () => {
    window.localStorage.setItem("querypath:data:v1", "keep me");
    window.localStorage.setItem("unrelated", "keep me too");
    setDraft(lessonDraftKey("u1-l1", "s1"), "SELECT 1;");
    setDraft(projectDraftKey("p1", "t1"), "SELECT 2;");
    setDraft(practiceDraftKey("u1-l2", "r1"), "SELECT 3;");
    const listener = vi.fn();
    const unsubscribe = subscribeDrafts(listener);

    clearAllDrafts();

    expect(getDraft(lessonDraftKey("u1-l1", "s1"))).toBeNull();
    expect(getDraft(projectDraftKey("p1", "t1"))).toBeNull();
    expect(getDraft(practiceDraftKey("u1-l2", "r1"))).toBeNull();
    expect(window.localStorage.getItem("querypath:data:v1")).toBe("keep me");
    expect(window.localStorage.getItem("unrelated")).toBe("keep me too");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("reads nothing when there is no window (SSR)", () => {
    delete (globalThis as { window?: unknown }).window;
    resetDraftCache();
    expect(getDraft("lesson:x:y")).toBeNull();
    expect(() => setDraft("lesson:x:y", "SELECT 1;")).not.toThrow();
    expect(getDraft("lesson:x:y")).toBe("SELECT 1;");
    expect(() => clearDraft("lesson:x:y")).not.toThrow();
  });

  it("survives storage failures", () => {
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("quota");
        },
        removeItem: () => {
          throw new Error("blocked");
        },
        length: 0,
        key: () => null,
        clear: () => undefined,
      },
    };
    resetDraftCache();
    expect(getDraft("lesson:x:y")).toBeNull();
    setDraft("lesson:x:y", "SELECT 1;");
    expect(getDraft("lesson:x:y")).toBe("SELECT 1;");
    expect(() => clearDraft("lesson:x:y")).not.toThrow();
    expect(() => clearAllDrafts()).not.toThrow();
  });
});
