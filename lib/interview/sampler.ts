import type { InterviewPrompt, InterviewSkill } from "./types";

export const SAMPLER_STORAGE_KEY = "querypath:sampler:v1";
export const SAMPLER_MAX_ATTEMPTS = 10;

export type SamplerAnswer = {
  promptId: string;
  passed: boolean;
  sql: string;
  elapsedMs: number;
};

export type SamplerAttempt = {
  id: string;
  startedAt: string;
  completedAt: string;
  answers: SamplerAnswer[];
  score: number;
  total: number;
};

export type SamplerStore = {
  version: 1;
  attempts: SamplerAttempt[];
};

export type SamplerStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** A graded prompt shape the pure scoring helpers need (no dataset SQL). */
export type BreakdownPrompt = Pick<
  InterviewPrompt,
  "id" | "title" | "skill" | "skillLabel" | "reviewLessonSlug"
> & {
  /** Resolved lesson title (server-resolved or passed via the fallback resolver). */
  reviewLessonTitle?: string;
};

/** Prompt shape passed from the server page to the browser check component. */
export type CheckPrompt = InterviewPrompt & {
  setupSql: string;
  reviewLessonTitle: string;
};

function defaultStorage(): SamplerStorage | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  } catch {
    // Browser storage can be blocked (private mode, sandboxed frames).
  }
  return null;
}

function emptyStore(): SamplerStore {
  return { version: 1, attempts: [] };
}

function parseAnswer(value: unknown): SamplerAnswer | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.promptId !== "string" || typeof record.passed !== "boolean") return null;
  return {
    promptId: record.promptId,
    passed: record.passed,
    sql: typeof record.sql === "string" ? record.sql : "",
    elapsedMs:
      typeof record.elapsedMs === "number" && Number.isFinite(record.elapsedMs)
        ? Math.max(0, record.elapsedMs)
        : 0,
  };
}

function parseAttempt(value: unknown): SamplerAttempt | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.startedAt !== "string" ||
    typeof record.completedAt !== "string" ||
    !Array.isArray(record.answers)
  ) {
    return null;
  }
  const answers = record.answers
    .map(parseAnswer)
    .filter((answer): answer is SamplerAnswer => answer !== null);
  if (answers.length !== record.answers.length) return null;
  const score = answers.filter((answer) => answer.passed).length;
  return {
    id: record.id,
    startedAt: record.startedAt,
    completedAt: record.completedAt,
    answers,
    score,
    total: answers.length,
  };
}

