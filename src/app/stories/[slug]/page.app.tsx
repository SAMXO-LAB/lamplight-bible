import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookOpen, Play } from "lucide-react";
import Link from "next/link";
import { StoryPicture } from "@/components/app/StoryPicture";
import { Group, Row } from "@/components/app/ui";
import { STORIES, STORY_BY_SLUG } from "@/content/stories";
import { chapterLabel } from "@/lib/bible/books";
import { parseChapterId } from "@/lib/chapters";

export const dynamicParams = false;
export function generateStaticParams() {
  return STORIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return { title: STORY_BY_SLUG.get((await params).slug)?.title };
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const story = STORY_BY_SLUG.get((await params).slug);
  if (!story) notFound();
  const start = parseChapterId(story.start)!;
  const href = `/bible/${start.book.slug}/${start.chapter}`;
  const label = chapterLabel(start.book, start.chapter);
  return (
    <article className="app-page">
      <StoryPicture story={story} className="rounded-2xl" />
      <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
        <Link href={href} className="app-main whitespace-nowrap"><BookOpen className="h-[18px] w-[18px]" aria-hidden /> Read {label}</Link>
        <Link href={`${href}#chapter-film`} className="app-press app-card flex min-h-12 items-center justify-center gap-2 rounded-full! px-7 font-semibold text-ink"><Play className="h-4 w-4 fill-current text-accent" aria-hidden /> Watch</Link>
      </div>
      <p className="mt-5 px-1 text-[0.85rem] text-muted">{story.passage}</p>
      <div className="mt-2 space-y-4 px-1 font-serif text-[1.18rem] leading-[1.65] text-ink">
        {story.summary.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
      </div>
      <p className="mt-3 px-1 text-[0.8rem] text-faint">Retold in short for Bible Comet. The full story is in the Bible.</p>
      <section className="app-card mt-6 p-4">
        <h2 className="text-[0.82rem] font-medium text-muted">What it teaches</h2>
        <ul className="mt-2 space-y-2 text-[1rem] leading-snug text-ink">{story.lessons.map((l) => <li key={l} className="flex gap-2.5"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{l}</li>)}</ul>
      </section>
      <Group title="Read more">
        {story.related.map((id) => parseChapterId(id)).filter((r) => r !== null).map((r) => <Row key={`${r.book.id}${r.chapter}`} href={`/bible/${r.book.slug}/${r.chapter}`} label={chapterLabel(r.book, r.chapter)} />)}
      </Group>
    </article>
  );
}
