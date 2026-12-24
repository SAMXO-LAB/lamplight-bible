/**
 * Narrator voices that run on the reader's own device, for browsers that have no voice of their own
 * for the language (most computers have none for Telugu or Malayalam), or whose English voice fails.
 *
 * The speech is made in a Web Worker (public/voices/worker.mjs) by Meta's MMS text-to-speech models,
 * converted for the browser by scripts/build-voices.py. Each language's voice is downloaded once,
 * about 37 MB, and kept in the browser's cache. A verse is read in short pieces so the first words
 * start quickly while the rest is still being made.
 */

import { spokenEnglish } from "./spoken";

type Clip = { url: string; duration: number } | null;

/** 16-bit mono WAV, so the line can play in an <audio> element (which can speed up without raising the pitch). */
function wav(pcm: Float32Array, rate: number) {
  const out = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) out.setUint8(at + i, s.charCodeAt(i)); };
  text(0, "RIFF"); out.setUint32(4, 36 + pcm.length * 2, true); text(8, "WAVE");
  text(12, "fmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
  text(36, "data"); out.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, true);
  return new Blob([out.buffer], { type: "audio/wav" });
}
const SILENCE = typeof window === "undefined" ? "" : "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

/** Codes of the languages that have a voice in public/voices. */
export const NEURAL_LANGUAGES = ["en", "te", "hi", "ml", "ta", "kn", "mr", "gu", "bn", "or", "pa", "as", "ur"];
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
  /** One audio element for every line: once it has played during a tap, phones let it keep playing. */
  private el: HTMLAudioElement | null = null;
  private rate = 1;
  private nextId = 1;
  private waiting = new Map<number, (a: Clip) => void>();
  private made = new Map<string, Promise<Clip>>();
  private loads = new Map<string, Promise<boolean>>();
  private ready = new Set<string>();
  private listeners = new Set<(lang: string, progress: number | "ready" | "failed") => void>();
  private ticker: number | undefined;
  /** Ends the piece now playing (so a stopped line doesn't wait forever). */
  private release: (() => void) | null = null;
  private token = 0;
  speaking = false;

  static supported() {
    return typeof window !== "undefined" && typeof Worker !== "undefined" && typeof WebAssembly !== "undefined" && typeof Audio !== "undefined" && "caches" in window;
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
        if (!pcm.length) { done(null); return; }
        done({ url: URL.createObjectURL(wav(pcm, data.rate)), duration: pcm.length / data.rate });
      } else if (data.type === "error") {
        if (data.id) { this.waiting.get(data.id)?.(null); this.waiting.delete(data.id); }
      }
    };
    w.onerror = () => {
      for (const done of this.waiting.values()) done(null);
      this.waiting.clear();
    };
    this.worker = w;
    return w;
  }

  /** Make the audio output; call from a tap or click so the browser lets it play. */
  prime() {
    if (!Voices.supported() || this.el) return;
    const el = new Audio();
    el.preload = "auto";
    el.src = SILENCE;
    el.play().catch(() => {});
    this.el = el;
  }

  /** Reading speed (1 is normal); the voice keeps its pitch. */
  setRate(rate: number) {
    this.rate = rate;
    if (this.el) this.el.playbackRate = rate;
  }

  isReady(lang: string) { return this.ready.has(lang); }

  /** Download a language's voice (once) and get it ready. */
  load(lang: string): Promise<boolean> {
    if (!Voices.supported() || !NEURAL_LANGUAGES.includes(lang)) return Promise.resolve(false);
    const loading = this.loads.get(lang);
    if (loading) return loading;
    const p: Promise<boolean> = new Promise<boolean>((resolve) => {
      const w = this.getWorker();
      const onMsg = ({ data }: MessageEvent) => {
        if (data.lang !== lang || (data.type !== "ready" && data.type !== "error")) return;
        w.removeEventListener("message", onMsg);
        if (data.type === "ready") { this.ready.add(lang); this.emit(lang, "ready"); resolve(true); }
        else { this.loads.delete(lang); this.emit(lang, "failed"); resolve(false); }
      };
      w.addEventListener("message", onMsg);
      // the worker itself could not start or has crashed: say so rather than keep the film waiting
      w.addEventListener("error", () => {
        if (this.ready.has(lang) || this.loads.get(lang) !== p) return;
        w.removeEventListener("message", onMsg);
        this.loads.delete(lang); this.emit(lang, "failed"); resolve(false);
      }, { once: true });
      w.postMessage({ type: "load", lang });
    });
    this.loads.set(lang, p);
    return p;
  }

  private make(lang: string, text: string): Promise<Clip> {
    const key = `${lang}|${text}`;
    const hit = this.made.get(key);
    if (hit) { this.made.delete(key); this.made.set(key, hit); return hit; }
    const id = this.nextId++;
    const p = new Promise<Clip>((resolve) => {
      this.waiting.set(id, resolve);
      this.getWorker().postMessage({ type: "say", id, lang, text: lang === "en" ? spokenEnglish(text) : text });
    });
    this.made.set(key, p);
    p.then((a) => { if (!a) this.made.delete(key); });
    while (this.made.size > 40) {
      const old = this.made.keys().next().value!;
      void this.made.get(old)?.then((a) => { if (a) window.setTimeout(() => URL.revokeObjectURL(a.url), 60_000); });
      this.made.delete(old);
    }
    return p;
  }

  /** Start making a line ahead of time, so it is ready when it is needed. */
  prefetch(lang: string, text: string) {
    if (!this.ready.has(lang) || !this.el) return;
    for (const piece of speechPieces(text)) void this.make(lang, piece);
  }

  /** Read a line; onBoundary reports roughly how far through the line the voice is (a character index). */
  say(lang: string, text: string, onEnd: () => void, onBoundary?: (charIndex: number) => void) {
    this.halt();
    const id = ++this.token;
    if (!this.el || !this.ready.has(lang)) { onEnd(); return; }
    const el = this.el;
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
            const finishPiece = () => { el.onended = null; el.onerror = null; window.clearInterval(this.ticker); resolve(); };
            el.onended = finishPiece;
            el.onerror = finishPiece;
            this.release = finishPiece;
            el.src = a.url;
            el.playbackRate = this.rate;
            el.preservesPitch = true;
            el.play().catch(finishPiece);
            window.clearInterval(this.ticker);
            if (onBoundary) {
              this.ticker = window.setInterval(() => {
                if (id !== this.token) return;
                const f = Math.min(1, el.currentTime / a.duration);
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
    const r = this.release;
    this.release = null;
    if (this.el) { this.el.onended = null; this.el.onerror = null; this.el.pause(); }
    r?.();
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
