"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { DailyView, dailyRefs } from "@/app/daily/DailyView";
import { VerseOfTheDay } from "@/components/home/VerseOfTheDay";
import { DAILY_VERSES } from "@/content/curated";
import { dayIndex, pickDaily } from "@/lib/bible/refs";
import { isChristmasSeason } from "@/lib/themes";
import { usePassages } from "@/lib/usePassages";
import { DailyReminder } from "./DailyReminder";

/** Phone app only: the parts of the site that change from day to day. */

/** The date on the phone; null in the built page. It moves on when the app is opened again on another day. */
function useToday() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const look = () => { if (!document.hidden) setNow((was) => (was && dayIndex(was) === dayIndex() ? was : new Date())); };
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, []);
  return now;
}

export function TodaysVerse() {
  const now = useToday();
  const refs = useMemo(() => (now ? [pickDaily(DAILY_VERSES, 0, now)] : []), [now]);
  const passage = usePassages(refs)[refs[0]];
  // the room it will take, so that the page below does not jump
  return passage ? <VerseOfTheDay key={passage.ref} passage={passage} /> : <div className="min-h-80" />;
}

export function InChristmasSeason({ children }: { children: ReactNode }) {
  const now = useToday();
  return now && isChristmasSeason(now) ? children : null;
}

export function TodaysReading() {
  const now = useToday();
  const refs = useMemo(() => {
    if (!now) return [];
    const r = dailyRefs(now);
    return [r.verse, ...r.key, ...r.earlier.map((e) => e.ref)];
  }, [now]);
  const passages = usePassages(refs);
  if (!now || !passages[refs[0]]) return <div className="min-h-screen" />;
  return <DailyView now={now} passages={passages} extra={<DailyReminder className="mt-6" />} />;
}
