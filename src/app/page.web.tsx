import { ChristmasStory } from "@/components/home/ChristmasStory";
import { HomeSections, Section } from "@/components/home/HomeSections";
import { VerseOfTheDay } from "@/components/home/VerseOfTheDay";
import { DAILY_VERSES } from "@/content/curated";
import { pickDaily } from "@/lib/bible/refs";
import { loadPassage } from "@/lib/scripture/passages";
import { isChristmasSeason } from "@/lib/themes";

export const revalidate = 3600;

export default async function HomePage() {
  const daily = await loadPassage(pickDaily(DAILY_VERSES));
  return (
    <HomeSections
      verse={daily && <Section label="Verse of the day"><VerseOfTheDay passage={daily} /></Section>}
      christmas={isChristmasSeason() && <Section><ChristmasStory /></Section>}
    />
  );
}
