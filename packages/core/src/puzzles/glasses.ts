/**
 * The two hourglasses. Stage 2. A fixed puzzle.
 *
 * A four-minute glass and a seven-minute glass, no clock. Ring the bell exactly nine
 * minutes after first turning one. A glass can be turned at any moment the player gets
 * to act: at the start, and whenever some glass runs out.
 */

export interface Glass {
  readonly size: number;
  /** Minutes of sand still in the top bulb. It runs whenever this is above zero. */
  readonly top: number;
}

export interface GlassesState {
  readonly glasses: readonly Glass[];
  /** Minutes since the first turn. Never shown. */
  readonly elapsed: number;
}

export const GLASSES_TARGET = 9;
export const GLASSES_START: GlassesState = { glasses: [{ size: 4, top: 0 }, { size: 7, top: 0 }], elapsed: 0 };

/** Turn a glass over: what had fallen is now on top. */
export const glassTurn = (s: GlassesState, i: number): GlassesState => ({
  ...s, glasses: s.glasses.map((g, k) => (k === i ? { ...g, top: g.size - g.top } : g)),
});

export const glassesRunning = (s: GlassesState) => s.glasses.some((g) => g.top > 0);

/** Wait until the next glass runs out. */
export function glassesWait(s: GlassesState): GlassesState {
  if (!glassesRunning(s)) return s;
  const dt = Math.min(...s.glasses.filter((g) => g.top > 0).map((g) => g.top));
  return { elapsed: s.elapsed + dt, glasses: s.glasses.map((g) => ({ ...g, top: Math.max(0, g.top - dt) })) };
}

export const glassesSolved = (s: GlassesState) => s.elapsed === GLASSES_TARGET;

/** Every total that can be reached by `limit` minutes. For tests. */
export function glassesReachable(limit: number): Set<number> {
  const seen = new Set<string>();
  const totals = new Set<number>();
  const walk = (s: GlassesState) => {
    const key = `${s.elapsed}|${s.glasses.map((g) => g.top).join(',')}`;
    if (s.elapsed > limit || seen.has(key)) return;
    seen.add(key);
    totals.add(s.elapsed);
    for (let i = 0; i < s.glasses.length; i++) walk(glassTurn(s, i));
    if (glassesRunning(s)) walk(glassesWait(s));
  };
  walk(GLASSES_START);
  return totals;
}
