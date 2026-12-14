/**
 * The river crossing: a wolf, a goat and a cabbage. Stage 1.
 *
 * A fixed puzzle, not a dealt one: there is one river and it is always the same. The
 * boat carries the farmer and at most one thing. Left alone on a bank, the wolf eats
 * the goat and the goat eats the cabbage.
 */

export type RiverThing = 'wolf' | 'goat' | 'cabbage';
export const RIVER_THINGS: readonly RiverThing[] = ['wolf', 'goat', 'cabbage'];

/** Which bank each is on: 0 = the near bank (start), 1 = the far bank. */
export interface RiverState {
  readonly farmer: 0 | 1;
  readonly wolf: 0 | 1;
  readonly goat: 0 | 1;
  readonly cabbage: 0 | 1;
}

export const RIVER_START: RiverState = { farmer: 0, wolf: 0, goat: 0, cabbage: 0 };

/** What gets eaten if the farmer leaves things like this, or null if all is well. */
export function riverEaten(s: RiverState): { eater: RiverThing; eaten: RiverThing } | null {
  if (s.wolf === s.goat && s.farmer !== s.goat) return { eater: 'wolf', eaten: 'goat' };
  if (s.goat === s.cabbage && s.farmer !== s.goat) return { eater: 'goat', eaten: 'cabbage' };
  return null;
}

export const riverSolved = (s: RiverState) =>
  s.farmer === 1 && s.wolf === 1 && s.goat === 1 && s.cabbage === 1;

/** Can the farmer take this across now? Only something on the farmer's own bank. */
export const riverCanTake = (s: RiverState, cargo: RiverThing | null) =>
  cargo === null || s[cargo] === s.farmer;

/** Row across with `cargo` (or alone). Returns the same state if the cargo is not here. */
export function riverCross(s: RiverState, cargo: RiverThing | null): RiverState {
  if (!riverCanTake(s, cargo)) return s;
  const to = s.farmer === 0 ? 1 : 0;
  return { ...s, farmer: to, ...(cargo ? { [cargo]: to } : {}) };
}

const key = (s: RiverState) => `${s.farmer}${s.wolf}${s.goat}${s.cabbage}`;

/** Fewest crossings from `from` to everything across, never leaving anything to be eaten. */
export function riverShortest(from: RiverState = RIVER_START): number | null {
  const seen = new Set([key(from)]);
  let frontier = [from];
  for (let depth = 0; frontier.length > 0; depth++) {
    const next: RiverState[] = [];
    for (const s of frontier) {
      if (riverSolved(s)) return depth;
      for (const cargo of [null, ...RIVER_THINGS]) {
        if (!riverCanTake(s, cargo)) continue;
        const t = riverCross(s, cargo);
        if (riverEaten(t) || seen.has(key(t))) continue;
        seen.add(key(t));
        next.push(t);
      }
    }
    frontier = next;
  }
  return null;
}
