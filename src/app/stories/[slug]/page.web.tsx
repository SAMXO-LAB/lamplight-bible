import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { SceneArt } from "@/components/art/SceneArt";
import { StoryCard } from "@/components/stories/StoryCard";
import { Reveal } from "@/components/ui/Reveal";
import { chapterLabel } from "@/lib/bible/books";
import { parseChapterId } from "@/lib/chapters";
import { STORIES, STORY_BY_SLUG } from "@/content/stories";

export function generateStaticParams() {
  return STORIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = STORY_BY_SLUG.get((await params).slug);
  return s ? { title: s.title, description: s.summary[0] } : {};
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const story = STORY_BY_SLUG.get((await params).slug);
  if (!story) notFound();
  const start = parseChapterId(story.start)!;
  const more = STORIES.filter((s) => s.category === story.category && s.slug !== story.slug).concat(STORIES.filter((s) => s.category !== story.category)).slice(0, 3);
  return (
    <article>
      <header className="relative isolate -mt-16 flex min-h-[78vh] items-end overflow-hidden md:-mt-[72px]">
        <SceneArt scene={story.scene} seed={story.seed} animated anchor="bottom" className="absolute inset-0 -z-10 h-full w-full" title={`Atmospheric scene for ${story.title}`} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/20 to-black/10" />
        <div className="mx-auto w-full max-w-5xl px-5 pb-16 text-[#fbf3e2] md:px-8">
          <p className="text-[0.7rem] uppercase tracking-[0.3em] opacity-80"><Link href="/stories" className="hover:underline">Bible stories</Link> · {story.category}</p>
          <h1 className="display mt-4 text-5xl md:text-7xl">{story.title}</h1>
          <p className="mt-4 text-lg opacity-85">{story.passage}</p>
        </div>
      </header>
      <div className="mx-auto grid max-w-5xl gap-14 px-5 pt-16 md:grid-cols-[1fr_260px] md:px-8">
        <div>
          {story.summary.map((p, i) => (
            <Reveal key={i}><p className={`mb-6 font-serif text-xl leading-[1.8] text-ink/90 md:text-[1.35rem] ${i === 0 ? "dropcap" : ""}`}>{p}</p></Reveal>
          ))}
          <p className="mt-2 text-xs text-faint">A summary retelling written for Bible Comet. Read the full account in Scripture.</p>
          <Link href={`/bible/${start.book.slug}/${start.chapter}`} className="mt-10 inline-flex items-center gap-3 rounded-full bg-ink px-7 py-3.5 text-bg">Read {chapterLabel(start.book, start.chapter)} <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <aside className="space-y-10">
          <div>
            <p className="eyebrow mb-3">Main characters</p>
            <ul className="flex flex-wrap gap-2">{story.characters.map((c) => <li key={c} className="rounded-full border border-line px-3 py-1.5 text-sm text-ink">{c}</li>)}</ul>
          </div>
          <div>
            <p className="eyebrow mb-3">Lessons</p>
            <ul className="space-y-3">{story.lessons.map((l) => <li key={l} className="border-l-2 border-accent pl-3 font-serif text-lg text-ink/90">{l}</li>)}</ul>
          </div>
          <div>
            <p className="eyebrow mb-3">Related chapters</p>
            <ul className="flex flex-wrap gap-2">
              {story.related.map((id) => {
                const r = parseChapterId(id);
                return r ? <li key={id}><Link href={`/bible/${r.book.slug}/${r.chapter}`} className="inline-block rounded-full bg-ink/5 px-3 py-1.5 text-sm text-ink hover:bg-ink/10">{chapterLabel(r.book, r.chapter)}</Link></li> : null;
              })}
            </ul>
          </div>
        </aside>
      </div>
      <section className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
        <p className="eyebrow mb-6">Continue exploring</p>
        <div className="grid gap-5 sm:grid-cols-3">{more.map((s) => <StoryCard key={s.slug} story={s} />)}</div>
      </section>
    </article>
  );
}
