import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PLANS, PLAN_BY_ID } from "@/content/plans";
import { chapterLabel } from "@/lib/bible/books";
import { parseChapterId } from "@/lib/chapters";
import { PlanTracker } from "./PlanTracker";

export function generateStaticParams() {
  return PLANS.map((p) => ({ id: p.id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = PLAN_BY_ID.get((await params).id);
  return p ? { title: p.title, description: p.description } : {};
}

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const plan = PLAN_BY_ID.get((await params).id);
  if (!plan) notFound();
  const days = plan.days.map((d) =>
    d.map((id) => {
      const r = parseChapterId(id)!;
      return { id, href: `/bible/${r.book.slug}/${r.chapter}`, label: chapterLabel(r.book, r.chapter) };
    }),
  );
  return (
    <div className="mx-auto max-w-4xl px-5 pb-10 pt-12 app:px-4 app:pb-0 app:pt-1 md:px-8 md:pt-16">
      <p className="eyebrow app:hidden"><Link href="/plans" className="hover:text-ink">Reading plans</Link> / {plan.length}</p>
      <h1 className="app:hidden display mt-3 text-5xl text-ink md:text-6xl">{plan.title}</h1>
      <p className="mt-4 font-serif text-lg text-muted app:mt-0">{plan.description}</p>
      <PlanTracker planId={plan.id} days={days} />
    </div>
  );
}
