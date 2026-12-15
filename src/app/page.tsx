import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SceneArt } from "@/components/art/SceneArt";
import { GalleryStrip, Hero, type GalleryFrame } from "@/components/home/Hero";
import { HeroWallpaper } from "@/components/home/HeroWallpaper";
import { ChristmasStory } from "@/components/home/ChristmasStory";
import { isChristmasSeason } from "@/lib/themes";
import { getChapterStory, storyCoverage } from "@/content/storyboards";
import { BOOK_BY_ID } from "@/lib/bible/books";
import { ContinueReading } from "@/components/home/ContinueReading";
import { ReadingJourney } from "@/components/home/ReadingJourney";
import { BookShelf } from "@/components/bible/BookShelf";
import { StoryCard } from "@/components/stories/StoryCard";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VerseActions } from "@/components/verse/VerseActions";
import { CHAPTER_OF_THE_DAY_POOL, CURATED_COLLECTIONS, DAILY_VERSES, HERO_VERSES, TOPICS } from "@/content/curated";
import { STORY_BY_SLUG } from "@/content/stories";
import { pickDaily, refHref } from "@/lib/bible/refs";
import { chapterLabel } from "@/lib/bible/books";
import { getChapterExperience, hash, parseChapterId } from "@/lib/chapters";
import { loadPassage } from "@/lib/scripture/passages";

export const revalidate = 3600;

/** Chapters hung on the homepage gallery wall: [book, chapter, scene index, title]. */
const GALLERY: [string, number, number, string][] = [
  ["EXO", 14, 2, "The Red Sea parts"],
  ["LUK", 2, 1, "Glory to God in the highest"],
  ["1SA", 17, 3, "David and Goliath"],
  ["MAT", 28, 1, "He is risen"],
  ["GEN", 7, 0, "Into the ark"],
  ["DAN", 6, 3, "Daniel and the lions"],
  ["JON", 2, 0, "Jonah prays"],
];

function galleryFrames(christmas: boolean): GalleryFrame[] {
  // In the Christmas season the Nativity hangs first.
  const list: typeof GALLERY = christmas ? [["LUK", 2, 0, "Born in Bethlehem"], ...GALLERY.filter(([b, c]) => !(b === "LUK" && c === 2))] : GALLERY;
  return list.flatMap(([bookId, chapter, i, title]) => {
    const panel = getChapterStory(bookId, chapter)?.panels[i];
    const book = BOOK_BY_ID.get(bookId);
    if (!panel || !book) return [];
    return [{ href: `/bible/${book.slug}/${chapter}`, label: `${book.name} ${chapter}`, caption: title, src: `/art/scene/${book.slug}/${chapter}/${i}.svg` }];
  });
}

const FEATURED_STORIES = ["creation", "red-sea", "david-goliath", "nativity", "prodigal-son", "new-jerusalem"];

