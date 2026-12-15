import type { Metadata } from "next";
import { BookCover } from "@/components/bible/BookCover";
import { Reveal } from "@/components/ui/Reveal";
import { BOOKS, SECTIONS } from "@/lib/bible/books";

export const metadata: Metadata = {
  title: "Read the Bible",
  description: "All 66 books of the Bible, from Genesis to Revelation, arranged by section with introductions and chapter guides.",
};

export default function LibraryPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-14 md:px-8 md:pt-20">
      <Reveal>
        <p className="eyebrow">The library</p>
        <h1 className="display mt-3 text-5xl text-ink md:text-7xl">Sixty-six books.<br /><span className="italic text-muted">One unfolding story.</span></h1>
        <p className="mt-6 max-w-2xl font-serif text-xl leading-relaxed text-muted">Thirty-nine books of the Old Testament and twenty-seven of the New, written over some fifteen centuries, telling of the God who creates, rescues and makes all things new.</p>
      </Reveal>
      {(["OT", "NT"] as const).map((t) => (
        <section key={t} className="mt-20" aria-labelledby={`t-${t}`}>
          <div className="mb-10 flex items-baseline gap-4">
            <h2 id={`t-${t}`} className="display text-4xl text-ink">{t === "OT" ? "Old Testament" : "New Testament"}</h2>
            <span className="h-px flex-1 bg-line" />
          </div>
          {SECTIONS.filter((s) => BOOKS.some((b) => b.section === s && b.testament === t)).map((s) => (
            <div key={s} className="mb-12">
              <p className="eyebrow mb-5">{s}</p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-5 md:grid-cols-6 lg:grid-cols-8">
                {BOOKS.filter((b) => b.section === s && b.testament === t).map((b) => (
                  <BookCover key={b.id} book={b} size="sm" />
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
