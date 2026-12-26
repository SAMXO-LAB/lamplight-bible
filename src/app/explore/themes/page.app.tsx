import type { Metadata } from "next";
import { Group, Row } from "@/components/app/ui";
import { TOPICS } from "@/content/curated";

export const metadata: Metadata = { title: "Themes" };

export default function ThemesPage() {
  return (
    <div className="app-page [&>section]:mt-1">
      <Group>{TOPICS.map((t) => <Row key={t.slug} href={`/explore/themes/${t.slug}`} label={t.name} note={t.blurb} />)}</Group>
    </div>
  );
}
