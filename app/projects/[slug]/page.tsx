import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProjectBySlug, getQuizForUnit, getUnitById, projects } from "@/content";
import { ProjectPlayer } from "@/components/project-player";

type ProjectPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project not found" };
  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  const unit = getUnitById(project.unitId);
  if (!unit) notFound();

  const quiz = getQuizForUnit(unit);

  return (
    <ProjectPlayer
      project={project}
      unit={{ slug: unit.slug, number: unit.number, title: unit.title, accent: unit.accent }}
      quiz={quiz ? { slug: quiz.slug, title: quiz.title } : null}
    />
  );
}
