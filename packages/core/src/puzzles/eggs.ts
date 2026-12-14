/**
 * The two eggs. Stage 4.
 *
 * A hundred floors, two identical eggs. Find the highest floor an egg survives a drop
 * from, in at most fourteen drops. A broken egg is gone.
 *
 * Like the coins, the answer is never fixed. Each drop breaks or not, whichever leaves
 * the player needing more drops (`eggDrop`). So a plan only wins if it works however the
 * eggs fall, and binary search, which feels right, runs out of eggs.
 */

export const EGG_FLOORS = 100;
export const EGG_COUNT = 2;
export const EGG_DROPS = 14;

export interface EggsState {
  /** The highest floor known safe (0: none yet). */
  readonly lo: number;
  /** The lowest floor known to break an egg (EGG_FLOORS + 1: none yet). */
  readonly hi: number;
  readonly eggs: number;
  /** Every drop so far. */
  readonly log: readonly { readonly floor: number; readonly broke: boolean }[];
}

export const EGGS_START: EggsState = { lo: 0, hi: EGG_FLOORS + 1, eggs: EGG_COUNT, log: [] };

/** How many answers `drops` drops can tell apart with `eggs` eggs. */
function reach(drops: number, eggs: number): number {
  let total = 1, choose = 1;
  for (let i = 1; i <= eggs; i++) { choose = (choose * (drops - i + 1)) / i; if (choose <= 0) break; total += choose; }
  return total;
}
/** The fewest drops that settle `n` possible answers with `eggs` eggs. */
export function eggsNeed(n: number, eggs: number): number {
  if (n <= 1) return 0;
  if (eggs <= 0) return Infinity;
  let d = 0;
  while (reach(d, eggs) < n) d++;
  return d;
}

export const eggsCanDrop = (s: EggsState) => s.eggs > 0 && s.log.length < EGG_DROPS;
export const eggsSettled = (s: EggsState) => s.hi - s.lo === 1;

/** Drop an egg from a floor. It falls the way that is worse for the player. */
export function eggDrop(s: EggsState, floor: number): EggsState {
  if (!eggsCanDrop(s) || !Number.isInteger(floor) || floor < 1 || floor > EGG_FLOORS) return s;
  let broke: boolean;
  if (floor <= s.lo) broke = false;
  else if (floor >= s.hi) broke = true;
  else {
    const ifBroke = floor - s.lo, ifSafe = s.hi - floor;
    const needBroke = eggsNeed(ifBroke, s.eggs - 1), needSafe = eggsNeed(ifSafe, s.eggs);
    broke = needBroke > needSafe || (needBroke === needSafe && ifBroke > ifSafe);
  }
  return {
    lo: broke ? s.lo : Math.max(s.lo, floor),
    hi: broke ? Math.min(s.hi, floor) : s.hi,
    eggs: s.eggs - (broke ? 1 : 0),
    log: [...s.log, { floor, broke }],
  };
}

/**
 * Judge an answer: the highest safe floor (0 for "not even the first"). It wins only if
 * the drops leave no other answer. Otherwise the truth is one of the others.
 */
export function eggsJudge(s: EggsState, named: number): { won: boolean; safe: number } {
  if (eggsSettled(s)) return { won: named === s.lo, safe: s.lo };
  return { won: false, safe: named === s.lo ? s.hi - 1 : s.lo };
}
