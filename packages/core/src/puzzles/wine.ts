/**
 * The poisoned wine. Stage 4.
 *
 * Sixteen bottles, one poisoned, and four mice. A sip of the poison kills by morning, and
 * there is only tonight. The player decides which mouse sips which bottles, sees who is
 * dead in the morning, and names the bottle.
 *
 * The poison is never fixed. If the plan gives two bottles the same set of mice, the
 * poison is in one of those, and whichever the player names, it was the other.
 */

import type { Rng } from '../rng.js';

export const WINE_BOTTLES = 16;
export const WINE_MICE = 4;

/** `sips[m][b]`: mouse m sips bottle b. */
export type Sips = readonly (readonly boolean[])[];

export const wineNoSips = (): boolean[][] => Array.from({ length: WINE_MICE }, () => Array<boolean>(WINE_BOTTLES).fill(false));

/** The mice that sip a bottle, as a bitmask. */
export const wineSign = (sips: Sips, bottle: number) => sips.reduce((m, row, i) => m | (row[bottle] ? 1 << i : 0), 0);

export interface WineMorning {
  /** Which mice are dead. */
  readonly dead: readonly boolean[];
  /** Every bottle that would have killed exactly those mice. */
  readonly suspects: readonly number[];
}

/** Morning comes. The poison is in the largest group of bottles the plan cannot tell apart. */
export function wineMorning(rng: Rng, sips: Sips): WineMorning {
  const groups = new Map<number, number[]>();
  for (let b = 0; b < WINE_BOTTLES; b++) {
    const k = wineSign(sips, b);
    groups.set(k, [...(groups.get(k) ?? []), b]);
  }
  const most = Math.max(...[...groups.values()].map((g) => g.length));
  const worst = [...groups.entries()].filter(([, g]) => g.length === most);
  const [sign, suspects] = worst[Math.floor(rng() * worst.length)];
  return { dead: Array.from({ length: WINE_MICE }, (_, i) => Boolean(sign & (1 << i))), suspects };
}

/** Name the bottle. With more than one suspect, it was another one. */
export function wineJudge(m: WineMorning, named: number): { won: boolean; poison: number } {
  if (m.suspects.length === 1) return { won: named === m.suspects[0], poison: m.suspects[0] };
  return { won: false, poison: m.suspects.find((b) => b !== named) ?? m.suspects[0] };
}
