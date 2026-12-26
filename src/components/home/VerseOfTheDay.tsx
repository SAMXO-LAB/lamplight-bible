import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { VerseActions } from "@/components/verse/VerseActions";
import { refHref } from "@/lib/bible/refs";

export function VerseOfTheDay({ passage }: { passage: { ref: string; reference: string; text: string; translation: { abbreviation: string } } }) {
  return (
    <Reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
      <p className="eyebrow">Verse of the day</p>
      <blockquote className="mt-7">
        <p className="font-serif text-2xl italic leading-relaxed text-ink md:text-[2.1rem] md:leading-[1.5]">“{passage.text}”</p>
        <footer className="mt-6 text-sm tracking-wide text-muted">
          <Link href={refHref(passage.ref)} className="hover:text-ink hover:underline">{passage.reference}</Link> · {passage.translation.abbreviation}
        </footer>
      </blockquote>
      <div className="mt-6 [&>div]:justify-center">
        <VerseActions refId={passage.ref} reference={passage.reference} text={passage.text} abbreviation={passage.translation.abbreviation} href={refHref(passage.ref)} tone="quiet" />
      </div>
    </Reveal>
  );
}
