/**
 * The zebra puzzle (Einstein's riddle), at a size that fits a phone. Stage 3.
 *
 * Four houses in a row. Each has its own colour, pet and drink. A handful of clues, all
 * true, leave exactly one arrangement. A fresh street is dealt every time: one house is
 * pinned by number, clues are added until one arrangement is left, then every other clue
 * that is not needed is taken away.
 *
 * An item is [kind, value]; kinds are 0 colour, 1 pet, 2 drink.
 */

import type { Rng } from '../rng.js';

export const ZEBRA_HOUSES = 4;
export const ZEBRA_KINDS = 3;
export type ZItem = readonly [kind: number, value: number];
export type ZClue =
  | { readonly t: 'same' | 'next' | 'left'; readonly a: ZItem; readonly b: ZItem }   // left: a is directly left of b
  | { readonly t: 'at'; readonly a: ZItem; readonly pos: number };
export interface ZebraDeal {
  /** sol[kind][value] = which house (0 is the leftmost). */
  readonly sol: readonly (readonly number[])[];
  readonly clues: readonly ZClue[];
}
/** What the player has filled in: grid[kind][house] = value, or null. */
export type ZebraGrid = readonly (readonly (number | null)[])[];

const PERMS: number[][] = [];
(function perms(rest: number[], acc: number[]) {
  if (!rest.length) { PERMS.push(acc); return; }
  rest.forEach((v, i) => perms([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, v]));
})([0, 1, 2, 3], []);

const holds = (c: ZClue, where: (i: ZItem) => number): boolean => {
  const a = where(c.a);
  if (c.t === 'at') return a === c.pos;
  const b = where(c.b);
  return c.t === 'same' ? a === b : c.t === 'left' ? a + 1 === b : Math.abs(a - b) === 1;
};

/** How many arrangements fit every clue (counting stops at `limit`). */
export function zebraCount(clues: readonly ZClue[], limit = 2): number {
  let n = 0;
  for (const p0 of PERMS) for (const p1 of PERMS) for (const p2 of PERMS) {
    const sol = [p0, p1, p2];
    if (clues.every((c) => holds(c, (i) => sol[i[0]][i[1]])) && ++n >= limit) return n;
  }
  return n;
}

export function zebraJudge(deal: ZebraDeal, grid: ZebraGrid): { won: boolean; full: boolean; broken: number[] } {
  const full = grid.every((row) => row.every((v) => v !== null));
  if (!full) return { won: false, full, broken: [] };
  const broken = deal.clues.map((c, i) => (holds(c, (it) => grid[it[0]].indexOf(it[1])) ? -1 : i)).filter((i) => i >= 0);
  return { won: broken.length === 0, full, broken };
}

export function zebraDeal(rng: Rng): ZebraDeal {
  const shuffle = <T>(xs: T[]): T[] => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };
  for (let t = 0; t < 200; t++) {
    const sol = [0, 1, 2].map(() => shuffle([0, 1, 2, 3]));
    const at = (kind: number, pos: number): ZItem => [kind, sol[kind].indexOf(pos)];
    const pool: ZClue[] = [];
    for (let p = 0; p < ZEBRA_HOUSES; p++) {
      for (let k = 0; k < ZEBRA_KINDS; k++) for (let j = k + 1; j < ZEBRA_KINDS; j++) pool.push({ t: 'same', a: at(k, p), b: at(j, p) });
      if (p + 1 < ZEBRA_HOUSES) for (let k = 0; k < ZEBRA_KINDS; k++) for (let j = 0; j < ZEBRA_KINDS; j++) {
        pool.push({ t: 'left', a: at(k, p), b: at(j, p + 1) });
        pool.push(rng() < 0.5 ? { t: 'next', a: at(k, p), b: at(j, p + 1) } : { t: 'next', a: at(j, p + 1), b: at(k, p) });
      }
    }
    shuffle(pool);
    // One house is pinned by number; everything else has to be worked out.
    const clues: ZClue[] = [{ t: 'at', a: at(Math.floor(rng() * ZEBRA_KINDS), Math.floor(rng() * ZEBRA_HOUSES)), pos: 0 }];
    clues[0] = { t: 'at', a: clues[0].a, pos: sol[clues[0].a[0]][clues[0].a[1]] };
    while (zebraCount(clues) !== 1 && pool.length) clues.push(pool.pop() as ZClue);
    for (let i = clues.length - 1; i >= 1; i--) {   // the numbered clue always stays
      const without = clues.filter((_, k) => k !== i);
      if (zebraCount(without) === 1) clues.splice(i, 1);
    }
    if (clues.length < 6 || clues.length > 9 || clues.filter((c) => c.t === 'same').length > 4) continue;
    return { sol, clues: shuffle(clues) };
  }
  throw new Error('zebra: no street found');
}
