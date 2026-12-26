"use client";

import { BookOpen, CalendarCheck, CalendarPlus, Heart, ImageDown, Share2 } from "lucide-react";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { useToast } from "@/components/ui/Toast";
import { useSavedVerse } from "@/components/verse/useSaveVerse";
import { shareOrCopy } from "@/components/verse/VerseActions";
import { DAILY_VERSES } from "@/content/curated";
import { PLAN_BY_ID } from "@/content/plans";
import { STORY_BY_SLUG } from "@/content/stories";
import { publicUrl } from "@/lib/app/env";
import { BOOK_BY_ID, chapterLabel } from "@/lib/bible/books";
import { pickDaily, refHref } from "@/lib/bible/refs";
import { useLibrary } from "@/lib/library/store";
import { isChristmasSeason } from "@/lib/themes";
import { usePassages } from "@/lib/usePassages";
import { UpdateCard } from "./AppUpdate";
import { StoryPicture } from "./StoryPicture";
import { useToday } from "./Today";
import { Group, Row, Title } from "./ui";

const STORIES = ["creation", "noah", "red-sea", "david-goliath", "daniel-lions", "nativity", "calming-storm", "prodigal-son", "resurrection"];
const AT_CHRISTMAS = ["nativity", "jesus-in-temple"];

const START = [
  { href: "/bible/genesis/1", label: "Genesis 1", note: "Begin at the beginning" },
  { href: "/bible/john/1", label: "John 1", note: "Meet Jesus" },
  { href: "/bible/psalms/23", label: "Psalm 23", note: "Find rest" },
];

/** Phone app only: today's verse, where you were, and a few stories. */
export function HomeScreen({ art }: { art: ReactNode }) {
  const now = useToday();
  const stories = now && isChristmasSeason(now) ? [...AT_CHRISTMAS, ...STORIES.filter((s) => !AT_CHRISTMAS.includes(s))] : STORIES;
  return (
    <div className="app-page">
      <VerseCard now={now} art={art} />
      <UpdateCard />
      <Continue />
      <Title href="/stories">Stories</Title>
      <ul key={stories[0]} className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4">
        {stories.map((slug) => {
          const s = STORY_BY_SLUG.get(slug)!;
          return (
            <li key={slug} className="w-52 shrink-0 snap-start">
              <Link href={`/stories/${slug}`} className="app-press block">
                <StoryPicture story={s} className="rounded-2xl" />
                <span className="mt-2 block truncate px-1 text-[0.95rem] font-medium text-ink">{s.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function VerseCard({ now, art }: { now: Date | null; art: ReactNode }) {
  const toast = useToast();
  const ref = now ? pickDaily(DAILY_VERSES, 0, now) : "";
  const verse = usePassages(useMemo(() => (ref ? [ref] : []), [ref]))[ref];
  const { saved, toggle } = useSavedVerse(ref);
  const quote = verse ? `“${verse.text}” — ${verse.reference} (${verse.translation.abbreviation})` : "";
  const btn = "app-press flex min-h-12 flex-1 items-center justify-center gap-2 text-[0.88rem] font-medium text-ink";
  return (
    <section aria-label="Verse of the day" className="app-card mt-1 overflow-hidden">
      <Link href={ref ? refHref(ref) : "/bible"} className="app-verse relative isolate flex min-h-[21rem] flex-col overflow-hidden p-5 pb-24">
        <span aria-hidden className="absolute inset-0 -z-20">{art}</span>
        <span aria-hidden className="app-verse-veil absolute inset-0 -z-10" />
        <span className="text-[0.82rem] font-medium text-(--hero-soft)">Verse of the day{now && ` · ${now.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`}</span>
        {verse && (
          <>
            <span className={`mt-3 text-pretty font-serif leading-snug text-(--hero-ink) ${verse.text.length > 230 ? "text-[1.12rem]" : verse.text.length > 130 ? "text-[1.3rem]" : "text-[1.55rem]"}`}>{verse.text}</span>
            <span className="mt-3 text-[0.95rem] font-semibold text-(--hero-ink)">{verse.reference}</span>
          </>
        )}
      </Link>
      <div className="flex divide-x divide-line border-t border-line">
        <button type="button" disabled={!verse} className={btn} onClick={() => shareOrCopy(quote, publicUrl(refHref(ref)), toast)}><Share2 className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden /> Share</button>
        <button type="button" disabled={!verse} aria-pressed={saved} className={btn} onClick={() => toast(toggle() ? "Saved" : "Removed from Saved")}><Heart className={`h-[18px] w-[18px] ${saved ? "fill-current text-accent" : ""}`} strokeWidth={1.8} aria-hidden /> {saved ? "Saved" : "Save"}</button>
        <Link href={`/verse-card?ref=${encodeURIComponent(ref)}`} className={btn}><ImageDown className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden /> Card</Link>
      </div>
    </section>
  );
}

function Continue() {
  const history = useLibrary((s) => s.history);
  const plans = useLibrary((s) => s.plans);
  const last = history[0];
  const book = last && BOOK_BY_ID.get(last.bookId);
  const mine = Object.values(plans).filter((p) => !p.deleted && PLAN_BY_ID.has(p.planId)).sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const plan = mine && PLAN_BY_ID.get(mine.planId)!;
  return (
    <Group title={book ? "Continue" : "Start reading"}>
      {book
        ? <Row icon={BookOpen} href={`/bible/${book.slug}/${last.chapter}`} label={chapterLabel(book, last.chapter)} note="Where you left off" />
        : START.map((x) => <Row key={x.href} icon={BookOpen} {...x} />)}
      {plan
        ? <Row icon={CalendarCheck} href={`/plans/${plan.id}`} label={plan.title} note={`${mine.completedDays.length} of ${plan.days.length} days done`} />
        : book && <Row icon={CalendarPlus} href="/plans" label="Start a reading plan" note="7 days, 30 days or a year" />}
    </Group>
  );
}
