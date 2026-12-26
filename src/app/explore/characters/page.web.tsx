import type { Metadata } from "next";
import Link from "next/link";
import { SceneArt } from "@/components/art/SceneArt";
import { CHARACTERS } from "@/content/explore";

export const metadata: Metadata = { title: "Character explorer", description: "The people of the Bible: biographies, stories and chapters." };

export default function CharactersPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow"><Link href="/explore" className="hover:text-ink">Explore</Link> / Characters</p>
      <h1 className="display mt-3 text-5xl text-ink md:text-7xl">The people of the story</h1>
      <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {CHARACTERS.map((c) => (
          <Link key={c.slug} href={`/explore/characters/${c.slug}`} className="group">
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl">
              <SceneArt scene={c.scene} seed={c.seed} anchor="bottom" className="h-full w-full transition duration-[1200ms] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <div className="absolute bottom-0 p-4 text-[#fbf3e2]">
                <p className="font-display text-2xl leading-tight">{c.name}</p>
                <p className="text-xs opacity-80">{c.title}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-xs text-faint">Portraits are atmospheric scenes until commissioned character illustrations are added.</p>
    </div>
  );
}
