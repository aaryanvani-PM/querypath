import type { DatasetId } from "@/content/datasets";

/** Skill families measured by the readiness check (expanded in Interview Pro). */
export type InterviewSkill = "aggregation" | "joins" | "window";

export type InterviewDifficulty = "Warm-up" | "Core" | "Stretch";

/**
 * A realistic SQL interview prompt. Phase 0 ships the three-question free
 * readiness check; Phase 1 reuses this shape for full Interview Sprint sets
 * (add `rubric`, `followUp`, etc. there without changing the check content).
 */
export type InterviewPrompt = {
  id: string;
  title: string;
  skill: InterviewSkill;
  /** Human-readable skill label shown in the readiness report. */
  skillLabel: string;
  difficulty: InterviewDifficulty;
  minutes: number;
  /** Key into ALL_DATASETS (see content/datasets.ts). */
  datasetId: DatasetId;
  datasetLabel: string;
  /** Short business context shown above the ask. */
  scenario: string;
  /** The exact question, including required columns and ordering. */
  prompt: string;
  starterSql: string;
  solutionSql: string;
  orderMatters?: boolean;
  compareColumns?: boolean;
  numericTolerance?: number;
  hints: string[];
  /** Model explanation shown after passing, skipping, or revealing the answer. */
  explanation: string;
  /** Spoken follow-up an interviewer might ask after the query. */
  followUp: string;
  /** Existing lesson to review when this skill needs practice. */
  reviewLessonSlug: string;
};
