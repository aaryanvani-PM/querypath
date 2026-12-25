import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLessonBySlug, getNextLesson, getUnitForLesson, lessons } from "@/content";
import { LessonPlayer } from "@/components/lesson-player";

type LessonPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return lessons.map((lesson) => ({ slug: lesson.slug }));
}

export async function generateMetadata({ params }: LessonPageProps): Promise<Metadata> {
  const { slug } = await params;
  const lesson = getLessonBySlug(slug);
  if (!lesson) return { title: "Lesson not found" };
  return {
    title: `Lesson ${lesson.number}: ${lesson.title}`,
    description: lesson.summary,
  };
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { slug } = await params;
  const lesson = getLessonBySlug(slug);
  if (!lesson) notFound();
  const unit = getUnitForLesson(lesson);
  if (!unit) notFound();

  const nextLesson = getNextLesson(lesson.id);
  const nextHref = nextLesson ? `/lessons/${nextLesson.slug}` : `/units/${unit.slug}`;
  const nextCtaLabel = nextLesson ? "Next lesson" : "Back to unit";

  return (
    <LessonPlayer
      lesson={lesson}
      unit={{ slug: unit.slug, title: unit.title, number: unit.number, accent: unit.accent }}
      nextHref={nextHref}
      nextCtaLabel={nextCtaLabel}
    />
  );
}
