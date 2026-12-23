/**
 * Narrator voices for the Indian languages that run on the reader's own device, for browsers that
 * have no voice of their own for the language (most computers have none for Telugu or Malayalam).
 *
 * The speech is made in a Web Worker (public/voices/worker.mjs) by Meta's MMS text-to-speech models,
 * converted for the browser by scripts/build-voices.py. Each language's voice is downloaded once,
 * about 37 MB, and kept in the browser's cache. A verse is read in short pieces so the first words
 * start quickly while the rest is still being made.
 */

type Audio = { buf: AudioBuffer } | null;

/** Codes of the languages that have a voice in public/voices. */
export const NEURAL_LANGUAGES = ["te", "hi", "ml", "ta", "kn", "mr", "gu", "bn", "or", "pa", "as", "ur"];
export const VOICE_CREDIT = "Narration voices: Meta MMS text-to-speech (CC BY-NC 4.0), run on your device";
const MB = 37;

/** Split a verse into pieces of a few seconds each, at its punctuation. */
export function speechPieces(text: string): string[] {
  const bits = text.replace(/\s+/g, " ").trim().split(/(?<=[,;:.?!।॥—])\s+/);
  const out: string[] = [];
  for (const b of bits) {
    const last = out[out.length - 1];
    // keep the first piece short so the voice starts soon; then join short bits up to ~90 characters
    if (last !== undefined && (last.length < 24 || (out.length > 1 && last.length + b.length < 90))) out[out.length - 1] = `${last} ${b}`;
    else out.push(b);
  }
  // break up anything still very long at a space
  return out.flatMap((p) => {
    if (p.length <= 160) return [p];
    const words = p.split(" ");
    const parts: string[] = [""];
    for (const w of words) {
      if (parts[parts.length - 1].length + w.length > 110) parts.push(w);
      else parts[parts.length - 1] = parts[parts.length - 1] ? `${parts[parts.length - 1]} ${w}` : w;
    }
    return parts;
  }).filter((p) => p.replace(/[\s\p{P}]/gu, "").length > 0);
}

class Voices {
  private worker: Worker | null = null;
  private ctx: AudioContext | null = null;
  private nextId = 1;
  private waiting = new Map<number, (a: Audio) => void>();
  private made = new Map<string, Promise<Audio>>();
  private loads = new Map<string, Promise<boolean>>();
  private ready = new Set<string>();
  private listeners = new Set<(lang: string, progress: number | "ready" | "failed") => void>();
  private source: AudioBufferSourceNode | null = null;
  private ticker: number | undefined;
  private token = 0;
  speaking = false;

  static supported() {
    return typeof window !== "undefined" && typeof Worker !== "undefined" && typeof WebAssembly !== "undefined" && "AudioContext" in window && "caches" in window;
  }

  /** Download size of one voice, in MB. */
  readonly size = MB;

