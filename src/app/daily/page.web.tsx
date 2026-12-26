import type { Metadata } from "next";
import { loadPassages } from "@/lib/scripture/passages";
import { DailyView, dailyRefs } from "./DailyView";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Daily reading",
  description: "Today’s verse, the Chapter of the Day, and your reading plan for today.",
};

export default async function DailyPage() {
  const now = new Date();
  const { verse, key, earlier } = dailyRefs(now);
  const passages = await loadPassages([verse, ...key, ...earlier.map((e) => e.ref)]);
  return <DailyView now={now} passages={Object.fromEntries(passages.map((p) => [p.ref, p]))} />;
}
