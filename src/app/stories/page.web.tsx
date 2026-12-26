import type { Metadata } from "next";
import { StoryCard } from "@/components/stories/StoryCard";
import { Reveal } from "@/components/ui/Reveal";
import { STORIES, STORY_CATEGORIES } from "@/content/stories";

export const metadata: Metadata = { title: "Bible Stories", description: "Illustrated stories from Creation to the New Jerusalem, with summaries, characters, lessons and the chapters to read." };

export default function StoriesPage() {
  const cats = STORY_CATEGORIES.filter((c) => STORIES.some((s) => s.category === c));
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <Reveal>
        <p className="eyebrow">Bible stories</p>
        <h1 className="display mt-3 text-5xl text-ink md:text-7xl">The great story,<br /><span className="italic text-muted">told in scenes.</span></h1>
      </Reveal>
      <nav aria-label="Story categories" className="no-scrollbar sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 -mx-5 mt-10 flex gap-2 overflow-x-auto bg-bg/80 px-5 py-3 backdrop-blur-xl md:top-[calc(72px+env(safe-area-inset-top))]">
        {cats.map((c) => <a key={c} href={`#${c.toLowerCase().replace(/\s+/g, "-")}`} className="shrink-0 rounded-full border border-line px-4 py-2 text-sm text-ink hover:bg-ink/5">{c}</a>)}
      </nav>
      {cats.map((c) => (
        <section key={c} id={c.toLowerCase().replace(/\s+/g, "-")} className="scroll-mt-36 pt-16" aria-labelledby={`h-${c}`}>
          <div className="mb-8 flex items-baseline gap-4">
            <h2 id={`h-${c}`} className="display text-4xl text-ink">{c}</h2>
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {STORIES.filter((s) => s.category === c).map((s, i) => (
              <Reveal key={s.slug} delay={i * 0.05}><StoryCard story={s} /></Reveal>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
