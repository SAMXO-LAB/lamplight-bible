import type { Metadata } from "next";
import Link from "next/link";
import { PLANS } from "@/content/plans";
import { PlanProgressBadge } from "./PlanProgressBadge";

export const metadata: Metadata = { title: "Reading plans", description: "7-day, 30-day, 90-day and one-year Bible reading plans." };

export default function PlansPage() {
  const groups = ["7 days", "30 days", "90 days", "1 year"] as const;
  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow">Reading plans</p>
      <h1 className="display mt-3 text-5xl text-ink md:text-7xl">A rhythm for reading</h1>
      <p className="mt-4 max-w-2xl font-serif text-lg text-muted">Choose a plan and Bible Gallery will keep your place. Progress is saved on this device, and synced when you sign in.</p>
      {groups.map((g) => (
        <section key={g} className="mt-14">
          <p className="eyebrow mb-4">{g}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {PLANS.filter((p) => p.length === g).map((p) => (
              <Link key={p.id} href={`/plans/${p.id}`} className="group rounded-3xl border border-line p-7 transition hover:bg-surface">
                <p className="font-display text-3xl text-ink">{p.title}</p>
                <p className="mt-2 text-muted">{p.description}</p>
                <p className="mt-6 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-faint"><span>{p.days.length} days · {p.days.flat().length} chapters</span><PlanProgressBadge planId={p.id} total={p.days.length} /></p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
