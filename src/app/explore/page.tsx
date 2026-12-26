import type { Metadata } from "next";
import Link from "next/link";
import { BookA, CalendarRange, CircleHelp, Clock, Compass, Headphones, Image as ImageIcon, Layers, Map, Sparkles, Users } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";

export const metadata: Metadata = { title: "Explore", description: "Themes, timeline, characters, maps, dictionary, collections and reading plans." };

const ITEMS = [
  { href: "/explore/themes", title: "Themes", text: "Love, faith, hope, peace and more, gathered from all of Scripture.", icon: Compass },
  { href: "/explore/timeline", title: "Timeline", text: "From creation to the New Jerusalem in forty moments.", icon: Clock },
  { href: "/explore/characters", title: "Characters", text: "The people of the story: their lives, choices and chapters.", icon: Users },
  { href: "/explore/maps", title: "Maps", text: "Places and journeys across the biblical world.", icon: Map },
  { href: "/explore/dictionary", title: "Dictionary", text: "Words, places and ideas explained simply.", icon: BookA },
  { href: "/explore/collections/night-psalms", title: "Verse collections", text: "Curated passages for mornings, nights and anxious hearts.", icon: Layers },
  { href: "/plans", title: "Reading plans", text: "Seven days, thirty days, ninety days or the whole Bible in a year.", icon: CalendarRange },
  { href: "/daily", title: "Daily reading", text: "Today's chapter with its illustration and overview.", icon: Sparkles },
  { href: "/illustrations", title: "Chapter illustrations", text: "Every chapter's visual experience, and which are finished.", icon: ImageIcon },
  { href: "/help", title: "How to use", text: "Every feature in plain words, and a tour that shows them one by one.", icon: CircleHelp },
  { href: "/about#audio", title: "Audio Bible", text: "Not available yet: needs a licensed audio recording.", icon: Headphones, muted: true },
];

export default function ExplorePage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <Reveal>
        <p className="eyebrow">Explore</p>
        <h1 className="display mt-3 text-5xl text-ink md:text-7xl">Wander through<br /><span className="italic text-muted">the world of Scripture.</span></h1>
      </Reveal>
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map(({ href, title, text, icon: Icon, muted }, i) => (
          <Reveal key={href} delay={i * 0.04}>
            <Link href={href} className={`group flex h-full flex-col rounded-3xl border border-line p-7 transition hover:-translate-y-1 hover:bg-surface ${muted ? "opacity-70" : ""}`}>
              <Icon className="h-6 w-6 text-accent" strokeWidth={1.3} />
              <span className="mt-10 font-display text-3xl text-ink">{title}</span>
              <span className="mt-2 text-sm leading-relaxed text-muted">{text}</span>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
