import type { loadChapter } from "@/app/bible/[book]/[chapter]/ChapterPage";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { roughLength } from "@/components/film/timing";
import { ChapterReader } from "@/components/reader/ChapterReader";
import { Fums } from "@/components/reader/Fums";
import { chapterLabel } from "@/lib/bible/books";
import { ChapterFilmCard } from "./ChapterFilmCard";
import { ReaderBar } from "./ReaderBar";
import { VerseLink } from "./VerseLink";

/** Phone app only: a chapter. Its film in one row, then the words; what is said about it waits at the end. */
export function ChapterScreen(x: Awaited<ReturnType<typeof loadChapter>>) {
  const { book, chapter, label, text, verses, story, next, prev, e } = x;
  const at = (a: typeof next) => a && { href: `/bible/${a.book.slug}/${a.chapter}`, label: chapterLabel(a.book, a.chapter) };
  const [before, after] = [at(prev), at(next)];
  return (
    <>
      <ReaderBar bookId={book.id} chapter={chapter} prev={before?.href} next={after?.href} />
      <div data-reading className="app-page px-5!">
        <h2 className="mt-2 font-display! text-[2rem]! font-medium! leading-[1.08]! text-ink">{e?.title ?? label}</h2>
        {story && (
          <ChapterFilmCard
            bookId={book.id}
            chapter={chapter}
            sections={story.panels}
            verses={x.filmVerses}
            label={label}
            title={e?.title}
            next={after}
            length={roughLength(x.filmLength)}
          />
        )}
        <div className="mt-6">
          <ChapterReader
            bookId={book.id}
            bookName={book.name}
            chapter={chapter}
            chapterLabel={label}
            verses={verses}
            abbreviation={text?.translation.abbreviation ?? ""}
            topicsByVerse={x.topicsByVerse}
            relatedChapters={x.relatedOrNearby}
            hasGuide={Boolean(e)}
            endSlot={after && <Link href={after.href} replace className="app-main mt-6 w-full">Next: {after.label} <ArrowRight className="h-[18px] w-[18px]" aria-hidden /></Link>}
          />
        </div>
        {e && (
          <details className="app-card app-details mt-6">
            <summary>About this chapter</summary>
            <div className="space-y-5 px-4 pb-5 text-[1rem] leading-relaxed text-ink">
              <p>{e.overview}</p>
              <Part name="What happens"><ol className="list-decimal space-y-1.5 pl-5 marker:text-accent">{e.events.map((v) => <li key={v}>{v}</li>)}</ol></Part>
              <Part name="People">{e.characters.join(", ")}</Part>
              <Part name="Think about it">{e.reflection}</Part>
              {x.keyVerses.length > 0 && <Part name="Key verses"><ul className="space-y-2">{x.keyVerses.map((v) => <li key={v.n}><VerseLink n={v.n}>{v.text.replace(/[[\]]/g, "")}</VerseLink></li>)}</ul></Part>}
              {x.related.length > 0 && (
                <Part name="Related chapters">
                  <span className="flex flex-wrap gap-2 pt-1">{x.related.map((r) => <Link key={r.href} href={r.href} className="app-press rounded-full bg-ink/[0.07] px-3.5 py-2 text-[0.9rem]">{r.label}</Link>)}</span>
                </Part>
              )}
              {x.exp.contentStatus === "draft" && <p className="text-[0.8rem] text-faint">Written for Bible Comet as a draft. It sums up the chapter and is not Scripture.</p>}
            </div>
          </details>
        )}
        <p className="pb-24 pt-6 text-center text-[0.75rem] leading-relaxed text-faint">{text?.translation.name} ({text?.translation.abbreviation}). {text?.translation.copyright}</p>
        {text?.fumsToken && <Fums token={text.fumsToken} />}
      </div>
    </>
  );
}

function Part({ name, children }: { name: string; children: React.ReactNode }) {
  return <section><h3 className="mb-1 text-[0.82rem] font-medium text-muted">{name}</h3>{children}</section>;
}
