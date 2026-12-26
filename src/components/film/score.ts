/**
 * A quiet, generated music bed for the chapter films: slow sustained chords with a soft echo,
 * changing with each shot. Made in the browser with the Web Audio API, so there are no audio files
 * to license or download.
 */

// Chords as semitones above D3, played in turn: D, Bm, G, A, Em, F#m, G, D.
const CHORDS = [
  [0, 7, 12, 16, 19],
  [-3, 4, 9, 12, 16],
  [-7, 0, 5, 9, 12],
  [-5, 2, 7, 11, 14],
  [-10, -3, 2, 7, 10],
  [-8, -1, 4, 8, 11],
  [-7, 0, 5, 9, 14],
  [0, 7, 12, 16, 21],
];
const D3 = 146.83;
const hz = (semi: number) => D3 * Math.pow(2, semi / 12);

type Voice = { oscs: OscillatorNode[]; gain: GainNode };

export class FilmScore {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private bus: GainNode | null = null;
  private voice: Voice | null = null;
  private chord = -1;
  private muted = false;
  private ducked = false;

  constructor(muted: boolean) {
    this.muted = muted;
  }

  /** Must be called from a click or key press the first time, so the browser lets it play. */
  play(shot: number) {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const out = ctx.createGain();
      out.gain.value = 0;
      out.connect(ctx.destination);
      // warm low-pass, and a soft echo for space
      const tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = 1400;
      tone.Q.value = 0.4;
      tone.connect(out);
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.38;
      const fb = ctx.createGain();
      fb.gain.value = 0.38;
      const wet = ctx.createBiquadFilter();
      wet.type = "lowpass";
      wet.frequency.value = 900;
      delay.connect(wet).connect(fb).connect(delay);
      wet.connect(out);
      const bus = ctx.createGain();
      bus.gain.value = 1;
      bus.connect(tone);
      bus.connect(delay);
      this.ctx = ctx;
      this.out = out;
      this.bus = bus;
    }
    if (this.ctx.state !== "closed") void this.ctx.resume();
    this.fadeTo(this.level(), 1.2);
    this.setShot(shot);
  }

  pause() {
    if (!this.ctx) return;
    this.fadeTo(0, 0.25);
    const ctx = this.ctx;
    window.setTimeout(() => { if (this.out && this.out.gain.value < 0.001 && ctx.state !== "closed") void ctx.suspend(); }, 320);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx && this.ctx.state === "running") this.fadeTo(this.level(), 0.4);
  }

  /** Sit lower under the narrator's voice. */
  duck(on: boolean) {
    if (on === this.ducked) return;
    this.ducked = on;
    if (this.ctx && this.ctx.state === "running") this.fadeTo(this.level(), 0.6);
  }

  private level() {
    return this.muted ? 0 : this.ducked ? 0.045 : 0.11;
  }

  /** Change chord when a new shot begins. */
  setShot(shot: number) {
    if (!this.ctx || !this.bus) return;
    const chord = shot % CHORDS.length;
    if (chord === this.chord && this.voice) return;
    this.chord = chord;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (this.voice) {
      const old = this.voice;
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0, now + 2.6);
      old.oscs.forEach((o) => o.stop(now + 2.8));
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + 2.2);
    gain.connect(this.bus);
    const oscs = CHORDS[chord].flatMap((semi, i) => {
      const level = i === 0 ? 0.32 : 0.16 / (1 + i * 0.25);
      // two slightly detuned voices per note make it breathe like strings
      return [-4, 4].map((cents) => {
        const o = ctx.createOscillator();
        o.type = i === 0 ? "triangle" : "sine";
        o.frequency.value = hz(i === 0 ? semi - 12 : semi);
        o.detune.value = cents;
        const g = ctx.createGain();
        g.gain.value = level;
        o.connect(g).connect(gain);
        o.start(now);
        return o;
      });
    });
    this.voice = { oscs, gain };
  }

  stop() {
    if (!this.ctx) return;
    void this.ctx.close();
    this.ctx = null;
    this.out = null;
    this.bus = null;
    this.voice = null;
    this.chord = -1;
  }

  private fadeTo(level: number, seconds: number) {
    if (!this.ctx || !this.out) return;
    const now = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setValueAtTime(this.out.gain.value, now);
    this.out.gain.linearRampToValueAtTime(level, now + seconds);
  }
}
