import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChapterNumbers } from "@/components/app/BookPicker";
import { BOOKS, getBook } from "@/lib/bible/books";

export const dynamicParams = false;
export function generateStaticParams() {
  return BOOKS.map((b) => ({ book: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ book: string }> }): Promise<Metadata> {
  return { title: getBook((await params).book)?.name };
}

export default async function BookPage({ params }: { params: Promise<{ book: string }> }) {
  const book = getBook((await params).book);
  if (!book) notFound();
  return (
    <div className="app-page">
      <p className="mb-5 mt-1 px-1 text-[0.95rem] leading-relaxed text-muted">{book.intro}</p>
      <ChapterNumbers book={book} />
      <details className="app-card app-details mt-6">
        <summary>About this book</summary>
        <dl className="space-y-3 px-4 pb-4 text-[0.95rem] leading-relaxed text-ink">
          <div><dt className="text-[0.82rem] text-muted">Author</dt><dd>{book.author}</dd></div>
          <div><dt className="text-[0.82rem] text-muted">Date</dt><dd>{book.date}</dd></div>
          <div><dt className="text-[0.82rem] text-muted">Background</dt><dd>{book.background}</dd></div>
        </dl>
      </details>
    </div>
  );
}
