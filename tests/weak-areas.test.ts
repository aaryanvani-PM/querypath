import { describe, expect, it } from "vitest";
import { removeWeakArea, upsertWeakArea, type WeakAreaStore } from "../lib/weak-areas";

describe("weak-area spaced review queue", () => {
  it("tracks missed checks, increments attempts, and keeps failed-check severity", () => {
    let store: WeakAreaStore = { version: 1, items: [] };
    store = upsertWeakArea(
      store,
      {
        itemType: "lesson",
        itemId: "u1-l1",
        stepId: "s1",
        title: "Filter basics",
        href: "/lessons/databases-tables-and-keys",
        reason: "used-hint",
      },
      new Date("2026-12-27T10:00:00.000Z"),
    );
    expect(store.items).toHaveLength(1);
    expect(store.items[0]).toMatchObject({ attempts: 1, reason: "used-hint" });

    store = upsertWeakArea(
      store,
      {
        itemType: "lesson",
        itemId: "u1-l1",
        stepId: "s1",
        title: "Filter basics",
        href: "/lessons/databases-tables-and-keys",
        reason: "failed-check",
      },
      new Date("2026-12-27T10:05:00.000Z"),
    );
    expect(store.items).toHaveLength(1);
    expect(store.items[0]).toMatchObject({ attempts: 2, reason: "failed-check" });

    store = removeWeakArea(store, "lesson", "u1-l1", "s1");
    expect(store.items).toHaveLength(0);
  });
});
