import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SceneArt } from "@/components/art/SceneArt";
import { ArtStatusBadge } from "@/components/art/ArtStatusBadge";
import { ChapterReader } from "@/components/reader/ChapterReader";
import { ChapterJump } from "@/components/reader/ChapterJump";
import { Fums } from "@/components/reader/Fums";
import { ChapterGuide } from "@/components/reader/ChapterGuide";
import { adjacentChapter, chapterLabel, getBook } from "@/lib/bible/books";
import { parseRef } from "@/lib/bible/refs";
import { parseChapterId } from "@/lib/chapters";
import { getChapterExperienceLive } from "@/lib/chapters-live";
import { getChapterText } from "@/lib/scripture";
import { TOPICS } from "@/content/curated";
import { getChapterStory } from "@/content/storyboards";
import { CartoonScene } from "@/components/story/cartoon/CartoonScene";
import { ChapterFilm } from "@/components/film/ChapterFilm";
import { clock, filmLength } from "@/components/film/timing";
import { getChapterVideo } from "@/content/chapter-videos";

export const revalidate = 86400;
export const dynamicParams = true;
export function generateStaticParams() {
  return []; // rendered on first request, then cached
}

type Params = Promise<{ book: string; chapter: string }>;

async function load(params: Params) {
  const { book: slug, chapter: c } = await params;
  const book = getBook(slug);
  const chapter = Number(c);
  if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) return null;
  return { book, chapter, exp: (await getChapterExperienceLive(book.id, chapter))! };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const x = await load(params);
  if (!x) return {};
  const label = chapterLabel(x.book, x.chapter);
  const title = x.exp.entry ? `${label}: ${x.exp.entry.title}` : label;
  const description = x.exp.entry?.overview ?? `Read ${label} with chapter guide, highlights, notes and beautiful reading themes.`;
  return {
    title,
    description,
    alternates: { canonical: `/bible/${x.book.slug}/${x.chapter}` },
    openGraph: { title, description, images: [`/og/chapter/${x.book.id}/${x.chapter}`] },
  };
}

