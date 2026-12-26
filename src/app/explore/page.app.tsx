import type { Metadata } from "next";
import { BookA, CalendarRange, Clock, Compass, ImageDown, Languages, Layers, Map, Sun, Users } from "lucide-react";
import { Group, Row } from "@/components/app/ui";

export const metadata: Metadata = { title: "Explore" };

export default function ExplorePage() {
  return (
    <div className="app-page [&>section:first-child]:mt-1">
      <Group title="Every day">
        <Row icon={Sun} href="/daily" label="Today’s reading" />
        <Row icon={CalendarRange} href="/plans" label="Reading plans" />
      </Group>
      <Group title="Discover">
        <Row icon={Users} href="/explore/characters" label="People" />
        <Row icon={Map} href="/explore/maps" label="Maps" />
        <Row icon={Clock} href="/explore/timeline" label="Timeline" />
        <Row icon={BookA} href="/explore/dictionary" label="Dictionary" />
      </Group>
      <Group title="Verses">
        <Row icon={Compass} href="/explore/themes" label="Themes" note="Love, faith, hope, peace" />
        <Row icon={Layers} href="/explore/collections" label="Collections" note="For the night, the morning, anxious hearts" />
        <Row icon={ImageDown} href="/verse-card" label="Make a verse card" />
      </Group>
      <Group>
        <Row icon={Languages} href="/languages" label="Bible languages" />
      </Group>
    </div>
  );
}