  onStatus(fn: (lang: string, progress: number | "ready" | "failed") => void) {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  private emit(lang: string, p: number | "ready" | "failed") {
    for (const fn of this.listeners) fn(lang, p);
  }

  private getWorker() {
    if (this.worker) return this.worker;
    const w = new Worker("/voices/worker.mjs", { type: "module" });
    w.onmessage = ({ data }) => {
      if (data.type === "progress") this.emit(data.lang, data.total ? data.loaded / data.total : 0);
      else if (data.type === "audio") {
        const done = this.waiting.get(data.id);
        this.waiting.delete(data.id);
        if (!done) return;
        const pcm = data.pcm as Float32Array;
        if (!pcm.length || !this.ctx) { done(null); return; }
        const buf = this.ctx.createBuffer(1, pcm.length, data.rate);
        buf.copyToChannel(pcm as Float32Array<ArrayBuffer>, 0);
        done({ buf });
      } else if (data.type === "error") {
        if (data.id) { this.waiting.get(data.id)?.(null); this.waiting.delete(data.id); }
      }
    };
    w.onerror = () => { for (const done of this.waiting.values()) done(null); this.waiting.clear(); };
    this.worker = w;
    return w;
  }

  /** Make the audio output; call from a tap or click so the browser lets it play. */
  prime() {
    if (!Voices.supported()) return;
    this.ctx ??= new AudioContext();
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  isReady(lang: string) { return this.ready.has(lang); }

  /** Download a language's voice (once) and get it ready. */
  load(lang: string): Promise<boolean> {
    if (!Voices.supported() || !NEURAL_LANGUAGES.includes(lang)) return Promise.resolve(false);
    let p = this.loads.get(lang);
    if (p) return p;
    p = new Promise<boolean>((resolve) => {
      const w = this.getWorker();
      const onMsg = ({ data }: MessageEvent) => {
        if (data.lang !== lang || (data.type !== "ready" && data.type !== "error")) return;
        w.removeEventListener("message", onMsg);
        if (data.type === "ready") { this.ready.add(lang); this.emit(lang, "ready"); resolve(true); }
        else { this.loads.delete(lang); this.emit(lang, "failed"); resolve(false); }
      };
      w.addEventListener("message", onMsg);
      w.postMessage({ type: "load", lang });
    });
    this.loads.set(lang, p);
    return p;
  }

  private make(lang: string, text: string): Promise<Audio> {
    const key = `${lang}|${text}`;
    const hit = this.made.get(key);
    if (hit) { this.made.delete(key); this.made.set(key, hit); return hit; }
    const id = this.nextId++;
    const p = new Promise<Audio>((resolve) => {
      this.waiting.set(id, resolve);
      this.getWorker().postMessage({ type: "say", id, lang, text });
    });
    this.made.set(key, p);
    p.then((a) => { if (!a) this.made.delete(key); });
    while (this.made.size > 40) this.made.delete(this.made.keys().next().value!);
    return p;
  }

  /** Start making a line ahead of time, so it is ready when it is needed. */
  prefetch(lang: string, text: string) {
    if (!this.ready.has(lang) || !this.ctx) return;
    for (const piece of speechPieces(text)) void this.make(lang, piece);
  }

  /** Read a line; onBoundary reports roughly how far through the line the voice is (a character index). */
  say(lang: string, text: string, onEnd: () => void, onBoundary?: (charIndex: number) => void) {
    this.halt();
    const id = ++this.token;
    if (!this.ctx || !this.ready.has(lang)) { onEnd(); return; }
    const ctx = this.ctx;
    const pieces = speechPieces(text);
    const audio = pieces.map((p) => this.make(lang, p));
    this.speaking = true;
    const finish = () => { if (id !== this.token) return; this.halt(); onEnd(); };
    const run = async () => {
      let offset = 0;
      for (let k = 0; k < pieces.length; k++) {
        const a = await audio[k];
        if (id !== this.token) return;
        const start = text.indexOf(pieces[k].slice(0, 8), offset);
        const from = start >= 0 ? start : offset;
        if (a) {
          await new Promise<void>((resolve) => {
            const src = ctx.createBufferSource();
            src.buffer = a.buf;
            src.connect(ctx.destination);
            const t0 = ctx.currentTime;
            src.onended = () => { window.clearInterval(this.ticker); resolve(); };
            this.source = src;
            src.start();
            if (onBoundary) {
              window.clearInterval(this.ticker);
              this.ticker = window.setInterval(() => {
                if (id !== this.token) return;
                const f = Math.min(1, (ctx.currentTime - t0) / a.buf.duration);
                onBoundary(Math.floor(from + f * pieces[k].length));
              }, 120);
            }
          });
          if (id !== this.token) return;
        }
        offset = from + pieces[k].length;
      }
      finish();
    };
    void run();
  }

  /** Stop reading the current line. */
  private halt() {
    this.token++;
    window.clearInterval(this.ticker);
    this.speaking = false;
    const s = this.source;
    this.source = null;
    if (s) { s.onended = null; try { s.stop(); } catch {} }
  }

  /** Stop reading and drop the lines being made (after a pause or a jump). */
  stop() {
    this.halt();
    if (!this.worker) return;
    this.worker.postMessage({ type: "cancel", below: this.nextId });
    for (const [id, done] of this.waiting) { done(null); this.waiting.delete(id); }
  }
}

let shared: Voices | null = null;
/** The one set of voices for the page. */
export function deviceVoices() {
  shared ??= new Voices();
  return shared;
}
export const neuralSupported = () => Voices.supported();
