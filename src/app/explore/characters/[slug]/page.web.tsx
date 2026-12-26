import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SceneArt } from "@/components/art/SceneArt";
import { StoryCard } from "@/components/stories/StoryCard";
import { CHARACTERS } from "@/content/explore";
import { STORY_BY_SLUG } from "@/content/stories";
import { chapterLabel } from "@/lib/bible/books";
import { parseChapterId } from "@/lib/chapters";

export function generateStaticParams() {
  return CHARACTERS.map((c) => ({ slug: c.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = CHARACTERS.find((x) => x.slug === slug);
  return c ? { title: c.name, description: c.bio[0] } : {};
}

export default async function CharacterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = CHARACTERS.find((x) => x.slug === slug);
  if (!c) notFound();
  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow"><Link href="/explore/characters" className="hover:text-ink">Characters</Link> / {c.era}</p>
      <div className="mt-8 grid gap-12 md:grid-cols-[1fr_1.2fr]">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[28px]">
          <SceneArt scene={c.scene} seed={c.seed} animated anchor="bottom" className="h-full w-full" title={`Atmospheric scene for ${c.name}`} />
        </div>
        <div>
          <h1 className="display text-6xl text-ink md:text-8xl">{c.name}</h1>
          <p className="mt-2 font-display text-2xl italic text-muted">{c.title}</p>
          {c.bio.map((b, i) => <p key={i} className="mt-6 font-serif text-xl leading-relaxed text-ink/85">{b}</p>)}
          <p className="eyebrow mb-3 mt-10">Read their chapters</p>
          <div className="flex flex-wrap gap-2">
            {c.chapters.map((id) => {
              const r = parseChapterId(id);
              return r ? <Link key={id} href={`/bible/${r.book.slug}/${r.chapter}`} className="rounded-full border border-line px-4 py-2 text-sm text-ink hover:bg-ink/5">{chapterLabel(r.book, r.chapter)}</Link> : null;
            })}
          </div>
        </div>
      </div>
      {c.story.length > 0 && (
        <section className="mt-20">
          <p className="eyebrow mb-6">Their stories</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{c.story.map((s) => STORY_BY_SLUG.get(s)).filter(Boolean).map((s) => <StoryCard key={s!.slug} story={s!} />)}</div>
        </section>
      )}
    </div>
  );
}
