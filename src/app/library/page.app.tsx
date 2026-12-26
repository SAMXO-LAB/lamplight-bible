import type { Metadata } from "next";
import { LibraryView } from "./LibraryView";

export const metadata: Metadata = { title: "Saved" };

export default function SavedPage() {
  return <div className="app-page pt-1"><LibraryView /></div>;
}
