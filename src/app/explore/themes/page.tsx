import type { Metadata } from "next";
import Link from "next/link";
import { TOPICS } from "@/content/curated";

export const metadata: Metadata = { title: "Explore by theme" };

export default function ThemesPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow"><Link href="/explore" className="hover:text-ink">Explore</Link> / Themes</p>
      <h1 className="display mt-3 text-5xl text-ink md:text-6xl">What is on your heart?</h1>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOPICS.map((t) => (
          <Link key={t.slug} href={`/explore/themes/${t.slug}`} className="group relative overflow-hidden rounded-3xl border border-line p-7 transition hover:bg-surface">
            <span className="absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-20 blur-2xl transition group-hover:opacity-40" style={{ background: t.tone }} />
            <span className="relative block font-display text-4xl text-ink">{t.name}</span>
            <span className="relative mt-2 block text-muted">{t.blurb}</span>
            <span className="relative mt-8 block text-xs uppercase tracking-[0.2em] text-faint">{t.refs.length} passages</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
