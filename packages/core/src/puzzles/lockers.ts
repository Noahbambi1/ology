/**
 * The hundred lockers. Stage 3. A fixed puzzle.
 *
 * A hundred shut lockers and a hundred students. Student k changes every k-th locker:
 * open ones shut, shut ones open. Which lockers are open at the end?
 *
 * The player watches the first few students and must say where it ends for all hundred.
 */

export const LOCKERS = 100;
/** How many students the player may watch before the lights go out. */
export const LOCKERS_WATCHED = 12;

/** The hall after the first `students` students. `true` is open. Index 0 is locker 1. */
export function lockersAfter(students: number, n = LOCKERS): boolean[] {
  const open = Array<boolean>(n).fill(false);
  for (let k = 1; k <= Math.min(students, n); k++) for (let i = k; i <= n; i += k) open[i - 1] = !open[i - 1];
  return open;
}

/** The lockers student k touches, as indexes. */
export const lockersTouched = (k: number, n = LOCKERS): number[] =>
  Array.from({ length: Math.floor(n / k) }, (_, i) => (i + 1) * k - 1);

export interface LockersVerdict {
  readonly won: boolean;
  /** On a loss: the first locker the answer got wrong, and how it really ended. */
  readonly wrong?: { readonly locker: number; readonly open: boolean };
}

/** Judge an answer: the set of lockers the player says end up open. */
export function lockersJudge(marked: readonly boolean[], n = LOCKERS): LockersVerdict {
  const end = lockersAfter(n, n);
  const at = end.findIndex((open, i) => open !== Boolean(marked[i]));
  return at < 0 ? { won: true } : { won: false, wrong: { locker: at + 1, open: end[at] } };
}
