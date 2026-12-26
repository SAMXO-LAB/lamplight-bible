/**
 * Finds the narrator voice for each Bible of src/content/world-bibles.json among Meta's MMS voices, and writes
 * its name there as "v". A Bible gets a voice only when the voice knows the letters it is written in.
 * public/voices/world/<voice>.json holds the voice's letters. The voice itself is made on the reader's device
 * (public/voices/pour.mjs). Run it again after scripts/build-world.py.
 *
 *   pip install uroman        (spells Amharic and Korean in Latin letters, as those two voices were taught)
 *   node scripts/build-world-voices.mjs
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";
import { coverage } from "../public/voices/letters.mjs";

const LIST = "src/content/world-bibles.json";
const OUT = "public/voices/world";
/** Share of the letters a voice must know. */
const ENOUGH = 0.9;
/** Where several voices of one language read a Bible equally well: the dialect its title or publisher names. */
const DIALECT = {
  cakSNT: "cak-dialect_southcentral", cakWNT: "cak-dialect_western", cakYNT: "cak-dialect_yepocapa",
};
const HF = "https://huggingface.co";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function json(url) {
  for (let k = 0; ; k++) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) return r.json();
    if (r?.status === 404 || k > 6) throw new Error(`${url}: ${r?.status}`);
    await wait(1500 * (k + 1));
  }
}

const voices = [];
for (let url = `${HF}/api/models?author=facebook&search=mms-tts&limit=1000`; url; ) {
  const r = await fetch(url);
  voices.push(...(await r.json()).map((m) => m.id.split("mms-tts-")[1]).filter(Boolean));
  url = r.headers.get("link")?.match(/<([^>]+)>; rel="next"/)?.[1];
}
const bibles = JSON.parse(readFileSync(LIST, "utf8"));
const wanted = voices.filter((v) => bibles.some((b) => b.iso === v.split("-")[0]));

/** Voice name -> { letters: every letter in the order of its number, roman? } */
const alphabets = new Map();
const queue = [...wanted];
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let v; (v = queue.shift()); ) {
    const vocab = await json(`${HF}/facebook/mms-tts-${v}/resolve/main/vocab.json`);
    const letters = [];
    for (const [c, n] of Object.entries(vocab)) letters[n] = c;
    alphabets.set(v, { letters });
  }
}));

/** A good stretch of a Bible: from its largest file. */
function sample(id) {
  const dir = `public/texts/world/${id}`;
  const file = readdirSync(dir).map((f) => `${dir}/${f}`).sort((a, b) => statSync(b).size - statSync(a).size)[0];
  const books = JSON.parse(brotliDecompressSync(readFileSync(file)));
  return Object.values(books).flatMap((b) => Object.values(b).flat()).join(" ");
}

const ROMAN = { amh: /\p{Script=Ethiopic}/u, kor: /\p{Script=Hangul}/u };
for (const [v, script] of Object.entries(ROMAN)) {
  if (!alphabets.has(v)) continue;
  // every syllable of the script, so any wording can be read
  const signs = Array.from({ length: 0xd7a4 }, (_, n) => String.fromCodePoint(n)).filter((c) => script.test(c) && /\p{L}/u.test(c) && (v !== "kor" || c >= "가"));
  const py = "import sys,json,uroman;u=uroman.Uroman();print(json.dumps([u.romanize_string(c,lcode=sys.argv[1]) for c in json.load(sys.stdin)]))";
  const spelled = JSON.parse(execFileSync(process.env.PYTHON ?? "python3", ["-c", py, v], { input: JSON.stringify(signs), maxBuffer: 1e8 }));
  alphabets.get(v).roman = Object.fromEntries(signs.map((c, k) => [c, spelled[k].toLowerCase()]));
}

const used = new Set();
for (const b of bibles) {
  delete b.v;
  const own = wanted.filter((v) => v.split("-")[0] === b.iso);
  if (!own.length) continue;
  const text = sample(b.id).slice(0, 80_000);
  const ranked = own.map((v) => {
    const { letters, roman } = alphabets.get(v);
    return { v, share: coverage(text, Object.fromEntries(letters.map((c, n) => [c, n])), roman) + (DIALECT[b.id] === v ? 0.01 : 0) };
  }).sort((x, y) => y.share - x.share);
  if (ranked[0].share < ENOUGH) { console.log(`no voice for ${b.id} (${b.en}): the nearest knows ${Math.round(ranked[0].share * 100)}% of its letters`); continue; }
  b.v = ranked[0].v;
  used.add(b.v);
}

for (const f of readdirSync(OUT)) if (!f.startsWith("mould.")) rmSync(`${OUT}/${f}`);
for (const v of used) writeFileSync(`${OUT}/${v}.json`, JSON.stringify(alphabets.get(v)));
writeFileSync(LIST, `[\n${bibles.map((b) => JSON.stringify(b)).join(",\n")}\n]\n`);
console.log(`${bibles.filter((b) => b.v).length} of ${bibles.length} Bibles have a voice, ${used.size} voices`);
