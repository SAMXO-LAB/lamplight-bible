/**
 * Narrator voices that run on the reader's own device, for browsers that have no voice of their own
 * for the language (most computers have none for Telugu or Malayalam), or whose English voice fails.
 *
 * The speech is made in a Web Worker (public/voices/worker.mjs) by Meta's MMS text-to-speech models,
 * converted for the browser by scripts/build-voices.py. Each language's voice is downloaded once,
 * about 37 MB, and kept in the browser's cache. The other languages of the world have theirs made
 * from Meta's published files on the device itself, a larger download that the viewer is asked about. One worker makes speech slower than it is said, so a
 * few work side by side, on a verse cut into short pieces and on the verses after it.
 */

import { IN_APP, remote, WEBSITE } from "@/lib/app/env";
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

/** Codes of the languages that have a voice in public/voices/v1. */
const OWN_VOICES = ["en", "te", "hi", "ml", "ta", "kn", "mr", "gu", "bn", "or", "pa", "as", "ur"];
export const VOICE_CREDIT = "Narration voices: Meta MMS text-to-speech (CC BY-NC 4.0), run on your device";
/** "mms-yor": a voice the device makes itself, from the much larger file Meta publishes (public/voices/pour.mjs). */
const isWorld = (code: string) => code.startsWith("mms-");
/** Whether there is a voice of ours by this name. */
export const canMake = (code: string) => isWorld(code) || OWN_VOICES.includes(code);
/** What has to be downloaded for a voice, in MB. */
export const voiceSize = (code: string) => (isWorld(code) ? 113 : 37);
/** Whether a voice that is a large download is on the device already. */
export async function isKept(code: string) {
  if (!isWorld(code)) return true;
  try { return Boolean(await (await caches.open("bc-voices-v1")).match(remote(`/voices/v1/${code}.onnx`))); } catch { return false; }
}

/** Split a verse into pieces of a few seconds each, at its punctuation. */
export function speechPieces(text: string): string[] {
  const bits = text.replace(/\s+/g, " ").trim().split(/(?<=[,;:.?!।॥—؟،؛۔።፣፤։၊။])\s+|(?<=[，、；：。？！])/);
  const out: string[] = [];
  for (const b of bits) {
    const last = out[out.length - 1];
    // keep the first piece short so the voice starts soon; then join short bits up to ~90 characters
    if (last !== undefined && (last.length < 24 || (out.length > 1 && last.length + b.length < 90))) out[out.length - 1] = `${last} ${b}`;
    else out.push(b);
  }
  // break up long pieces at a space, the first one shorter still
  return out.flatMap((p, k) => {
    const max = k ? 100 : 44;
    if (p.length <= max * 1.3) return [p];
    const count = Math.ceil(p.length / max);
    const size = p.length / count;
    // Thai, Burmese and others leave no spaces between words
    if (p.split(" ").every((w) => w.length > max)) return Array.from({ length: count }, (_, i) => p.slice(Math.round(i * size), Math.round((i + 1) * size)));
    const parts: string[] = [""];
    for (const w of p.split(" ")) {
      const at = parts.length - 1;
      if (parts[at] && parts[at].length + w.length / 2 > size && parts.length < count) parts.push(w);
      else parts[at] = parts[at] ? `${parts[at]} ${w}` : w;
    }
    return parts;
  }).filter((p) => p.replace(/[\s\p{P}]/gu, "").length > 0);
}

type Job = { id: number; key: string; lang: string; text: string; done: (a: Clip) => void };
/** A worker, the language it can speak now, and the piece it is making. */
type Reader = { worker: Worker; lang: string | null; job: Job | null };

/** How many workers to use: each one holds a copy of the voice in memory and keeps one core busy. */
function readerCount() {
  const memory = (navigator as { deviceMemory?: number }).deviceMemory; // GB; not told by every browser
  const most = memory === undefined ? 2 : memory >= 8 ? 3 : memory >= 4 ? 2 : 1;
  return Math.max(1, Math.min(most, (navigator.hardwareConcurrency || 2) - 1));
}