/** Reads saved readiness-check attempts from browser storage (empty when absent or invalid). */
export function readSamplerStore(storage: SamplerStorage | null = defaultStorage()): SamplerStore {
  if (!storage) return emptyStore();
  try {
    const raw = storage.getItem(SAMPLER_STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return emptyStore();
    const record = parsed as Record<string, unknown>;
    if (record.version !== 1 || !Array.isArray(record.attempts)) return emptyStore();
    const attempts = record.attempts
      .map(parseAttempt)
      .filter((attempt): attempt is SamplerAttempt => attempt !== null)
      .slice(-SAMPLER_MAX_ATTEMPTS);
    return { version: 1, attempts };
  } catch {
    return emptyStore();
  }
}

/** Appends an attempt, keeping the most recent SAMPLER_MAX_ATTEMPTS records. */
export function saveSamplerAttempt(
  attempt: SamplerAttempt,
  storage: SamplerStorage | null = defaultStorage(),
): SamplerStore {
  const store = readSamplerStore(storage);
  const attempts = [...store.attempts, attempt].slice(-SAMPLER_MAX_ATTEMPTS);
  const next: SamplerStore = { version: 1, attempts };
  if (storage) {
    try {
      storage.setItem(SAMPLER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // A full or blocked storage should never block the readiness report.
    }
  }
  return next;
}

export function clearSamplerStore(storage: SamplerStorage | null = defaultStorage()): SamplerStore {
  if (storage) {
    try {
      storage.removeItem(SAMPLER_STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
  }
  return emptyStore();
}

export function latestSamplerAttempt(
  storage: SamplerStorage | null = defaultStorage(),
): SamplerAttempt | null {
  const { attempts } = readSamplerStore(storage);
  return attempts.length > 0 ? attempts[attempts.length - 1] : null;
}

export function createSamplerAttemptId(now: Date = new Date()): string {
  return `check-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export type BuildSamplerInput = {
  id: string;
  startedAt: string;
  completedAt: string;
  answers: readonly SamplerAnswer[];
  prompts: readonly Pick<InterviewPrompt, "id">[];
};

/** Orders answers to match the prompt list and computes the score. */
export function buildSamplerAttempt({
  id,
  startedAt,
  completedAt,
  answers,
  prompts,
}: BuildSamplerInput): SamplerAttempt {
  const byId = new Map(answers.map((answer) => [answer.promptId, answer]));
  const ordered = prompts.map((prompt) => {
    const answer = byId.get(prompt.id);
    return {
      promptId: prompt.id,
      passed: Boolean(answer?.passed),
      sql: answer?.sql ?? "",
      elapsedMs: Math.max(0, answer?.elapsedMs ?? 0),
    };
  });
  return {
    id,
    startedAt,
    completedAt,
    answers: ordered,
    score: ordered.filter((answer) => answer.passed).length,
    total: ordered.length,
  };
}

export type ReadinessVerdict = {
  level: "ready" | "almost" | "foundations";
  label: string;
  headline: string;
  detail: string;
};

/** Turns a raw check score into a plain-English readiness verdict. */
export function readinessVerdict(score: number, total: number): ReadinessVerdict {
  const safeTotal = Math.max(1, total);
  const ratio = Math.max(0, Math.min(1, score / safeTotal));
  if (score >= safeTotal) {
    return {
      level: "ready",
      label: "Interview-ready on the fundamentals",
      headline: "Strong work — you solved every prompt.",
      detail:
        "Keep the edge with timed interview sets. Interview Pro covers joins, aggregation, windows, and debugging under a 40-minute clock.",
    };
  }
  if (ratio >= 2 / 3) {
    return {
      level: "almost",
      label: "Almost there",
      headline: "One skill needs a tune-up before interview day.",
      detail:
        "Review the weak area below, then retake the check. A focused review usually turns a missed prompt into an easy pass.",
    };
  }
  return {
    level: "foundations",
    label: "Build the foundations first",
    headline: "Start with the basics — then retake the check.",
    detail:
      "SQL Foundations (Unit 1) is free and takes about an hour. Work through it, then come back and try the check again.",
  };
}

export type SamplerSkillResult = {
  promptId: string;
  title: string;
  skill: InterviewSkill;
  skillLabel: string;
  passed: boolean;
  elapsedMs: number;
  reviewLessonSlug: string;
  reviewLessonTitle: string;
};

/** Per-prompt results joined with skill labels and review-lesson links. */
export function skillBreakdown(
  answers: readonly SamplerAnswer[],
  prompts: readonly BreakdownPrompt[],
  resolveTitle?: (slug: string) => string,
): SamplerSkillResult[] {
  const byId = new Map(answers.map((answer) => [answer.promptId, answer]));
  return prompts.map((prompt) => {
    const answer = byId.get(prompt.id);
    return {
      promptId: prompt.id,
      title: prompt.title,
      skill: prompt.skill,
      skillLabel: prompt.skillLabel,
      passed: Boolean(answer?.passed),
      elapsedMs: answer?.elapsedMs ?? 0,
      reviewLessonSlug: prompt.reviewLessonSlug,
      reviewLessonTitle:
        prompt.reviewLessonTitle ?? resolveTitle?.(prompt.reviewLessonSlug) ?? prompt.reviewLessonSlug,
    };
  });
}

/** Unique skill labels that were missed (used for event props and report copy). */
export function weakAreas(breakdown: readonly SamplerSkillResult[]): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const item of breakdown) {
    if (item.passed || seen.has(item.skillLabel)) continue;
    seen.add(item.skillLabel);
    labels.push(item.skillLabel);
  }
  return labels;
}

export function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

export function totalElapsedMs(attempt: Pick<SamplerAttempt, "answers">): number {
  return attempt.answers.reduce((sum, answer) => sum + Math.max(0, answer.elapsedMs), 0);
}
