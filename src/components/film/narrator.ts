/**
 * The film's narrator: the browser's own speech voice reads each line of the film aloud.
 * Free, works offline on most phones, and needs no audio files. For an Indian language the
 * browser has no voice for, the line is read by a voice that runs on the device (./voice.ts)
 * once it has downloaded; until then the film plays with subtitles.
 */
import { deviceVoices, neuralSupported, NEURAL_LANGUAGES } from "./voice";

const PREFERRED = [
  /natural/i, /neural/i, /premium/i, /enhanced/i,
  /Google UK English Male/i, /Daniel/i, /Arthur/i, /Google US English/i, /Samantha/i, /Aria/i, /Guy/i,
];

function pickVoice(lang: string): SpeechSynthesisVoice | null {
  const base = lang.split("-")[0].toLowerCase();
  // Urdu voices read the Arabic script, but the site's Urdu text is in Devanagari: use the on-device Urdu voice.
  if (base === "ur") return null;
  const all = window.speechSynthesis.getVoices();
  const voices = all.filter((v) => v.lang.replace("_", "-").toLowerCase().split("-")[0] === base);
  if (!voices.length) return null;
  // for Indian languages, an Indian voice first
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

  static available() {
    return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  }

  /** Whether the film can be narrated at all on this device. */
  static canSpeak() {
    return Narrator.available() || neuralSupported();
  }

  constructor() {
    if (!Narrator.available()) return;
    this.voice = pickVoice(this.lang);
    // Chrome loads its voices a moment after the page does.
    window.speechSynthesis.addEventListener?.("voiceschanged", () => { this.voice = pickVoice(this.lang); });
  }

  /** Read in another language: a BCP 47 tag such as "te-IN", and the site's language code ("te"). */
  setLang(lang: string, code = lang.split("-")[0]) {
    this.lang = lang;
    this.code = code;
    if (Narrator.available()) this.voice = pickVoice(lang);
  }

  /** Reading speed, 1 being normal (the film's speed setting). */
  setRate(rate: number) {
    this.rate = rate;
    if (neuralSupported()) deviceVoices().setRate(rate);
  }

  /** Whether lines are read by the on-device voice rather than the browser's own. */
  private neural() {
    return this.code !== "en" && !this.voice && neuralSupported() && NEURAL_LANGUAGES.includes(this.code);
  }

  /** Get a line ready ahead of time (only the on-device voice needs this). */
  prefetch(text: string) {
    if (this.neural()) deviceVoices().prefetch(this.code, text);
  }

  /** Wait (briefly) for the browser to list its voices, then say whether it has one for the language. */
  static async hasRealVoice(lang: string) {
    if (!Narrator.available()) return false;
    const synth = window.speechSynthesis;
    if (!synth.getVoices().length) {
      await new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, 1200);
        synth.addEventListener?.("voiceschanged", () => { window.clearTimeout(id); resolve(); }, { once: true });
      });
    }
    return pickVoice(lang) !== null;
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
    if (!Narrator.available()) { onEnd(); return; }
    const synth = window.speechSynthesis;
    const id = ++this.token;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (this.voice) u.voice = this.voice;
    u.lang = this.voice?.lang ?? (this.lang === "en" ? "en-GB" : this.lang);
    u.rate = Math.min(2, 0.96 * this.rate);
    u.pitch = 0.95;
    this.speaking = true;
    const done = () => { if (id !== this.token) return; this.speaking = false; onEnd(); };
    u.onend = done;
    u.onerror = done;
    if (onBoundary) u.onboundary = (e) => { if (id === this.token) onBoundary(e.charIndex); };
    synth.speak(u);
    // Some browsers never start (no voices, or blocked): don't hold the film for them.
    window.setTimeout(() => { if (id === this.token && this.speaking && !synth.speaking && !synth.pending) done(); }, 1500);
  }

  stop() {
    this.token++;
    this.speaking = false;
    if (Narrator.available()) window.speechSynthesis.cancel();
    if (neuralSupported()) deviceVoices().stop();
  }
}
