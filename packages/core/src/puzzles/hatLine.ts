/**
 * The hat line, as it is played. Stage 4.
 *
 * Six in a line, each seeing only the hats in front. From the back, each says black or
 * white. The line has a plan that saves everyone but perhaps the one at the back: the back
 * says "black" exactly when they see an odd number of black hats, and everyone else works
 * out their own from that word, the hats in front, and the words said behind them.
 *
 * The player is one of the six and is never told the plan. They see what their place
 * sees, hear what it hears, and say one word. Five right in a row cracks it, and the
 * dealer makes sure every surface habit fails somewhere in a run (`hatDeal`).
 *
 * `true` is black throughout. Index 0 is the front of the line.
 */

import type { Rng } from '../rng.js';
import { parity } from '../rng.js';

export const HAT_LINE = 6;
export const HAT_RUN = 5;

export interface HatDeal {
  readonly hats: readonly boolean[];
  /** Where the player stands. HAT_LINE - 1 is the back. */
  readonly me: number;
}

/** What the plan has the back of the line say. */
export const hatBackWord = (hats: readonly boolean[]) => parity(hats.slice(0, hats.length - 1)) === 1;

/** What the player's place sees and hears. `heard` is in the order it was said: back first. */
export function hatView(d: HatDeal): { seen: boolean[]; heard: boolean[] } {
  const n = d.hats.length;
  const heard: boolean[] = [];
  for (let i = n - 1; i > d.me; i--) heard.push(i === n - 1 ? hatBackWord(d.hats) : d.hats[i]);
  return { seen: d.hats.slice(0, d.me), heard };
}

/** The word the plan calls for from the player's place. */
export function hatAnswer(d: HatDeal): boolean {
  const { seen, heard } = hatView(d);
  if (heard.length === 0) return parity(seen) === 1;
  return Boolean((heard[0] ? 1 : 0) ^ parity(seen) ^ parity(heard.slice(1)));
}

/**
 * Play the line out with the player's word in it. Everyone in front follows the plan on
 * what they heard, so a wrong word also costs the next in line (the two errors then cancel
 * for everyone further forward). Returns every word and who goes free.
 */
export function hatJudge(d: HatDeal, word: boolean): { won: boolean; words: boolean[]; free: boolean[] } {
  const n = d.hats.length;
  const words = Array<boolean>(n).fill(false);
  for (let i = n - 1; i >= 0; i--) {
    if (i === d.me) words[i] = word;
    else if (i === n - 1) words[i] = hatBackWord(d.hats);
    else words[i] = Boolean((words[n - 1] ? 1 : 0) ^ parity(d.hats.slice(0, i)) ^ parity(words.slice(i + 1, n - 1)));
  }
  return { won: word === hatAnswer(d), words, free: words.map((w, i) => w === d.hats[i]) };
}

/**
 * Habits that look at the surface. Each comes with its opposite; `null` means the habit
 * has nothing to go on from this place.
 */
export const HAT_HABITS: Readonly<Record<string, (v: { seen: boolean[]; heard: boolean[] }) => boolean | null>> = {
  'always black': () => true,
  'echo the back': (v) => v.heard[0] ?? null,
  'echo the last word': (v) => v.heard[v.heard.length - 1] ?? null,
  'the hat in front': (v) => v.seen[v.seen.length - 1] ?? null,
  'the commoner colour in front': (v) => {
    const black = v.seen.filter(Boolean).length;
    return v.seen.length === 0 || black * 2 === v.seen.length ? null : black * 2 > v.seen.length;
  },
};
const HABIT_NAMES = Object.keys(HAT_HABITS);

/** For each habit: is it the habit itself (true) or its opposite (false) that this deal defeats? */
function defeats(d: HatDeal): (boolean | null)[] {
  const v = hatView(d), a = hatAnswer(d);
  return HABIT_NAMES.map((k) => { const h = HAT_HABITS[k](v); return h === null ? null : h !== a; });
}

/**
 * Deal the next line of a run. One deal in every run of five puts the player at the back.
 * The player never stands in the same place twice running, and each deal defeats, for
 * every habit, the side (the habit or its opposite) that the deal before let through.
 */
export function hatDeal(rng: Rng, streak: readonly HatDeal[]): HatDeal {
  const n = HAT_LINE, back = n - 1;
  const k = streak.length % HAT_RUN;
  const run = streak.slice(streak.length - k);
  const prev = run[run.length - 1];
  const hadBack = run.some((d) => d.me === back);
  const wantBack = !hadBack && (k === HAT_RUN - 1 || rng() < 1 / (HAT_RUN - k));
  /** The last deal in the run, per habit, that said anything about it. */
  const lastSaid = HABIT_NAMES.map((_, i) => { for (let j = run.length - 1; j >= 0; j--) { const x = defeats(run[j])[i]; if (x !== null) return x; } return null; });

  let best: HatDeal | null = null, bestScore = -1;
  for (let t = 0; t < 400; t++) {
    const hats = Array.from({ length: n }, () => rng() < 0.5);
    const me = wantBack ? back : Math.floor(rng() * back);
    if (prev && me === prev.me) continue;
    const d = { hats, me };
    const now = defeats(d);
    // One point for every habit pair where this deal catches the side the last one missed.
    const score = now.reduce<number>((s, x, i) => s + (x !== null && lastSaid[i] !== null && x !== lastSaid[i] ? 1 : 0) + (x !== null ? 0.1 : 0), 0);
    if (score > bestScore) { best = d; bestScore = score; }
    if (score >= HABIT_NAMES.length) break;
  }
  return best ?? { hats: Array.from({ length: n }, () => rng() < 0.5), me: wantBack ? back : 0 };
}
