import type { Metadata } from "next";
import { ALL_DATASETS } from "@/content/datasets";
import { readinessCheck } from "@/content/interview/readiness-check";
import { getLessonBySlug } from "@/content";
import type { CheckPrompt } from "@/lib/interview/sampler";
import { SamplerCheck } from "@/components/interview/sampler-check";

export const metadata: Metadata = {
  title: "Free SQL Interview Readiness Check",
  description:
    "Take a free three-question SQL interview readiness check. Write real queries against real datasets, get an instant score, a skill breakdown, and a study plan mapped to free lessons. No signup required.",
};

/**
 * Resolves dataset SQL and review-lesson titles on the server so the browser
 * component receives a compact, fully runnable prompt list.
 */
function buildCheckPrompts(): CheckPrompt[] {
  return readinessCheck.map((prompt) => ({
    ...prompt,
    setupSql: ALL_DATASETS[prompt.datasetId].sql,
    reviewLessonTitle:
      getLessonBySlug(prompt.reviewLessonSlug)?.title ?? prompt.reviewLessonSlug,
  }));
}

export default function InterviewCheckPage() {
  return <SamplerCheck prompts={buildCheckPrompts()} />;
}
