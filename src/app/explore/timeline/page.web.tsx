import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { ERAS, TIMELINE } from "@/content/explore";
import { chapterLabel } from "@/lib/bible/books";
import { parseChapterId } from "@/lib/chapters";

export const metadata: Metadata = { title: "Bible timeline", description: "An interactive timeline of major biblical events from Genesis to Revelation." };

export default function TimelinePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow"><Link href="/explore" className="hover:text-ink">Explore</Link> / Timeline</p>
      <h1 className="display mt-3 text-5xl text-ink md:text-7xl">From the first light<br /><span className="italic text-muted">to the city of God</span></h1>
      <p className="mt-5 max-w-2xl text-sm text-muted">Dates before the monarchy are approximate and debated; we follow a commonly cited chronology. Tap any moment to read its chapter.</p>
      <nav aria-label="Eras" className="no-scrollbar sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 -mx-5 mt-10 flex gap-2 overflow-x-auto bg-bg/85 px-5 py-3 backdrop-blur-xl md:top-[calc(72px+env(safe-area-inset-top))]">
        {ERAS.map((e) => <a key={e} href={`#${e.replace(/\W+/g, "-")}`} className="shrink-0 rounded-full border border-line px-4 py-2 text-sm text-ink hover:bg-ink/5">{e}</a>)}
      </nav>
      <div className="relative mt-10">
        <span className="absolute bottom-0 left-[7px] top-0 w-px bg-line md:left-1/2" aria-hidden />
        {ERAS.map((era) => (
          <section key={era} id={era.replace(/\W+/g, "-")} className="scroll-mt-36">
            <h2 className="relative z-10 my-12 ml-8 inline-block bg-bg py-2 font-display text-3xl italic text-accent md:ml-0 md:block md:text-center">{era}</h2>
            <ol className="space-y-8">
              {TIMELINE.filter((t) => t.era === era).map((t, i) => {
                const c = parseChapterId(t.chapter)!;
                const left = i % 2 === 0;
                return (
                  <li key={t.title} className={`relative pl-10 md:w-1/2 md:pl-0 ${left ? "md:pr-14 md:text-right" : "md:ml-auto md:pl-14"}`}>
                    <span className={`absolute left-0 top-2 h-[15px] w-[15px] rounded-full border-2 border-accent bg-bg md:top-3 ${left ? "md:left-auto md:-right-[7.5px]" : "md:-left-[7.5px]"}`} aria-hidden />
                    <Reveal>
                      <Link href={`/bible/${c.book.slug}/${c.chapter}`} className="group block rounded-2xl border border-line bg-surface/50 p-6 transition hover:bg-surface">
                        <p className="text-xs uppercase tracking-[0.2em] text-muted">{t.date}</p>
                        <p className="mt-2 font-display text-3xl text-ink">{t.title}</p>
                        <p className="mt-2 font-serif text-lg text-ink/80">{t.text}</p>
                        <p className="mt-3 text-sm text-accent">{chapterLabel(c.book, c.chapter)} →</p>
                      </Link>
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
