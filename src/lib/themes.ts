import { START_THEME } from "@/lib/theme-colors";

export type ThemeId =
  | "parchment" | "heavenly" | "midnight" | "olive" | "burgundy"
  | "ocean" | "rosewater" | "minimal" | "vintage" | "celestial" | "christmas" | "space";

export interface ThemeDef {
  id: ThemeId;
  name: string;
  mood: string;
  swatch: [string, string, string]; // bg, ink, accent
  dark: boolean;
}

export const THEMES: ThemeDef[] = [
  { id: "midnight", name: "Midnight Scripture", mood: "Deep black, white type, gold", swatch: ["#0b0b0c", "#ece7dd", "#c9a75a"], dark: true },
  { id: "space", name: "Comet", mood: "Deep space, nebula violet, starlight", swatch: ["#080614", "#f0ecff", "#b3a1ff"], dark: true },
  { id: "christmas", name: "Christmas", mood: "Pine green, holly red, starlight", swatch: ["#0c3526", "#fffaf3", "#d9283e"], dark: true },
  { id: "heavenly", name: "Heavenly Light", mood: "Warm cream, soft gold, peaceful", swatch: ["#f8f3ea", "#2b2219", "#946a22"], dark: false },
  { id: "parchment", name: "Parchment Classic", mood: "Vintage parchment, dark brown ink", swatch: ["#efe2c6", "#3b2614", "#8c4a1c"], dark: false },
  { id: "olive", name: "Olive Garden", mood: "Soft olive, earthy, botanical", swatch: ["#e9ead9", "#26301d", "#5a6c2c"], dark: false },
  { id: "burgundy", name: "Royal Burgundy", mood: "Deep burgundy, antique gold", swatch: ["#2a0f14", "#f2e6d6", "#d1ab62"], dark: true },
  { id: "ocean", name: "Ocean of Peace", mood: "Muted blue, soft grey, calm", swatch: ["#e6ebef", "#1f2b36", "#3f6383"], dark: false },
  { id: "rosewater", name: "Rosewater", mood: "Soft blush, warm ivory", swatch: ["#f7ede9", "#3b2a2c", "#9c4f5a"], dark: false },
  { id: "minimal", name: "Minimal White", mood: "Pure white, distraction-free", swatch: ["#ffffff", "#161616", "#161616"], dark: false },
  { id: "vintage", name: "Vintage Bible", mood: "Old book, antique paper", swatch: ["#e8dcc3", "#2e2116", "#7a2e1f"], dark: false },
  { id: "celestial", name: "Celestial", mood: "Deep navy, stars, gold type", swatch: ["#0c1330", "#ebe6d6", "#e0c27a"], dark: true },
];

export const DEFAULT_THEME: ThemeId = START_THEME;

/** True from 1 December to 6 January (Epiphany). */
export function isChristmasSeason(d = new Date()) {
  return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
}

/** The theme for someone who has never picked one, the same all year; Christmas is one tap away in the picker. */
export function seasonalTheme(): ThemeId {
  return DEFAULT_THEME;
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
  /** "default" is the site's main text (KJV, or NKJV once licensed); the others are public-domain modern translations. */
  translation: TranslationChoice;
  /** Words of Jesus in red, where the translation marks them (KJV, WEB). */
  redLetter: boolean;
  /** Key verses set in gold. */
  keyVerses: boolean;
  /** Language to read in, a code of src/lib/languages: "en", an Indian language ("te", "hi"…), or a Bible of the world list ("w:fraLSG"). */
  language?: string;
  /** In another language, show the English under each verse. */
  parallel?: boolean;
}

export type TranslationChoice = "default" | "bsb" | "web";
export const ALT_TRANSLATIONS = [
  { id: "bsb", abbreviation: "BSB", name: "Berean Standard Bible" },
  { id: "web", abbreviation: "WEB", name: "World English Bible" },
] as const;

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
  translation: "default",
  redLetter: true,
  keyVerses: true,
};

export const HIGHLIGHT_COLORS = [
  { id: "gold", name: "Gold", value: "#f1d88a" },
  { id: "rose", name: "Rose", value: "#f2c4c4" },
  { id: "sage", name: "Sage", value: "#cfe0b8" },
  { id: "sky", name: "Sky", value: "#c3dcef" },
  { id: "lilac", name: "Lilac", value: "#dccdf0" },
] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]["id"];
