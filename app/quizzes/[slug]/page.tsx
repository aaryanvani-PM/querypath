import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicQuiz, getQuizBySlug, getUnitById, outline, quizzes } from "@/content";
import { QuizPlayer } from "@/components/quiz-player";

type QuizPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return quizzes.map((quiz) => ({ slug: quiz.slug }));
}

export async function generateMetadata({ params }: QuizPageProps): Promise<Metadata> {
  const { slug } = await params;
  const quiz = getQuizBySlug(slug);
  if (!quiz) return { title: "Quiz not found" };
  return {
    title: quiz.title,
    description: quiz.description,
  };
}

export default async function QuizPage({ params }: QuizPageProps) {
  const { slug } = await params;
  const quiz = getQuizBySlug(slug);
  if (!quiz) notFound();

  const publicQuiz = getPublicQuiz(quiz);
  const unit = quiz.unitId ? getUnitById(quiz.unitId) : undefined;
  const unitMeta = unit
    ? { slug: unit.slug, number: unit.number, title: unit.title, accent: unit.accent }
    : null;

  const unitIndex = unit ? outline.units.findIndex((item) => item.id === unit.id) : -1;
  const nextUnit = unitIndex >= 0 ? outline.units[unitIndex + 1] : undefined;
  const afterPass = nextUnit
    ? { href: `/units/${nextUnit.slug}`, label: `Continue to Unit ${nextUnit.number}` }
    : { href: "/certificate", label: "View your certificate" };

  return <QuizPlayer quiz={publicQuiz} unit={unitMeta} afterPass={afterPass} />;
}
