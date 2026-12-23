/**
 * The film's narrator: the browser's own speech voice reads each line of the film aloud.
 * Free, works offline on most phones, and needs no audio files. Where a browser has no voices,
 * the film still plays with subtitles.
 */

const PREFERRED = [
  /natural/i, /neural/i, /premium/i, /enhanced/i,
  /Google UK English Male/i, /Daniel/i, /Arthur/i, /Google US English/i, /Samantha/i, /Aria/i, /Guy/i,
];

function pickVoice(lang: string): SpeechSynthesisVoice | null {
  const base = lang.split("-")[0].toLowerCase();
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
  private token = 0;
  /** True while a line is being read. */
  speaking = false;

  static available() {
    return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  }

  constructor() {
    if (!Narrator.available()) return;
    this.voice = pickVoice(this.lang);
    // Chrome loads its voices a moment after the page does.
    window.speechSynthesis.addEventListener?.("voiceschanged", () => { this.voice = pickVoice(this.lang); });
  }

  /** Read in another language (a BCP 47 tag such as "te-IN"). */
  setLang(lang: string) {
    this.lang = lang;
    if (Narrator.available()) this.voice = pickVoice(lang);
  }

  /** Whether this device has a voice for the language. */
  static hasVoice(lang: string) {
    if (!Narrator.available()) return false;
    // before the browser has listed its voices, assume it can
    return window.speechSynthesis.getVoices().length === 0 || pickVoice(lang) !== null;
  }

  /** Read a line; onBoundary reports how far through the line the voice is (a character index). */
  say(text: string, onEnd: () => void, onBoundary?: (charIndex: number) => void) {
    if (!Narrator.available()) { onEnd(); return; }
    const synth = window.speechSynthesis;
    const id = ++this.token;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (this.voice) u.voice = this.voice;
    u.lang = this.voice?.lang ?? (this.lang === "en" ? "en-GB" : this.lang);
    u.rate = 0.96;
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
  }
}
