import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Feather, Sparkles, Users } from "lucide-react";
import { SceneArt } from "@/components/art/SceneArt";
import { ArtStatusBadge } from "@/components/art/ArtStatusBadge";
import { ChapterReader } from "@/components/reader/ChapterReader";
import { ChapterJump } from "@/components/reader/ChapterJump";
import { Fums } from "@/components/reader/Fums";
import { adjacentChapter, chapterLabel, getBook } from "@/lib/bible/books";
import { parseRef } from "@/lib/bible/refs";
import { parseChapterId } from "@/lib/chapters";
import { getChapterExperienceLive } from "@/lib/chapters-live";
import { getChapterText } from "@/lib/scripture";
import { TOPICS } from "@/content/curated";
import { getChapterStory } from "@/content/storyboards";
import { CartoonScene } from "@/components/story/cartoon/CartoonScene";
import { StoryPlayer } from "@/components/story/StoryPlayer";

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
                <a href="#picture-story" className="inline-flex items-center gap-2 rounded-full border border-line bg-bg/60 px-3 py-1 text-[0.7rem] tracking-wide text-muted backdrop-blur hover:text-ink">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Animated picture story · {story.panels.length} scenes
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
                {e.themes.map((t) => <span key={t} className="rounded-full bg-ink/5 px-3 py-1 text-xs text-ink">{t}</span>)}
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

        {story && (
          <section id="picture-story" data-chrome className="mx-auto mb-16 max-w-5xl scroll-mt-24" aria-labelledby="picture-story-h">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow">The story in pictures</p>
                <h2 id="picture-story-h" className="display mt-2 text-3xl text-ink md:text-4xl">Watch {label} unfold</h2>
              </div>
              <p className="hidden max-w-xs text-right text-xs text-muted sm:block">Animated scenes drawn for this chapter. Tap a scene, swipe, or use the arrow keys.</p>
            </div>
            <StoryPlayer panels={story.panels} label={label} />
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
        />

        <p className="mx-auto mt-10 max-w-[62ch] text-center text-xs leading-relaxed text-faint">
          {text?.translation.name} ({text?.translation.abbreviation}). {text?.translation.copyright}
          {text && !text.translation.isNKJV && <> NKJV text will appear here once a licensed source is connected.</>}
        </p>
        {text?.fumsToken && <Fums token={text.fumsToken} />}

        {/* Chapter experience */}
        {e && (
          <section data-chrome className="mx-auto mt-24 max-w-5xl" aria-labelledby="experience">
            <div className="mb-10 flex items-center gap-4">
              <h2 id="experience" className="display text-4xl text-ink">The chapter experience</h2>
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="grid gap-10 md:grid-cols-3">
              <div>
                <p className="eyebrow mb-4 flex items-center gap-2"><Sparkles className="h-3.5 w-3.5" /> Main events</p>
                <ol className="space-y-3">
                  {e.events.map((ev, i) => (
                    <li key={i} className="flex gap-3 font-serif text-lg text-ink/90"><span className="font-display text-accent">{i + 1}</span>{ev}</li>
                  ))}
                </ol>
              </div>
              <div>
                <p className="eyebrow mb-4 flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Characters</p>
                <ul className="flex flex-wrap gap-2">
                  {e.characters.map((c) => <li key={c} className="rounded-full border border-line px-3 py-1.5 text-sm text-ink">{c}</li>)}
                </ul>
                <p className="eyebrow mb-4 mt-8">Themes</p>
                <ul className="flex flex-wrap gap-2">
                  {e.themes.map((c) => <li key={c} className="rounded-full bg-ink/5 px-3 py-1.5 text-sm text-ink">{c}</li>)}
                </ul>
              </div>
              <div className="rounded-3xl bg-ink p-7 text-bg">
                <p className="text-[0.7rem] uppercase tracking-[0.25em] opacity-60 flex items-center gap-2"><Feather className="h-3.5 w-3.5" /> Reflection</p>
                <p className="mt-4 font-serif text-xl italic leading-relaxed">{e.reflection}</p>
              </div>
            </div>

            {keyVerses.length > 0 && (
              <div className="mt-16">
                <p className="eyebrow mb-6">Key verses</p>
                <div className="grid gap-4 md:grid-cols-2">
                  {keyVerses.map((v) => (
                    <a key={v.n} href={`#v${v.n}`} className="group rounded-2xl border border-line p-6 transition hover:bg-surface">
                      <p className="font-serif text-lg leading-relaxed text-ink">{v.text.replace(/[[\]]/g, "")}</p>
                      <p className="mt-3 text-sm text-muted">{label}:{v.n} · {text?.translation.abbreviation}</p>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {related.length > 0 && (
              <div className="mt-16">
                <p className="eyebrow mb-4">Related chapters</p>
                <div className="flex flex-wrap gap-2">
                  {related.map((r) => <Link key={r.href} href={r.href} className="rounded-full border border-line px-4 py-2 text-sm text-ink transition hover:bg-ink/5">{r.label}</Link>)}
                </div>
              </div>
            )}
            <p className="mt-10 text-xs text-faint">Chapter guide: editorial draft written for Bible Gallery{exp.contentStatus === "draft" ? ", awaiting pastoral review" : ""}. Guides summarise the chapter and are not Scripture.</p>
          </section>
        )}

        {/* Previous / next */}
        <nav className="mt-24 grid gap-4 border-t border-line pt-10 sm:grid-cols-2" aria-label="Chapter navigation">
          {prev ? (
            <Link href={`/bible/${prev.book.slug}/${prev.chapter}`} className="group rounded-2xl border border-line p-6 transition hover:bg-surface" rel="prev">
              <span className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted"><ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-1" /> Previous</span>
              <span className="mt-2 block font-display text-3xl text-ink">{chapterLabel(prev.book, prev.chapter)}</span>
            </Link>
          ) : <span />}
          {next && (
            <Link href={`/bible/${next.book.slug}/${next.chapter}`} className="group rounded-2xl border border-line p-6 text-right transition hover:bg-surface" rel="next">
              <span className="flex items-center justify-end gap-2 text-xs uppercase tracking-[0.2em] text-muted">Next <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span>
              <span className="mt-2 block font-display text-3xl text-ink">{chapterLabel(next.book, next.chapter)}</span>
            </Link>
          )}
        </nav>
      </div>
    </>
  );
}
