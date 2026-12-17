import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BookCover } from "@/components/bible/BookCover";
import { ChapterGrid } from "@/components/bible/ChapterGrid";
import { Reveal } from "@/components/ui/Reveal";
import { BOOKS, getBook } from "@/lib/bible/books";
import { getChapterExperience } from "@/lib/chapters";

export function generateStaticParams() {
  return BOOKS.map((b) => ({ book: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ book: string }> }): Promise<Metadata> {
  const book = getBook((await params).book);
  if (!book) return {};
  return { title: book.name, description: book.intro, openGraph: { title: `${book.name} · Bible Gallery`, description: book.intro } };
}

export default async function BookPage({ params }: { params: Promise<{ book: string }> }) {
  const book = getBook((await params).book);
  if (!book) notFound();
  const idx = BOOKS.indexOf(book);
  const prev = BOOKS[idx - 1];
  const next = BOOKS[idx + 1];
  const chapters = Array.from({ length: book.chapters }, (_, i) => {
    const x = getChapterExperience(book.id, i + 1)!;
    return { n: i + 1, title: x.entry?.title ?? null };
  });
  const guided = chapters.filter((c) => c.title).length;

  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <nav aria-label="Breadcrumb" className="mb-10 text-sm text-muted">
        <Link href="/bible" className="hover:text-ink">Library</Link> <span className="mx-2 opacity-50">/</span> {book.section}
      </nav>
      <div className="grid gap-12 md:grid-cols-[280px_1fr] md:gap-16">
        <Reveal className="mx-auto w-48 md:w-full">
          <BookCover book={book} size="lg" href={`/bible/${book.slug}/1`} />
        </Reveal>
        <Reveal delay={0.1}>
          <p className="eyebrow">{book.testament === "OT" ? "Old Testament" : "New Testament"} · {book.section}</p>
          <h1 className="display mt-3 text-6xl text-ink md:text-8xl">{book.name}</h1>
          <p className="mt-6 max-w-2xl font-serif text-xl leading-relaxed text-ink/85 md:text-2xl">{book.intro}</p>
          <dl className="mt-10 grid gap-x-10 gap-y-6 border-t border-line pt-8 sm:grid-cols-3">
            <div><dt className="eyebrow">Author</dt><dd className="mt-2 text-ink">{book.author}</dd></div>
            <div><dt className="eyebrow">Date</dt><dd className="mt-2 text-ink">{book.date}</dd></div>
            <div><dt className="eyebrow">Chapters</dt><dd className="mt-2 text-ink">{book.chapters}</dd></div>
          </dl>
          <div className="mt-8">
            <p className="eyebrow">Historical background</p>
            <p className="mt-2 max-w-2xl font-serif text-lg leading-relaxed text-muted">{book.background}</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {book.keyThemes.map((t) => <span key={t} className="rounded-full border border-line px-3 py-1 text-sm text-ink">{t}</span>)}
          </div>
          <Link href={`/bible/${book.slug}/1`} className="mt-10 inline-flex items-center gap-3 rounded-full bg-ink px-7 py-3.5 text-bg transition hover:opacity-90">
            Begin reading {book.name} <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
      </div>

      <section className="mt-24" aria-labelledby="chapters">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="chapters" className="display text-4xl text-ink">Chapters</h2>
          <p className="text-sm text-muted">{guided} of {book.chapters} chapter guides written · the rest are in preparation</p>
        </div>
        <ChapterGrid bookId={book.id} slug={book.slug} chapters={chapters} />
      </section>

      <nav className="mt-24 flex items-center justify-between border-t border-line pt-8 text-sm" aria-label="Adjacent books">
        {prev ? <Link href={`/bible/${prev.slug}`} className="group flex items-center gap-3 text-muted hover:text-ink"><ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" /> <span><span className="block text-xs">Previous book</span><span className="font-display text-2xl text-ink">{prev.name}</span></span></Link> : <span />}
        {next ? <Link href={`/bible/${next.slug}`} className="group flex items-center gap-3 text-right text-muted hover:text-ink"><span><span className="block text-xs">Next book</span><span className="font-display text-2xl text-ink">{next.name}</span></span> <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link> : <span />}
      </nav>
    </div>
  );
}
