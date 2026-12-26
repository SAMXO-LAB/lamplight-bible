import type { Metadata } from "next";
import { SearchView } from "@/components/search/SearchView";

export const metadata: Metadata = { title: "Search the Bible", description: "Search books, chapters, verses, words, phrases and topics." };

// A static page, so it opens at once; the results come from /api/search.
export default function SearchPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-10 pt-12 app:px-4 app:pb-0 app:pt-1 md:px-8 md:pt-16">
      <p className="eyebrow app:hidden">Search</p>
      <h1 className="app:hidden display mt-3 text-5xl text-ink md:text-6xl">Search the Scriptures</h1>
      <SearchView />
    </div>
  );
}
