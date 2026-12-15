import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { BOOK_BY_ID } from "@/lib/bible/books";

/** The Christmas story in six chapters, shown on the homepage during the season. */
const STEPS: [string, number, number, string, string][] = [
  ["ISA", 9, 2, "Isaiah 9:6", "Unto us a Child is born"],
  ["LUK", 1, 1, "Luke 1:26–38", "Gabriel visits Mary"],
  ["MAT", 1, 1, "Matthew 1:18–25", "Joseph's dream"],
  ["LUK", 2, 0, "Luke 2:1–7", "Born in Bethlehem"],
  ["LUK", 2, 1, "Luke 2:8–14", "Angels and shepherds"],
  ["MAT", 2, 0, "Matthew 2:1–12", "The wise men follow the star"],
];

export function ChristmasStory() {
  return (
    <section className="mx-auto max-w-7xl px-5 pt-24 md:px-8" aria-labelledby="xmas-h">
      <Reveal>
        <div className="relative overflow-hidden rounded-[28px] border border-[#d9b05c]/30 bg-gradient-to-br from-[#0f3326] via-[#0e2a1f] to-[#3a0f16] p-7 text-[#f6efe2] md:p-12">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#d9b05c]/20 blur-3xl" />
          <p className="text-[0.7rem] uppercase tracking-[0.32em] text-[#f1cf83]">Merry Christmas</p>
          <h2 id="xmas-h" className="display mt-3 text-4xl md:text-5xl">The Christmas story, picture by picture</h2>
          <p className="mt-3 max-w-2xl font-serif text-lg text-[#f6efe2]/80">From Isaiah&apos;s promise to the star over Bethlehem. Tap a picture to read the chapter.</p>
          <ol className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map(([id, ch, panel, ref, title], i) => {
              const b = BOOK_BY_ID.get(id)!;
              return (
                <li key={`${id}${ch}${panel}`}>
                  <Link href={`/bible/${b.slug}/${ch}`} className="group block">
                    <div className="sheen relative overflow-hidden rounded-2xl ring-1 ring-[#d9b05c]/30 transition duration-500 group-hover:-translate-y-1 group-hover:ring-[#d9b05c]/70">
                      {/* eslint-disable-next-line @next/next/no-img-element -- a still SVG drawn by this site */}
                      <img src={`/art/scene/${b.slug}/${ch}/${panel}.svg`} alt={title} width={1200} height={675} loading="lazy" decoding="async" className="aspect-video w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      <span className="absolute left-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-[#0e2a1f]/80 text-xs text-[#f1cf83] ring-1 ring-[#d9b05c]/40">{i + 1}</span>
                    </div>
                    <p className="mt-3 font-display text-2xl leading-tight">{title}</p>
                    <p className="text-sm text-[#f6efe2]/65">{ref}</p>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </Reveal>
    </section>
  );
}
