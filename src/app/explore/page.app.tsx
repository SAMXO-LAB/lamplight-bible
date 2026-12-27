import type { Metadata } from "next";
import { BookA, CalendarRange, Clock, Compass, ImageDown, Languages, Layers, Map, Sun, Users } from "lucide-react";
import { Group, Row } from "@/components/app/ui";

export const metadata: Metadata = { title: "Explore" };

export default function ExplorePage() {
  return (
    <div className="app-page [&>section:first-child]:mt-1">
      <Group title="Every day">
        <Row icon={Sun} tint="#ff9500" href="/daily" label="Today’s reading" />
        <Row icon={CalendarRange} tint="#ff3b30" href="/plans" label="Reading plans" />
      </Group>
      <Group title="Discover">
        <Row icon={Users} tint="#007aff" href="/explore/characters" label="People" />
        <Row icon={Map} tint="#34c759" href="/explore/maps" label="Maps" />
        <Row icon={Clock} tint="#5856d6" href="/explore/timeline" label="Timeline" />
        <Row icon={BookA} tint="#a2845e" href="/explore/dictionary" label="Dictionary" />
      </Group>
      <Group title="Verses">
        <Row icon={Compass} tint="#ff2d55" href="/explore/themes" label="Themes" note="Love, faith, hope, peace" />
        <Row icon={Layers} tint="#30b0c7" href="/explore/collections" label="Collections" note="For the night, the morning, anxious hearts" />
        <Row icon={ImageDown} tint="#af52de" href="/verse-card" label="Make a verse card" />
      </Group>
      <Group>
        <Row icon={Languages} tint="#007aff" href="/languages" label="Bible languages" />
      </Group>
    </div>
  );
}
