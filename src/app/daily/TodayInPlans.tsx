"use client";

import Link from "next/link";
import { useLibrary } from "@/lib/library/store";
import { PLAN_BY_ID } from "@/content/plans";
import { parseChapterId } from "@/lib/chapters";
import { chapterHref, chapterLabel } from "@/lib/bible/refs";

/** Today's portion for each reading plan the reader has started (stored locally, synced when signed in). */
export function TodayInPlans() {
  const plans = useLibrary((s) => s.plans);
  const active = Object.values(plans).filter((p) => !p.deleted);

  if (active.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-line p-7">
        <p className="font-display text-2xl text-ink">No reading plan yet</p>
        <p className="mt-2 text-muted">Start a 7-day, 30-day, 90-day or one-year plan and today’s reading will appear here.</p>
        <Link href="/plans" className="mt-5 inline-block rounded-full bg-ink px-5 py-2.5 text-sm text-bg">Choose a plan</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {active.map((p) => {
        const plan = PLAN_BY_ID.get(p.planId);
        if (!plan) return null;
        const day = Math.min(plan.days.length - 1, Math.max(0, Math.floor((Date.now() - p.startedAt) / 86400000)));
        const doneToday = p.completedDays.includes(day);
        const chapters = plan.days[day].map((id) => parseChapterId(id)).filter((c): c is NonNullable<typeof c> => !!c);
        return (
          <div key={p.id} className="rounded-3xl border border-line bg-surface/60 p-6">
            <p className="eyebrow">{plan.title} · day {day + 1} of {plan.days.length}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {chapters.slice(0, 6).map(({ book, chapter }) => (
                <Link key={`${book.id}.${chapter}`} href={chapterHref(book, chapter)} className="rounded-full border border-line px-4 py-2 text-sm text-ink transition hover:bg-ink hover:text-bg">
                  {chapterLabel(book, chapter)}
                </Link>
              ))}
              {chapters.length > 6 && <span className="self-center text-sm text-muted">+{chapters.length - 6} more</span>}
            </div>
            <p className="mt-4 flex items-center justify-between text-sm text-muted">
              <span>{doneToday ? "Done for today. Well read." : `${p.completedDays.length} days complete`}</span>
              <Link href={`/plans/${plan.id}`} className="underline underline-offset-4 hover:text-ink">Open plan</Link>
            </p>
          </div>
        );
      })}
    </div>
  );
}
