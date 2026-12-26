import type { Metadata } from "next";
import { Group, Row } from "@/components/app/ui";
import { CURATED_COLLECTIONS } from "@/content/curated";

export const metadata: Metadata = { title: "Collections" };

export default function CollectionsPage() {
  return (
    <div className="app-page [&>section]:mt-1">
      <Group>{CURATED_COLLECTIONS.map((c) => <Row key={c.slug} href={`/explore/collections/${c.slug}`} label={c.title} note={c.subtitle} />)}</Group>
    </div>
  );
}
