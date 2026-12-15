import type { Metadata } from "next";
import { CartoonScene } from "@/components/story/cartoon/CartoonScene";
import { getChapterStory, STORYBOARDS } from "@/content/storyboards";
import { BOOK_BY_ID } from "@/lib/bible/books";

export const metadata: Metadata = { title: "Scene lab", robots: { index: false } };

const SAMPLES = [
  "garden day man:walk> woman:reach< tree-fruit snake flowers",
  "field day ark rainbow man:pray elder:look woman sheep*3 dove",
  "sea day crowd:walk seawall prophet:lead<@38",
  "lake storm boat disciples:weep jesus:sleep lightning rain waves",
];

/** Editors' preview of storyboards: /illustrations/scene-lab?book=EXO&from=1&to=10 */
export default async function SceneLab({ searchParams }: { searchParams: Promise<{ book?: string; from?: string; to?: string }> }) {
  const { book, from, to } = await searchParams;
  const id = book?.toUpperCase();
  const meta = id ? BOOK_BY_ID.get(id) : undefined;
  const lo = Number(from ?? 1), hi = Number(to ?? lo + 9);
  const chapters = meta && STORYBOARDS[meta.id] ? Array.from({ length: Math.max(0, Math.min(hi, meta.chapters) - lo + 1) }, (_, i) => lo + i) : [];
  return (
    <div className="mx-auto max-w-[1600px] px-5 py-12">
      <h1 className="display text-4xl text-ink">Scene lab{meta ? ` · ${meta.name} ${lo}–${Math.min(hi, meta.chapters)}` : ""}</h1>
      {meta ? (
        chapters.map((c) => {
          const story = getChapterStory(meta.id, c);
          if (!story) return <p key={c} className="mt-6 text-muted">{meta.name} {c}: no storyboard</p>;
          return (
            <section key={c} className="mt-8">
              <h2 className="font-display text-2xl text-ink">{meta.name} {c}</h2>
              <div className="mt-3 grid grid-cols-4 gap-3">
                {story.panels.map((p) => (
                  <figure key={p.seed}>
                    <CartoonScene scene={p.scene} seed={p.seed} still className="aspect-video w-full rounded-xl" />
                    <figcaption className="mt-1 text-[11px] leading-tight text-muted">{p.verses} · {p.caption}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
          );
        })
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {SAMPLES.map((s, i) => (
            <figure key={s}>
              <CartoonScene scene={s} seed={1000 + i * 77} className="aspect-video w-full rounded-2xl" />
              <figcaption className="mt-2 font-mono text-xs text-muted">{s}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
