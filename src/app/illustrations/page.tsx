import type { Metadata } from "next";
import Link from "next/link";
import { SceneArt } from "@/components/art/SceneArt";
import { ArtStatusBadge } from "@/components/art/ArtStatusBadge";
import { Reveal } from "@/components/ui/Reveal";
import { allChapterExperiences, coverageStats } from "@/lib/chapters";
import { chapterLabel } from "@/lib/bible/books";
import { IN_APP } from "@/lib/app/env";

export const metadata: Metadata = { title: "Chapter illustrations", description: "The visual experience of every chapter of the Bible." };

export default function IllustrationsPage() {
  const all = allChapterExperiences();
  const featured = all.filter((c) => c.entry);
  const s = coverageStats();
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <Reveal>
        <p className="eyebrow">Chapter visualizations</p>
        <h1 className="display mt-3 text-5xl text-ink md:text-7xl">Every chapter,<br /><span className="italic text-muted">its own world.</span></h1>
        <p className="mt-6 max-w-3xl font-serif text-lg leading-relaxed text-muted">
          Each of the {s.total.toLocaleString()} chapters has its own atmospheric scene, generated from the chapter itself so no two are alike, and an animated picture story on its chapter page. Commissioned fine-art illustrations will replace them chapter by chapter. Today {s.artApproved} are finished and {s.guides} chapters have written guides.{!IN_APP && <>{" "}<Link href="/admin/chapters" className="text-ink underline underline-offset-4">See the full status of every chapter</Link>.</>}
        </p>
      </Reveal>
      <div className="mt-14 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {featured.map((c, i) => (
          <Reveal key={c.id} delay={(i % 3) * 0.05}>
            <Link href={`/bible/${c.book.slug}/${c.chapter}`} className="group block">
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
                <SceneArt scene={c.scene} seed={c.seed} anchor="bottom" className="h-full w-full transition duration-[1400ms] group-hover:scale-[1.04]" title={c.entry!.title} />
              </div>
              <p className="mt-4 text-xs uppercase tracking-[0.2em] text-muted">{chapterLabel(c.book, c.chapter)}</p>
              <p className="mt-1 font-display text-2xl text-ink">{c.entry!.title}</p>
              <div className="mt-2"><ArtStatusBadge status={c.art.status} /></div>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
