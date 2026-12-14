/**
 * Sum and product (the "impossible puzzle", Freudenthal 1969). Stage 4.
 *
 * Two different whole numbers, each above 1, adding to no more than 100. Sam is told the
 * sum, Pat the product.
 *   1. Pat: "I don't know the numbers."
 *   2. Sam: "I knew you didn't."
 *   3. Pat: "Then now I know them."
 *   4. Sam: "Then so do I."
 * Only 4 and 13 fit. A wrong answer is told which of the four lines it would have made false.
 */

export const SP_MAX_SUM = 100;
export type Pair = readonly [number, number];

/** Every way to write n as a sum of two allowed numbers. */
export function sumSplits(n: number): Pair[] {
  const out: Pair[] = [];
  if (!Number.isInteger(n) || n > SP_MAX_SUM) return out;
  for (let x = 2; x < n - x; x++) out.push([x, n - x]);
  return out;
}

/** Every way to write n as a product of two allowed numbers. */
export function productPairs(n: number): Pair[] {
  const out: Pair[] = [];
  if (!Number.isInteger(n)) return out;
  for (let x = 2; x * x < n; x++) if (n % x === 0 && x + n / x <= SP_MAX_SUM) out.push([x, n / x]);
  return out;
}

const line1 = ([x, y]: Pair) => productPairs(x * y).length > 1;
const line2 = ([x, y]: Pair) => sumSplits(x + y).every(line1);
const line3 = (p: Pair) => productPairs(p[0] * p[1]).filter((q) => line1(q) && line2(q)).length === 1;
const line4 = (p: Pair) => sumSplits(p[0] + p[1]).filter((q) => line1(q) && line2(q) && line3(q)).length === 1;
const LINES = [line1, line2, line3, line4];

export const spValid = (a: number, b: number): boolean => Number.isInteger(a) && Number.isInteger(b) && a >= 2 && b >= 2 && a !== b && a + b <= SP_MAX_SUM;

/** `breaks`: the first line (1 to 4) the answer would make false; 0 if it fits all four. */
export function spJudge(a: number, b: number): { won: boolean; breaks: number } {
  const p: Pair = a < b ? [a, b] : [b, a];
  const i = LINES.findIndex((f) => !f(p));
  return { won: i < 0, breaks: i + 1 };
}

/** Every pair that fits all four lines (there is one). */
export function spSolutions(): Pair[] {
  const out: Pair[] = [];
  for (let s = 5; s <= SP_MAX_SUM; s++) for (const p of sumSplits(s)) if (LINES.every((f) => f(p))) out.push(p);
  return out;
}
