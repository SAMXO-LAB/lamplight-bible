"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { SceneArt } from "@/components/art/SceneArt";
import type { SceneSpec } from "@/content/chapters";
import { useToast } from "@/components/ui/Toast";
import { LanguageButton } from "@/components/languages/LanguageButton";
import { loadVerses, useLanguage, type ReadingLanguage } from "@/lib/languages";
import { formatRef, parseRef } from "@/lib/bible/refs";
import { useLibrary } from "@/lib/library/store";

const RATIOS = [
  { id: "square", label: "Post 1:1", w: 1080, h: 1080, hint: "Instagram feed" },
  { id: "portrait", label: "Portrait 4:5", w: 1080, h: 1350, hint: "Instagram portrait" },
  { id: "story", label: "Story 9:16", w: 1080, h: 1920, hint: "Stories, Reels, WhatsApp status" },
  { id: "wide", label: "Wide 1.91:1", w: 1200, h: 628, hint: "Link previews, X, Facebook" },
] as const;

const FONTS = [
  { id: "display", label: "Cormorant", family: '"Cormorant Garamond Variable"', weight: 500, italic: true },
  { id: "classic", label: "Garamond", family: '"EB Garamond Variable"', weight: 400, italic: false },
  { id: "book", label: "Literata", family: '"Literata Variable"', weight: 400, italic: false },
  { id: "modern", label: "Modern sans", family: '"Instrument Sans Variable"', weight: 500, italic: false },
] as const;

const PALETTES = [
  { id: "parchment", label: "Parchment", bg: ["#f3e7cf", "#e4d2ad"], ink: "#3b2614", accent: "#8c4a1c" },
  { id: "midnight", label: "Midnight", bg: ["#16120d", "#0b0b0c"], ink: "#efe7d6", accent: "#c9a75a" },
  { id: "celestial", label: "Celestial", bg: ["#1d2a60", "#0c1330"], ink: "#efe8d6", accent: "#e0c27a" },
  { id: "space", label: "Space", bg: ["#2a1a5e", "#080614"], ink: "#f0ecff", accent: "#b3a1ff" },
  { id: "rose", label: "Rosewater", bg: ["#fbefea", "#f1d6d0"], ink: "#3b2a2c", accent: "#b0646e" },
  { id: "olive", label: "Olive", bg: ["#eef0e0", "#d7dcbc"], ink: "#26301d", accent: "#6b7d3a" },
  { id: "burgundy", label: "Burgundy", bg: ["#4a1b22", "#2a0f14"], ink: "#f2e6d6", accent: "#d1ab62" },
] as const;

type Bg = "palette" | "scene" | "scene2" | "scene3";

/** Scripts that write without spaces between words, so lines may also break inside a run of letters. */
const NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

