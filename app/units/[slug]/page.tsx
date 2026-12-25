import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { outline } from "@/content";
import { UnitView } from "@/components/unit-view";

type UnitPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return outline.units.map((unit) => ({ slug: unit.slug }));
}

export async function generateMetadata({ params }: UnitPageProps): Promise<Metadata> {
  const { slug } = await params;
  const unit = outline.units.find((item) => item.slug === slug);
  if (!unit) return { title: "Unit not found" };
  return {
    title: `Unit ${unit.number}: ${unit.title}`,
    description: unit.tagline,
  };
}

export default async function UnitPage({ params }: UnitPageProps) {
  const { slug } = await params;
  const index = outline.units.findIndex((unit) => unit.slug === slug);
  if (index === -1) notFound();

  const unit = outline.units[index];
  const next = outline.units[index + 1];
  const nextUnit = next ? { slug: next.slug, number: next.number, title: next.title } : null;

  return <UnitView unit={unit} totalUnits={outline.units.length} nextUnit={nextUnit} />;
}
