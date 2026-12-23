import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHeading({ eyebrow, title, intro, href, cta }: { eyebrow?: string; title: string; intro?: string; href?: string; cta?: string }) {
  return (
    <div className="mb-10 flex flex-col gap-4 md:mb-14 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="display text-4xl text-ink md:text-5xl">{title}</h2>
        {intro && <p className="mt-4 font-serif text-lg leading-relaxed text-muted">{intro}</p>}
      </div>
      {href && (
        <Link href={href} className="group inline-flex items-center gap-2 text-sm text-ink">
          <span className="border-b border-line pb-0.5 transition group-hover:border-ink">{cta ?? "View all"}</span>
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" strokeWidth={1.5} />
        </Link>
      )}
    </div>
  );
}
