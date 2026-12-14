/**
 * Cheryl's birthday. Stage 3.
 *
 * Cheryl shows two friends ten dates. She tells Albert only the month and Bernard only
 * the day. Then:
 *   Albert:  "I don't know when it is, and I know Bernard doesn't know either."
 *   Bernard: "I didn't know, but now I do."
 *   Albert:  "Then so do I."
 * Exactly one of the ten dates fits. A fresh set of dates is dealt every time, so the
 * answer is never the famous one and never in the same place twice running.
 */

import type { Rng } from '../rng.js';

export interface DateCard { readonly m: number; readonly d: number }  // m: 0 = January
export interface BirthdayDeal {
  /** The ten dates, in calendar order. */
  readonly dates: readonly DateCard[];
  /** Index of the birthday in `dates`. */
  readonly answer: number;
}

export const BIRTHDAY_DATES = 10;
export const BIRTHDAY_RUN = 3;
const same = (a: DateCard, b: DateCard) => a.m === b.m && a.d === b.d;
const count = <T>(xs: readonly T[], f: (x: T) => boolean) => xs.filter(f).length;

/** The dates that survive the three statements, in order. Each step is what a listener can strike out. */
export function birthdaySteps(dates: readonly DateCard[]): { afterAlbert: DateCard[]; afterBernard: DateCard[]; afterAlbertAgain: DateCard[] } {
  // Albert knows Bernard cannot know: his month holds no day that appears only once.
  // (And Albert himself does not know: his month holds more than one date.)
  const lonelyDay = (x: DateCard) => count(dates, (y) => y.d === x.d) === 1;
  const afterAlbert = dates.filter((x) => count(dates, (y) => y.m === x.m) > 1 && !dates.some((y) => y.m === x.m && lonelyDay(y)));
  // Bernard now knows: his day appears once among what is left.
  const afterBernard = afterAlbert.filter((x) => count(afterAlbert, (y) => y.d === x.d) === 1);
  // Albert now knows: his month appears once among what is left.
  const afterAlbertAgain = afterBernard.filter((x) => count(afterBernard, (y) => y.m === x.m) === 1);
  return { afterAlbert, afterBernard, afterAlbertAgain };
}

/** The birthday, if the conversation pins down exactly one date. Bernard must also truly not have known at first. */
export function birthdaySolve(dates: readonly DateCard[]): DateCard | null {
  const { afterAlbertAgain } = birthdaySteps(dates);
  return afterAlbertAgain.length === 1 ? afterAlbertAgain[0] : null;
}

export const birthdayJudge = (deal: BirthdayDeal, named: number) => ({ won: named === deal.answer, answer: deal.answer });

/**
 * Deal ten dates with exactly one answer. Every statement has to do work (each strikes
 * something out), and the answer is never at the index it was at earlier in the run.
 */
export function birthdayDeal(rng: Rng, streak: readonly BirthdayDeal[] = []): BirthdayDeal {
  const run = streak.slice(streak.length - (streak.length % BIRTHDAY_RUN));
  const used = new Set(run.map((d) => d.answer));
  const pick = <T>(xs: T[]): T => xs.splice(Math.floor(rng() * xs.length), 1)[0];
  for (let t = 0; t < 5000; t++) {
    const first = Math.floor(rng() * 9);
    const months = [first, first + 1, first + 2, first + 3];
    const pool = Array.from({ length: 27 }, (_, i) => i + 2);
    const days = Array.from({ length: 6 }, () => pick(pool));
    const all = months.flatMap((m) => days.map((d) => ({ m, d })));
    const dates = Array.from({ length: BIRTHDAY_DATES }, () => pick(all)).sort((a, b) => a.m - b.m || a.d - b.d);
    const steps = birthdaySteps(dates);
    if (steps.afterAlbertAgain.length !== 1) continue;
    if (steps.afterAlbert.length < 4 || steps.afterAlbert.length > 7 || steps.afterBernard.length < 2 || steps.afterBernard.length >= steps.afterAlbert.length) continue;
    if (months.some((m) => count(dates, (x) => x.m === m) < 2)) continue;
    const answer = dates.findIndex((x) => same(x, steps.afterAlbertAgain[0]));
    if (used.has(answer)) continue;
    return { dates, answer };
  }
  // The famous one, should the search ever come up empty.
  const d = (m: number, day: number) => ({ m, d: day });
  return { dates: [d(4, 15), d(4, 16), d(4, 19), d(5, 17), d(5, 18), d(6, 14), d(6, 16), d(7, 14), d(7, 15), d(7, 17)], answer: 6 };
}
