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

/* ------------------------------------------------------ heavy or light */

/**
 * The general form, which the twelve coins needs: the odd coin may be heavy or light, and
 * the player does not know which. A suspicion is a coin together with a way of being odd.
 * The nine coins is the same thing with only "light" allowed.
 */
export interface OddPuzzle extends CoinsPuzzle {
  /** May the odd coin be heavy as well as light? */
  readonly eitherWay: boolean;
}

export const COINS_NINE: OddPuzzle = { ...COINS_CLASSIC, eitherWay: false };
/** Twelve coins, one odd, heavy or light, three weighings. Stage 3. */
export const COINS_TWELVE: OddPuzzle = { coins: 12, weighings: 3, eitherWay: true };

export interface Suspicion {
  readonly coin: number;
  readonly heavy: boolean;
}

export const suspicionsAll = (p: OddPuzzle): Suspicion[] =>
  coinsAll(p).flatMap((coin) => (p.eitherWay ? [{ coin, heavy: false }, { coin, heavy: true }] : [{ coin, heavy: false }]));

/** How the balance would fall if this suspicion were the truth. */
export function tiltIf(s: Suspicion, left: readonly number[], right: readonly number[]): Tilt {
  if (left.includes(s.coin)) return s.heavy ? 'right-up' : 'left-up';
  if (right.includes(s.coin)) return s.heavy ? 'left-up' : 'right-up';
  return 'level';
}

export interface OddWeighing {
  readonly tilt: Tilt;
  readonly suspicions: readonly Suspicion[];
}

/** Weigh. The balance falls whichever way keeps the most suspicions alive. */
export function weighOdd(
  rng: Rng,
  suspicions: readonly Suspicion[],
  left: readonly number[],
  right: readonly number[],
): OddWeighing {
  const groups: OddWeighing[] = (['left-up', 'right-up', 'level'] as const).map((tilt) => ({
    tilt, suspicions: suspicions.filter((s) => tiltIf(s, left, right) === tilt),
  }));
  const most = Math.max(...groups.map((g) => g.suspicions.length));
  return pick(rng, groups.filter((g) => g.suspicions.length === most));
}

/** Name the odd coin and how it is odd. Right only if that is the one suspicion left. */
export function accuseOdd(
  rng: Rng,
  suspicions: readonly Suspicion[],
  coin: number,
  heavy: boolean,
): { won: boolean; truth: Suspicion } {
  const others = suspicions.filter((s) => s.coin !== coin || s.heavy !== heavy);
  return others.length > 0 ? { won: false, truth: pick(rng, others) } : { won: true, truth: { coin, heavy } };
}

/** The fewest suspicions the best possible plan can be left with after `weighings`. For tests. */
export function oddBestCase(p: OddPuzzle): number {
  const all = suspicionsAll(p);
  const key = (s: readonly Suspicion[]) => s.map((x) => `${x.coin}${x.heavy ? 'h' : 'l'}`).join(',');
  const memo = new Map<string, number>();
  const best = (sus: readonly Suspicion[], left: number): number => {
    if (left === 0 || sus.length <= 1) return sus.length;
    const k = `${left}|${key(sus)}`;
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    // Coins fall into classes by what is still suspected of them; only counts per class matter.
    const cls = (c: number) => `${sus.some((s) => s.coin === c && s.heavy) ? 'h' : ''}${sus.some((s) => s.coin === c && !s.heavy) ? 'l' : ''}`;
    const byClass = new Map<string, number[]>();
    for (const c of coinsAll(p)) byClass.set(cls(c), [...(byClass.get(cls(c)) ?? []), c]);
    const classes = [...byClass.values()];
    let out = sus.length;
    const choose = (i: number, L: number[], R: number[]) => {
      if (out === 1) return;
      if (i === classes.length) {
        if (L.length === 0 || L.length !== R.length) return;
        const worst = Math.max(...(['left-up', 'right-up', 'level'] as const).map((t) => best(sus.filter((s) => tiltIf(s, L, R) === t), left - 1)));
        out = Math.min(out, worst);
        return;
      }
      const coins = classes[i];
      for (let l = 0; l <= coins.length; l++) for (let r = 0; l + r <= coins.length; r++) {
        choose(i + 1, [...L, ...coins.slice(0, l)], [...R, ...coins.slice(l, l + r)]);
      }
    };
    choose(0, [], []);
    memo.set(k, out);
    return out;
  };
  return best(all, p.weighings);
}
