import { beforeEach, describe, expect, it } from "vitest";
import {
  SAMPLER_MAX_ATTEMPTS,
  SAMPLER_STORAGE_KEY,
  buildSamplerAttempt,
  clearSamplerStore,
  createSamplerAttemptId,
  formatElapsed,
  latestSamplerAttempt,
  readinessVerdict,
  readSamplerStore,
  saveSamplerAttempt,
  skillBreakdown,
  totalElapsedMs,
  weakAreas,
  type SamplerAnswer,
  type SamplerAttempt,
  type SamplerStorage,
} from "../lib/interview/sampler";
import {
  clearSamplerAttempts,
  getSamplerAttemptsServerSnapshot,
  getSamplerAttemptsSnapshot,
  persistSamplerAttempt,
  resetSamplerStoreCache,
  subscribeSamplerAttempts,
} from "../lib/interview/sampler-store";
import { readinessCheck } from "../content/interview/readiness-check";

function memoryStorage(initial: Record<string, string> = {}): SamplerStorage & {
  dump: Record<string, string>;
} {
  const dump: Record<string, string> = { ...initial };
  return {
    dump,
    getItem: (key) => (key in dump ? dump[key] : null),
    setItem: (key, value) => {
      dump[key] = value;
    },
    removeItem: (key) => {
      delete dump[key];
    },
  };
}

const PROMPTS = [
  {
    id: "p1",
    title: "Prompt one",
    skill: "aggregation" as const,
    skillLabel: "GROUP BY & HAVING",
    reviewLessonSlug: "having-and-conditional-aggregates",
  },
  {
    id: "p2",
    title: "Prompt two",
    skill: "joins" as const,
    skillLabel: "Multi-table JOINs & filters",
    reviewLessonSlug: "multi-table-joins-and-aggregation",
  },
  {
    id: "p3",
    title: "Prompt three",
    skill: "window" as const,
    skillLabel: "Window functions & Top-N per group",
    reviewLessonSlug: "interview-sql-patterns",
  },
];

function makeAttempt(id: string, answers: SamplerAnswer[]): SamplerAttempt {
  return buildSamplerAttempt({
    id,
    startedAt: "2026-12-26T10:00:00.000Z",
    completedAt: "2026-12-26T10:12:00.000Z",
    answers,
    prompts: PROMPTS,
  });
}

describe("readiness check content", () => {
  it("ships three prompts covering aggregation, joins, and windows", () => {
    expect(readinessCheck).toHaveLength(3);
    expect(new Set(readinessCheck.map((prompt) => prompt.id)).size).toBe(3);
    expect(readinessCheck.map((prompt) => prompt.skill)).toEqual([
      "aggregation",
      "joins",
      "window",
    ]);
    for (const prompt of readinessCheck) {
      expect(prompt.hints.length).toBeGreaterThan(0);
      expect(prompt.followUp.length).toBeGreaterThan(0);
      expect(prompt.starterSql).not.toBe(prompt.solutionSql);
    }
  });
});

describe("sampler storage", () => {
  it("returns an empty store when storage is missing, corrupt, or the wrong version", () => {
    expect(readSamplerStore(null)).toEqual({ version: 1, attempts: [] });
    expect(readSamplerStore(memoryStorage())).toEqual({ version: 1, attempts: [] });
    expect(
      readSamplerStore(memoryStorage({ [SAMPLER_STORAGE_KEY]: "{not json" })),
    ).toEqual({ version: 1, attempts: [] });
    expect(
      readSamplerStore(
        memoryStorage({ [SAMPLER_STORAGE_KEY]: JSON.stringify({ version: 2, attempts: [] }) }),
      ),
    ).toEqual({ version: 1, attempts: [] });
  });

  it("drops malformed attempts and answers while recomputing valid scores", () => {
    const valid = makeAttempt("check-valid", [
      { promptId: "p1", passed: true, sql: "SELECT 1", elapsedMs: 1500 },
    ]);
    const raw = JSON.stringify({
      version: 1,
      attempts: [
        valid,
        { id: "broken", startedAt: "x", completedAt: "y", answers: "nope" },
        {
          id: "partial",
          startedAt: "a",
          completedAt: "b",
          answers: [
            { promptId: "p2", passed: true, sql: "SELECT 2", elapsedMs: 500 },
            { promptId: 3, passed: "yes" },
          ],
        },
      ],
    });
    const store = readSamplerStore(memoryStorage({ [SAMPLER_STORAGE_KEY]: raw }));
    expect(store.attempts).toHaveLength(1);
    expect(store.attempts[0].id).toBe("check-valid");
    // Score and total are recomputed from the stored answers.
    expect(store.attempts[0].score).toBe(1);
    expect(store.attempts[0].total).toBe(3);
  });

  it("saves attempts, keeps the latest ten, and clears the key", () => {
    const storage = memoryStorage();
    for (let index = 0; index < SAMPLER_MAX_ATTEMPTS + 2; index += 1) {
      saveSamplerAttempt(makeAttempt(`check-${index}`, []), storage);
    }
    const store = readSamplerStore(storage);
    expect(store.attempts).toHaveLength(SAMPLER_MAX_ATTEMPTS);
    expect(store.attempts[0].id).toBe("check-2");
    expect(store.attempts[store.attempts.length - 1].id).toBe("check-11");
    expect(latestSamplerAttempt(storage)?.id).toBe("check-11");
    clearSamplerStore(storage);
    expect(storage.dump[SAMPLER_STORAGE_KEY]).toBeUndefined();
    expect(latestSamplerAttempt(storage)).toBeNull();
  });

  it("does not throw when storage writes fail", () => {
    const storage: SamplerStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota exceeded");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    const store = saveSamplerAttempt(makeAttempt("check-x", []), storage);
    expect(store.attempts).toHaveLength(1);
    expect(clearSamplerStore(storage)).toEqual({ version: 1, attempts: [] });
  });
});

