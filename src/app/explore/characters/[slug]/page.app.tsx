import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryPicture } from "@/components/app/StoryPicture";
import { Group, Row } from "@/components/app/ui";
import { CHARACTERS } from "@/content/explore";
import { STORY_BY_SLUG } from "@/content/stories";
import { chapterLabel } from "@/lib/bible/books";
import { parseChapterId } from "@/lib/chapters";

export const dynamicParams = false;
export function generateStaticParams() {
  return CHARACTERS.map((c) => ({ slug: c.slug }));
}
const find = async (params: Promise<{ slug: string }>) => { const { slug } = await params; return CHARACTERS.find((c) => c.slug === slug); };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return { title: (await find(params))?.name };
}

export default async function PersonPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await find(params);
  if (!c) notFound();
  const stories = c.story.flatMap((s) => STORY_BY_SLUG.get(s) ?? []);
  return (
    <article className="app-page">
      {stories[0] && <StoryPicture story={stories[0]} className="rounded-2xl" />}
      <p className="mt-4 px-1 text-[0.95rem] font-medium text-accent">{c.title}</p>
      <div className="mt-2 space-y-3 px-1 text-[1.02rem] leading-relaxed text-ink">{c.bio.map((b) => <p key={b.slice(0, 24)}>{b}</p>)}</div>
      {stories.length > 0 && <Group title="Stories">{stories.map((s) => <Row key={s.slug} href={`/stories/${s.slug}`} label={s.title} note={s.passage} />)}</Group>}
      <Group title="Chapters">
        {c.chapters.flatMap((id) => parseChapterId(id) ?? []).map((r) => <Row key={`${r.book.id}${r.chapter}`} href={`/bible/${r.book.slug}/${r.chapter}`} label={chapterLabel(r.book, r.chapter)} />)}
      </Group>
    </article>
  );
}
