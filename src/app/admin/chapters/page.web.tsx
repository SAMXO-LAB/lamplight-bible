import type { Metadata } from "next";
import { allChapterExperiences } from "@/lib/chapters";
import { applyOverrides, getAllOverrides } from "@/lib/chapters-live";
import { chapterLabel } from "@/lib/bible/books";
import { ChapterAdmin, type AdminRow } from "./ChapterAdmin";

export const metadata: Metadata = { title: "Chapter content studio", robots: { index: false, follow: false } };
export const revalidate = 60;

export default async function AdminChaptersPage() {
  const { content, art } = await getAllOverrides();
  const rows: AdminRow[] = allChapterExperiences().map((x) => {
    const e = applyOverrides(x, content.get(x.id), art.get(x.id));
    return {
      id: e.id,
      bookId: e.book.id,
      bookName: e.book.name,
      slug: e.book.slug,
      testament: e.book.testament,
      chapter: e.chapter,
      label: chapterLabel(e.book, e.chapter),
      title: e.entry?.title ?? null,
      overview: e.entry?.overview ?? "",
      events: e.entry?.events ?? [],
      characters: e.entry?.characters ?? [],
      themes: e.entry?.themes ?? [],
      keyVerses: e.entry?.keyVerses ?? [],
      reflection: e.entry?.reflection ?? "",
      related: e.entry?.related ?? [],
      content: e.contentStatus,
      art: e.art.status,
      artSrc: e.art.src ?? null,
      artist: e.art.artist ?? "",
      brief: e.brief,
      seed: e.seed,
      scene: e.scene,
    };
  });
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow">Content studio</p>
      <h1 className="display mt-3 text-5xl text-ink md:text-6xl">All 1,189 chapters</h1>
      <p className="mt-4 max-w-3xl font-serif text-lg text-muted">Every chapter's guide and illustration status in one place. Anyone can view this page; only accounts with the editor role can save changes.</p>
      <ChapterAdmin rows={rows} />
    </div>
  );
}
