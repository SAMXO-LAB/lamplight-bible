import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VerseList } from "@/components/app/VerseList";
import { TOPICS, TOPIC_BY_SLUG } from "@/content/curated";
import { loadPassages } from "@/lib/scripture/passages";

export const dynamicParams = false;
export function generateStaticParams() {
  return TOPICS.map((t) => ({ slug: t.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return { title: TOPIC_BY_SLUG.get((await params).slug)?.name };
}

export default async function ThemePage({ params }: { params: Promise<{ slug: string }> }) {
  const t = TOPIC_BY_SLUG.get((await params).slug);
  if (!t) notFound();
  return <VerseList intro={t.blurb} passages={await loadPassages(t.refs)} />;
}
