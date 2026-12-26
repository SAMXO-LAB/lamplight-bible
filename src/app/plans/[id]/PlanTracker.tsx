"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Check } from "lucide-react";
import { actions, useLibrary } from "@/lib/library/store";
import { ProgressRing } from "@/components/home/ReadingJourney";

type Day = { id: string; href: string; label: string }[];

function compress(day: Day) {
  if (day.length <= 4) return day.map((c) => ({ href: c.href, label: c.label }));
  const first = day[0], last = day[day.length - 1];
  const sameBook = first.label.replace(/\s\d+$/, "") === last.label.replace(/\s\d+$/, "");
  return [{ href: first.href, label: sameBook ? `${first.label}–${last.label.split(" ").pop()}` : `${first.label} – ${last.label}` }];
}

export function PlanTracker({ planId, days }: { planId: string; days: Day[] }) {
  const progress = useLibrary((s) => Object.values(s.plans).find((p) => p.planId === planId && !p.deleted));
  const completed = useLibrary((s) => s.completed);
  const todayIndex = useMemo(() => (progress ? Math.min(days.length - 1, Math.floor((Date.now() - progress.startedAt) / 86400000)) : 0), [progress, days.length]);

  if (!progress) {
    return (
      <div className="mt-10 app:mt-5">
        <button type="button" onClick={() => actions.startPlan(planId)} className="rounded-full bg-ink px-7 py-3.5 text-bg">Start this plan today</button>
        <ol className="mt-12 app:mt-6 grid gap-2 sm:grid-cols-2">
          {days.slice(0, 14).map((d, i) => (
            <li key={i} className="flex gap-4 rounded-xl border border-line px-4 py-3 text-sm"><span className="w-14 text-muted">Day {i + 1}</span><span className="text-ink">{compress(d).map((c) => c.label).join(", ")}</span></li>
          ))}
        </ol>
        {days.length > 14 && <p className="mt-3 text-sm text-muted">…and {days.length - 14} more days.</p>}
      </div>
    );
  }

  const done = progress.completedDays.length;
  const toggle = (i: number) => {
    const marking = !progress.completedDays.includes(i);
    actions.togglePlanDay(progress.id, i);
    if (marking) days[i].forEach((c) => { const [b, n] = c.id.split("."); if (!completed[c.id]) actions.setCompleted(b, Number(n), true); });
  };

  return (
    <div className="mt-10 app:mt-5">
      <div className="flex flex-wrap items-center gap-8 rounded-3xl border border-line bg-surface/60 p-6">
        <div className="relative grid place-items-center">
          <ProgressRing value={done / days.length} size={110} label={`${done} of ${days.length} days complete`} />
          <span className="absolute font-display text-2xl text-ink">{Math.round((done / days.length) * 100)}%</span>
        </div>
        <div className="flex-1">
          <p className="eyebrow">Today · day {todayIndex + 1}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {compress(days[todayIndex]).map((c) => <Link key={c.href} href={c.href} className="rounded-full bg-ink px-4 py-2 text-sm text-bg">{c.label}</Link>)}
          </div>
          <p className="mt-3 text-sm text-muted">{done} of {days.length} days complete · started {new Date(progress.startedAt).toLocaleDateString()}</p>
        </div>
        <button type="button" onClick={() => actions.leavePlan(progress.id)} className="text-xs text-muted underline underline-offset-4 hover:text-ink">Leave plan</button>
      </div>
      <ol className="mt-10 app:mt-5 grid gap-2 sm:grid-cols-2">
        {days.map((d, i) => {
          const isDone = progress.completedDays.includes(i);
          return (
            <li key={i} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${i === todayIndex ? "border-accent/60 bg-accent/[0.06]" : "border-line"}`}>
              <button type="button" onClick={() => toggle(i)} aria-pressed={isDone} aria-label={`Mark day ${i + 1} ${isDone ? "not done" : "done"}`} className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition ${isDone ? "border-accent bg-accent text-accent-ink" : "border-line text-transparent hover:border-ink/30"}`}><Check className="h-4 w-4" /></button>
              <span className="w-14 shrink-0 text-xs text-muted">Day {i + 1}</span>
              <span className="flex flex-wrap gap-x-3 text-sm">{compress(d).map((c) => <Link key={c.href} href={c.href} className={`hover:underline ${isDone ? "text-muted line-through decoration-line" : "text-ink"}`}>{c.label}</Link>)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
