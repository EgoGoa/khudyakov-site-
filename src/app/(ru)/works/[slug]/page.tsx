import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CasePage from "@/components/works/CasePage";
import { CASES } from "@/lib/cases";

// Разбор одной работы — /works/turbina и следующие (см. src/lib/cases.ts).
export function generateStaticParams() {
  return CASES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const story = CASES.find((c) => c.slug === slug);
  if (!story) return {};
  return { title: `${story.title} — HUD.SERVICE`, description: story.description };
}

export default async function CaseRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = CASES.find((c) => c.slug === slug);
  if (!story) notFound();
  return <CasePage story={story} />;
}
