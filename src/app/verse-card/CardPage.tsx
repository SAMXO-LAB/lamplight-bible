import { VerseCardStudio } from "@/components/verse/VerseCardStudio";
import { parseRef } from "@/lib/bible/refs";
import { getChapterExperience, hash } from "@/lib/chapters";

export function CardPage({ refId: ref, passage }: { refId: string; passage: { reference: string; text: string; translation: { abbreviation: string } } | null }) {
  const r = parseRef(ref)!;
  const exp = getChapterExperience(r.book.id, r.chapter)!;
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 app:px-4 app:pb-0 app:pt-1 md:px-8 md:pt-16">
      <p className="eyebrow app:hidden">Shareable Scripture</p>
      <h1 className="app:hidden display mt-3 text-5xl text-ink md:text-6xl">Verse card studio</h1>
      <p className="app:hidden mt-4 max-w-2xl font-serif text-lg text-muted">Design an image of {passage?.reference ?? "a verse"} for your story, feed or a friend. Everything is drawn on your device.</p>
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
