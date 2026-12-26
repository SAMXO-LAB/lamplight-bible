/**
 * English and the Indian languages, which the site carries itself; the films and the reader offer the
 * rest of the world's too (src/lib/languages). English uses the site's own text; the Indian
 * languages use the Indian Revised Version (IRV) by Bridge Connectivity Solutions, CC BY-SA 4.0,
 * served as static files from public/texts/<code>/<BOOK>.json (built by scripts/build-world.py).
 */
import type { FilmVerse } from "./timing";

export interface FilmLanguage {
  code: string;
  /** Name in its own script, as shown in the picker. */
  name: string;
  english: string;
  /** BCP 47 tag for the narrator's voice. */
  speech: string;
  /** The word for "Part" on each part's title card. */
  part: string;
  rtl?: boolean;
}

export const FILM_LANGUAGES: FilmLanguage[] = [
  { code: "en", name: "English", english: "English", speech: "en", part: "Part" },
  { code: "te", name: "తెలుగు", english: "Telugu", speech: "te-IN", part: "భాగం" },
  { code: "hi", name: "हिन्दी", english: "Hindi", speech: "hi-IN", part: "भाग" },
  { code: "ml", name: "മലയാളം", english: "Malayalam", speech: "ml-IN", part: "ഭാഗം" },
  { code: "ta", name: "தமிழ்", english: "Tamil", speech: "ta-IN", part: "பகுதி" },
  { code: "kn", name: "ಕನ್ನಡ", english: "Kannada", speech: "kn-IN", part: "ಭಾಗ" },
  { code: "mr", name: "मराठी", english: "Marathi", speech: "mr-IN", part: "भाग" },
  { code: "gu", name: "ગુજરાતી", english: "Gujarati", speech: "gu-IN", part: "ભાગ" },
  { code: "bn", name: "বাংলা", english: "Bengali", speech: "bn-IN", part: "অংশ" },
  { code: "or", name: "ଓଡ଼ିଆ", english: "Odia", speech: "or-IN", part: "ଭାଗ" },
  { code: "pa", name: "ਪੰਜਾਬੀ", english: "Punjabi", speech: "pa-IN", part: "ਭਾਗ" },
  { code: "as", name: "অসমীয়া", english: "Assamese", speech: "as-IN", part: "অংশ" },
  // the IRV Urdu is written in Devanagari
  { code: "ur", name: "उर्दू", english: "Urdu", speech: "ur-IN", part: "हिस्सा" },
];

export const languageOf = (code: string) => FILM_LANGUAGES.find((l) => l.code === code) ?? FILM_LANGUAGES[0];

export const IRV_CREDIT = "Indian Revised Version (IRV) © Bridge Connectivity Solutions, CC BY-SA 4.0";

const books = new Map<string, Promise<Record<string, string[]>>>();

/** The verses of one chapter in an Indian language. */
export async function loadChapter(code: string, bookId: string, chapter: number): Promise<FilmVerse[]> {
  const key = `${code}/${bookId}`;
  if (!books.has(key)) {
    books.set(key, fetch(`/texts/${key}.json`).then((r) => {
      if (!r.ok) throw new Error(`No ${code} text for ${bookId}`);
      return r.json().then((d: { c: Record<string, string[]> }) => d.c);
    }));
  }
  try {
    const chapters = await books.get(key)!;
    return (chapters[String(chapter)] ?? []).map((text, i) => ({ n: i + 1, text })).filter((v) => v.text);
  } catch (e) {
    books.delete(key);
    throw e;
  }
}
