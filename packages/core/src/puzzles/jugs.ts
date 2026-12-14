/**
 * The water jugs. Stage 1.
 *
 * Two unmarked jugs and a well. Fill a jug to the brim, empty one out, or pour one into
 * the other until the first is empty or the second is full. Measure out exactly the
 * target. The famous case is a 3 and a 5 making 4.
 */

export interface JugsPuzzle {
  /** How much each jug holds. */
  readonly sizes: readonly [number, number];
  readonly target: number;
  /** Moves allowed. The shortest solution fits with a little to spare; wandering does not. */
  readonly moves: number;
}

export type JugsState = readonly [number, number];
export type JugsMove =
  | { readonly do: 'fill'; readonly jug: 0 | 1 }
  | { readonly do: 'empty'; readonly jug: 0 | 1 }
  | { readonly do: 'pour'; readonly from: 0 | 1 };

export const JUGS_CLASSIC: JugsPuzzle = { sizes: [3, 5], target: 4, moves: 8 };

export const JUGS_MOVES: readonly JugsMove[] = [
  { do: 'fill', jug: 0 }, { do: 'fill', jug: 1 },
  { do: 'empty', jug: 0 }, { do: 'empty', jug: 1 },
  { do: 'pour', from: 0 }, { do: 'pour', from: 1 },
];

export function jugsApply(p: JugsPuzzle, s: JugsState, m: JugsMove): JugsState {
  const next: [number, number] = [s[0], s[1]];
  if (m.do === 'fill') next[m.jug] = p.sizes[m.jug];
  else if (m.do === 'empty') next[m.jug] = 0;
  else {
    const to = m.from === 0 ? 1 : 0;
    const amount = Math.min(s[m.from], p.sizes[to] - s[to]);
    next[m.from] -= amount;
    next[to] += amount;
  }
  return next;
}

/** A move that changes nothing (filling a full jug, pouring from an empty one). */
export const jugsIdle = (p: JugsPuzzle, s: JugsState, m: JugsMove) => {
  const t = jugsApply(p, s, m);
  return t[0] === s[0] && t[1] === s[1];
};

export const jugsSolved = (p: JugsPuzzle, s: JugsState) => s[0] === p.target || s[1] === p.target;

/** Fewest moves from `from` to the target, or null if it cannot be measured. */
export function jugsShortest(p: JugsPuzzle, from: JugsState = [0, 0]): number | null {
  const seen = new Set([from.join()]);
  let frontier: JugsState[] = [from];
  for (let depth = 0; frontier.length > 0; depth++) {
    const next: JugsState[] = [];
    for (const s of frontier) {
      if (jugsSolved(p, s)) return depth;
      for (const m of JUGS_MOVES) {
        const t = jugsApply(p, s, m);
        if (seen.has(t.join())) continue;
        seen.add(t.join());
        next.push(t);
      }
    }
    frontier = next;
  }
  return null;
}
