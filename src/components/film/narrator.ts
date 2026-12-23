/**
 * The film's narrator: the browser's own speech voice reads each line of the film aloud.
 * Free, works offline on most phones, and needs no audio files. Where a browser has no voices,
 * the film still plays with subtitles.
 */

const PREFERRED = [
  /natural/i, /neural/i, /premium/i, /enhanced/i,
  /Google UK English Male/i, /Daniel/i, /Arthur/i, /Google US English/i, /Samantha/i, /Aria/i, /Guy/i,
];

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices().filter((v) => /^en(-|_|$)/i.test(v.lang));
  if (!voices.length) return null;
  for (const re of PREFERRED) {
    const v = voices.find((x) => re.test(x.name));
    if (v) return v;
  }
  return voices.find((v) => v.default) ?? voices[0];
}

export class Narrator {
  private voice: SpeechSynthesisVoice | null = null;
  private token = 0;
  /** True while a line is being read. */
  speaking = false;

  static available() {
    return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  }

  constructor() {
    if (!Narrator.available()) return;
    this.voice = pickVoice();
    // Chrome loads its voices a moment after the page does.
    window.speechSynthesis.addEventListener?.("voiceschanged", () => { this.voice = pickVoice(); });
  }

  /** Read a line; onBoundary reports how far through the line the voice is (a character index). */
  say(text: string, onEnd: () => void, onBoundary?: (charIndex: number) => void) {
    if (!Narrator.available()) { onEnd(); return; }
    const synth = window.speechSynthesis;
    const id = ++this.token;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (this.voice) u.voice = this.voice;
    u.lang = this.voice?.lang ?? "en-GB";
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
