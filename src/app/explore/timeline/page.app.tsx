import type { Metadata } from "next";
import { Group, Row } from "@/components/app/ui";
import { ERAS, TIMELINE } from "@/content/explore";
import { parseChapterId } from "@/lib/chapters";

export const metadata: Metadata = { title: "Timeline" };

export default function TimelinePage() {
  return (
    <div className="app-page [&>section:first-child]:mt-1">
      {ERAS.map((era) => (
        <Group key={era} title={era}>
          {TIMELINE.filter((t) => t.era === era).map((t) => {
            const c = parseChapterId(t.chapter)!;
            return <Row key={t.title} href={`/bible/${c.book.slug}/${c.chapter}`} label={t.title} note={t.date} />;
          })}
        </Group>
      ))}
      <p className="mt-5 px-1 text-[0.8rem] leading-relaxed text-faint">Dates before the kings are approximate.</p>
    </div>
  );
}
