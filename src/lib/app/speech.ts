import type { SpeechSynthesisVoice as PhoneVoice } from "@capacitor-community/text-to-speech";

/**
 * An app's web view has no window.speechSynthesis, though the phone itself can read aloud in many
 * languages without internet. This puts the phone's voices behind the same browser interface, so
 * the films' narrator (components/film/narrator.ts) works in the app as it does in a browser.
 */

// Always the module and never the plugin itself: a promise would take the plugin for another promise.
const tts = () => import("@capacitor-community/text-to-speech");
/** Not every speech engine says when it starts; after this long it is taken to have started. */
const STARTED = 700;

/** Only the parts the narrator uses. */
class Utterance {
  voice: { lang: string; voiceURI: string } | null = null;
  lang = "";
  rate = 1;
  pitch = 1;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onboundary: ((e: { charIndex: number }) => void) | null = null;
  constructor(readonly text: string) {}
}

class PhoneSpeech extends EventTarget {
  private all: PhoneVoice[] = [];
  private current: Utterance | null = null;
  private begun = false;
  pending = false;
  get speaking() { return this.current !== null; }

  async start() {
    const { TextToSpeech: phone } = await tts();
    await phone.addListener("onRangeStart", ({ start }) => {
      this.begin();
      this.current?.onboundary?.({ charIndex: start });
    });
    // the phone's speech engine needs a moment after the app opens
    for (let k = 0; k < 8 && !this.all.length; k++) {
      if (k) await new Promise((r) => window.setTimeout(r, 400 * k));
      this.all = await phone.getSupportedVoices().then((r) => r.voices, () => []);
    }
    this.dispatchEvent(new Event("voiceschanged"));
  }

  /** Voices kept on the phone first, then those it streams. A name ending in "-language" is the engine's own first choice for that language. */
  getVoices() {
    return this.all
      .filter((v) => v.localService || navigator.onLine)
      .map((v) => ({ ...v, default: /^en-(gb|us)-language$/i.test(v.voiceURI) }))
      .sort((a, b) => Number(b.localService) - Number(a.localService) || Number(/-language$/.test(b.voiceURI)) - Number(/-language$/.test(a.voiceURI)));
  }

  private begin() {
    if (this.begun) return;
    this.begun = true;
    this.current?.onstart?.();
  }

  speak(u: Utterance) {
    this.current = u;
    this.begun = false;
    const begin = window.setTimeout(() => { if (this.current === u) this.begin(); }, STARTED);
    const finish = (error?: string) => {
      window.clearTimeout(begin);
      if (this.current !== u) return; // stopped, or another line has begun
      if (!error) this.begin();
      this.current = null;
      if (error) u.onerror?.({ error });
      else u.onend?.();
    };
    const voice = u.voice ? this.all.findIndex((v) => v.voiceURI === u.voice!.voiceURI) : -1;
    tts()
      .then((m) => m.TextToSpeech.speak({ text: u.text, lang: u.lang, rate: u.rate, pitch: u.pitch, voice }))
      .then(() => finish(), () => finish("synthesis-failed"));
  }

  cancel() {
    if (!this.current) return;
    this.current = null;
    void tts().then((m) => m.TextToSpeech.stop()).catch(() => {});
  }

  resume() {}
}

export function installPhoneSpeech() {
  if ("speechSynthesis" in window) return;
  const speech = new PhoneSpeech();
  Object.assign(window, { speechSynthesis: speech, SpeechSynthesisUtterance: Utterance });
  speech.start().catch(() => {}); // no speech engine: the narrator uses Bible Comet's own voice
}
