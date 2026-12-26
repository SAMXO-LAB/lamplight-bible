import Link from "next/link";
import { ArrowRight, BookOpen, Feather, Sparkles, Tag, Users } from "lucide-react";

type Verse = { n: number; text: string };

export type ChapterGuideProps = {
  label: string;
  abbreviation: string;
  events: string[];
  characters: string[];
  themes: string[];
  reflection: string;
  keyVerses: Verse[];
  related: { href: string; label: string }[];
  draft: boolean;
};

/** "The Lord God" → "L", "Eve" → "E": the letter shown in a character's medallion. */
function initial(name: string) {
  const s = name.replace(/^(the|a|an)\s+/i, "").trim();
  return (s[0] ?? "?").toUpperCase();
}

/** The chapter guide under the reader: events, people, themes, a reflection, key verses and where to read next. */
export function ChapterGuide({ label, abbreviation, events, characters, themes, reflection, keyVerses, related, draft }: ChapterGuideProps) {
  // With an odd number of key verses the first one is set wide, so the grid ends evenly.
  const featureFirst = keyVerses.length % 2 === 1;

  return (
    <section data-chrome className="cx mx-auto mt-24 max-w-5xl" aria-labelledby="experience">
      <header data-tour="guide" className="cx-reveal text-center">
        <p className="cx-kicker">Chapter guide</p>
        <h2 id="experience" className="display mt-3 text-[2.4rem] text-ink md:text-5xl">The chapter experience</h2>
        <div className="cx-orn" aria-hidden><span /><i>✦</i><span /></div>
      </header>

      <div className="mt-10 grid gap-5 md:mt-12 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr]">
        <div className="cx-card cx-reveal">
          <p className="cx-label"><Sparkles className="h-3.5 w-3.5" /> Main events</p>
          <ol className="cx-timeline mt-6">
            {events.map((ev, i) => (
              <li key={i}>
                <span className="cx-step" aria-hidden>{i + 1}</span>
                <span className="font-serif text-[1.08rem] leading-snug text-ink">{ev}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="cx-card cx-reveal">
          <p className="cx-label"><Users className="h-3.5 w-3.5" /> Characters</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {characters.map((c) => (
              <li key={c} className="cx-person">
                <span className="cx-avatar" aria-hidden>{initial(c)}</span>
                {c}
              </li>
            ))}
          </ul>
          <p className="cx-label mt-8"><Tag className="h-3.5 w-3.5" /> Themes</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {themes.map((t) => <li key={t} className="cx-theme">{t}</li>)}
          </ul>
        </div>

        <figure className="cx-reflect cx-reveal md:col-span-2 lg:col-span-1">
          <span className="cx-reflect-quote" aria-hidden>“</span>
          <p className="cx-label cx-label-on"><Feather className="h-3.5 w-3.5" /> Pause and reflect</p>
          <blockquote className="relative mt-4 font-serif text-[1.3rem] italic leading-relaxed">{reflection}</blockquote>
        </figure>
      </div>

      {keyVerses.length > 0 && (
        <div className="mt-20">
          <div className="cx-subhead cx-reveal">
            <p className="cx-kicker">Hold on to these</p>
            <h3 className="display mt-2 text-3xl text-ink md:text-4xl">Key verses</h3>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {keyVerses.map((v, i) => {
              const wide = featureFirst && i === 0;
              return (
                <a key={v.n} href={`#v${v.n}`} className={`cx-verse cx-reveal group ${wide ? "cx-verse-wide md:col-span-2" : ""}`}>
                  <span className="cx-verse-quote" aria-hidden>“</span>
                  <p className={`relative font-serif leading-relaxed text-ink ${wide ? "text-[1.3rem] md:text-[1.6rem]" : "text-[1.15rem]"}`}>
                    {v.text.replace(/[[\]]/g, "")}
                  </p>
                  <p className="cx-ref">
                    <span>{label}:{v.n}</span>
                    <span className="cx-dot" aria-hidden />
                    <span className="opacity-75">{abbreviation}</span>
                    <span className="cx-ref-go">Read in chapter <ArrowRight className="h-3.5 w-3.5" /></span>
                  </p>
                </a>
              );
            })}
          </div>
        </div>
      )}

      {related.length > 0 && (
        <div className="mt-20">
          <div className="cx-subhead cx-reveal">
            <p className="cx-kicker">Keep reading</p>
            <h3 className="display mt-2 text-3xl text-ink md:text-4xl">Related chapters</h3>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            {related.map((r) => (
              <Link key={r.href} href={r.href} className="cx-related cx-reveal group">
                <span className="cx-related-icon" aria-hidden><BookOpen className="h-4 w-4" /></span>
                <span className="font-display text-[1.35rem] leading-tight text-ink">{r.label}</span>
                <ArrowRight className="cx-related-arrow h-4 w-4" aria-hidden />
              </Link>
            ))}
          </div>
        </div>
      )}

      <p className="mx-auto mt-12 max-w-2xl text-center text-xs leading-relaxed text-faint">
        Chapter guide: editorial draft written for Bible Comet{draft ? ", awaiting pastoral review" : ""}. Guides summarise the chapter and are not Scripture.
      </p>
    </section>
  );
}
