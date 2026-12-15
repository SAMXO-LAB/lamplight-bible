import Link from "next/link";
import { SceneArt } from "@/components/art/SceneArt";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-5 py-20 md:grid-cols-2 md:items-center md:px-8">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[28px]">
        <SceneArt scene={{ motif: "road", time: "dusk" }} seed={404} anchor="bottom" className="absolute inset-0 h-full w-full" title="A road at dusk" />
      </div>
      <div>
        <p className="eyebrow">Page not found</p>
        <h1 className="display mt-3 text-5xl text-ink">This path leads nowhere</h1>
        <p className="mt-4 font-serif text-lg text-muted">The page you were looking for isn’t here. Perhaps it moved, or the link was mistyped.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="rounded-full bg-ink px-6 py-3 text-bg">Go home</Link>
          <Link href="/bible" className="rounded-full border border-line px-6 py-3 text-ink hover:bg-surface">Open the Bible</Link>
          <Link href="/search" className="rounded-full border border-line px-6 py-3 text-ink hover:bg-surface">Search</Link>
        </div>
      </div>
    </div>
  );
}
