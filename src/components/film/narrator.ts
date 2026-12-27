/**
 * The film's narrator: the browser's own speech voice reads each line of the film aloud.
 * Free, works offline on most phones, and needs no audio files. When the browser cannot speak (the
 * browser inside many Android apps can't), has no voice for the language, or its voice fails, the
 * line is read by a voice that runs on the device (./voice.ts). A browser can also believe it is
 * speaking when nothing is heard, so the viewer can choose that voice too.
 */
import { onIphone } from "@/lib/app/env";
import { canMake, deviceVoices, neuralSupported } from "./voice";

const PREFERRED = [
  /natural/i, /neural/i, /premium/i, /enhanced/i,
  /Google UK English Male/i, /Daniel/i, /Arthur/i, /Google US English/i, /Samantha/i, /Aria/i, /Guy/i,
];

/** Voices that failed to read a line on this page, by voiceURI. */
const failed = new Set<string>();
/** Languages the browser could not read with any voice it has, so the on-device voice does. */
const silent = new Set<string>();
const OWN_KEY = "bc-film-own-voice";
/** How long a voice may take to start a line. Voices that stream from the network need a moment. */
const START_LIMIT = 6000;
/** Voices to try before the browser is given up on (phones can list dozens). */
const TRIES = 2;
/** No voice reads faster than this many milliseconds a character: a line that ends sooner was not read. */
const FASTEST = 12;

/**
 * Why a line was not read: the browser wants a tap on the page before it speaks ("blocked"), or it
 * has no voice that works for the language ("no-voice").
 */
export type NarratorTrouble = "blocked" | "no-voice";

function pickVoice(lang: string, code: string): SpeechSynthesisVoice | null {
  const base = lang.split("-")[0].toLowerCase();
  // Urdu voices read the Arabic script, but the IRV Urdu is in Devanagari: use the on-device Urdu voice.
  if (code === "ur") return null;
  const all = window.speechSynthesis.getVoices().filter((v) => !failed.has(v.voiceURI));
  const voices = all.filter((v) => v.lang.replace("_", "-").toLowerCase().split("-")[0] === base);
  if (!voices.length) return null;
  // for Indian languages an Indian voice first, for Chinese the one its letters belong to
  const exact = voices.filter((v) => v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase());
  if (base !== "en" && exact.length) return exact.find((v) => /google|natural|neural/i.test(v.name)) ?? exact[0];
  for (const re of PREFERRED) {
    const v = voices.find((x) => re.test(x.name));
    if (v) return v;
  }
  return voices.find((v) => v.default) ?? voices[0];
}

export class Narrator {
  private voice: SpeechSynthesisVoice | null = null;
  private lang = "en";
  private code = "en";
  private rate = 1;
  private token = 0;
  /** True while a line is being read. */
  speaking = false;
  /** Told when the browser cannot read a line. */
  onTrouble: ((why: NarratorTrouble) => void) | null = null;

  static available() {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return false;
    // An iPhone lists its voices at once. One without any must not be asked to speak: the whole app waits for it.
    return !onIphone() || window.speechSynthesis.getVoices().length > 0;
  }

  /** Whether the film can be narrated at all on this device. */
  static canSpeak() {
    return Narrator.available() || neuralSupported();
  }

  constructor() {
    if (!Narrator.available()) return;
    this.voice = pickVoice(this.lang, this.code);
    // Chrome loads its voices a moment after the page does.
    window.speechSynthesis.addEventListener?.("voiceschanged", () => { this.voice = pickVoice(this.lang, this.code); });
  }

  /** Read in another language: a BCP 47 tag such as "te-IN", and the name of our own voice for it ("te") or anything else. */
  setLang(lang: string, code: string) {
    this.lang = lang;
    this.code = code;
    if (Narrator.available()) this.voice = pickVoice(lang, code);
  }

  /** Reading speed, 1 being normal (the film's speed setting). */
  setRate(rate: number) {
    this.rate = rate;
    if (neuralSupported()) deviceVoices().setRate(rate);
  }

  /** Whether lines are read by the on-device voice rather than the browser's own. */
  private neural() {
    const needed = Narrator.prefersOwn() || silent.has(this.code) || !Narrator.available() || (this.code !== "en" && !this.voice);
    return needed && neuralSupported() && canMake(this.code);
  }