export default async function HomePage() {
  const heroRef = pickDaily(HERO_VERSES, 3);
  const dailyRef = pickDaily(DAILY_VERSES);
  const [hero, daily] = await Promise.all([loadPassage(heroRef), loadPassage(dailyRef)]);
  const cotdId = pickDaily(CHAPTER_OF_THE_DAY_POOL, 7);
  const cotdLoc = parseChapterId(cotdId)!;
  const cotd = getChapterExperience(cotdLoc.book.id, cotdLoc.chapter)!;
  const christmas = isChristmasSeason();
  const gallery = galleryFrames(christmas);
  const coverage = storyCoverage();

  return (
    <>
      {hero && (
        <Hero
          art={<HeroWallpaper />}
          verse={hero.text}
          reference={hero.reference}
          href={refHref(heroRef)}
          abbreviation={hero.translation.abbreviation}
          gallery={gallery.slice(0, 4)}
          chapters={coverage.chapters}
          scenes={coverage.scenes}
          christmas={christmas}
        />
      )}
      <GalleryStrip gallery={gallery} />
      {christmas && <ChristmasStory />}

      {/* A. Verse of the Day */}
      {daily && (
        <section className="mx-auto max-w-7xl px-5 pt-24 md:px-8 md:pt-32" aria-labelledby="votd">
          <Reveal>
            <div className="relative overflow-hidden rounded-[28px]">
              <SceneArt scene={{ motif: "none", time: "dusk", water: true }} seed={hash(`votd-${dailyRef}`)} className="absolute inset-0 h-full w-full" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/10" />
              <div className="relative grid gap-10 px-7 py-14 text-[#fbf3e2] md:grid-cols-[1fr_auto] md:items-end md:px-14 md:py-20">
                <div className="max-w-3xl">
                  <p id="votd" className="text-[0.7rem] uppercase tracking-[0.32em] opacity-80">Verse of the Day</p>
                  <blockquote className="mt-6">
                    <p className="font-serif text-2xl italic leading-relaxed md:text-[2.1rem] md:leading-[1.5]">“{daily.text}”</p>
                    <footer className="mt-6 text-sm tracking-wide opacity-85">
                      <Link href={refHref(dailyRef)} className="hover:underline">{daily.reference}</Link> · {daily.translation.abbreviation}
                    </footer>
                  </blockquote>
                </div>
                <VerseActions refId={dailyRef} reference={daily.reference} text={daily.text} abbreviation={daily.translation.abbreviation} href={refHref(dailyRef)} tone="light" />
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* B. Continue Reading */}
      <section className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
        <Reveal>
          <SectionHeading eyebrow="Continue reading" title="Your place in the story" />
          <ContinueReading />
        </Reveal>
      </section>

      {/* C. Explore the Bible */}
      <section className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
        <Reveal>
          <SectionHeading eyebrow="The library" title="Sixty-six books, one story" intro="From the first light of Genesis to the New Jerusalem. Choose a book to read its introduction and chapters." href="/bible" cta="Open the library" />
          <BookShelf />
        </Reveal>
      </section>

      {/* D. Featured Stories */}
      <section className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
        <Reveal>
          <SectionHeading eyebrow="Bible stories" title="Stories that shaped the world" href="/stories" cta="All stories" />
        </Reveal>
        <div className="grid gap-5 md:grid-cols-3 md:grid-rows-[auto_auto]">
          {FEATURED_STORIES.map((s, i) => {
            const story = STORY_BY_SLUG.get(s)!;
            return (
              <Reveal key={s} delay={i * 0.06} className={i === 0 ? "md:col-span-2 md:row-span-2 [&>a]:h-full" : ""}>
                <StoryCard story={story} large={i === 0} />
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* E. Explore by Theme */}
      <section className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
        <Reveal>
          <SectionHeading eyebrow="Explore by theme" title="What is on your heart?" intro="Gathered passages for the seasons of the soul." href="/explore/themes" cta="All themes" />
        </Reveal>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {TOPICS.slice(0, 10).map((t, i) => (
            <Reveal key={t.slug} delay={i * 0.03}>
              <Link href={`/explore/themes/${t.slug}`} className="group relative flex aspect-[5/4] flex-col justify-end overflow-hidden rounded-2xl border border-line bg-surface p-5 transition hover:border-transparent">
                <span className="absolute inset-0 opacity-0 transition duration-700 group-hover:opacity-100" style={{ background: `radial-gradient(120% 90% at 100% 0%, ${t.tone}33, transparent 60%)` }} />
                <span className="absolute right-5 top-5 h-2 w-2 rounded-full" style={{ background: t.tone }} />
                <span className="relative font-display text-3xl text-ink">{t.name}</span>
                <span className="relative mt-1 line-clamp-2 text-xs text-muted">{t.blurb}</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* F. Daily Inspiration */}
      <section className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
        <Reveal>
          <SectionHeading eyebrow="Daily inspiration" title="Chapter of the Day" />
        </Reveal>
        <Reveal>
          <Link href={`/bible/${cotd.book.slug}/${cotd.chapter}`} className="group grid overflow-hidden rounded-[28px] border border-line bg-surface md:grid-cols-[1.2fr_1fr]">
            <div className="relative aspect-[16/10] md:aspect-auto">
              <SceneArt scene={cotd.scene} seed={cotd.seed} className="absolute inset-0 h-full w-full transition duration-[1400ms] group-hover:scale-[1.03]" title={cotd.entry?.title} />
            </div>
            <div className="p-8 md:p-12">
              <p className="eyebrow">{chapterLabel(cotd.book, cotd.chapter)}</p>
              <h3 className="display mt-3 text-4xl text-ink md:text-5xl">{cotd.entry?.title}</h3>
              <p className="mt-5 font-serif text-lg leading-relaxed text-muted">{cotd.entry?.overview}</p>
              <p className="mt-6 flex flex-wrap gap-2">
                {cotd.entry?.themes.map((t) => <span key={t} className="rounded-full bg-ink/5 px-3 py-1 text-xs text-ink">{t}</span>)}
              </p>
              <span className="mt-8 inline-flex items-center gap-2 text-sm text-ink">Read the chapter <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
            </div>
          </Link>
        </Reveal>
        <div className="mt-6 flex snap-x gap-4 overflow-x-auto pb-2 no-scrollbar">
          {CURATED_COLLECTIONS.map((c) => (
            <Link key={c.slug} href={`/explore/collections/${c.slug}`} className="group relative w-[78%] shrink-0 snap-start overflow-hidden rounded-2xl sm:w-[42%] lg:w-[31%]">
              <div className="aspect-[16/10]">
                <SceneArt scene={c.scene} seed={hash(c.slug)} className="h-full w-full transition duration-[1400ms] group-hover:scale-[1.04]" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute bottom-0 p-5 text-[#fbf3e2]">
                <p className="font-display text-2xl">{c.title}</p>
                <p className="text-sm opacity-80">{c.subtitle} · {c.refs.length} passages</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* G. Reading Journey */}
      <section className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
        <Reveal>
          <SectionHeading eyebrow="Reading journey" title="Every chapter, one step at a time" href="/profile" cta="Your statistics" />
          <ReadingJourney />
        </Reveal>
      </section>
    </>
  );
}
