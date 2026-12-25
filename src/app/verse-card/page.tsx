import type { Metadata } from "next";
import { VerseCardStudio } from "@/components/verse/VerseCardStudio";
import { DAILY_VERSES } from "@/content/curated";
import { parseRef, pickDaily } from "@/lib/bible/refs";
import { hash } from "@/lib/chapters";
import { getChapterExperience } from "@/lib/chapters";
import { loadPassage } from "@/lib/scripture/passages";

export const metadata: Metadata = { title: "Verse card studio", description: "Create beautiful Scripture images for Instagram, WhatsApp and more." };

export default async function VerseCardPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref: q } = await searchParams;
  const ref = q && parseRef(q) ? q : pickDaily(DAILY_VERSES);
  const passage = await loadPassage(ref);
  const r = parseRef(ref)!;
  const exp = getChapterExperience(r.book.id, r.chapter)!;
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow">Shareable Scripture</p>
      <h1 className="display mt-3 text-5xl text-ink md:text-6xl">Verse card studio</h1>
      <p className="mt-4 max-w-2xl font-serif text-lg text-muted">Design an image of {passage?.reference ?? "a verse"} for your story, feed or a friend. Everything is drawn on your device.</p>
      {passage ? (
        <VerseCardStudio
          key={ref}
          refId={ref}
          text={passage.text}
          reference={passage.reference}
          abbreviation={passage.translation.abbreviation}
          scene={exp.scene}
          seed={exp.seed}
          altSeeds={[hash(ref + "a"), hash(ref + "b")]}
        />
      ) : (
        <p className="mt-10 text-muted">That passage could not be found.</p>
      )}
    </div>
  );
}
