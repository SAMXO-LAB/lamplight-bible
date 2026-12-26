import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SceneArt } from "@/components/art/SceneArt";
import { PassageList } from "@/components/verse/PassageList";
import { CURATED_COLLECTIONS } from "@/content/curated";
import { hash } from "@/lib/chapters";
import { loadPassages } from "@/lib/scripture/passages";

export const revalidate = 86400;
export function generateStaticParams() {
  return CURATED_COLLECTIONS.map((c) => ({ slug: c.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = (await params).slug;
  const col = CURATED_COLLECTIONS.find((x) => x.slug === s);
  return col ? { title: col.title, description: col.subtitle } : {};
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const s = (await params).slug;
  const c = CURATED_COLLECTIONS.find((x) => x.slug === s);
  if (!c) notFound();
  const passages = await loadPassages(c.refs);
  return (
    <div>
      <div className="relative mx-auto mt-6 max-w-7xl overflow-hidden px-5 md:px-8">
        <div className="relative aspect-[16/7] overflow-hidden rounded-[28px]">
          <SceneArt scene={c.scene} seed={hash(c.slug)} animated className="absolute inset-0 h-full w-full" anchor="bottom" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="absolute bottom-0 p-8 text-[#fbf3e2] md:p-12">
            <p className="text-[0.7rem] uppercase tracking-[0.3em] opacity-80"><Link href="/explore" className="hover:underline">Verse collection</Link></p>
            <h1 className="display mt-3 text-5xl md:text-7xl">{c.title}</h1>
            <p className="mt-2 text-lg opacity-85">{c.subtitle}</p>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-4xl px-5 pt-14 md:px-8"><PassageList passages={passages} /></div>
      <div className="mx-auto mt-14 flex max-w-4xl flex-wrap gap-2 px-5 md:px-8">
        {CURATED_COLLECTIONS.filter((x) => x.slug !== c.slug).map((x) => <Link key={x.slug} href={`/explore/collections/${x.slug}`} className="rounded-full border border-line px-4 py-2 text-sm text-ink hover:bg-ink/5">{x.title}</Link>)}
      </div>
    </div>
  );
}
