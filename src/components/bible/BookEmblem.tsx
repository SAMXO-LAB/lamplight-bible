import {
  Anchor, Bird, Castle, Cross, Crown, Droplets, Feather, Fish, Flame, Flower2, Grape, Lamp, Landmark, Mountain,
  Orbit, PawPrint, ScrollText, Ship, Star, Sunrise, Sword, Tent, Wheat, Church, WavesHorizontal, type LucideIcon,
} from "lucide-react";
import type { Motif } from "@/lib/bible/books";

const Lyre = ({ className, strokeWidth = 1.5 }: { className?: string; strokeWidth?: number }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M6 21h12M7 21C5 15 5 8 8 4M17 21c2-6 2-13-1-17M8 4c2.5 1.2 5.5 1.2 8 0M10 6v13M12 6.4V19M14 6v13" />
  </svg>
);

const MAP: Record<Motif, LucideIcon | typeof Lyre> = {
  dawn: Sunrise, flame: Flame, tablets: ScrollText, tent: Tent, wilderness: Mountain, walls: Castle, sword: Sword,
  wheat: Wheat, crown: Crown, temple: Landmark, scroll: ScrollText, harp: Lyre, lamp: Lamp, vine: Grape, rose: Flower2,
  tears: Droplets, wheels: Orbit, lion: PawPrint, wave: WavesHorizontal, dove: Bird, cross: Cross, fish: Fish, ship: Ship,
  letter: Feather, anchor: Anchor, star: Star, city: Church,
};

export function BookEmblem({ motif, className = "h-6 w-6" }: { motif: Motif; className?: string }) {
  const Icon = MAP[motif] ?? ScrollText;
  return <Icon className={className} strokeWidth={1.25} />;
}
