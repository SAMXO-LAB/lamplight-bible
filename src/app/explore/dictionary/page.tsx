import type { Metadata } from "next";
import Link from "next/link";
import { DictionaryView } from "./DictionaryView";

export const metadata: Metadata = { title: "Bible dictionary", description: "Important biblical words, places and concepts explained." };

export default function DictionaryPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-10 pt-12 app:px-4 app:pb-0 app:pt-1 md:px-8 md:pt-16">
      <p className="eyebrow app:hidden"><Link href="/explore" className="hover:text-ink">Explore</Link> / Dictionary</p>
      <h1 className="app:hidden display mt-3 text-5xl text-ink md:text-7xl">A small Bible dictionary</h1>
      <DictionaryView />
    </div>
  );
}
