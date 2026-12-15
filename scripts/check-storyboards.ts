/** Validates every storyboard: chapter numbers, verse ranges and scene words. Run: npx tsx scripts/check-storyboards.ts */
import { readFileSync } from "node:fs";
import { BOOK_BY_ID } from "@/lib/bible/books";
import { STORYBOARDS } from "@/content/storyboards";
import { parseScene } from "@/components/story/cartoon/parse";
import { PLACES } from "@/components/story/cartoon/vocab";

let problems = 0, chapters = 0, scenes = 0;
for (const [id, sb] of Object.entries(STORYBOARDS)) {
  const book = BOOK_BY_ID.get(id)!;
  const text = JSON.parse(readFileSync(`data/kjv/${id}.json`, "utf8")) as { chapters: unknown[][] };
  for (let c = 1; c <= book.chapters; c++) if (!sb.chapters[c]) { console.log(`${id} ${c}: missing`); problems++; }
  for (const [c, panels] of Object.entries(sb.chapters)) {
    chapters++;
    const verseCount = text.chapters[Number(c) - 1]?.length ?? 0;
    if (!verseCount) { console.log(`${id} ${c}: no such chapter`); problems++; }
    if (panels.length < 3 || panels.length > 5) { console.log(`${id} ${c}: ${panels.length} scenes`); problems++; }
    for (const [v, caption, scene] of panels) {
      scenes++;
      const [a, b = a] = v.split("-").map(Number);
      if (!a || b < a || b > verseCount) { console.log(`${id} ${c}: bad verses ${v} (chapter has ${verseCount})`); problems++; }
      if (caption.length > 140) { console.log(`${id} ${c}: long caption (${caption.length})`); }
      const p = parseScene(scene);
      if (!(PLACES as readonly string[]).includes(scene.split(" ")[0])) { console.log(`${id} ${c}: scene should start with a place`); problems++; }
      if (p.unknown.length) { console.log(`${id} ${c}: unknown words ${p.unknown.join(", ")}`); problems++; }
    }
  }
}
console.log(`${chapters} chapters, ${scenes} scenes, ${problems} problems`);
process.exit(problems ? 1 : 0);
