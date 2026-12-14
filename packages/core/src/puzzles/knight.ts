/**
 * The knight's tour. Stage 5.
 *
 * A knight alone on a chessboard. Visit every square exactly once. The player chooses
 * where to start; any complete tour cracks it (it need not return to the start).
 *
 * Squares are numbered 0..63, row by row from the top-left.
 */

export const KNIGHT_SIDE = 8;
const JUMPS: readonly (readonly [number, number])[] = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];

/** The squares a knight on `from` can jump to on an empty board. */
export function knightJumps(from: number, side: number = KNIGHT_SIDE): number[] {
  const r = Math.floor(from / side), c = from % side;
  return JUMPS.map(([dr, dc]) => [r + dr, c + dc]).filter(([y, x]) => y >= 0 && y < side && x >= 0 && x < side).map(([y, x]) => y * side + x);
}

/** The tour so far: the squares in the order they were visited. */
export type KnightPath = readonly number[];

/** Where the knight may go next: anywhere to begin with, then any jump to an unvisited square. */
export function knightMoves(path: KnightPath, side: number = KNIGHT_SIDE): number[] {
  if (path.length === 0) return Array.from({ length: side * side }, (_, i) => i);
  return knightJumps(path[path.length - 1], side).filter((s) => !path.includes(s));
}

export const knightCanGo = (path: KnightPath, to: number, side: number = KNIGHT_SIDE) => knightMoves(path, side).includes(to);
export const knightGo = (path: KnightPath, to: number, side: number = KNIGHT_SIDE): KnightPath => (knightCanGo(path, to, side) ? [...path, to] : path);
export const knightSolved = (path: KnightPath, side: number = KNIGHT_SIDE) => path.length === side * side;
export const knightStuck = (path: KnightPath, side: number = KNIGHT_SIDE) => !knightSolved(path, side) && knightMoves(path, side).length === 0;

/** A complete tour from a square, or null. For the tests: proves every start can be finished. */
export function knightTour(start: number, side: number = KNIGHT_SIDE): number[] | null {
  const path = [start];
  const seen = new Set(path);
  const exits = (s: number) => knightJumps(s, side).filter((t) => !seen.has(t));
  let budget = 200000;
  const walk = (): boolean => {
    if (path.length === side * side) return true;
    if (--budget < 0) return false;
    // Fewest onward exits first: it almost never needs to back up.
    const next = exits(path[path.length - 1]).map((t) => ({ t, n: exits(t).length })).sort((a, b) => a.n - b.n || a.t - b.t);
    for (const { t } of next) {
      path.push(t); seen.add(t);
      if (walk()) return true;
      path.pop(); seen.delete(t);
    }
    return false;
  };
  return walk() ? path : null;
}
