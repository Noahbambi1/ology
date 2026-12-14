/**
 * The burning ropes. Stage 3. A fixed puzzle.
 *
 * Two ropes. Each takes exactly an hour to burn from one end to the other, but unevenly,
 * so half the rope is not half an hour. There is no clock. Mark exactly 45 minutes.
 *
 * The only things a player can do are light an end and wait for a rope to finish, so the
 * unevenness cannot be cheated: nothing here ever depends on a rope's length.
 */

export interface Rope {
  /** Minutes this rope would still burn with a single flame. */
  readonly left: number;
  /** Flames on it: 0, 1 or 2 (one per end). */
  readonly flames: 0 | 1 | 2;
}

export interface RopesState {
  readonly ropes: readonly Rope[];
  /** Minutes passed. The player is never shown this. */
  readonly elapsed: number;
}

export const ROPES_TARGET = 45;
export const ROPES_START: RopesState = { ropes: [{ left: 60, flames: 0 }, { left: 60, flames: 0 }], elapsed: 0 };

export const ropeGone = (r: Rope) => r.left <= 0;
export const ropesCanLight = (s: RopesState, rope: number) => !ropeGone(s.ropes[rope]) && s.ropes[rope].flames < 2;

export function ropesLight(s: RopesState, rope: number): RopesState {
  if (!ropesCanLight(s, rope)) return s;
  return { ...s, ropes: s.ropes.map((r, i) => (i === rope ? { ...r, flames: (r.flames + 1) as 1 | 2 } : r)) };
}

/** Is anything alight? If not, waiting would never end. */
export const ropesBurning = (s: RopesState) => s.ropes.some((r) => !ropeGone(r) && r.flames > 0);

/** Wait until the next rope burns out. */
export function ropesWait(s: RopesState): RopesState {
  if (!ropesBurning(s)) return s;
  const dt = Math.min(...s.ropes.filter((r) => !ropeGone(r) && r.flames > 0).map((r) => r.left / r.flames));
  return {
    elapsed: s.elapsed + dt,
    ropes: s.ropes.map((r) => (ropeGone(r) || r.flames === 0 ? r : { left: Math.max(0, r.left - dt * r.flames), flames: r.flames })),
  };
}

export const ropesSolved = (s: RopesState) => Math.abs(s.elapsed - ROPES_TARGET) < 1e-9;
