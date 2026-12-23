import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { BOOK_BY_ID } from "@/lib/bible/books";

/** The Christmas story in three pictures, shown on the homepage during the season. */
const STEPS: [string, number, number, string, string][] = [
  ["LUK", 1, 1, "Luke 1", "Gabriel visits Mary"],
  ["LUK", 2, 0, "Luke 2", "Born in Bethlehem"],
  ["MAT", 2, 0, "Matthew 2", "The wise men follow the star"],
];

export function ChristmasStory() {
  return (
    <Reveal>
      <SectionHeading title="The Christmas story" href="/stories/nativity" cta="Read the story" />
      <ol className="grid gap-8 sm:grid-cols-3 sm:gap-6">
        {STEPS.map(([id, ch, panel, ref, title]) => {
          const b = BOOK_BY_ID.get(id)!;
          return (
            <li key={`${id}${ch}${panel}`}>
              <Link href={`/bible/${b.slug}/${ch}`} className="group block">
                <span className="block overflow-hidden rounded-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a still SVG drawn by this site */}
                  <img src={`/art/scene/${b.slug}/${ch}/${panel}.svg`} alt="" width={1200} height={675} loading="lazy" decoding="async" className="aspect-video w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                </span>
                <span className="mt-4 block font-display text-2xl leading-tight text-ink">{title}</span>
                <span className="mt-1 block text-sm text-muted">{ref}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </Reveal>
  );
}
