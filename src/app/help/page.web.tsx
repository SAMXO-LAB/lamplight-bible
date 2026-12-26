import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TourButton } from "@/components/tour/TourButton";
import { FEATURES, type Feature } from "@/content/guide";

export const metadata: Metadata = {
  title: "How to use Bible Comet",
  description: "Every feature of Bible Comet in plain words: reading, chapter films, languages, highlights, notes, verse cards and more.",
};

const GROUPS: Feature["group"][] = ["Find your way", "In a chapter", "Keep and share", "More to explore"];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <h1 className="display text-5xl text-ink md:text-6xl">How to use Bible Comet</h1>
      <p className="mt-5 max-w-2xl font-serif text-xl leading-relaxed text-ink/85">The tour points at each feature in the page itself, one by one. Everything it shows, and a little more, is written down below.</p>
      <div className="mt-7"><TourButton /></div>

      {GROUPS.map((group) => (
        <section key={group} className="mt-16">
          <h2 className="display text-3xl text-ink">{group}</h2>
          <dl className="mt-5 grid gap-x-12 md:grid-cols-2">
            {FEATURES.filter((f) => f.group === group).map((f) => (
              <div key={f.id} className="border-t border-line py-5">
                <dt className="font-medium text-ink">
                  {f.href ? <Link href={f.href} className="group inline-flex items-center gap-1.5 underline-offset-4 hover:underline">{f.title} <ArrowRight className="h-3.5 w-3.5 text-accent transition group-hover:translate-x-0.5" aria-hidden /></Link> : f.title}
                </dt>
                <dd className="mt-1.5 text-[0.95rem] leading-relaxed text-muted">{f.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