  /** Whether the next line needs the on-device voice, which is not here yet. */
  needsDownload() {
    return this.neural() && !deviceVoices().isReady(this.code);
  }

  /** The viewer asked for the on-device voice, because they could not hear the browser's. */
  static prefersOwn() {
    return typeof window !== "undefined" && localStorage.getItem(OWN_KEY) === "on";
  }

  /** The browser has shown it cannot read this language, so the on-device voice does in any case. */
  static browserSilent(code: string) {
    return !Narrator.available() || silent.has(code);
  }

  static preferOwn(on: boolean) {
    localStorage.setItem(OWN_KEY, on ? "on" : "off");
  }

  /** Get a line ready ahead of time (only the on-device voice needs this). */
  prefetch(text: string) {
    if (this.neural()) deviceVoices().prefetch(this.code, text);
  }

  /** Wait (briefly) for the browser to list its voices, then say whether it has one for the language. */
  static async hasRealVoice(lang: string, code: string) {
    if (!Narrator.available() || (Narrator.prefersOwn() && canMake(code)) || silent.has(code)) return false;
    const synth = window.speechSynthesis;
    if (!synth.getVoices().length) {
      await new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, 1200);
        synth.addEventListener?.("voiceschanged", () => { window.clearTimeout(id); resolve(); }, { once: true });
      });
    }
    return pickVoice(lang, code) !== null;
  }

  /** Languages ("fr") the browser or phone has voices for. */
  static languages() {
    return new Set(Narrator.available() ? window.speechSynthesis.getVoices().map((v) => v.lang.split(/[-_]/)[0].toLowerCase()) : []);
  }

  /** Read a line; onBoundary reports how far through the line the voice is (a character index). */
  say(text: string, onEnd: () => void, onBoundary?: (charIndex: number) => void) {
    if (this.neural()) {
      this.token++;
      if (Narrator.available()) window.speechSynthesis.cancel();
      this.speaking = true;
      deviceVoices().say(this.code, text, () => { this.speaking = false; onEnd(); }, onBoundary);
      return;
    }
    if (!Narrator.available()) { onEnd(); this.onTrouble?.("no-voice"); return; }
    // no voice for the language: an English one would only spell out strange words
    if (this.code !== "en" && !this.voice) { onEnd(); return; }
    const synth = window.speechSynthesis;
    const id = ++this.token;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (this.voice) u.voice = this.voice;
    u.lang = this.voice?.lang ?? (this.lang === "en" ? "en-GB" : this.lang);
    u.rate = Math.min(2, 0.96 * this.rate);
    u.pitch = 0.95;
    this.speaking = true;
    let heard = false;
    let began = 0;
    const done = () => { if (id !== this.token) return; this.speaking = false; onEnd(); };
    // No sound came: read the line with another of the browser's voices, or say that there is none.
    const fail = () => {
      if (id !== this.token) return;
      if (heard) { done(); return; }
      const used = this.voice?.voiceURI;
      if (used) failed.add(used);
      this.voice = pickVoice(this.lang, this.code);
      if (used && this.voice && failed.size < TRIES) { this.say(text, onEnd, onBoundary); return; }
      silent.add(this.code);
      done();
      this.onTrouble?.("no-voice");
    };
    u.onstart = () => { heard = true; began = performance.now(); };
    u.onend = () => {
      if (text.length > 20 && performance.now() - began < (text.length * FASTEST) / u.rate) { heard = false; fail(); }
      else done();
    };
    u.onerror = (e) => {
      if (id !== this.token) return;
      if (e.error === "not-allowed") { done(); this.onTrouble?.("blocked"); }
      else if (e.error === "canceled" || e.error === "interrupted") done();
      else fail();
    };
    if (onBoundary) u.onboundary = (e) => { if (id === this.token) onBoundary(e.charIndex); };
    synth.speak(u);
    synth.resume(); // a browser left paused by another page stays silent otherwise
    // Some browsers never start (no voices, or a voice that hangs): don't hold the film for them.
    window.setTimeout(() => { if (id === this.token && this.speaking && !heard && !synth.speaking && !synth.pending) fail(); }, 1500);
    window.setTimeout(() => { if (id === this.token && this.speaking && !heard) fail(); }, START_LIMIT);
  }

  stop() {
    this.token++;
    this.speaking = false;
    if (Narrator.available()) window.speechSynthesis.cancel();
    if (neuralSupported()) deviceVoices().stop();
  }
}
