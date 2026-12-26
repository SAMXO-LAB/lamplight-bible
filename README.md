# Bible Comet

*Not just reading the Bible. Experiencing every chapter.*

Bible Comet is a reading-first Bible website: a typographically careful reader with twelve themes, a guide and scene for every chapter, verse highlighting, notes, collections, share images, reading plans, stories, a timeline, maps, characters and a dictionary. Reading needs no account; signing in syncs everything across devices.

Built with Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Framer Motion and Supabase.

## Honest status

| Area | Status |
| --- | --- |
| Scripture text | Public-domain **KJV** until a licensed NKJV key is configured. The site says so on every page. |
| NKJV | Ready to switch on via API.Bible (see below). Not displayed without a license. |
| BSB and WEB | Public-domain modern translations bundled in `data/bsb` and `data/web`. Readers switch on every chapter; KJV stays the default. |
| Chapters readable | 1,189 of 1,189 |
| Chapter guides | ~80 written as drafts, awaiting review. The rest are marked "missing" and listed in `/admin/chapters`. |
| Illustrations | 0 commissioned. Every chapter shows a generated atmospheric scene that is labelled as such. |
| Audio | Not offered. Needs a licensed audio source. |

Live numbers are on `/about#progress` and `/admin/chapters`.

## Getting started

```bash
npm install
cp .env.example .env.local   # all values optional
npm run dev
```

With no environment variables the site runs fully: KJV text, no sign-in, everything saved in the browser.

## Scripture sources

`src/lib/scripture/` defines a `ScriptureProvider` interface with two implementations:

- **`KjvProvider`** reads `data/kjv/*.json`, generated from the public-domain 1769 KJV in the `es-kjv` npm package by `scripts/build-kjv.py`.
- **`ApiBibleProvider`** fetches from [API.Bible](https://api.bible). It sends the FUMS usage token API.Bible requires and shows the copyright line the API returns.

Text is never generated, paraphrased or edited. If the licensed source fails, the page falls back to KJV and labels it.

### Switching on the NKJV

1. Create an account and an app at <https://api.bible>.
2. Request access to the **New King James Version**. It is published by Thomas Nelson (HarperCollins Christian Publishing), and access is granted per application.
3. Find its Bible ID with `GET /v1/bibles?abbreviation=NKJV` using your key.
4. Set `API_BIBLE_KEY`, `API_BIBLE_BIBLE_ID` and `API_BIBLE_IS_NKJV=true`, then redeploy.

## Accounts and sync (Supabase)

1. Create a Supabase project.
2. Apply `supabase/migrations/0001_init.sql`, then `supabase/seed.sql` (books, chapters, plans; regenerate with `npx tsx scripts/gen-seed.ts`).
3. Under **Authentication → Providers**, enable Email and Google. Add `<site>/auth/callback` to the redirect URLs.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

Personal data (highlights, notes, bookmarks, collections, progress, plans, preferences) is protected by row-level security so only its owner can read it. The browser keeps a local copy and syncs changes both ways.

## Chapter content and artwork

- **Chapter films.** Every chapter page has a painted, moving film of the whole chapter (`src/components/film/`), in the style of the Bible Comet Christmas film: a comet crosses the night and the title appears, then each storyboard part opens with a line explaining it and goes on to every verse, read aloud with subtitles, at any speed from 0.5× to 2×. The pictures are painted live on one canvas by `painted/`: `light.ts` and `setting.ts` paint the 22 places at five times of day, `people.ts`, `animals.ts` and `props.ts` everything in them, `scene.ts` stages a storyboard scene (who stands where, who rides, who holds the child) and `film.ts` directs the gliding camera. Slower phones are given a smaller canvas so the film stays smooth. It ends on the Bible Comet card leading to the next chapter.
- **About a thousand languages.** The reader and the verse cards offer every freely licensed Bible text from eBible.org, and a few public-domain Bibles from elsewhere. `scripts/build-world.py` downloads them, follows the English numbering of chapters and verses, and writes `src/content/world-bibles.json` (the list, with owner and licence) and `public/texts/world/<id>/<0-5>.json.br` (six Brotli files a Bible, about 400 MB in all, served with `Content-Encoding: br` from `next.config.ts`). `/languages` lists them with their credits. **Many of these texts are for non-commercial use only** (licences `by-nc`, `by-nc-nd` and `nc` in the list): take them out before the site ever charges money or shows ads.
- **Films in Indian languages.** Viewers can watch any film in Telugu, Hindi, Malayalam, Tamil, Kannada, Marathi, Gujarati, Bengali, Odia, Punjabi, Assamese or Urdu: subtitles and narration switch to that language's text of the Indian Revised Version (IRV, © Bridge Connectivity Solutions, CC BY-SA 4.0). The texts are static files in `public/texts/<lang>/<BOOK>.json`, rebuilt with `scripts/build-world.py`. Narration uses the device's own voice for the language when it has one; otherwise a narrator voice that runs on the device (Meta's MMS text-to-speech, CC BY-NC 4.0, about 37 MB a language, downloaded once and cached) reads the verses. The voices are in `public/voices/`, built with `scripts/build-voices.py`. Part titles stay in English. English films use the browser's own voice; where a browser can't speak (many in-app browsers) or its voice fails, an English narrator from the same set takes over, and viewers who hear only the music can switch to it under the film.
- **Read in your language.** Above the chapter text, a language menu switches the reader to the IRV in any of those 12 languages, with an option to show the English under each verse. The choice is saved with the reader's settings and the chapter film follows it.
- Guides live in `src/content/chapters/{ot,nt}.ts`, one typed entry per chapter, each with a `status` (`draft`, `reviewed`, `published`). Verse numbers are stored, never verse text.
- `src/lib/chapters.ts` resolves every chapter to a `ChapterExperience`. Chapters without a guide are marked `missing`, with art `needed`, and get an auto-written illustration brief.
- `/admin/chapters` shows the status of all 1,189 chapters, filters and CSV export. Users with `profiles.role = 'editor'` or `'admin'` can edit guides and upload artwork to the `illustrations` storage bucket. Database entries override the code.

To make someone an editor:

```sql
update public.profiles set role = 'editor' where id = '<user uuid>';
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (pre-renders books, stories and themes; chapters render on demand and are cached) |
| `python3 -I scripts/build-kjv.py <verses-1769.js> data/kjv` | Rebuild the KJV data |
| `npx tsx scripts/gen-seed.ts` | Regenerate `supabase/seed.sql` |
