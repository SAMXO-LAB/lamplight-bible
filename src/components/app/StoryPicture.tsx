import type { Story } from "@/content/stories";

/** A story's picture in the style of the chapter films, painted beforehand so that lists of them scroll freely. */
export function StoryPicture({ story, className = "" }: { story: Story; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small file inside the app
  return <img src={`/app/stories/${story.slug}.webp`} alt="" width={1024} height={640} loading="lazy" decoding="async" draggable={false} className={`aspect-[8/5] w-full bg-ink/10 object-cover ${className}`} />;
}
