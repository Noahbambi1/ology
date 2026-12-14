/**
 * The twenty-five horses. Stage 3.
 *
 * Twenty-five horses, a track with five lanes, no stopwatch: a race only gives the order
 * the five finished in. Name the three fastest, in order, within seven races.
 *
 * Races are run honestly against a hidden order, but the verdict is not: an answer only
 * wins if the races so far PROVE it. If any horse could still be faster than one the
 * player named, then it was (`horsesJudge`). So a lucky guess never wins, and one win is
 * a proof that works for every order.
 */

import type { Rng } from '../rng.js';

export const HORSES = 25;
export const HORSES_LANES = 5;
export const HORSES_RACES = 7;

export interface HorsesState {
  /** Hidden: `place[h]` is where horse h would finish among all of them, 0 the fastest. */
  readonly place: readonly number[];
  /** `known[a][b]`: the races so far show a is faster than b (closed under "so also"). */
  readonly known: readonly (readonly boolean[])[];
  /** Each race run, as its finishing order. */
  readonly races: readonly (readonly number[])[];
}

export function horsesStart(rng: Rng): HorsesState {
  const order = Array.from({ length: HORSES }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const place = Array<number>(HORSES).fill(0);
  order.forEach((h, at) => { place[h] = at; });
  return { place, known: Array.from({ length: HORSES }, () => Array<boolean>(HORSES).fill(false)), races: [] };
}

export const horsesCanRace = (s: HorsesState, five: readonly number[]) =>
  s.races.length < HORSES_RACES && five.length === HORSES_LANES && new Set(five).size === HORSES_LANES &&
  five.every((h) => Number.isInteger(h) && h >= 0 && h < HORSES);

/** Run a race. Returns the finishing order and what is now known. */
export function horsesRace(s: HorsesState, five: readonly number[]): { order: number[]; state: HorsesState } {
  if (!horsesCanRace(s, five)) throw new Error('not a race');
  const order = [...five].sort((a, b) => s.place[a] - s.place[b]);
  const known = s.known.map((row) => [...row]);
  for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) known[order[i]][order[j]] = true;
  for (let k = 0; k < HORSES; k++) for (let a = 0; a < HORSES; a++) {
    if (!known[a][k]) continue;
    for (let b = 0; b < HORSES; b++) if (known[k][b]) known[a][b] = true;
  }
  return { order, state: { place: s.place, known, races: [...s.races, order] } };
}

export interface HorsesVerdict {
  readonly won: boolean;
  /** On a loss: the horse that turned out faster, and the named horse it beat. */
  readonly upset?: { readonly rival: number; readonly named: number };
}

/**
 * Judge an answer: first, second, third. It wins only if the races force it. Otherwise
 * some horse was never shown to be slower than one of the three, and that horse was faster.
 */
export function horsesJudge(s: HorsesState, top: readonly [number, number, number]): HorsesVerdict {
  if (new Set(top).size !== 3) return { won: false };
  for (let i = 0; i < 3; i++) {
    for (let h = 0; h < HORSES; h++) {
      if (top.slice(0, i + 1).includes(h)) continue;
      if (!s.known[top[i]][h]) return { won: false, upset: { rival: h, named: top[i] } };
    }
  }
  return { won: true };
}
