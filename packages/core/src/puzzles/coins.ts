/**
 * The counterfeit coin. Nine coins, one lighter, two weighings on a balance. Stage 2.
 *
 * Like the two guards, nothing is fixed in advance. The fake is only ever narrowed to
 * the coins it could still be, and each weighing comes out whichever way leaves the most
 * of them. Naming a coin wins only if it is the last one standing, so luck never helps
 * and one win is a proof.
 */

import type { Rng } from '../rng.js';
import { pick } from '../rng.js';

export interface CoinsPuzzle {
  readonly coins: number;
  readonly weighings: number;
}

export const COINS_CLASSIC: CoinsPuzzle = { coins: 9, weighings: 2 };

/** Which pan rose. The fake is light, so its pan goes up. */
export type Tilt = 'left-up' | 'right-up' | 'level';

export const coinsAll = (p: CoinsPuzzle) => Array.from({ length: p.coins }, (_, i) => i);

/** A fair weighing: the same number on each side, at least one, no coin on both. */
export const coinsCanWeigh = (left: readonly number[], right: readonly number[]) =>
  left.length > 0 && left.length === right.length && !left.some((c) => right.includes(c));

export interface Weighing {
  readonly tilt: Tilt;
  /** The coins the fake could still be. */
  readonly candidates: readonly number[];
}

export function weighCoins(
  rng: Rng,
  candidates: readonly number[],
  left: readonly number[],
  right: readonly number[],
): Weighing {
  const groups: Weighing[] = [
    { tilt: 'left-up', candidates: candidates.filter((c) => left.includes(c)) },
    { tilt: 'right-up', candidates: candidates.filter((c) => right.includes(c)) },
    { tilt: 'level', candidates: candidates.filter((c) => !left.includes(c) && !right.includes(c)) },
  ];
  const most = Math.max(...groups.map((g) => g.candidates.length));
  return pick(rng, groups.filter((g) => g.candidates.length === most));
}

/** Name the fake. Right only if it is the one coin left; otherwise it was another. */
export function accuseCoin(
  rng: Rng,
  candidates: readonly number[],
  coin: number,
): { won: boolean; fake: number } {
  const others = candidates.filter((c) => c !== coin);
  return others.length > 0 ? { won: false, fake: pick(rng, others) } : { won: true, fake: coin };
}
