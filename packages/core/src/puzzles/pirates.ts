/**
 * The pirates and the gold. Stage 4.
 *
 * Five pirates, a hundred coins. The oldest proposes a split and all vote; with at least
 * half in favour it stands, otherwise the proposer goes overboard and the next oldest
 * proposes. Each pirate wants, in order: to live, then gold, then to see others go over.
 * The player is the oldest and must keep as much as can be kept: 98.
 *
 * Index 0 is the proposer (the oldest still aboard); the last index is the youngest.
 */

export const PIRATES = 5;
export const PIRATE_GOLD = 100;

/** What each pirate ends with when `n` are aboard and everyone reasons perfectly. */
export function piratesFate(n: number, gold: number = PIRATE_GOLD): number[] {
  if (n <= 1) return [gold];
  const next = piratesFate(n - 1, gold);       // what the others get if this proposer goes over
  const need = Math.ceil(n / 2) - 1;           // votes to buy besides the proposer's own
  // A vote costs one coin more than that pirate would get next round. Buy the cheapest.
  const price = next.map((g, i) => ({ who: i + 1, cost: g + 1 })).sort((a, b) => a.cost - b.cost || a.who - b.who);
  const split = Array<number>(n).fill(0);
  let left = gold;
  for (const p of price.slice(0, need)) { split[p.who] = p.cost; left -= p.cost; }
  split[0] = left;
  return split;
}

/** The most the proposer can keep and live. */
export const piratesBest = (n: number = PIRATES, gold: number = PIRATE_GOLD) => piratesFate(n, gold)[0];

export const piratesValid = (split: readonly number[], n: number = PIRATES, gold: number = PIRATE_GOLD) =>
  split.length === n && split.every((g) => Number.isInteger(g) && g >= 0) && split.reduce((a, b) => a + b, 0) === gold;

/**
 * How the crew votes on a split. The proposer votes aye. Anyone else votes aye only if
 * the split gives them strictly more than they would get with the proposer overboard:
 * offered the same, a pirate would rather watch.
 */
export function piratesVote(split: readonly number[], gold: number = PIRATE_GOLD): boolean[] {
  const next = piratesFate(split.length - 1, gold);
  return split.map((g, i) => i === 0 || g > next[i - 1]);
}

export interface PiratesVerdict {
  readonly ayes: readonly boolean[];
  readonly passed: boolean;
  /** Passed, and no split that passes keeps more. */
  readonly won: boolean;
  /** If it failed: what the crew shares out once the proposer is overboard (their indices shift by one). */
  readonly after: readonly number[] | null;
}

export function piratesJudge(split: readonly number[], gold: number = PIRATE_GOLD): PiratesVerdict {
  const n = split.length;
  if (!piratesValid(split, n, gold)) return { ayes: split.map(() => false), passed: false, won: false, after: null };
  const ayes = piratesVote(split, gold);
  const passed = ayes.filter(Boolean).length * 2 >= n;
  return { ayes, passed, won: passed && split[0] === piratesBest(n, gold), after: passed ? null : piratesFate(n - 1, gold) };
}
