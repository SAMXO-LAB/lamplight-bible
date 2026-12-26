import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VerseList } from "@/components/app/VerseList";
import { CURATED_COLLECTIONS } from "@/content/curated";
import { loadPassages } from "@/lib/scripture/passages";

export const dynamicParams = false;
export function generateStaticParams() {
  return CURATED_COLLECTIONS.map((c) => ({ slug: c.slug }));
}
const find = async (params: Promise<{ slug: string }>) => { const { slug } = await params; return CURATED_COLLECTIONS.find((c) => c.slug === slug); };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return { title: (await find(params))?.title };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await find(params);
  if (!c) notFound();
  return <VerseList intro={c.subtitle} passages={await loadPassages(c.refs)} />;
}
