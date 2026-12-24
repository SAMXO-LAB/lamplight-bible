import type { Place, Time } from "@/components/story/cartoon/vocab";
import { blend } from "./brush";

/** The light of a scene: its sky, land and the colour that catches every edge. */
export interface Light {
  time: Time;
  /** Sky from the top down to the horizon. */
  sky: string[];
  /** Ridges, far to near. */
  far: string; mid: string; near: string;
  /** Ground by the feet, then towards the bottom of the frame. */
  ground: string; deep: string;
  /** Light on the edges of people and things. */
  rim: string;
  /** What shadows lean towards, and how strongly. */
  shade: string; dim: number;
  /** Tint of lit surfaces. */
  key: string;
  water: string; waterDeep: string;
  leaf: string;
  /** Stars, 0 to 1. */
  stars: number;
  /** Lamps and windows, 0 to 1. */
  lamps: number;
}

const OUTSIDE: Record<Time, Light> = {
  night: { time: "night", sky: ["#050a22", "#0a1238", "#141a50", "#2a2560", "#5a3a6c"], far: "#3a2a5c", mid: "#241a42", near: "#1b1638", ground: "#1d1636", deep: "#070616", rim: "#ffcd8c", shade: "#141236", dim: 0.34, key: "#c9b4d8", water: "#26306e", waterDeep: "#0a0f2e", leaf: "#1f3a4a", stars: 1, lamps: 1 },
  dawn: { time: "dawn", sky: ["#26306e", "#5a4a94", "#b0668c", "#f0a07a", "#ffdc9c"], far: "#94658c", mid: "#644a78", near: "#4c4464", ground: "#5c4a5c", deep: "#1c1630", rim: "#ffe0a6", shade: "#33264f", dim: 0.26, key: "#ffd9b8", water: "#a8789c", waterDeep: "#3a3464", leaf: "#54704e", stars: 0.35, lamps: 0.6 },
  day: { time: "day", sky: ["#12468c", "#2a74c0", "#5fa8dc", "#a2d0ea", "#ffe4b4"], far: "#7fa6bc", mid: "#5d8c84", near: "#5c8450", ground: "#7a9250", deep: "#22382c", rim: "#fff2c4", shade: "#2b3560", dim: 0.1, key: "#fff4da", water: "#3f8fbc", waterDeep: "#144470", leaf: "#4f8a48", stars: 0, lamps: 0.2 },
  dusk: { time: "dusk", sky: ["#1a1648", "#46296c", "#98406e", "#e27a50", "#ffc870"], far: "#87446c", mid: "#552e58", near: "#3c2648", ground: "#4a2f44", deep: "#150c22", rim: "#ffc67c", shade: "#2a1640", dim: 0.34, key: "#ffc49a", water: "#a04e6c", waterDeep: "#2c1c4c", leaf: "#4a5640", stars: 0.45, lamps: 0.85 },
  storm: { time: "storm", sky: ["#0a0f1e", "#161f32", "#2a3a4c", "#465866", "#74807e"], far: "#38464f", mid: "#28343c", near: "#222c30", ground: "#2c3432", deep: "#0a0e14", rim: "#cfe0ea", shade: "#111a2a", dim: 0.42, key: "#b4c2cc", water: "#2c4a5a", waterDeep: "#0b1a28", leaf: "#2c4438", stars: 0, lamps: 0.8 },
};

const EARTH: Record<Time, [string, string, string, string]> = {
  night: ["#3a2a5c", "#2a1c46", "#231838", "#0a0718"], dawn: ["#a87088", "#80566c", "#8a6058", "#2a1a2c"], day: ["#c9a88c", "#c09a68", "#cfa868", "#56381e"],
  dusk: ["#94506a", "#6a3850", "#7c4a42", "#24121e"], storm: ["#424850", "#34363a", "#44403a", "#100f12"],
};

const cache = new Map<string, Light>();
export function lightOf(place: Place, time: Time): Light {
  const key = place + time;
  const had = cache.get(key);
  if (had) return had;
  let l = { ...OUTSIDE[time] };
  if (["desert", "wilderness", "road", "city", "camp", "shore"].includes(place)) {
    const [far, mid, ground, deep] = EARTH[time];
    l = { ...l, far: blend(l.far, far, 0.6), mid, near: blend(mid, ground, 0.5), ground, deep };
  }
  if (place === "heaven") l = { ...l, time: "dawn", sky: ["#1f3684", "#5560b4", "#b884ac", "#eab088", "#ffe2a8"], ground: "#f0cfa8", deep: "#4a3a70", rim: "#fffbe6", shade: "#7a5a8c", dim: 0.06, key: "#fff6e0", stars: 0.6, lamps: 0.3 };
  if (place === "void") l = { ...l, sky: ["#02030a", "#050818", "#0a1030", "#141a48", "#1c2458"], water: "#121a44", waterDeep: "#03050f", stars: 0.8 };
  if (inside(place)) {
    // rooms are lit by lamps and by whatever comes through the window
    const night = time === "night" || time === "storm";
    l = { ...l, ground: place === "temple" ? "#6e4a34" : place === "prison" || place === "cave" ? "#33283a" : "#5e3c2c", deep: "#140b18", rim: "#ffd694", shade: "#2c1634", dim: night ? 0.3 : 0.16, key: "#ffe2b4", lamps: night ? 1 : 0.8 };
  }
  cache.set(key, l);
  return l;
}

export const inside = (p: Place) => p === "palace" || p === "temple" || p === "house" || p === "prison" || p === "cave";
export const watery = (p: Place) => p === "sea" || p === "lake" || p === "shore" || p === "void";

/** A colour as this light shows it: lit side, middle, shadow side. */
export function tones(c: string, l: Light): [string, string, string] {
  const base = blend(c, l.shade, l.dim);
  return [blend(base, l.key, 0.24), blend(base, l.shade, 0.14), blend(base, l.shade, 0.62)];
}
