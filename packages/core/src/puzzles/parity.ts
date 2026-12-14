/**
 * Strategy — the parity line.
 *
 * Participants stand in a line, each able to see everyone ahead of them and nobody
 * behind. Each has a hat of one of two colours. Starting from the back, each calls a
 * colour aloud; everyone hears every call.
 *
 * The protocol must be agreed *before* anyone sees anything, which is what makes this a
 * strategy puzzle rather than a deduction puzzle. The one at the back announces the
 * parity of the hats they can see and is sacrificed to it — they have a 50% chance.
 * Everyone ahead of them then deduces their own hat exactly:
 *
 *     mine = announced  XOR  parity(hats I can see)  XOR  parity(calls behind me)
 *
 * Positions are 1..n from the front. Position n is at the back and sees 1..n-1.
 * The player is never at the back, because that position has nothing to deduce.
 */

import type { Rng } from '../rng.js';
import { parity, randInt } from '../rng.js';
import type { PuzzleKind, Skin } from '../types.js';

export interface ParitySkin extends Skin {
  /** The colour that counts as `true` when folding parity. */
  readonly colourA: string;
  readonly colourB: string;
  readonly unit: string;
}

export interface ParityPuzzle {
  readonly n: number;
  /** hats[i] is position i+1. true = colourA. */
  readonly hats: readonly boolean[];
  /** The player's position, 1-indexed. Never n. */
  readonly me: number;
  /** Parity of colourA among positions 1..n-1, as announced by the back. */
  readonly announced: number;
  /** calls[i] is what position i called. Index 0 unused. */
  readonly calls: readonly (boolean | null)[];
}

/** true = "my hat is colourA". */
export type ParityAnswer = boolean;

const SKINS: readonly ParitySkin[] = [
  {
    id: 'line',
    title: 'The line',
    premise: 'Everyone faces forward. The one at the back calls first.',
    colourA: 'black', colourB: 'white', unit: 'prisoner',
  },
  {
    id: 'airlock',
    title: 'The airlock queue',
    premise: 'Visors seal from behind. Yours is a blank to you.',
    colourA: 'red', colourB: 'blue', unit: 'crew member',
  },
  {
    id: 'tape',
    title: 'The tape readers',
    premise: 'Each reader sees the cells to its left and none to its right.',
    colourA: 'one', colourB: 'zero', unit: 'reader',
  },
];

function runProtocol(hats: readonly boolean[]): {
  announced: number;
  calls: (boolean | null)[];
} {
  const n = hats.length;
  const announced = parity(hats.slice(0, n - 1));
  const calls: (boolean | null)[] = Array(n + 1).fill(null);
  calls[n] = announced === 1;
  for (let i = n - 1; i >= 1; i--) {
    const ahead = parity(hats.slice(0, i - 1));
    const behind = parity(calls.slice(i + 1, n).map(Boolean));
    calls[i] = !!(announced ^ ahead ^ behind);
  }
  return { announced, calls };
}

export const parityLine: PuzzleKind<ParityPuzzle, ParityAnswer> = {
  id: 'parity',
  label: 'Strategy',
  structure: 'A one-bit broadcast that makes every later inference exact',
  skins: SKINS,

  generate(rng: Rng, difficulty: number): ParityPuzzle {
    const n =
      difficulty <= 1 ? 4 :
      difficulty === 2 ? randInt(rng, 4, 5) :
      difficulty === 3 ? randInt(rng, 5, 6) :
      randInt(rng, 6, 8);
    const hats = Array.from({ length: n }, () => rng() < 0.5);
    const me = randInt(rng, 1, n - 1);
    const { announced, calls } = runProtocol(hats);
    return { n, hats, me, announced, calls };
  },

  solve(p: ParityPuzzle): ParityAnswer {
    return p.hats[p.me - 1];
  },

  verify(p: ParityPuzzle, answer: ParityAnswer): boolean {
    return answer === p.hats[p.me - 1];
  },

  explain(p: ParityPuzzle, skin: Skin): string {
    const s = skin as ParitySkin;
    const ahead = parity(p.hats.slice(0, p.me - 1));
    const behind = parity(p.calls.slice(p.me + 1, p.n).map(Boolean));
    const mine = p.hats[p.me - 1];
    return (
      `Announced parity ${p.announced}, ${ahead} ${s.colourA} ahead of you, ` +
      `${behind} ${s.colourA} called behind you. ${p.announced} xor ${ahead} xor ${behind} = ` +
      `${p.announced ^ ahead ^ behind}, so your hat is ${mine ? s.colourA : s.colourB}. ` +
      `Everyone from position ${p.n - 1} forward survives for certain. The one at the back was the price.`
    );
  },
};