export default async function ChapterPage({ params }: { params: Params }) {
  const x = await load(params);
  if (!x) notFound();
  const { book, chapter, exp } = x;
  const text = await getChapterText(book.id, chapter);
  const label = chapterLabel(book, chapter);
  const prev = adjacentChapter(book, chapter, -1);
  const next = adjacentChapter(book, chapter, 1);
  const e = exp.entry;
  const verses = text?.verses ?? [];
  const story = getChapterStory(book.id, chapter);
  const video = getChapterVideo(book.id, chapter);
  const filmScenes = story?.panels.map((p) => ({ ...p, quote: sceneQuote(p.verses, p.caption, verses) }));

  // Theme membership for "related verses".
  const topicsByVerse: Record<number, { slug: string; name: string }[]> = {};
  for (const t of TOPICS) {
    for (const r of t.refs) {
      const p = parseRef(r);
      if (p && p.book.id === book.id && p.chapter === chapter)
        for (let v = p.from; v <= p.to; v++) (topicsByVerse[v] ??= []).push({ slug: t.slug, name: t.name });
    }
  }
  const related = (e?.related ?? [])
    .map((id) => parseChapterId(id))
    .filter(Boolean)
    .map((r) => ({ href: `/bible/${r!.book.slug}/${r!.chapter}`, label: chapterLabel(r!.book, r!.chapter) }));
  const relatedOrNearby = related.length
    ? related
    : [prev, next].filter(Boolean).map((r) => ({ href: `/bible/${r!.book.slug}/${r!.chapter}`, label: chapterLabel(r!.book, r!.chapter) }));

  const keyVerses = (e?.keyVerses ?? []).map((n) => verses.find((v) => v.n === n)).filter(Boolean) as typeof verses;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: e ? `${label}: ${e.title}` : label,
    isPartOf: { "@type": "Book", name: book.name },
    inLanguage: "en",
    description: e?.overview,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {/* Chapter visualization */}
      <section id="chapter-art" data-chrome className="relative isolate overflow-hidden" aria-label={`${label} visualization`}>
        {/* Phones show the whole scene as a wide picture with the title beneath it; larger screens
            lay the title over a tall banner. A tall crop of a wide scene on a phone shows only a sliver. */}
        <div className="relative aspect-[4/3] w-full min-[480px]:aspect-[16/9] md:aspect-auto md:h-[68vh] md:min-h-[380px]">
          {story ? (
            <CartoonScene scene={story.panels[0].scene} seed={story.panels[0].seed} still backdropOnly anchor="bottom" className="absolute inset-0 h-full w-full" title={`The setting of ${label}`} />
          ) : exp.art.status === "approved" && exp.art.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={exp.art.src} alt={exp.art.alt ?? e?.title ?? label} className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <SceneArt scene={exp.scene} seed={exp.seed} animated anchor="bottom" className="absolute inset-0 h-full w-full" title={e ? `Atmospheric scene: ${e.title}` : `Atmospheric landscape for ${label}`} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-bg from-[2%] via-bg/30 via-[18%] to-transparent to-[45%] md:from-[4%] md:via-bg/40 md:via-[22%] md:to-[55%]" />
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/25 to-transparent md:hidden" />
        </div>
        <div className="relative z-[1] -mt-12 md:absolute md:inset-x-0 md:bottom-0 md:mt-0">
          <div className="mx-auto max-w-5xl px-5 pb-6 md:px-8 md:pb-8">
            <nav aria-label="Breadcrumb" className="mb-3 text-[0.68rem] uppercase tracking-[0.25em] text-ink/70 md:mb-4 md:text-xs">
              <Link href="/bible" className="hover:text-ink">Bible</Link><span className="mx-2">/</span>
              <Link href={`/bible/${book.slug}`} className="hover:text-ink">{book.name}</Link>
            </nav>
            <h1 className="display text-[2.9rem] text-ink md:text-7xl">{label}</h1>
            {e && <p className="mt-1 font-display text-[1.45rem] italic leading-snug text-ink/80 md:mt-2 md:text-3xl">{e.title}</p>}
            <div className="mt-5">
              {story ? (
                <a href="#chapter-film" className="inline-flex items-center gap-2 rounded-full border border-line bg-bg/60 px-3 py-1 text-[0.7rem] tracking-wide text-muted backdrop-blur hover:text-ink">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Watch the chapter film{video ? "" : ` · ${clock(filmLength(story.panels.length))}`}
                </a>
              ) : (
                <ArtStatusBadge status={exp.art.status} artist={exp.art.artist} />
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5 md:px-8">
        {/* Before you read */}
        <section data-chrome className="mx-auto mb-12 mt-6 max-w-3xl" aria-label="Chapter overview">
          {e ? (
            <>
              <p className="font-serif text-xl leading-relaxed text-ink/85 md:text-[1.4rem]">{e.overview}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {e.themes.map((t) => <span key={t} className="cx-theme cx-theme-sm">{t}</span>)}
              </div>
            </>
          ) : (
            <p className="rounded-2xl border border-dashed border-line px-5 py-4 text-sm leading-relaxed text-muted">
              The chapter guide and commissioned illustration for {label} are still in preparation. The atmosphere above is a generated landscape unique to this chapter.{" "}
              <span className="whitespace-nowrap">{book.name}: {book.keyThemes.join(", ").toLowerCase()}.</span>
            </p>
          )}
          <ChapterJump book={book} chapter={chapter} />
        </section>

        {filmScenes && (
          <section id="chapter-film" data-chrome className="mx-auto mb-16 max-w-5xl scroll-mt-24" aria-labelledby="chapter-film-h">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow">The chapter film</p>
                <h2 id="chapter-film-h" className="display mt-2 text-3xl text-ink md:text-4xl">Watch {label}</h2>
              </div>
              <p className="hidden max-w-xs text-right text-xs text-muted sm:block">
                {video ? "A short film of this chapter." : "Drawn for this chapter, with the verses on screen and quiet music. Tap a scene to start there."}
              </p>
            </div>
            <ChapterFilm
              scenes={filmScenes}
              label={label}
              title={e?.title}
              next={next ? { href: `/bible/${next.book.slug}/${next.chapter}`, label: chapterLabel(next.book, next.chapter) } : null}
              video={video}
            />
          </section>
        )}

        <ChapterReader
          bookId={book.id}
          bookName={book.name}
          chapter={chapter}
          chapterLabel={label}
          verses={verses}
          abbreviation={text?.translation.abbreviation ?? ""}
          topicsByVerse={topicsByVerse}
          relatedChapters={relatedOrNearby}
          hasGuide={Boolean(e)}
          endSlot={
            // Where the chapter ends: carry straight on to the previous or next one.
            <div data-chrome className="mx-auto mt-12 max-w-3xl">
              <div className="cx-orn cx-end" aria-hidden><span /><i>✦</i><span /></div>
              <p className="mt-3 text-center text-[0.7rem] uppercase tracking-[0.3em] text-muted">End of {label}</p>
              <ChapterNav prev={prev} next={next} className="mt-7" />
            </div>
          }
        />

        <p className="mx-auto mt-10 max-w-[62ch] text-center text-xs leading-relaxed text-faint">
          {text?.translation.name} ({text?.translation.abbreviation}). {text?.translation.copyright}
        </p>
        {text?.fumsToken && <Fums token={text.fumsToken} />}


        {/* Chapter experience */}
        {e && (
          <ChapterGuide
            label={label}
            abbreviation={text?.translation.abbreviation ?? ""}
            events={e.events}
            characters={e.characters}
            themes={e.themes}
            reflection={e.reflection}
            keyVerses={keyVerses}
            related={related}
            draft={exp.contentStatus === "draft"}
          />
        )}

        {e && <ChapterNav prev={prev} next={next} className="mt-20 border-t border-line pt-10" ariaLabel="Chapter navigation, end of page" />}
      </div>
    </>
  );
}

type Adjacent = ReturnType<typeof adjacentChapter>;

/**
 * The verse a film scene quotes on screen: of the verses it covers, the one that shares the most words
 * with the scene's caption, so "Moses stretches out his staff" quotes the verse where he does.
 */
function sceneQuote(range: string, caption: string, verses: { n: number; text: string }[]) {
  const [from, to = from] = range.split("-").map((x) => parseInt(x, 10));
  const words = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length > 3);
  const want = new Set(words(caption).map((w) => w.slice(0, 5)));
  let best: { text: string; score: number } | undefined;
  for (const v of verses) {
    if (v.n < from || v.n > to) continue;
    const hits = new Set(words(v.text).map((w) => w.slice(0, 5)).filter((w) => want.has(w))).size;
    const score = hits - (v.text.length > 240 ? 1.5 : 0) - (/saying,?$/.test(v.text.trim()) ? 2 : 0);
    if (!best || score > best.score) best = { text: v.text, score };
  }
  return best?.text;
}

/** Previous / next chapter cards. */
function ChapterNav({ prev, next, className = "", ariaLabel = "Chapter navigation" }: { prev: Adjacent; next: Adjacent; className?: string; ariaLabel?: string }) {
  return (
    <nav className={`grid grid-cols-2 gap-3 sm:gap-4 ${className}`} aria-label={ariaLabel}>
      {prev ? (
        <Link href={`/bible/${prev.book.slug}/${prev.chapter}`} className="cx-nav group" rel="prev">
          <span className="cx-nav-arrow" aria-hidden><ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" /></span>
          <span className="min-w-0">
            <span className="block text-[0.7rem] uppercase tracking-[0.22em] text-muted">Previous</span>
            <span className="mt-1 block font-display text-[1.45rem] leading-tight text-ink sm:truncate sm:text-[1.9rem]">{chapterLabel(prev.book, prev.chapter)}</span>
          </span>
        </Link>
      ) : <span />}
      {next && (
        <Link href={`/bible/${next.book.slug}/${next.chapter}`} className="cx-nav cx-nav-next group" rel="next">
          <span className="min-w-0 text-right">
            <span className="block text-[0.7rem] uppercase tracking-[0.22em] text-muted">Next</span>
            <span className="mt-1 block font-display text-[1.45rem] leading-tight text-ink sm:truncate sm:text-[1.9rem]">{chapterLabel(next.book, next.chapter)}</span>
          </span>
          <span className="cx-nav-arrow" aria-hidden><ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
        </Link>
      )}
    </nav>
  );
}
