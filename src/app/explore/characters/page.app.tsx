import type { Metadata } from "next";
import { Group, Row } from "@/components/app/ui";
import { CHARACTERS } from "@/content/explore";

export const metadata: Metadata = { title: "People" };

export default function PeoplePage() {
  const eras = [...new Set(CHARACTERS.map((c) => c.era))];
  return (
    <div className="app-page [&>section:first-child]:mt-1">
      {eras.map((era) => <Group key={era} title={era}>{CHARACTERS.filter((c) => c.era === era).map((c) => <Row key={c.slug} href={`/explore/characters/${c.slug}`} label={c.name} note={c.title} />)}</Group>)}
    </div>
  );
}
