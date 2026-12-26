import type { Metadata } from "next";
import Link from "next/link";
import { BibleMap } from "./BibleMap";

export const metadata: Metadata = { title: "Bible maps", description: "Interactive map of biblical places and journeys." };

export default function MapsPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 app:px-4 app:pb-0 app:pt-1 md:px-8 md:pt-16">
      <p className="eyebrow app:hidden"><Link href="/explore" className="hover:text-ink">Explore</Link> / Maps</p>
      <h1 className="app:hidden display mt-3 text-5xl text-ink md:text-7xl">The lands of the Bible</h1>
      <p className="app:hidden mt-4 max-w-2xl font-serif text-lg text-muted">Tap a place to learn about it, or follow a journey across the ancient world. Coastlines are stylised and simplified.</p>
      <BibleMap />
    </div>
  );
}
