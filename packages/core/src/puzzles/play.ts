/**
 * The muddy children as it is actually played. See ADR-0007.
 *
 * The `induction` core models the general problem with three actions. Play is stricter
 * and smaller: the announcement is public, the threshold is one, and the player has
 * exactly two verbs — stay put, or step out. A clean player never declares anything; the
 * round resolves around them, which is also what happens in the real puzzle. Timing is
 * the whole answer.
 *
 * The puzzle is posed cold and the player is given nothing but consequences. So that it
 * cannot be brute-forced, every attempt is a fresh deal and it is cracked only by a run
 * of wins; `dealForStreak` makes sure a run cannot be completed by a fixed habit.
 *
 * The rule the game never states: stay put once for every marked face you can see, then
 * step out. Everything here exists so that the UI contains none of that logic.
 */

import type { Rng } from '../rng.js';
import type { InductionPuzzle } from './induction.js';

/** Build a public, at-least-one puzzle from an explicit set of marked participants. */
export function authoredInduction(n: number, marked: readonly number[]): InductionPuzzle {
  if (!Number.isInteger(n) || n < 1) throw new Error(`Bad participant count: ${n}`);
  const set = new Set(marked);
  if (set.size !== marked.length) throw new Error('Duplicate marked index');
  if (set.size < 1) throw new Error('The announcement must be true: mark at least one');
  for (const i of set) {
    if (!Number.isInteger(i) || i < 0 || i >= n) throw new Error(`Marked index out of range: ${i}`);
  }
  const states = Array.from({ length: n }, (_, i) => set.has(i));
  const k = set.size;
  const seen = states.slice(1).filter(Boolean).length;
  return {
    n, k, j: 1, mode: 'public', states, seen,
    breakRound: k,
    actRound: seen + 1,
    roundLimit: n + 1,
    requirePrediction: false,
  };
}

export type Verb = 'stay' | 'step';

export type RoundOutcome =
  /**
   * Nobody moved. `ruledOut` is 'unmarked' on the one round where that silence kills the
   * world in which the player is clean; otherwise the silence was already expected.
   */
  | { readonly kind: 'continue'; readonly ruledOut: 'unmarked' | null }
  /** `stepped`: the player went on exactly the right round. `resolved`: the others went and proved the player clean. */
  | { readonly kind: 'won'; readonly how: 'stepped' | 'resolved' }
  /**
   * `early`: stepped before anything had ruled anything out.
   * `unmarked`: stepped while clean.
   * `late`: marked, saw nobody, and still waited.
   * `left-behind`: the other marked ones went on the player's round, without them.
   */
  | { readonly kind: 'lost'; readonly why: 'early' | 'unmarked' | 'late' | 'left-behind' };

export interface RoundResult {
  /** Indices (never 0) of the others who step out on this round. */
  readonly movers: readonly number[];
  readonly outcome: RoundOutcome;
}

/** The verb the unstated rule prescribes for a round. */
export function unstatedRule(p: InductionPuzzle, round: number): Verb {
  return p.states[0] && round > p.seen ? 'step' : 'stay';
}

/**
 * Judge one round. Rounds are 1-based and must be played in order; once the outcome is
 * not `continue` the level is over.
 */
export function playRound(p: InductionPuzzle, round: number, verb: Verb): RoundResult {
  if (p.mode !== 'public' || p.j !== 1) {
    throw new Error('Play covers only the public, at-least-one form');
  }
  const meMarked = p.states[0];
  const otherMarked = p.states.flatMap((m, i) => (m && i !== 0 ? [i] : []));
  // The marked ones all go together on round k — the player among them, if marked.
  const breaks = round === p.k;

  if (verb === 'step') {
    if (!meMarked) return { movers: [], outcome: { kind: 'lost', why: 'unmarked' } };
    if (round < p.seen + 1) return { movers: [], outcome: { kind: 'lost', why: 'early' } };
    // round === seen + 1 === k: everyone marked goes together.
    return { movers: otherMarked, outcome: { kind: 'won', how: 'stepped' } };
  }

  if (breaks && otherMarked.length > 0) {
    return meMarked
      ? { movers: otherMarked, outcome: { kind: 'lost', why: 'left-behind' } }
      : { movers: otherMarked, outcome: { kind: 'won', how: 'resolved' } };
  }
  if (meMarked && round >= p.seen + 1) {
    return { movers: [], outcome: { kind: 'lost', why: 'late' } };
  }
  return {
    movers: [],
    outcome: { kind: 'continue', ruledOut: p.seen > 0 && round === p.seen ? 'unmarked' : null },
  };
}

/* ------------------------------------------------------------------ dealing */

const sameDeal = (a: InductionPuzzle, b: InductionPuzzle) =>
  a.n === b.n && a.states.every((m, i) => m === b.states[i]);

/** A win that had to be earned: stepping out after at least one silence. */
const earnedStep = (p: InductionPuzzle) => p.states[0] && p.seen >= 1;

/**
 * The next line-up for a player who has won `streak` in a row and needs `need`.
 *
 * Uniform over every true line-up of `n`, except: never the same deal twice running,
 * and a completed run always contains two earned steps of different lengths. That is
 * what defeats habits. "Always stay" never steps; "always step on the first ask" never
 * waits; and "step on the Nth ask" for any fixed N gets at most one of the two.
 */
export function dealForStreak(
  rng: Rng,
  n: number,
  streak: readonly InductionPuzzle[],
  need: number,
): InductionPuzzle {
  if (n < 3) throw new Error('Dealing needs at least three participants');
  if (need < 2) throw new Error('A run needs at least two deals');
  const all: InductionPuzzle[] = [];
  for (let mask = 1; mask < 1 << n; mask++) {
    all.push(authoredInduction(n, Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i))));
  }
  const last = streak[streak.length - 1];
  const waits = new Set(streak.filter(earnedStep).map((p) => p.seen));
  const owed = Math.max(0, 2 - waits.size);
  const left = need - streak.length; // deals remaining in the run, this one included

  let pool = all.filter((p) => !last || !sameDeal(p, last));
  if (left <= owed) pool = pool.filter((p) => earnedStep(p) && !waits.has(p.seen));
  // n >= 3 gives at least two distinct earned waits, so the pool cannot be empty.
  return pool[Math.floor(rng() * pool.length)] ?? all[all.length - 1];
}

/**
 * The sandbox: a line-up watched from outside, with no player in it. Returns who steps
 * out when the question is asked for the `round`-th time. Perfect reasoners: everyone
 * marked goes together on round k, and nobody goes before.
 */
export function sandboxRound(states: readonly boolean[], round: number): readonly number[] {
  const marked = states.flatMap((m, i) => (m ? [i] : []));
  return marked.length > 0 && round === marked.length ? marked : [];
}
