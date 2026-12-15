import Link from "next/link";
import { SceneArt } from "@/components/art/SceneArt";
import type { Story } from "@/content/stories";

export function StoryCard({ story, large }: { story: Story; large?: boolean }) {
  return (
    <Link href={`/stories/${story.slug}`} className="group block h-full">
      <div className={`sheen relative overflow-hidden rounded-2xl shadow-[0_20px_50px_-30px_rgba(0,0,0,.6)] transition duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_34px_70px_-30px_rgba(0,0,0,.75)] ${large ? "aspect-[4/5] md:aspect-auto md:h-full" : "aspect-[4/5]"}`}>
        <SceneArt scene={story.scene} seed={story.seed} className="h-full w-full transition duration-[1400ms] [transition-timing-function:var(--ease-soft)] group-hover:scale-[1.04]" title={`Atmospheric scene for ${story.title}`} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 text-[#fbf3e2]">
          <p className="text-[0.65rem] uppercase tracking-[0.28em] opacity-75">{story.category}</p>
          <p className={`mt-2 font-display leading-tight ${large ? "text-4xl" : "text-[1.7rem]"}`}>{story.title}</p>
          <p className="mt-1 text-sm opacity-75">{story.passage}</p>
        </div>
      </div>
    </Link>
  );
}
