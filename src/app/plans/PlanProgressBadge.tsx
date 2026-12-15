"use client";

import { useLibrary } from "@/lib/library/store";

export function PlanProgressBadge({ planId, total }: { planId: string; total: number }) {
  const p = useLibrary((s) => Object.values(s.plans).find((x) => x.planId === planId && !x.deleted));
  if (!p) return null;
  return <span className="rounded-full bg-accent/15 px-2.5 py-1 normal-case tracking-normal text-accent">{p.completedDays.length}/{total} days</span>;
}
