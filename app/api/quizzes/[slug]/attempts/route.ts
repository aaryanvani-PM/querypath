import { NextResponse } from "next/server";
import { z } from "zod";
import { getQuizBySlug } from "@/content";
import { gradeQuizAnswers } from "@/lib/quiz";
import { saveQuizAttempt } from "@/lib/server/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  answers: z.record(z.string(), z.number().int()),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const quiz = getQuizBySlug(slug);
  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid quiz submission." }, { status: 400 });
  }

  const rawAnswers = parsed.data.answers;
  const questionMap = new Map(quiz.questions.map((question) => [question.id, question]));
  const answers: Record<string, number> = {};
  for (const [questionId, optionIndex] of Object.entries(rawAnswers)) {
    const question = questionMap.get(questionId);
    if (!question) {
      return NextResponse.json({ error: "Invalid quiz submission." }, { status: 400 });
    }
    if (optionIndex < 0 || optionIndex >= question.options.length) {
      return NextResponse.json({ error: "Invalid quiz submission." }, { status: 400 });
    }
    answers[questionId] = optionIndex;
  }
  const outcome = gradeQuizAnswers(quiz, answers);

  saveQuizAttempt({
    quizId: quiz.id,
    score: outcome.score,
    total: outcome.total,
    percent: outcome.percent,
    passed: outcome.passed,
    answers,
  });

  return NextResponse.json(outcome);
}
