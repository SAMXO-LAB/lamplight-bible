import type { ReactNode } from "react";
import { Hero } from "@/components/home/Hero";
import { HeroWallpaper } from "@/components/home/HeroWallpaper";
import { AndroidApp } from "@/components/home/AndroidApp";
import { ContinueReading } from "@/components/home/ContinueReading";
import { BookCover } from "@/components/bible/BookCover";
import { StoryCard } from "@/components/stories/StoryCard";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { STORY_BY_SLUG } from "@/content/stories";
import { BOOK_BY_ID } from "@/lib/bible/books";

const FEATURED_STORIES = ["creation", "red-sea", "prodigal-son"];
/** A first shelf of well-loved books; phones show the first six. The rest are one tap away in the library. */
const FEATURED_BOOKS = ["GEN", "PSA", "PRO", "MAT", "JHN", "ROM", "ISA", "REV"];

export function Section({ children, label }: { children: ReactNode; label?: string }) {
  return <section aria-label={label} className="mx-auto max-w-7xl px-5 pt-24 md:px-8 md:pt-36">{children}</section>;
}

/**
 * The homepage keeps to a few calm sections. Themes, collections, the chapter of the day and
 * reading statistics live on their own pages (Explore, Daily reading, Profile). The two parts that
 * depend on the date come from the page: the website knows it when it sends the page, the app when it shows it.
 */
export function HomeSections({ verse, christmas }: { verse: ReactNode; christmas: ReactNode }) {
  return (
    <>
      <Hero art={<HeroWallpaper themed />} />

      {verse}

      <Section>
        <Reveal>
          <SectionHeading title="Your place in the story" />
          <ContinueReading />
        </Reveal>
      </Section>

      {christmas}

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

      <Section label="Android app"><AndroidApp /></Section>
    </>
  );
}