/** The pieces a line may be made of; `space` when a space stands before the piece. */
function pieces(text: string, tag: string) {
  const out: { s: string; space: boolean }[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (!NO_SPACES.test(word) || !("Segmenter" in Intl)) {
      out.push({ s: word, space: true });
      continue;
    }
    let first = true, held = "";
    for (const { segment, isWordLike } of new Intl.Segmenter(tag, { granularity: "word" }).segment(word)) {
      // Punctuation stays with its word: opening marks with the next one, the rest with the one before.
      if (/^[“‘「『（《〈(]$/.test(segment)) held += segment;
      else if (!isWordLike && !first && !held) out[out.length - 1].s += segment;
      else {
        out.push({ s: held + segment, space: first });
        held = "";
        first = false;
      }
    }
    if (held) out.push({ s: held, space: first });
  }
  return out;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, tag: string) {
  const lines: string[] = [];
  let line = "";
  for (const { s: w, space } of pieces(text, tag)) {
    const t = line ? `${line}${space ? " " : ""}${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

interface Words { text: string; reference: string; abbreviation: string; credit?: string }

/** The licences ask for this wherever a text is shared. */
const creditOf = (l: ReadingLanguage) => (l.licence ? [...new Set([l.title, l.credit, l.licence.name])].filter(Boolean).join(" · ") : l.credit);

/** The passage in another language, or null when that Bible does not have it. */
async function passageIn(lang: ReadingLanguage, refId: string): Promise<Words | null> {
  const r = parseRef(refId);
  if (!r) return null;
  const verses = await loadVerses(lang, r.book.id, r.chapter);
  // A verse this translation joins to the one before it is found there.
  const before = verses.filter((v) => v.n <= r.from).at(-1);
  const from = before && before.n < r.from ? before.n : r.from;
  const text = verses.filter((v) => v.n >= from && v.n <= r.to).map((v) => v.text).join(" ").trim();
  // The card adds its own quotation marks.
  return text ? { text: text.replace(/^[“”"]+|[“”"]+$/g, "").trim(), reference: formatRef({ ...r, from }), abbreviation: lang.licence ? lang.english : "IRV", credit: creditOf(lang) } : null;
}

export function VerseCardStudio({ refId, scene, seed, altSeeds, ...english }: Words & { refId: string; scene: SceneSpec; seed: number; altSeeds: number[] }) {
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [ratio, setRatio] = useState<(typeof RATIOS)[number]>(RATIOS[0]);
  const [font, setFont] = useState<(typeof FONTS)[number]>(FONTS[0]);
  const [palette, setPalette] = useState<(typeof PALETTES)[number]>(PALETTES[0]);
  const [bg, setBg] = useState<Bg>("scene");
  const [align, setAlign] = useState<"center" | "left">("center");
  const [ready, setReady] = useState(false);

  // The language chosen here, or else the one the Bible is being read in.
  const readerLang = useLibrary((st) => st.reader.language);
  const [chosen, setChosen] = useState<string | null>(null);
  const wanted = chosen ?? readerLang ?? "en";
  const lang = useLanguage(wanted);
  const inEnglish = (lang?.code ?? wanted) === "en";
  const [local, setLocal] = useState<{ key: string; words: Words | null } | null>(null);
  const key = inEnglish ? null : `${lang?.code ?? wanted}/${refId}`;
  useEffect(() => {
    if (!key || !lang) return;
    let live = true;
    passageIn(lang, refId).catch(() => null).then((words) => { if (live) setLocal({ key, words }); });
    return () => { live = false; };
  }, [key, lang, refId]);
  const loading = key !== null && local?.key !== key;
  const words = key !== null && local?.key === key ? local.words : null;
  const failed = key !== null && !loading && !words;
  const { text, reference, abbreviation, credit }: Words = words ?? english;
  const translated = words !== null;
  const tag = (translated && lang?.tag) || "en";
  const rtl = translated && Boolean(lang?.rtl);

  const scenes: { spec: SceneSpec; seed: number }[] = [
    { spec: scene, seed },
    { spec: { motif: "none", time: "night" }, seed: altSeeds[0] },
    { spec: { motif: "light", time: "dawn", water: true }, seed: altSeeds[1] },
  ];

  const draw = useCallback(async () => {
    const c = canvasRef.current;
    if (!c) return;
    const { w, h } = ratio;
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    await document.fonts.load(`${font.italic ? "italic " : ""}${font.weight} 64px ${font.family}`);
    await document.fonts.load(`500 28px "Instrument Sans Variable"`);

    const onArt = bg !== "palette";
    if (onArt) {
      const idx = bg === "scene" ? 0 : bg === "scene2" ? 1 : 2;
      const svg = sceneRefs.current[idx]?.querySelector("svg");
      if (svg) {
        const clone = svg.cloneNode(true) as SVGSVGElement;
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        clone.setAttribute("width", String(w));
        clone.setAttribute("height", String(h));
        const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
        await new Promise<void>((res) => {
          const img = new Image();
          img.onload = () => { ctx.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url); res(); };
          img.onerror = () => res();
          img.src = url;
        });
      }
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(10,8,6,0.25)");
      g.addColorStop(0.5, "rgba(10,8,6,0.45)");
      g.addColorStop(1, "rgba(10,8,6,0.7)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else {
      const g = ctx.createLinearGradient(0, 0, w * 0.3, h);
      g.addColorStop(0, palette.bg[0]);
      g.addColorStop(1, palette.bg[1]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // inset frame
      ctx.strokeStyle = palette.accent + "55";
      ctx.lineWidth = 2;
      const m = Math.min(w, h) * 0.045;
      ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
    }

    const ink = onArt ? "#fbf3e2" : palette.ink;
    const accent = onArt ? "#f1d9a0" : palette.accent;
    const pad = Math.min(w, h) * 0.12;
    const maxW = w - pad * 2;
    const maxH = h * (ratio.id === "wide" ? 0.56 : 0.6);
    const quoted = `“${text}”`;
    // Other letters come from the device's own fonts, upright and with more room between the lines
    const others = translated && /[^\u0000-\u017f\u2010-\u2026]/.test(text);
    const face = (px: number) => `${font.italic && !translated ? "italic " : ""}${font.weight} ${px}px ${others ? "" : `${font.family}, `}serif`;
    const leading = translated ? 1.55 : 1.32;
    let size = Math.min(w, h) * 0.085;
    let lines: string[] = [];
    for (; size > 18; size -= 2) {
      ctx.font = face(size);
      lines = wrap(ctx, quoted, maxW, tag);
      if (lines.length * size * leading <= maxH) break;
    }
    const lh = size * leading;
    const block = lines.length * lh;
    const top = (h - block) / 2 - size * 0.2;
    ctx.fillStyle = ink;
    ctx.textBaseline = "top";
    // "Left aligned" means the side a line starts from, which is the right in Arabic or Hebrew
    ctx.textAlign = align === "center" ? "center" : rtl ? "right" : "left";
    const x = align === "center" ? w / 2 : rtl ? w - pad : pad;
    ctx.direction = rtl ? "rtl" : "ltr";
    if (onArt) { ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 24; }
    lines.forEach((l, i) => ctx.fillText(l, x, top + i * lh));
    ctx.shadowBlur = 0;
    ctx.direction = "ltr";

    // reference
    const refSize = Math.max(22, Math.min(w, h) * 0.03);
    ctx.font = `500 ${refSize}px "Instrument Sans Variable"`;
    ctx.fillStyle = accent;
    const refY = top + block + size * 0.6;
    const label = `${reference.toUpperCase()}  ·  ${abbreviation}`;
    if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${refSize * 0.18}px`;
    ctx.fillText(label, x, refY);
    if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
    // rule
    ctx.fillRect(align === "center" ? w / 2 - 30 : rtl ? w - pad - 60 : pad, refY - size * 0.35, 60, 2);

    // watermark
    ctx.font = `500 ${Math.max(16, refSize * 0.7)}px "Instrument Sans Variable"`;
    ctx.fillStyle = onArt ? "rgba(251,243,226,0.6)" : palette.ink + "88";
    ctx.textAlign = "center";
    ctx.fillText("BIBLE COMET", w / 2, h - pad * 0.6);
    if (credit) {
            ctx.font = `400 ${Math.max(13, refSize * 0.45)}px "Instrument Sans Variable"`;
      ctx.fillText(credit, w / 2, h - pad * 0.6 + refSize * 0.95);
    }
    setReady(true);
  }, [ratio, font, palette, bg, align, text, reference, abbreviation, credit, translated, tag, rtl]);

  useEffect(() => {
    draw();
  }, [draw]);

  const blob = () => new Promise<Blob | null>((res) => canvasRef.current?.toBlob(res, "image/png"));
  const filename = `${reference.replace(/[^\w]+/g, "-").toLowerCase()}-${translated ? `${lang?.tag}-` : ""}${ratio.id}.png`;

  const download = async () => {
    const b = await blob();
    if (!b) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const share = async () => {
    const b = await blob();
    if (!b) return;
    const file = new File([b], filename, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: `${reference} (${abbreviation})` });
      } catch {
        /* cancelled */
      }
    } else {
      await download();
      toast("Your device cannot share images directly, so the image was downloaded instead.");
    }
  };

  const chip = (on: boolean) => `rounded-full border px-3.5 py-2 text-sm transition ${on ? "border-ink bg-ink text-bg" : "border-line text-ink hover:bg-ink/5"}`;

  return (
    <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_380px]">
      <div className="flex items-start justify-center rounded-3xl bg-ink/[0.04] p-4 md:p-10">
        <canvas ref={canvasRef} lang={tag} className={`h-auto max-h-[78vh] w-auto max-w-full rounded-xl shadow-2xl transition-opacity ${!ready ? "opacity-0" : loading ? "opacity-50" : "opacity-100"}`} role="img" aria-label={`Preview of verse card for ${reference}${translated ? ` in ${lang?.english}` : ""}`} />
      </div>
      <div className="space-y-8">
        <div>
          <p className="eyebrow mb-3">Language</p>
          <LanguageButton large language={lang} bookId={parseRef(refId)?.book.id} bookName={parseRef(refId)?.book.name} onPick={(l) => setChosen(l.code)} />
          <p className="mt-2 text-xs text-muted" role="status">
            {loading ? `Getting the ${lang?.english ?? ""} text…` : failed ? `${lang?.english} does not have this verse yet, or it could not be loaded, so the card is in English.` : translated ? `Text: ${credit}` : "Choose the language for your card."}
          </p>
        </div>
        <fieldset>
          <legend className="eyebrow mb-3">Format</legend>
          <div className="flex flex-wrap gap-2">{RATIOS.map((r) => <button key={r.id} type="button" title={r.hint} className={chip(ratio.id === r.id)} onClick={() => setRatio(r)}>{r.label}</button>)}</div>
          <p className="mt-2 text-xs text-muted">{ratio.hint} · {ratio.w}×{ratio.h}</p>
        </fieldset>
        <fieldset>
          <legend className="eyebrow mb-3">Background</legend>
          <div className="grid grid-cols-4 gap-2">
            {scenes.map((s, i) => {
              const id = (["scene", "scene2", "scene3"] as const)[i];
              return (
                <button key={id} type="button" onClick={() => setBg(id)} aria-pressed={bg === id} aria-label={i === 0 ? "Chapter illustration background" : `Illustrated background ${i + 1}`}
                  className={`aspect-square overflow-hidden rounded-xl ring-2 transition ${bg === id ? "ring-accent" : "ring-transparent"}`}>
                  <div ref={(el) => { sceneRefs.current[i] = el; }} className="h-full w-full [&>svg]:h-full [&>svg]:w-full">
                    <SceneArt scene={s.spec} seed={s.seed} />
                  </div>
                </button>
              );
            })}
            <button type="button" onClick={() => setBg("palette")} aria-pressed={bg === "palette"} className={`aspect-square rounded-xl text-xs ring-2 transition ${bg === "palette" ? "ring-accent" : "ring-transparent"}`} style={{ background: `linear-gradient(135deg, ${palette.bg[0]}, ${palette.bg[1]})`, color: palette.ink }}>
              Colour
            </button>
          </div>
        </fieldset>
        <fieldset disabled={bg !== "palette"} className="disabled:opacity-40">
          <legend className="eyebrow mb-3">Colour palette</legend>
          <div className="flex flex-wrap gap-2">
            {PALETTES.map((p) => (
              <button key={p.id} type="button" onClick={() => setPalette(p)} aria-pressed={palette.id === p.id} title={p.label}
                className={`h-10 w-10 rounded-full ring-2 ring-offset-2 ring-offset-bg transition ${palette.id === p.id ? "ring-accent" : "ring-transparent"}`}
                style={{ background: `linear-gradient(135deg, ${p.bg[0]} 50%, ${p.accent} 50%)` }} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="eyebrow mb-3">Typography</legend>
          {!translated && <div className="mb-3 flex flex-wrap gap-2">{FONTS.map((f) => <button key={f.id} type="button" className={chip(font.id === f.id)} style={{ fontFamily: f.family, fontStyle: f.italic ? "italic" : "normal" }} onClick={() => setFont(f)}>{f.label}</button>)}</div>}
          <div className="flex gap-2">{(["center", "left"] as const).map((a) => <button key={a} type="button" className={chip(align === a)} onClick={() => setAlign(a)}>{a === "center" ? "Centred" : "Left aligned"}</button>)}</div>
        </fieldset>
        <div className="flex flex-wrap gap-3 border-t border-line pt-6">
          <button type="button" onClick={download} disabled={loading} className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm text-bg disabled:opacity-50"><Download className="h-4 w-4" /> Download PNG</button>
          <button type="button" onClick={share} disabled={loading} className="inline-flex items-center gap-2 rounded-full border border-line px-6 py-3 text-sm text-ink hover:bg-ink/5 disabled:opacity-50"><Share2 className="h-4 w-4" /> Share</button>
        </div>
      </div>
    </div>
  );
}
