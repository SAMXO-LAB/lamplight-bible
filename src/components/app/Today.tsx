"use client";

import { ArrowRight, CalendarPlus } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { dailyRefs } from "@/app/daily/DailyView";
import { PLAN_BY_ID } from "@/content/plans";
import { chapterHref, chapterLabel, dayIndex, refHref } from "@/lib/bible/refs";
import { useLibrary } from "@/lib/library/store";
import { usePassages } from "@/lib/usePassages";
import { DailyReminder } from "./DailyReminder";
import { Group, Row } from "./ui";

/** The date on the phone; null in the built page. It moves on when the app is opened again on another day. */
export function useToday() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const look = () => { if (!document.hidden) setNow((was) => (was && dayIndex(was) === dayIndex() ? was : new Date())); };
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, []);
  return now;
}

/** Phone app only: a chapter for today, the reader's plans, and the verses of the last days. */
export function TodaysReading() {
  const now = useToday();
  const day = useMemo(() => (now ? dailyRefs(now) : null), [now]);
  const verses = usePassages(useMemo(() => day?.earlier.map((e) => e.ref) ?? [], [day]));
  const plans = useLibrary((s) => s.plans);
  if (!now || !day) return null;
  const { cotd } = day;
  const mine = Object.values(plans).filter((p) => !p.deleted && PLAN_BY_ID.has(p.planId));
  return (
    <div className="app-page">
      <section className="app-card mt-1 p-5">
        <p className="text-[0.82rem] font-medium text-muted">{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h2 className="mt-1 text-[1.5rem] font-semibold leading-tight text-ink">{chapterLabel(cotd.book, cotd.chapter)}</h2>
        {cotd.entry && <p className="font-display text-[1.2rem] italic text-accent">{cotd.entry.title}</p>}
        {cotd.entry && <p className="mt-3 text-[0.98rem] leading-relaxed text-ink">{cotd.entry.overview}</p>}
        <Link href={chapterHref(cotd.book, cotd.chapter)} className="app-main mt-4 w-full">Read today’s chapter <ArrowRight className="h-[18px] w-[18px]" aria-hidden /></Link>
      </section>
      <Group title="Your plans">
        {mine.map((p) => <Row key={p.id} href={`/plans/${p.planId}`} label={PLAN_BY_ID.get(p.planId)!.title} note={`${p.completedDays.length} of ${PLAN_BY_ID.get(p.planId)!.days.length} days done`} />)}
        {mine.length === 0 && <Row icon={CalendarPlus} href="/plans" label="Start a reading plan" />}
        <DailyReminder />
      </Group>
      <Group title="Verses of the last days">
        {day.earlier.map((e) => verses[e.ref] && (
          <Link key={e.ref} href={refHref(e.ref)} className="app-row block!">
            <span className="line-clamp-2 font-serif text-[1.05rem] leading-snug text-ink">{verses[e.ref].text}</span>
            <span className="mt-1 block text-[0.82rem] text-muted">{e.date.toLocaleDateString("en-GB", { weekday: "long" })} · {verses[e.ref].reference}</span>
          </Link>
        ))}
      </Group>
    </div>
  );
}
