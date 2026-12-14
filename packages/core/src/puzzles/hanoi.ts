/**
 * The tower of Hanoi. Stage 1. A fixed puzzle.
 *
 * Three pegs, a stack of discs on the first, biggest at the bottom. Move one disc at a
 * time, never a bigger disc onto a smaller one, until the whole stack is on the last peg.
 */

export interface HanoiPuzzle {
  readonly discs: number;
  /** Moves allowed: the shortest solution plus a little slack, so wandering runs out. */
  readonly moves: number;
}

/** Three pegs, each listed bottom to top by disc size (1 = smallest). */
export type HanoiState = readonly (readonly number[])[];

export const HANOI_CLASSIC: HanoiPuzzle = { discs: 4, moves: 20 };

export const hanoiStart = (p: HanoiPuzzle): HanoiState =>
  [Array.from({ length: p.discs }, (_, i) => p.discs - i), [], []];

export function hanoiCanMove(s: HanoiState, from: number, to: number): boolean {
  if (from === to || s[from].length === 0) return false;
  const disc = s[from][s[from].length - 1];
  const onto = s[to][s[to].length - 1];
  return onto === undefined || disc < onto;
}

export function hanoiMove(s: HanoiState, from: number, to: number): HanoiState {
  if (!hanoiCanMove(s, from, to)) return s;
  const disc = s[from][s[from].length - 1];
  return s.map((peg, i) => (i === from ? peg.slice(0, -1) : i === to ? [...peg, disc] : peg));
}

export const hanoiSolved = (p: HanoiPuzzle, s: HanoiState) => s[2].length === p.discs;

export function hanoiShortest(p: HanoiPuzzle): number {
  const key = (s: HanoiState) => s.map((peg) => peg.join('')).join('|');
  const seen = new Set([key(hanoiStart(p))]);
  let frontier = [hanoiStart(p)];
  for (let depth = 0; ; depth++) {
    const next: HanoiState[] = [];
    for (const s of frontier) {
      if (hanoiSolved(p, s)) return depth;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        if (!hanoiCanMove(s, a, b)) continue;
        const t = hanoiMove(s, a, b);
        if (seen.has(key(t))) continue;
        seen.add(key(t));
        next.push(t);
      }
    }
    frontier = next;
  }
}
