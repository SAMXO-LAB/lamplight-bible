import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PassageList } from "@/components/verse/PassageList";
import { TOPICS, TOPIC_BY_SLUG } from "@/content/curated";
import { loadPassages } from "@/lib/scripture/passages";

export const revalidate = 86400;
export function generateStaticParams() {
  return TOPICS.map((t) => ({ slug: t.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = TOPIC_BY_SLUG.get((await params).slug);
  return t ? { title: `Bible verses about ${t.name.toLowerCase()}`, description: t.blurb } : {};
}

export default async function ThemePage({ params }: { params: Promise<{ slug: string }> }) {
  const t = TOPIC_BY_SLUG.get((await params).slug);
  if (!t) notFound();
  const passages = await loadPassages(t.refs);
  const others = TOPICS.filter((x) => x.slug !== t.slug);
  return (
    <div className="mx-auto max-w-4xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow"><Link href="/explore/themes" className="hover:text-ink">Themes</Link></p>
      <h1 className="display mt-3 text-6xl text-ink md:text-8xl" style={{ color: t.tone }}>{t.name}</h1>
      <p className="mt-4 font-serif text-xl text-muted">{t.blurb}</p>
      <div className="mt-14"><PassageList passages={passages} /></div>
      <div className="mt-16 flex flex-wrap gap-2">
        {others.map((o) => <Link key={o.slug} href={`/explore/themes/${o.slug}`} className="rounded-full border border-line px-4 py-2 text-sm text-ink hover:bg-ink/5">{o.name}</Link>)}
      </div>
    </div>
  );
}