class Voices {
  private readers: Reader[] = [];
  /** Pieces waiting for a free worker, the most urgent first. */
  private queue: Job[] = [];
  /** The language the workers are loaded with, or loading. */
  private current: { lang: string; loaded: Promise<boolean> } | null = null;
  /** One audio element for every line: once it has played during a tap, phones let it keep playing. */
  private el: HTMLAudioElement | null = null;
  private rate = 1;
  private nextId = 1;
  private made = new Map<string, Promise<Clip>>();
  private readyLang: string | null = null;
  private listeners = new Set<(lang: string, progress: number | "ready" | "failed") => void>();
  private ticker: number | undefined;
  /** Ends the piece now playing (so a stopped line doesn't wait forever). */
  private release: (() => void) | null = null;
  private token = 0;
  speaking = false;
  /** Told when the voice has to wait for its next words, and when they have come. */
  onPreparing: ((waiting: boolean) => void) | null = null;

  static supported() {
    return typeof window !== "undefined" && typeof Worker !== "undefined" && typeof WebAssembly !== "undefined" && typeof Audio !== "undefined" && "caches" in window;
  }

  onStatus(fn: (lang: string, progress: number | "ready" | "failed") => void) {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  private emit(lang: string, p: number | "ready" | "failed") {
    for (const fn of this.listeners) fn(lang, p);
  }

  private reader(k: number): Reader {
    const existing = this.readers[k];
    if (existing) return existing;
    const r: Reader = { worker: new Worker(IN_APP ? `/voices/worker.mjs?from=${WEBSITE}` : "/voices/worker.mjs", { type: "module" }), lang: null, job: null };
    const finish = (clip: Clip) => {
      const job = r.job;
      r.job = null;
      job?.done(clip);
      this.pump();
    };
    r.worker.onmessage = ({ data }) => {
      if (data.type === "audio" && data.id === r.job?.id) {
        const pcm = data.pcm as Float32Array;
        finish(pcm.length ? { url: URL.createObjectURL(wav(pcm, data.rate)), duration: pcm.length / data.rate } : null);
      } else if (data.type === "error" && data.id && data.id === r.job?.id) finish(null);
    };
    r.worker.addEventListener("error", () => { r.lang = null; this.readers = this.readers.filter((x) => x !== r); finish(null); });
    this.readers[k] = r;
    return r;
  }

  /** Give the waiting pieces to the workers that are free. */
  private pump() {
    for (const r of this.readers) {
      if (!r || r.job || !r.lang) continue;
      const k = this.queue.findIndex((j) => j.lang === r.lang);
      if (k < 0) continue;
      const [job] = this.queue.splice(k, 1);
      r.job = job;
      r.worker.postMessage({ type: "say", id: job.id, lang: job.lang, text: job.lang === "en" ? spokenEnglish(job.text) : job.text });
    }
  }

  /** Forget pieces nobody has started on. */
  private drop(which: (j: Job) => boolean) {
    const gone = this.queue.filter(which);
    this.queue = this.queue.filter((j) => !which(j));
    for (const j of gone) { this.made.delete(j.key); j.done(null); }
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

  isReady(lang: string) { return this.readyLang === lang; }

  /** Load the voice into one worker. */
  private teach(r: Reader, lang: string, kept: boolean, onProgress?: (p: number) => void) {
    return new Promise<boolean>((resolve) => {
      r.lang = null;
      const end = (ok: boolean) => {
        r.worker.removeEventListener("message", onMsg);
        r.worker.removeEventListener("error", onErr);
        if (ok && this.current?.lang === lang) r.lang = lang;
        resolve(ok);
      };
      const onMsg = ({ data }: MessageEvent) => {
        if (data.lang !== lang || data.id) return;
        if (data.type === "progress") onProgress?.(data.total ? data.loaded / data.total : 0);
        else if (data.type === "ready") end(true);
        else if (data.type === "error") end(false);
      };
      const onErr = () => end(false); // the worker could not start, or has crashed
      r.worker.addEventListener("message", onMsg);
      r.worker.addEventListener("error", onErr);
      r.worker.postMessage({ type: "load", lang, kept });
    });
  }

  /** Download a language's voice (once) and get it ready. The workers speak one language at a time. */
  load(lang: string): Promise<boolean> {
    if (!Voices.supported() || !canMake(lang)) return Promise.resolve(false);
    if (this.current?.lang === lang) return this.current.loaded;
    this.readyLang = null;
    for (const r of this.readers) r.lang = null;
    this.readers.sort((a, b) => Number(!!a.job) - Number(!!b.job)); // a free worker learns it first
    this.drop((j) => j.lang !== lang);
    const loaded = this.teach(this.reader(0), lang, false, (p) => { if (this.current?.lang === lang) this.emit(lang, p); }).then((ok) => {
      if (this.current?.lang !== lang) return false; // another language was chosen meanwhile
      if (!ok) {
        // an engine that could not start stays broken: begin with a new one next time
        for (const r of this.readers.splice(0)) { r.worker.terminate(); r.job?.done(null); }
        this.current = null;
        this.emit(lang, "failed");
        return false;
      }
      this.readyLang = lang;
      this.emit(lang, "ready");
      this.pump();
      // the others take the voice from the cache, once the first can start reading
      for (let k = 1; k < readerCount(); k++) void this.teach(this.reader(k), lang, true).then(() => this.pump());
      return true;
    });
    this.current = { lang, loaded };
    return loaded;
  }

  private make(lang: string, text: string): Promise<Clip> {
    const key = `${lang}|${text}`;
    const hit = this.made.get(key);
    if (hit) { this.made.delete(key); this.made.set(key, hit); return hit; }
    const p = new Promise<Clip>((done) => { this.queue.push({ id: this.nextId++, key, lang, text, done }); });
    this.made.set(key, p);
    p.then((a) => { if (!a && this.made.get(key) === p) this.made.delete(key); });
    while (this.made.size > 60) {
      const old = this.made.keys().next().value!;
      void this.made.get(old)?.then((a) => { if (a) window.setTimeout(() => URL.revokeObjectURL(a.url), 60_000); });
      this.made.delete(old);
    }
    return p;
  }

  /** Start making a line ahead of time, so it is ready when it is needed. */
  prefetch(lang: string, text: string) {
    if (!this.isReady(lang)) return;
    for (const piece of speechPieces(text)) void this.make(lang, piece);
    this.pump();
  }

  /** Read a line; onBoundary reports roughly how far through the line the voice is (a character index). */
  say(lang: string, text: string, onEnd: () => void, onBoundary?: (charIndex: number) => void) {
    this.halt();
    const id = ++this.token;
    if (!this.el || !this.isReady(lang)) { onEnd(); return; }
    const el = this.el;
    const pieces = speechPieces(text);
    const audio = pieces.map((p) => this.make(lang, p));
    // this line before anything being made ahead of time
    const place = (j: Job) => { const k = pieces.indexOf(j.text); return k < 0 ? pieces.length : k; };
    this.queue.sort((a, b) => place(a) - place(b));
    this.pump();
    this.speaking = true;
    const finish = () => { if (id !== this.token) return; this.halt(); onEnd(); };
    const run = async () => {
      let offset = 0;
      for (let k = 0; k < pieces.length; k++) {
        const slow = window.setTimeout(() => { if (id === this.token) this.onPreparing?.(true); }, 500);
        const a = await audio[k];
        window.clearTimeout(slow);
        if (id !== this.token) return;
        this.onPreparing?.(false);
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
    this.onPreparing?.(false);
    const r = this.release;
    this.release = null;
    if (this.el) { this.el.onended = null; this.el.onerror = null; this.el.pause(); }
    r?.();
  }

  /** Stop reading and drop the lines waiting to be made (after a pause or a jump). */
  stop() {
    this.halt();
    this.drop(() => true);
  }
}

let shared: Voices | null = null;
/** The one set of voices for the page. */
export function deviceVoices() {
  shared ??= new Voices();
  return shared;
}
export const neuralSupported = () => Voices.supported();
