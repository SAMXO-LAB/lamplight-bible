import type { ThemeId } from "@/lib/themes";

/** Each theme comes with its own box of paints, chosen to sit well on that theme's page. */
export type ArtKit = { name: string; colors: string[] };

export const ART_KITS: Record<ThemeId, ArtKit> = {
  midnight: { name: "Gold & moonlight", colors: ["#e9c46a", "#f4f1ea", "#c0c6d0", "#ff9b9b", "#8ecae6", "#b7e4c7", "#f6bd60", "#cdb4db"] },
  christmas: { name: "Holly & pine", colors: ["#ff5a6e", "#fffaf3", "#ffd166", "#7bdc9b", "#9ad1ff", "#f4a261", "#ff99c8", "#c0c6d0"] },
  heavenly: { name: "Gilded parchment", colors: ["#2b2219", "#b8862b", "#c0504d", "#5f7f52", "#4f7aa8", "#8a6bb0", "#d9a441", "#e8a0a6"] },
  parchment: { name: "Scribe's inks", colors: ["#3b2614", "#8c4a1c", "#a3202c", "#1f4e79", "#4d6b2f", "#b8862b", "#6b3f6e", "#d9a441"] },
  olive: { name: "Garden", colors: ["#26301d", "#5a6c2c", "#8a9a3b", "#c77d3a", "#e0b43c", "#6d597a", "#c27c8a", "#3d6a7a"] },
  burgundy: { name: "Royal court", colors: ["#d1ab62", "#f2e6d6", "#ff8fa3", "#e07a5f", "#9ad1d4", "#c8b6ff", "#ffd166", "#f4a261"] },
  ocean: { name: "Sea glass", colors: ["#1f2b36", "#3f6383", "#2a9d8f", "#6aa6cf", "#e76f51", "#d9b44a", "#8d99ae", "#6c5b7b"] },
  rosewater: { name: "Blush & petal", colors: ["#3b2a2c", "#9c4f5a", "#d4787f", "#e8a598", "#b8862b", "#7a9e7e", "#6d8fb3", "#a48bc4"] },
  minimal: { name: "Studio ink", colors: ["#161616", "#5c5c5c", "#c1121f", "#1f5aa6", "#2a7a4b", "#d39b00", "#7b2cbf", "#a3a3a3"] },
  vintage: { name: "Old book", colors: ["#2e2116", "#7a2e1f", "#a0522d", "#556b2f", "#2f4f6f", "#b8862b", "#6b4c3b", "#8b1e3f"] },
  celestial: { name: "Starlight", colors: ["#e0c27a", "#f5f3ea", "#a9c6ff", "#ffd6a5", "#caffbf", "#ffadad", "#bdb2ff", "#9bf6ff"] },
  space: { name: "Nebula", colors: ["#b3a1ff", "#f0ecff", "#ff9ecb", "#7fd8ff", "#ffd3a8", "#9ef0c8", "#ff8f8f", "#ffe58a"] },
};
