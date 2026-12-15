import type { Time } from "./vocab";

export function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export const SKIN = ["#c98d63", "#d9a47a", "#e8bf96", "#c4865d", "#f0cba6", "#b87a52", "#e0b48a", "#a96c45"];
export const ROBES = ["#a8543b", "#3f6c8f", "#c7a15a", "#6b7f4c", "#8c5a7a", "#d8c7a4", "#4f5d75", "#b5763c", "#7a4a3a", "#e2d3b5", "#5b7c7a", "#9c6b3f"];
export const VEILS = ["#3f6c8f", "#b0646e", "#c7a15a", "#e8dcc4", "#6b7f4c", "#8c5a7a", "#5b7c7a"];
export const HAIR = ["#2b1d16", "#3a2618", "#4a3121", "#5c3a22", "#6b3f24", "#7a4224", "#8a5a2b", "#4a3121"];
/** Mantle colours from Renaissance and icon painting: ultramarine, deep blue, rose, teal, cream, plum, olive. */
export const MANTLES = ["#2f5ea8", "#3f6c8f", "#2f4b7a", "#b0646e", "#5b7c7a", "#e8dcc4", "#8c5a7a", "#6b7f4c"];

export type Sky = { top: string; mid: string; low: string; sun: string; glow: string; far: string; mid2: string; near: string; ground: string; groundDark: string; water: string; tint: string; tintOp: number; tintMode: "multiply" | "soft-light" | "normal" };

/** Brighter, storybook versions of the five times of day. */
export const SKIES: Record<Time, Sky> = {
  dawn: { top: "#7d7fb4", mid: "#f0b49a", low: "#fde3b8", sun: "#fff3d6", glow: "#ffd9a6", far: "#c9a3a6", mid2: "#a8888f", near: "#8d9a6a", ground: "#c9b27a", groundDark: "#a68e5a", water: "#9fb9cc", tint: "#ffb98a", tintOp: 0.12, tintMode: "soft-light" },
  day: { top: "#7fb3dc", mid: "#b9d9ea", low: "#f3ecd6", sun: "#fffbea", glow: "#fff1c4", far: "#a9bfb5", mid2: "#8fae86", near: "#7e9e5e", ground: "#d8c48e", groundDark: "#b9a46c", water: "#6fa6c4", tint: "#ffffff", tintOp: 0, tintMode: "normal" },
  dusk: { top: "#3d3563", mid: "#b8667a", low: "#f6ad6c", sun: "#ffd890", glow: "#ffb070", far: "#8e5f74", mid2: "#6e4b62", near: "#5d5a48", ground: "#a7835a", groundDark: "#7f6142", water: "#c08070", tint: "#ff8a5c", tintOp: 0.16, tintMode: "soft-light" },
  night: { top: "#0b1230", mid: "#1d2b5a", low: "#3a4d85", sun: "#f6f0d8", glow: "#a8bcf0", far: "#2b3866", mid2: "#22305a", near: "#1c2a44", ground: "#3a4560", groundDark: "#2a3349", water: "#25386a", tint: "#1a2660", tintOp: 0.42, tintMode: "multiply" },
  storm: { top: "#2f363f", mid: "#59636c", low: "#97a09d", sun: "#f3efe2", glow: "#e8e4d4", far: "#6c7472", mid2: "#525b58", near: "#4b5648", ground: "#7d7b68", groundDark: "#5e5d4e", water: "#4f6266", tint: "#3c4a58", tintOp: 0.3, tintMode: "multiply" },
};
