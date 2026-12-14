/**
 * Wolves and sheep: the missionaries-and-cannibals crossing. Stage 2. A fixed puzzle.
 *
 * Three sheep and three wolves cross a river in a raft that carries one or two and
 * cannot cross empty. Wherever wolves outnumber sheep, on either bank, the sheep are
 * eaten.
 */

export interface FlockState {
  /** How many of each are still on the near bank. */
  readonly sheep: number;
  readonly wolves: number;
  /** Where the raft is: 0 = near bank, 1 = far bank. */
  readonly raft: 0 | 1;
}

export const FLOCK_SIZE = 3;
export const FLOCK_START: FlockState = { sheep: FLOCK_SIZE, wolves: FLOCK_SIZE, raft: 0 };

/** Can this load set off from where the raft is? One or two aboard, and they must be there. */
export function flockCanCross(s: FlockState, sheep: number, wolves: number): boolean {
  const n = sheep + wolves;
  if (n < 1 || n > 2 || sheep < 0 || wolves < 0) return false;
  const hereSheep = s.raft === 0 ? s.sheep : FLOCK_SIZE - s.sheep;
  const hereWolves = s.raft === 0 ? s.wolves : FLOCK_SIZE - s.wolves;
  return sheep <= hereSheep && wolves <= hereWolves;
}

export function flockCross(s: FlockState, sheep: number, wolves: number): FlockState {
  if (!flockCanCross(s, sheep, wolves)) return s;
  const sign = s.raft === 0 ? -1 : 1;
  return { sheep: s.sheep + sign * sheep, wolves: s.wolves + sign * wolves, raft: s.raft === 0 ? 1 : 0 };
}

/** The bank where sheep are outnumbered, or null if every sheep is safe. */
export function flockEaten(s: FlockState): 0 | 1 | null {
  if (s.sheep > 0 && s.wolves > s.sheep) return 0;
  const farSheep = FLOCK_SIZE - s.sheep, farWolves = FLOCK_SIZE - s.wolves;
  if (farSheep > 0 && farWolves > farSheep) return 1;
  return null;
}

export const flockSolved = (s: FlockState) => s.sheep === 0 && s.wolves === 0;

export function flockShortest(): number | null {
  const key = (s: FlockState) => `${s.sheep}${s.wolves}${s.raft}`;
  const seen = new Set([key(FLOCK_START)]);
  let frontier = [FLOCK_START];
  for (let depth = 0; frontier.length > 0; depth++) {
    const next: FlockState[] = [];
    for (const s of frontier) {
      if (flockSolved(s)) return depth;
      for (const [a, b] of [[1, 0], [0, 1], [2, 0], [0, 2], [1, 1]]) {
        if (!flockCanCross(s, a, b)) continue;
        const t = flockCross(s, a, b);
        if (flockEaten(t) !== null || seen.has(key(t))) continue;
        seen.add(key(t));
        next.push(t);
      }
    }
    frontier = next;
  }
  return null;
}
