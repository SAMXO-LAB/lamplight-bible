import type { Metadata } from "next";
import { BibleScreen } from "@/components/app/BibleScreen";

export const metadata: Metadata = { title: "Bible" };

export default function BiblePage() {
  return <BibleScreen />;
}
