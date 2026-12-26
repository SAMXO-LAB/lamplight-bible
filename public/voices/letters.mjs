/*
 * From written words to the letters a voice knows. Used by worker.mjs, and by scripts/build-world-voices.mjs
 * to find out how much of a Bible a voice can read.
 */

/** Signs that are written in more than one way: a voice knows one of them and the text may use another. */
const SAME = ["'’‘ʼʻꞌ′`´ʹˈʾʿ", "ꞌʼ’'ʔ", "-‐‑–—", "șş", "țţ", "ı i", "ẹe̩", "ọo̩", "ɛε", "ɔᴐ", "ɩι", "ʋυ", "әə", "ȣ8", "ӏ1|", "یيى", "کك", "هہە", "ɑa", "ǝə", "ɡg"].map((s) => Array.from(s));

/** The nearest sound, for a letter the voice was never taught. */
const NEAR = { ʉ: "u", ɨ: "i", ŋ: "n", ʌ: "a", ə: "e", ǝ: "e", đ: "d", ⁿ: "n" };

/** Vowel marks and stretched lines that Arabic writing may add and a voice trained without them leaves out. */
const OPTIONAL = /[\u0610-\u061a\u0640\u064b-\u065f\u0670]/;

const splits = new WeakMap();
function split(vocab) {
  if (!splits.has(vocab)) splits.set(vocab, Object.keys(vocab).map((c) => [c.normalize("NFC"), c]).filter(([a, b]) => a !== b));
  return splits.get(vocab);
}

/** [letter, its number, how well it was matched: 1 the same sign, 0.5 roughly, 0 not at all].
 * `roman`: how each sign is spelled, for the voices that learned their language in Latin letters (Amharic, Korean). */
export function* match(text, vocab, roman) {
  const has = (c) => Object.hasOwn(vocab, c);
  if (roman) text = Array.from(text.normalize("NFC"), (c) => roman[c] ?? c).join("");
  text = text.toLowerCase().normalize("NFC");
  // a few Indian letters come out of NFC in two parts, and most voices know them as one
  for (const [parts, whole] of split(vocab)) text = text.replaceAll(parts, whole);
  for (const c of text) {
    if (has(c)) { yield [c, vocab[c], 1]; continue; }
    if (OPTIONAL.test(c)) continue;
    const twin = SAME.find((g) => g.includes(c) && g.some(has))?.find(has);
    if (twin) { yield [c, vocab[twin], 1]; continue; }
    const parts = Array.from(c.normalize("NFD"));
    if (parts.length > 1 && has(parts[0])) {
      const all = parts.every(has);
      for (const p of parts) if (has(p)) yield [p, vocab[p], all ? 1 : 0.5];
      continue;
    }
    if (NEAR[c] && has(NEAR[c])) { yield [c, vocab[NEAR[c]], 0.5]; continue; }
    yield [c, -1, 0];
  }
}

/** The numbers the model reads: a blank (0) before, between and after the letters, as the MMS tokenizer does. */
export function tokens(text, vocab, roman) {
  const ids = [];
  for (const [, id] of match(text, vocab, roman)) if (id >= 0) ids.push(id);
  const space = vocab[" "];
  while (ids.length && ids[0] === space) ids.shift();
  while (ids.length && ids.at(-1) === space) ids.pop();
  const out = new Array(ids.length * 2 + 1).fill(0);
  ids.forEach((id, i) => { out[i * 2 + 1] = id; });
  return out;
}

/** The share of a text's letters the voice can read, 0 to 1. */
export function coverage(text, vocab, roman) {
  let all = 0, read = 0;
  for (const [c, , how] of match(text, vocab, roman)) if (/[\p{L}\p{M}]/u.test(c)) { all++; read += how; }
  return all ? read / all : 0;
}
