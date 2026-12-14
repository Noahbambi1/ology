/**
 * Sound for the doodle world. Everything is synthesised — no audio files.
 *
 * Sparse and diegetic: a sound happens only when something on the page does. The one
 * rule that matters is that staying put and stepping out must never be confused by ear,
 * so a stay is a low, short, falling thump and a step is a bright rising slide.
 *
 * Browsers keep audio locked until the player touches the page, so anything that plays
 * before the first tap is silently dropped. That is fine: nothing here carries
 * information the picture does not.
 */

const KEY = 'ology/v1/muted';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = (() => {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
})();

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor: typeof AudioContext | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  const squash = ctx.createDynamicsCompressor();
  master.connect(squash).connect(ctx.destination);
  if (import.meta.env.DEV) {
    // A tap for checking output without listening to it.
    const probe = ctx.createAnalyser();
    master.connect(probe);
    (window as unknown as Record<string, unknown>).__mudAudio = { ctx, probe };
  }
  return ctx;
}

/** Call from a user gesture. Safe to call repeatedly. */
export function unlock() {
  const c = ensure();
  if (c && c.state === 'suspended') void c.resume();
}

export function isMuted() { return muted; }
export function setMuted(next: boolean) {
  muted = next;
  try { localStorage.setItem(KEY, next ? '1' : '0'); } catch { /* storage is optional */ }
  if (ctx && master) master.gain.setTargetAtTime(next ? 0 : 0.5, ctx.currentTime, 0.02);
}

/** Only make sound once the page is unlocked; never queue up a backlog. */
function live(): AudioContext | null {
  return ctx && ctx.state === 'running' && !muted ? ctx : null;
}

interface Tone {
  type?: OscillatorType;
  /** Start frequency, Hz. */
  f: number;
  /** Glide to this frequency over the note. */
  to?: number;
  dur: number;
  at?: number;
  vol?: number;
}

function tone(c: AudioContext, { type = 'sine', f, to, dur, at = 0, vol = 0.5 }: Tone) {
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master!);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(c: AudioContext, { dur, at = 0, vol = 0.4, cutoff = 1800 }: { dur: number; at?: number; vol?: number; cutoff?: number }) {
  const t = c.currentTime + at;
  const len = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = cutoff;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(lp).connect(g).connect(master!);
  src.start(t);
}

export const sfx = {
  /** A kid pops onto the page. Later kids pop a little higher. */
  enter(slot: number) {
    const c = live(); if (!c) return;
    tone(c, { f: 320 + slot * 45, to: 520 + slot * 45, dur: 0.09, vol: 0.28 });
  },
  /** The sign is planted. Wood into dirt. */
  sign() {
    const c = live(); if (!c) return;
    tone(c, { type: 'triangle', f: 170, to: 70, dur: 0.16, vol: 0.6 });
    noise(c, { dur: 0.07, vol: 0.35, cutoff: 900 });
  },
  /** Thought bubbles appear. */
  think() {
    const c = live(); if (!c) return;
    tone(c, { f: 420, to: 760, dur: 0.12, vol: 0.3 });
    tone(c, { f: 520, to: 940, dur: 0.12, at: 0.1, vol: 0.3 });
  },
  /** A possibility dies. */
  pop() {
    const c = live(); if (!c) return;
    noise(c, { dur: 0.09, vol: 0.5, cutoff: 4200 });
    tone(c, { f: 900, to: 240, dur: 0.11, vol: 0.35 });
  },
  /** Staying put: feet on the ground. Low, short, falling. */
  stay() {
    const c = live(); if (!c) return;
    tone(c, { type: 'triangle', f: 150, to: 95, dur: 0.11, vol: 0.55 });
    tone(c, { type: 'triangle', f: 130, to: 85, dur: 0.1, at: 0.17, vol: 0.4 });
  },
  /** A night passes. Two soft falling notes; still low, still nothing like a step. */
  night() {
    const c = live(); if (!c) return;
    tone(c, { f: 294, to: 262, dur: 0.3, vol: 0.3 });
    tone(c, { f: 220, to: 196, dur: 0.42, at: 0.26, vol: 0.3 });
  },
  /** Stepping out: bright and rising, impossible to mistake for a stay. */
  step(quiet = false) {
    const c = live(); if (!c) return;
    const vol = quiet ? 0.22 : 0.4;
    tone(c, { type: 'square', f: 392, to: 784, dur: 0.16, vol: vol * 0.5 });
    tone(c, { f: 392, to: 784, dur: 0.16, vol });
  },
  win() {
    const c = live(); if (!c) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(c, { type: 'triangle', f, dur: i === 3 ? 0.34 : 0.13, at: i * 0.1, vol: 0.45 });
      tone(c, { type: 'square', f, dur: i === 3 ? 0.3 : 0.11, at: i * 0.1, vol: 0.1 });
    });
  },
  lose() {
    const c = live(); if (!c) return;
    tone(c, { type: 'sawtooth', f: 233, to: 196, dur: 0.22, vol: 0.32 });
    tone(c, { type: 'sawtooth', f: 185, to: 110, dur: 0.38, at: 0.22, vol: 0.32 });
  },
  /** Any chunky button. */
  tap() {
    const c = live(); if (!c) return;
    tone(c, { type: 'triangle', f: 660, to: 440, dur: 0.05, vol: 0.25 });
  },
};
