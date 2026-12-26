"use client";

import Link from "next/link";
import { useState } from "react";
import { STORIES, type StoryCategory } from "@/content/stories";
import { StoryPicture } from "./StoryPicture";
import { Segments } from "./ui";

const JESUS: StoryCategory[] = ["Birth of Jesus", "Miracles of Jesus", "Parables of Jesus", "Crucifixion", "Resurrection"];
const CHURCH: StoryCategory[] = ["Apostles", "Early Church", "Revelation"];
const PARTS = [["old", "Before Jesus"], ["jesus", "Jesus"], ["church", "The church"]] as const;
type Part = (typeof PARTS)[number][0];
const partOf = (c: StoryCategory): Part => (JESUS.includes(c) ? "jesus" : CHURCH.includes(c) ? "church" : "old");

/** The part looked at last, so that Back from a story returns to it. */
let lastPart: Part = "old";

/** Phone app only: the stories as pictures, two side by side. */
export function StoriesScreen() {
  const [part, setPart] = useState<Part>(lastPart);
  return (
    <div className="app-page pt-1">
      <Segments label="Part of the Bible" value={part} options={PARTS} onChange={(p) => { lastPart = p; setPart(p); }} />
      <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
        {STORIES.filter((s) => partOf(s.category) === part).map((s) => (
          <li key={s.slug}>
            <Link href={`/stories/${s.slug}`} className="app-press block">
              <StoryPicture story={s} className="rounded-2xl" />
              <span className="mt-2 block px-1 text-[0.95rem] font-medium leading-snug text-ink">{s.title}</span>
              <span className="mt-0.5 block truncate px-1 text-[0.8rem] text-muted">{s.passage}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
