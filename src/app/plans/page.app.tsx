import type { Metadata } from "next";
import { Group, Row } from "@/components/app/ui";
import { PLANS } from "@/content/plans";
import { PlanProgressBadge } from "./PlanProgressBadge";

export const metadata: Metadata = { title: "Reading plans" };

export default function PlansPage() {
  return (
    <div className="app-page [&>section:first-child]:mt-1">
      {(["7 days", "30 days", "90 days", "1 year"] as const).map((g) => (
        <Group key={g} title={g}>
          {PLANS.filter((p) => p.length === g).map((p) => <Row key={p.id} href={`/plans/${p.id}`} label={p.title} note={p.description} value={<PlanProgressBadge planId={p.id} total={p.days.length} />} />)}
        </Group>
      ))}
    </div>
  );
}