describe("attempt building and scoring", () => {
  it("orders answers to match prompts and computes the score", () => {
    const attempt = makeAttempt("check-1", [
      { promptId: "p3", passed: false, sql: "SELECT 3", elapsedMs: 9000 },
      { promptId: "p1", passed: true, sql: "SELECT 1", elapsedMs: 4000 },
    ]);
    expect(attempt.answers.map((answer) => answer.promptId)).toEqual(["p1", "p2", "p3"]);
    expect(attempt.answers[1]).toEqual({
      promptId: "p2",
      passed: false,
      sql: "",
      elapsedMs: 0,
    });
    expect(attempt.score).toBe(1);
    expect(attempt.total).toBe(3);
    expect(totalElapsedMs(attempt)).toBe(13000);
  });

  it("clamps negative elapsed times and generates unique-looking ids", () => {
    const attempt = buildSamplerAttempt({
      id: "check-clamp",
      startedAt: "2026-12-26T10:00:00.000Z",
      completedAt: "2026-12-26T10:01:00.000Z",
      answers: [{ promptId: "p1", passed: true, sql: "SELECT 1", elapsedMs: -50 }],
      prompts: PROMPTS,
    });
    expect(attempt.answers[0].elapsedMs).toBe(0);
    const a = createSamplerAttemptId(new Date("2026-12-26T10:00:00.000Z"));
    const b = createSamplerAttemptId(new Date("2026-12-26T10:00:00.000Z"));
    expect(a).toMatch(/^check-/);
    expect(a).not.toBe(b);
  });

  it("maps scores to readiness verdicts at the boundaries", () => {
    expect(readinessVerdict(3, 3).level).toBe("ready");
    expect(readinessVerdict(2, 3).level).toBe("almost");
    expect(readinessVerdict(1, 3).level).toBe("foundations");
    expect(readinessVerdict(0, 3).level).toBe("foundations");
    expect(readinessVerdict(3, 0).level).toBe("ready");
    for (const verdict of [readinessVerdict(3, 3), readinessVerdict(2, 3), readinessVerdict(0, 3)]) {
      expect(verdict.label.length).toBeGreaterThan(0);
      expect(verdict.headline.length).toBeGreaterThan(0);
      expect(verdict.detail.length).toBeGreaterThan(0);
    }
  });
});

describe("skill breakdown and formatting", () => {
  it("joins answers with skill labels, lesson titles, and weak areas", () => {
    const attempt = makeAttempt("check-2", [
      { promptId: "p1", passed: true, sql: "SELECT 1", elapsedMs: 4000 },
      { promptId: "p2", passed: false, sql: "SELECT 2", elapsedMs: 7000 },
    ]);
    const breakdown = skillBreakdown(attempt.answers, PROMPTS, (slug) => `Lesson ${slug}`);
    expect(breakdown.map((item) => item.passed)).toEqual([true, false, false]);
    expect(breakdown[0].reviewLessonTitle).toBe(
      "Lesson having-and-conditional-aggregates",
    );
    expect(breakdown[1].skillLabel).toBe("Multi-table JOINs & filters");
    expect(weakAreas(breakdown)).toEqual([
      "Multi-table JOINs & filters",
      "Window functions & Top-N per group",
    ]);
    expect(weakAreas(skillBreakdown(attempt.answers, [], undefined))).toEqual([]);
    const explicit = skillBreakdown(
      [
        { promptId: "p1", passed: false, sql: "", elapsedMs: 0 },
        { promptId: "p2", passed: false, sql: "", elapsedMs: 0 },
      ],
      [
        { ...PROMPTS[0], reviewLessonTitle: "Explicit title 1" },
        { ...PROMPTS[1], skillLabel: PROMPTS[0].skillLabel, reviewLessonTitle: "Explicit title 2" },
      ],
    );
    expect(explicit[0].reviewLessonTitle).toBe("Explicit title 1");
    // Duplicate skill labels only appear once in weak areas.
    expect(weakAreas(explicit)).toEqual(["GROUP BY & HAVING"]);
  });

  it("formats elapsed durations under and over a minute", () => {
    expect(formatElapsed(0)).toBe("0s");
    expect(formatElapsed(999)).toBe("1s");
    expect(formatElapsed(59000)).toBe("59s");
    expect(formatElapsed(60000)).toBe("1m 00s");
    expect(formatElapsed(125000)).toBe("2m 05s");
    expect(formatElapsed(-5)).toBe("0s");
  });
});

describe("client sampler store", () => {
  beforeEach(() => {
    resetSamplerStoreCache();
    clearSamplerAttempts();
  });

  it("uses null as the server snapshot and publishes persisted attempts to subscribers", () => {
    expect(getSamplerAttemptsServerSnapshot()).toBeNull();
    expect(getSamplerAttemptsSnapshot()).toEqual([]);

    let notified = 0;
    const unsubscribe = subscribeSamplerAttempts(() => {
      notified += 1;
    });
    const attempt = makeAttempt("check-store-1", [
      { promptId: "p1", passed: true, sql: "SELECT 1", elapsedMs: 1000 },
    ]);
    const attempts = persistSamplerAttempt(attempt);
    expect(attempts).toHaveLength(1);
    expect(getSamplerAttemptsSnapshot()).toEqual([attempt]);
    expect(notified).toBeGreaterThanOrEqual(1);

    clearSamplerAttempts();
    expect(getSamplerAttemptsSnapshot()).toEqual([]);
    unsubscribe();
  });
});
