import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SceneArt } from "@/components/art/SceneArt";
import { ArtStatusBadge } from "@/components/art/ArtStatusBadge";
import { VerseActions } from "@/components/verse/VerseActions";
import { CHAPTER_OF_THE_DAY_POOL, DAILY_VERSES } from "@/content/curated";
import { chapterHref, chapterLabel, dayIndex, pickDaily, refHref } from "@/lib/bible/refs";
import { getChapterExperience, parseChapterId } from "@/lib/chapters";
import { loadPassage, loadPassages } from "@/lib/scripture/passages";
import { TodayInPlans } from "./TodayInPlans";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Daily reading",
  description: "Today’s verse, the Chapter of the Day, and your reading plan for today.",
};

export default async function DailyPage() {
  const verseRef = pickDaily(DAILY_VERSES);
  const cotdId = pickDaily(CHAPTER_OF_THE_DAY_POOL, 7);
  const loc = parseChapterId(cotdId)!;
  const cotd = getChapterExperience(loc.book.id, loc.chapter)!;
  const keyRefs = (cotd.entry?.keyVerses ?? []).slice(0, 3).map((v) => `${cotd.id}.${v}`);
  const [verse, keyPassages] = await Promise.all([loadPassage(verseRef), loadPassages(keyRefs)]);

  // The last six days of verses, so a missed day is never lost.
  const earlier = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.now() - (i + 1) * 86400000);
    return { date: d, ref: DAILY_VERSES[dayIndex(d) % DAILY_VERSES.length] };
  });
  const earlierPassages = await loadPassages(earlier.map((e) => e.ref));
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow">Daily reading · {today}</p>
      <h1 className="display mt-3 text-5xl text-ink md:text-7xl">Today’s bread</h1>

      {verse && (
        <section className="relative mt-10 overflow-hidden rounded-[28px]" aria-labelledby="votd">
          <SceneArt scene={{ motif: "none", time: "dawn", water: true }} seed={cotd.seed ^ 0x51} className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/15" />
          <div className="relative grid gap-8 px-7 py-14 text-[#fbf3e2] md:grid-cols-[1fr_auto] md:items-end md:px-14">
            <blockquote className="max-w-3xl">
              <p id="votd" className="text-[0.7rem] uppercase tracking-[0.32em] opacity-80">Verse of the Day</p>
              <p className="mt-5 font-serif text-2xl italic leading-relaxed md:text-[2rem] md:leading-[1.5]">“{verse.text}”</p>
              <footer className="mt-5 text-sm opacity-85"><Link href={refHref(verseRef)} className="hover:underline">{verse.reference}</Link> · {verse.translation.abbreviation}</footer>
            </blockquote>
            <VerseActions refId={verseRef} reference={verse.reference} text={verse.text} abbreviation={verse.translation.abbreviation} href={refHref(verseRef)} tone="light" />
          </div>
        </section>
      )}

      <section className="mt-20">
        <p className="eyebrow mb-4">Your plans today</p>
        <TodayInPlans />
      </section>

      <section className="mt-20 grid gap-10 md:grid-cols-[1.1fr_1fr] md:items-center">
        <Link href={chapterHref(cotd.book, cotd.chapter)} className="group relative block aspect-[4/3] overflow-hidden rounded-[28px]">
          <SceneArt scene={cotd.scene} seed={cotd.seed} anchor="bottom" className="absolute inset-0 h-full w-full transition duration-[1.6s] group-hover:scale-[1.03]" title={cotd.entry?.title ?? chapterLabel(cotd.book, cotd.chapter)} />
          <span className="absolute left-4 top-4"><ArtStatusBadge status={cotd.art.status} /></span>
        </Link>
        <div>
          <p className="eyebrow">Chapter of the Day</p>
          <h2 className="display mt-3 text-4xl text-ink md:text-5xl">{chapterLabel(cotd.book, cotd.chapter)}</h2>
          {cotd.entry && <p className="mt-1 font-display text-2xl italic text-muted">{cotd.entry.title}</p>}
          {cotd.entry && <p className="mt-5 font-serif text-lg leading-relaxed text-ink/85">{cotd.entry.overview}</p>}
          {keyPassages.length > 0 && (
            <ul className="mt-6 space-y-3 border-l border-line pl-5">
              {keyPassages.map((p) => (
                <li key={p.ref} className="font-serif text-ink/85"><span className="italic">“{p.text}”</span> <Link href={refHref(p.ref)} className="text-sm text-muted hover:text-ink">{p.reference}</Link></li>
              ))}
            </ul>
          )}
          <Link href={chapterHref(cotd.book, cotd.chapter)} className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-bg">Read the chapter <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      {earlierPassages.length > 0 && (
        <section className="mt-24">
          <p className="eyebrow mb-5">Earlier this week</p>
          <ul className="grid gap-3 md:grid-cols-2">
            {earlier.map((e) => {
              const p = earlierPassages.find((x) => x.ref === e.ref);
              if (!p) return null;
              return (
                <li key={e.date.toISOString()}>
                  <Link href={refHref(e.ref)} className="block rounded-2xl border border-line p-5 transition hover:bg-surface">
                    <p className="text-xs uppercase tracking-[0.2em] text-faint">{e.date.toLocaleDateString("en-US", { weekday: "long" })}</p>
                    <p className="mt-2 line-clamp-3 font-serif text-ink/85">“{p.text}”</p>
                    <p className="mt-2 text-sm text-muted">{p.reference}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
