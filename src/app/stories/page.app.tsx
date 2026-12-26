import type { Metadata } from "next";
import { StoriesScreen } from "@/components/app/StoriesScreen";

export const metadata: Metadata = { title: "Stories" };

export default function StoriesPage() {
  return <StoriesScreen />;
}
