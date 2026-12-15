export type ThemeId =
  | "parchment" | "heavenly" | "midnight" | "olive" | "burgundy"
  | "ocean" | "rosewater" | "minimal" | "vintage" | "celestial" | "christmas";

export interface ThemeDef {
  id: ThemeId;
  name: string;
  mood: string;
  swatch: [string, string, string]; // bg, ink, accent
  dark: boolean;
}

export const THEMES: ThemeDef[] = [
  { id: "christmas", name: "Christmas", mood: "Evergreen, candle gold, falling snow", swatch: ["#0e2a1f", "#f6efe2", "#d9b05c"], dark: true },
  { id: "heavenly", name: "Heavenly Light", mood: "Warm cream, soft gold, peaceful", swatch: ["#f8f3ea", "#2b2219", "#a87b2f"], dark: false },
  { id: "parchment", name: "Parchment Classic", mood: "Vintage parchment, dark brown ink", swatch: ["#efe2c6", "#3b2614", "#8c4a1c"], dark: false },
  { id: "midnight", name: "Midnight Scripture", mood: "Deep black, white type, gold", swatch: ["#0b0b0c", "#ece7dd", "#c9a75a"], dark: true },
  { id: "olive", name: "Olive Garden", mood: "Soft olive, earthy, botanical", swatch: ["#e9ead9", "#26301d", "#6b7d3a"], dark: false },
  { id: "burgundy", name: "Royal Burgundy", mood: "Deep burgundy, antique gold", swatch: ["#2a0f14", "#f2e6d6", "#d1ab62"], dark: true },
  { id: "ocean", name: "Ocean of Peace", mood: "Muted blue, soft grey, calm", swatch: ["#e6ebef", "#1f2b36", "#4a6f8f"], dark: false },
  { id: "rosewater", name: "Rosewater", mood: "Soft blush, warm ivory", swatch: ["#f7ede9", "#3b2a2c", "#b0646e"], dark: false },
  { id: "minimal", name: "Minimal White", mood: "Pure white, distraction-free", swatch: ["#ffffff", "#161616", "#161616"], dark: false },
  { id: "vintage", name: "Vintage Bible", mood: "Old book, antique paper", swatch: ["#e8dcc3", "#2e2116", "#7a2e1f"], dark: false },
  { id: "celestial", name: "Celestial", mood: "Deep navy, stars, gold type", swatch: ["#0c1330", "#ebe6d6", "#e0c27a"], dark: true },
];

export const DEFAULT_THEME: ThemeId = "heavenly";

/** True from 1 December to 6 January (Epiphany). */
export function isChristmasSeason(d = new Date()) {
  return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
}

/** The theme for someone who has never picked one: Christmas during the season. */
export function seasonalTheme(d = new Date()): ThemeId {
  return isChristmasSeason(d) ? "christmas" : DEFAULT_THEME;
}

export const READER_FONTS = [
  { id: "eb-garamond", name: "EB Garamond", css: '"EB Garamond Variable", Georgia, serif' },
  { id: "cormorant", name: "Cormorant", css: '"Cormorant Garamond Variable", Georgia, serif' },
  { id: "crimson", name: "Crimson Pro", css: '"Crimson Pro Variable", Georgia, serif' },
  { id: "literata", name: "Literata", css: '"Literata Variable", Georgia, serif' },
  { id: "lora", name: "Lora", css: '"Lora Variable", Georgia, serif' },
  { id: "inter", name: "Inter (sans)", css: '"Inter Variable", system-ui, sans-serif' },
] as const;

export type ReaderFontId = (typeof READER_FONTS)[number]["id"];
export type HighlightStyle = "marker" | "underline" | "glow";

export interface ReaderPrefs {
  font: ReaderFontId;
  size: number; // px
  leading: number; // unitless
  width: number; // ch
  highlightStyle: HighlightStyle;
  customBg: string | null;
  customInk: string | null;
  verseNumbers: boolean;
  paragraphs: boolean; // paragraph mode vs verse-per-line
  dropCap: boolean;
}

export const DEFAULT_READER: ReaderPrefs = {
  font: "eb-garamond",
  size: 21,
  leading: 1.85,
  width: 62,
  highlightStyle: "marker",
  customBg: null,
  customInk: null,
  verseNumbers: true,
  paragraphs: true,
  dropCap: true,
};

export const HIGHLIGHT_COLORS = [
  { id: "gold", name: "Gold", value: "#f1d88a" },
  { id: "rose", name: "Rose", value: "#f2c4c4" },
  { id: "sage", name: "Sage", value: "#cfe0b8" },
  { id: "sky", name: "Sky", value: "#c3dcef" },
  { id: "lilac", name: "Lilac", value: "#dccdf0" },
] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]["id"];
