import type { Quiz } from "./content/types";

export type QuizReviewItem = {
  questionId: string;
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
};

export type QuizAttemptOutcome = {
  quizId: string;
  score: number;
  total: number;
  percent: number;
  passPercent: number;
  passed: boolean;
  review: QuizReviewItem[];
};

/**
 * Scores a quiz attempt. Shared by the server-side attempts route and the
 * static GitHub Pages build, which grades in the browser.
 */
export function gradeQuizAnswers(
  quiz: Quiz,
  answers: Record<string, number>,
): QuizAttemptOutcome {
  let score = 0;

  const review = quiz.questions.map((question) => {
    const selected = answers[question.id];
    const selectedIndex =
      typeof selected === "number" &&
      Number.isInteger(selected) &&
      selected >= 0 &&
      selected < question.options.length
        ? selected
        : null;
    const isCorrect = selectedIndex === question.correctIndex;
    if (isCorrect) score += 1;
    return {
      questionId: question.id,
      selectedIndex,
      correctIndex: question.correctIndex,
      isCorrect,
      explanation: question.explanation,
    };
  });

  const total = quiz.questions.length;
  const percent = total ? Math.round((score / total) * 100) : 0;

  return {
    quizId: quiz.id,
    score,
    total,
    percent,
    passPercent: quiz.passPercent,
    passed: percent >= quiz.passPercent,
    review,
  };
}
