import Link from "next/link";
import type { ReactNode } from "react";
import { Hero } from "@/components/home/Hero";
import { HeroWallpaper } from "@/components/home/HeroWallpaper";
import { ChristmasStory } from "@/components/home/ChristmasStory";
import { ContinueReading } from "@/components/home/ContinueReading";
import { BookCover } from "@/components/bible/BookCover";
import { StoryCard } from "@/components/stories/StoryCard";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VerseActions } from "@/components/verse/VerseActions";
import { DAILY_VERSES } from "@/content/curated";
import { STORY_BY_SLUG } from "@/content/stories";
import { BOOK_BY_ID } from "@/lib/bible/books";
import { pickDaily, refHref } from "@/lib/bible/refs";
import { loadPassage } from "@/lib/scripture/passages";
import { isChristmasSeason } from "@/lib/themes";

export const revalidate = 3600;

const FEATURED_STORIES = ["creation", "red-sea", "prodigal-son"];
/** A first shelf of well-loved books; phones show the first six. The rest are one tap away in the library. */
const FEATURED_BOOKS = ["GEN", "PSA", "PRO", "MAT", "JHN", "ROM", "ISA", "REV"];

function Section({ children, label }: { children: ReactNode; label?: string }) {
  return <section aria-label={label} className="mx-auto max-w-7xl px-5 pt-24 md:px-8 md:pt-36">{children}</section>;
}

/**
 * The homepage keeps to a few calm sections. Themes, collections, the chapter of the day and
 * reading statistics live on their own pages (Explore, Daily reading, Profile).
 */
export default async function HomePage() {
  const dailyRef = pickDaily(DAILY_VERSES);
  const daily = await loadPassage(dailyRef);

  return (
    <>
      <Hero art={<HeroWallpaper themed />} />

      {daily && (
        <Section label="Verse of the day">
          <Reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <p className="eyebrow">Verse of the day</p>
            <blockquote className="mt-7">
              <p className="font-serif text-2xl italic leading-relaxed text-ink md:text-[2.1rem] md:leading-[1.5]">“{daily.text}”</p>
              <footer className="mt-6 text-sm tracking-wide text-muted">
                <Link href={refHref(dailyRef)} className="hover:text-ink hover:underline">{daily.reference}</Link> · {daily.translation.abbreviation}
              </footer>
            </blockquote>
            <div className="mt-6 [&>div]:justify-center">
              <VerseActions refId={dailyRef} reference={daily.reference} text={daily.text} abbreviation={daily.translation.abbreviation} href={refHref(dailyRef)} tone="quiet" />
            </div>
          </Reveal>
        </Section>
      )}

      <Section>
        <Reveal>
          <SectionHeading title="Your place in the story" />
          <ContinueReading />
        </Reveal>
      </Section>

      {isChristmasSeason() && <Section><ChristmasStory /></Section>}

      <Section>
        <Reveal>
          <SectionHeading title="Bible stories" href="/stories" cta="All stories" />
          <div className="grid gap-5 sm:grid-cols-3">
            {FEATURED_STORIES.map((s) => <StoryCard key={s} story={STORY_BY_SLUG.get(s)!} />)}
          </div>
        </Reveal>
      </Section>

      <Section>
        <Reveal>
          <SectionHeading title="The library" href="/bible" cta="All 66 books" />
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-5 lg:grid-cols-8 lg:gap-4 max-sm:[&>*:nth-child(n+7)]:hidden">
            {FEATURED_BOOKS.map((id) => <BookCover key={id} book={BOOK_BY_ID.get(id)!} size="sm" />)}
          </div>
        </Reveal>
      </Section>
    </>
  );
}
