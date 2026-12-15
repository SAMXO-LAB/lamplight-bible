import type { Metadata } from "next";
import { LibraryView } from "./LibraryView";

export const metadata: Metadata = { title: "Your library", robots: { index: false } };

export default function LibraryPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow">Personal Bible library</p>
      <h1 className="display mt-3 text-5xl text-ink md:text-6xl">Your library</h1>
      <p className="mt-4 max-w-2xl font-serif text-lg text-muted">Saved verses, collections, highlights, notes and bookmarks, gathered from your reading.</p>
      <div className="mt-12"><LibraryView /></div>
    </div>
  );
}
