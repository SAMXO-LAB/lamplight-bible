import type { Metadata } from "next";
import { TodaysReading } from "@/components/app/Today";

export const metadata: Metadata = {
  title: "Daily reading",
  description: "Today’s verse, the Chapter of the Day, and your reading plan for today.",
};

export default function DailyPage() {
  return <TodaysReading />;
}
