import { ChristmasStory } from "@/components/home/ChristmasStory";
import { HomeSections, Section } from "@/components/home/HomeSections";
import { InChristmasSeason, TodaysVerse } from "@/components/app/Today";

/** The app is built once and opened on any day, so what depends on the date is chosen on the phone. */
export default function HomePage() {
  return (
    <HomeSections
      verse={<Section label="Verse of the day"><TodaysVerse /></Section>}
      christmas={<InChristmasSeason><Section><ChristmasStory /></Section></InChristmasSeason>}
    />
  );
}
