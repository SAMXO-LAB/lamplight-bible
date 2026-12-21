/**
 * Timing of a chapter film: a title card, one shot per storyboard scene, then the Bible Comet end card.
 * Kept free of React so the server page can print the running time next to the chapter title.
 */
export const TITLE_SECONDS = 4.5;
export const SCENE_SECONDS = 7;
export const END_SECONDS = 7;
/** Each shot fades in over the one before it. */
export const CROSSFADE = 1.2;

export function filmLength(scenes: number) {
  return TITLE_SECONDS + scenes * SCENE_SECONDS + END_SECONDS;
}

/** When shot k starts: 0 is the title card, 1..n the scenes, n + 1 the end card. */
export function shotStart(k: number) {
  return k === 0 ? 0 : TITLE_SECONDS + (k - 1) * SCENE_SECONDS;
}

/** Which shot is on screen at time t. */
export function shotAt(t: number, scenes: number) {
  if (t < TITLE_SECONDS) return 0;
  return Math.min(scenes + 1, 1 + Math.floor((t - TITLE_SECONDS) / SCENE_SECONDS));
}

export function clock(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
