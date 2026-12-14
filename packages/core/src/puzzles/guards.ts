/**
 * The two guards. Level 1 of the liar family; knights and knaves is level 2.
 *
 * Two doors, one safe. Two guards: one always lies, one always tells the truth, and the
 * player does not know which. One yes/no question to one guard, then pick a door.
 *
 * Posed cold (ADR-0007), and luck never helps: the world is not fixed in advance. It is
 * only ever narrowed to what the player has actually pinned down. If the question and
 * its answer still leave a world in which the chosen door is the wrong one, that is the
 * world the player is in. So the only way through is a question whose answer settles the
 * door whichever guard was asked — which is the puzzle.
 */

import type { Rng } from '../rng.js';
import { pick } from '../rng.js';

/** 0 = left, 1 = right. Used for both guards and doors. */
export type Side = 0 | 1;

export interface GuardsWorld {
  readonly liar: Side;
  readonly safe: Side;
}

/** How the question is put. */
export type GuardsFrame =
  | 'is'          // "Is it true that …?"
  | 'other-say'   // "Would the other one say that …?"
  | 'you-say';    // "If I asked you, would you say that …?"

/** What the question is about. "you" is always the guard being asked. */
export type GuardsFact = 'left-safe' | 'right-safe' | 'you-lie' | 'other-lies';

export interface GuardsQuestion {
  readonly to: Side;
  readonly frame: GuardsFrame;
  readonly fact: GuardsFact;
}

export const GUARDS_FRAMES: readonly GuardsFrame[] = ['is', 'other-say', 'you-say'];
export const GUARDS_FACTS: readonly GuardsFact[] = ['left-safe', 'right-safe', 'you-lie', 'other-lies'];

export const GUARDS_WORLDS: readonly GuardsWorld[] = [
  { liar: 0, safe: 0 }, { liar: 0, safe: 1 }, { liar: 1, safe: 0 }, { liar: 1, safe: 1 },
];

const other = (s: Side): Side => (s === 0 ? 1 : 0);

function holds(fact: GuardsFact, w: GuardsWorld, asked: Side): boolean {
  switch (fact) {
    case 'left-safe': return w.safe === 0;
    case 'right-safe': return w.safe === 1;
    case 'you-lie': return w.liar === asked;
    case 'other-lies': return w.liar !== asked;
  }
}

/** What a guard says when the truth is `truth`. */
const says = (guard: Side, truth: boolean, w: GuardsWorld) => (w.liar === guard ? !truth : truth);

/** The yes/no this question gets in this world. */
export function guardAnswer(w: GuardsWorld, q: GuardsQuestion): boolean {
  const truth = holds(q.fact, w, q.to);
  switch (q.frame) {
    case 'is': return says(q.to, truth, w);
    case 'other-say': return says(q.to, says(other(q.to), truth, w), w);
    case 'you-say': return says(q.to, says(q.to, truth, w), w);
  }
}

/** The worlds still possible after hearing `answer` to `q`. All four if nothing was asked. */
export function worldsAfter(q: GuardsQuestion | null, answer: boolean | null): GuardsWorld[] {
  if (!q || answer === null) return GUARDS_WORLDS.slice();
  return GUARDS_WORLDS.filter((w) => guardAnswer(w, q) === answer);
}

/** The answer the guard gives. Any answer some world supports; never an impossible one. */
export function hearAnswer(rng: Rng, q: GuardsQuestion): boolean {
  const possible = [true, false].filter((a) => worldsAfter(q, a).length > 0);
  return pick(rng, possible);
}

export interface GuardsVerdict {
  readonly won: boolean;
  /** The world it turned out to be: consistent with everything the player heard. */
  readonly world: GuardsWorld;
}

/**
 * The player walks through `door`. They win only if every world still possible has that
 * door safe; otherwise it turns out to be one where it is not.
 */
export function chooseDoor(
  rng: Rng,
  q: GuardsQuestion | null,
  answer: boolean | null,
  door: Side,
): GuardsVerdict {
  const worlds = worldsAfter(q, answer);
  const bad = worlds.filter((w) => w.safe !== door);
  return bad.length > 0 ? { won: false, world: pick(rng, bad) } : { won: true, world: pick(rng, worlds) };
}

/** Does this question settle the door, whatever the answer? */
export function settlesDoor(q: GuardsQuestion): boolean {
  return [true, false].every((a) => new Set(worldsAfter(q, a).map((w) => w.safe)).size <= 1);
}
