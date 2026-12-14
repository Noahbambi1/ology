/**
 * The eight queens. Stage 3. A fixed puzzle with many answers (92).
 *
 * Eight queens on a chessboard, none able to take another: no two in a row, a column or
 * a diagonal.
 */

export const QUEENS_N = 8;

/** A square, 0..63, row-major. */
export const queenRow = (sq: number) => Math.floor(sq / QUEENS_N);
export const queenCol = (sq: number) => sq % QUEENS_N;

export function queensAttack(a: number, b: number): boolean {
  if (a === b) return false;
  const dr = Math.abs(queenRow(a) - queenRow(b)), dc = Math.abs(queenCol(a) - queenCol(b));
  return dr === 0 || dc === 0 || dr === dc;
}

/** The queens that can take, or be taken by, another. */
export const queensInConflict = (queens: readonly number[]): number[] =>
  queens.filter((q) => queens.some((o) => queensAttack(q, o)));

export const queensSolved = (queens: readonly number[]) =>
  new Set(queens).size === QUEENS_N && queensInConflict(queens).length === 0;

/** How many complete arrangements exist. */
export function queensCount(): number {
  let count = 0;
  const place = (row: number, queens: number[]) => {
    if (row === QUEENS_N) { count++; return; }
    for (let c = 0; c < QUEENS_N; c++) {
      const sq = row * QUEENS_N + c;
      if (queens.every((q) => !queensAttack(q, sq))) place(row + 1, [...queens, sq]);
    }
  };
  place(0, []);
  return count;
}
